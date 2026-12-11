(function(host) {
  'use strict';
  const M=host.OrderModel || require('../../sales-management/order/model.js').OrderModel;
  const fail=message=>{throw new Error(message);};
  const amount=value=>{const n=M.decimal(value);if(n==null)fail('金额须非负，最多两位小数。');return n;};
  const positive=value=>{const n=amount(value);if(n<=0n)fail('金额须大于 0。');return n;};
  const sum=M.sum;
  function commission(profit,snapshot) {
    if(!snapshot || !snapshot.basis?.trim())fail('本单建单比例快照异常或缺失，无法计算提成与完结。');
    const rates=['sales','agentSales','agentCompany'].map((key,i)=>{
      if(i && !snapshot.agent)return 0n;
      const n=M.decimal(snapshot[key]);
      if(n==null || n>10000n)fail('提成比例须为 0～100%，最多两位小数；缺失不等于 0%。');
      return n;
    });
    const p=BigInt(profit),b=p>0n?p:0n,s=M.round(b*rates[0],10000n),a1=M.round(s*rates[1],10000n),a2=M.round(b*rates[2],10000n);
    return {profit:p.toString(),originalSales:s.toString(),a1:a1.toString(),a2:a2.toString(),sales:(s-a1).toString(),agent:(a1+a2).toString(),final:(p-s-a2).toString()};
  }
  const balance=(f,id,cutoff='9999')=>{
    const a=f.accounts.find(a=>a.id===id);if(!a || !a.opened || a.opened>cutoff)return 0n;
    return BigInt(a.opening)+sum(f.ledger.filter(l=>l.account===id && l.time<=cutoff).map(l=>l.amount));
  };
  const paid=(f,source)=>-sum(f.ledger.filter(l=>l.source===source && l.direction==='payment').map(l=>l.amount));
  const allocations=(f,source)=>[...f.ledger.filter(l=>!source||l.source===source).flatMap(l=>l.allocations||[])];
  const entryPaid=(f,e)=>sum(allocations(f).filter(a=>a.entry===e.id).map(a=>a.amount));
  const personKey=e=>e.personId||e.person;
  function moveMonth(month,delta=1){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))fail('请选择有效月份。');const [year,m]=month.split('-').map(Number),index=year*12+m-1+delta,nextYear=Math.floor(index/12);if(nextYear<1||nextYear>9999)fail('月份超出可用范围。');return String(nextYear).padStart(4,'0')+'-'+String(index%12+1).padStart(2,'0');}
  const payoutEntries=p=>[...p.entries,...(BigInt(p.baseSalary||'0')>0n?[{id:'BASE-'+p.id,order:'基本工资',amount:p.baseSalary,role:'base'}]:[])];
  const hasPayoutPayment=(f,id)=>f.ledger.some(l=>l.source===id&&l.direction==='payment'&&BigInt(l.amount)<0n&&!l.correction);
  function commissionGroups(f) {
    const groups=new Map();
    for(const e of f.entitlements){const id=e.completion+':'+e.role;let g=groups.get(id);if(!g){g={id,completion:e.completion,order:e.order,role:e.role,person:e.person,personId:e.personId,month:e.month,entries:[],amount:0n,paid:0n,originalAmount:0n};groups.set(id,g);}g.entries.push(e);g.amount+=BigInt(e.amount);if(!e.adjustment)g.originalAmount+=BigInt(e.amount);g.paid+=entryPaid(f,e);}
    return [...groups.values()].map(g=>{const ids=new Set(g.entries.map(e=>e.id));g.recovered=-sum(f.ledger.filter(l=>l.refundOf).flatMap(l=>l.allocations||[]).filter(a=>ids.has(a.entry)&&BigInt(a.amount)<0n).map(a=>a.amount));g.payoutMonth=moveMonth(g.month);g.remaining=g.amount>g.paid?g.amount-g.paid:0n;g.recovery=g.paid>g.amount?g.paid-g.amount:0n;g.batches=f.payouts.filter(p=>p.state!=='已撤销'&&p.entries.some(e=>ids.has(e.id)));g.status=g.recovery>0n?'待追回':g.batches.some(p=>f.requests.find(r=>r.source===p.id)?.status==='因调整暂停')?'调整待复核':g.amount===0n?'无需发放':g.paid>=g.amount?'已发放':g.paid>0n?(g.entries.some(e=>e.adjustment)&&g.batches.every(p=>paid(f,p.id)>=BigInt(p.amount))?'待补发':'发放差额待核对'):g.batches.some(p=>paid(f,p.id)<BigInt(p.amount))?'已归集待发放':'未归集';return g;});
  }
  function account(f,id,time) {
    const a=f.accounts.find(a=>a.id===id);
    if(!a?.enabled || !a.opened)fail('请选择已启账、启用且用途相符的公司 CNY 账户。');
    if(!time || time<a.opened)fail('发生时间不能早于公司账户启账时点。');
    return a;
  }
  function post(f,{id,source,account:accountId,amount:delta,time,booked,type,party,order,proof,note,direction}) {
    if(f.ledger.some(l=>l.id===id))return f.ledger.find(l=>l.id===id);
    const a=account(f,accountId,time),n=BigInt(delta);
    if(!proof?.trim())fail('请添加已成功的凭证。');
    if(n<0n && balance(f,a.id)+n<0n)fail('公司账户账面余额不足，请核对后重试。');
    const l={id,source,account:a.id,accountSnapshot:structuredClone(a),amount:n.toString(),balance:(balance(f,a.id)+n).toString(),time,booked,type,party,order,proof,note,direction,actor:'陈会计',confirmer:'陈会计'};
    f.ledger.push(l);return l;
  }
  function complete(store,o,d,stamp) {
    const f=store.finance;
    if(o.closed?.financeComplete)return o.closed;
    if(o.closed)fail('订单已完结，不能重复完结入账。');
    if(M.status(o)!=='待完结')fail('客户有效收款尚未收齐。');
    if(o.revision!==d.revision)fail('收款或成本已变化，请重新打开完结表单核对最新值。');
    if(o.receipts.some(r=>r.status==='pending') || o.purchases.some(p=>!['已完成','已取消'].includes(p.state)))fail('演示建议门槛：请先处理待审核收款和未完成采购。');
    const income=amount(d.income),received=positive(d.received),cost=M.costs(o),reference=M.settlement(o,d.income,d.rate||'');
    if(!reference)fail('参考汇率须为正数，最多 6 位小数。');
    if(!cost.total && !d.zeroReason?.trim())fail('成本为零时，请补充核对说明。');
    if(income!==received && !d.difference?.trim())fail('实际到账与不含税收入不同，请说明税金或费用的核对依据。');
    if(f.accounts.find(a=>a.id===d.account)?.use==='out')fail('所选账户仅供付款，不能用于完结入账。');
    const c=commission(income-cost.total,o.commissionSnapshot);
    if(BigInt(c.final)<0n && !d.negative)fail('公司最终利润为负，请额外确认风险。');
    const id=o.number,result={id,orderId:o.id,order:o.number,customer:o.customer,income:income.toString(),received:received.toString(),costs:structuredClone(o.costs),cost:cost.total.toString(),...c,reference:reference.reference,rateSource:reference.rateSource,snapshot:structuredClone(o.commissionSnapshot),account:d.account,time:d.time,booked:stamp,month:stamp.slice(0,7),proof:d.proof,difference:d.difference,zeroReason:d.zeroReason,actor:'陈会计',adjustments:[]};
    post(f,{id:'IN-'+id,source:id,account:d.account,amount:received,time:d.time,booked:stamp,type:'订单完结入账',party:o.customer,order:o.number,proof:d.proof,direction:'income',note:d.difference});
    for(const [role,value,person] of [['sales',c.sales,o.salesperson],['agent',c.agent,o.commissionSnapshot.agent]])if(person)f.entitlements.push({id:id+'-'+role,completion:id,order:o.number,role,person,personId:role==='sales'?o.salesId:o.commissionSnapshot.agentId,month:result.month,amount:value,a1:c.a1,a2:c.a2,batch:null});
    o.closed={...result,financeComplete:true,amount:result.income,profit:c.profit,purchase:cost.purchase.toString(),other:cost.other.toString(),total:cost.total.toString(),reference:result.reference,rateSource:result.rateSource,actor:'陈会计',time:d.time,closedAt:stamp,completion:id,final:c.final,sales:c.sales,agent:c.agent};o.revision++;
    return o.closed;
  }
  function pay(f,source,d,stamp,id) {
    const existing=f.ledger.find(l=>l.id===id);if(existing){if(existing.source!==source.id)fail('交易号已用于其他来源。');return existing;}
    if(f.accounts.find(a=>a.id===d.account)?.use==='in')fail('所选账户仅供收款，不能用于付款。');
    const n=positive(d.amount),remaining=BigInt(source.amount)-paid(f,source.id);
    const batch=source.batch||f.payouts.find(p=>p.id===source.id);
    if(batch&&(n!==BigInt(batch.amount)||hasPayoutPayment(f,batch.id)))fail('工资和代理佣金须整单全额发放，不能拆分或再次发放原单；差额另行处理。');
    if(batch&&d.time?.slice(0,7)<batch.payoutMonth)fail('实际发放不能早于计划发放月份，上月完结订单在次月发放。');
    if(n>remaining)fail('本次付款超过来源未付余额，请重新核对。');
    const request=f.requests.find(r=>r.source===source.id);
    if(!request || request.status!=='待付款')fail('付款申请尚未复核，或结果待核对／因调整暂停。');
    if(!source.recipient?.number?.trim() || !source.recipient?.holder?.trim() || !source.recipient?.bank?.trim())fail('请先核对收款户名、银行及账号。');
    if(source.batch?.state==='已撤销')fail('发放单已撤销。');
    if(request.unresolved&&(id!==request.unresolved.transaction||n!==amount(request.unresolved.amount)||d.account!==request.unresolved.account||d.time!==request.unresolved.time))fail('补记必须保留原交易号、金额、账户和时间。');
    return post(f,{id,source:source.id,account:d.account,amount:-n,time:d.time,booked:stamp,type:source.type,party:source.party,order:source.order,proof:d.proof,note:d.note,direction:'payment'});
  }
  const purchaseRows=o=>o.rows.map((r,i)=>({name:r.name,spec:r.spec||'',qty:r.qty,unit:r.unit,scale:6,price:'',note:r.note||'',origin:`${o.number} · 第 ${i+1} 项`,orderLine:i}));
  function purchaseTotal(rows) {
    if(!rows?.length)fail('请至少保留一条采购明细。');
    return sum(rows.map((r,i)=>{
      if(!r.name?.trim() || !r.unit?.trim())fail(`第 ${i+1} 项须填写采购项名称和单位。`);
      const value=M.line(r);if(value==null)fail(`第 ${i+1} 项数量须大于 0，最多 ${r.scale} 位小数；采购单价须非负，最多 6 位小数。`);
      return value;
    }));
  }
  function allocate(entries,total,previous=[]) {
    let remaining=BigInt(total);const result=[];
    const grouped=new Map();for(const e of entries){const key=e.completion||e.id;if(!grouped.has(key))grouped.set(key,{...e,amount:0n});grouped.get(key).amount+=BigInt(e.amount);}
    for(const e of grouped.values()) {
      const due=BigInt(e.amount)-sum(previous.filter(p=>p.entry===e.id).map(p=>p.amount));
      const n=due<remaining?due:remaining;
      if(n>0n){result.push({entry:e.id,amount:n.toString(),order:e.order});remaining-=n;}
    }
    if(remaining)fail('付款分配合计与本次金额不一致。');return result;
  }
  function generate(f,role,month,person,stamp,options={}) {
    if(!['sales','agent'].includes(role)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))fail('请选择有效人员身份和完结月份。');
    const matched=f.entitlements.filter(e=>e.role===role&&(personKey(e)===person||e.person===person));
    if(new Set(matched.map(personKey)).size>1)fail('存在同名人员，请按档案身份选择。');
    const groups=commissionGroups(f).filter(g=>g.role===role&&(personKey(g)===person||g.person===person)&&g.month===month);
    if(groups.some(g=>g.recovery>0n||['调整待复核','发放差额待核对'].includes(g.status)))fail('存在待追回或待核对差额，请先处理原发放单。');
    const active=f.payouts.filter(p=>p.state!=='已撤销'&&p.role===role&&p.month===month&&(personKey(p)===person||p.person===person));
    if(active.some(p=>paid(f,p.id)<BigInt(p.amount)))fail('当月已有未发放单，请回原单处理，不重复归集。');
    const supplement=active.length>0||groups.some(g=>g.paid>0n),baseSalary=role==='sales'?amount(options.baseSalary):0n;
    if(role==='agent'&&options.baseSalary!=null&&amount(options.baseSalary)!==0n)fail('代理佣金独立结算，不包含员工基本工资。');
    if(supplement&&baseSalary>0n)fail('差额补发不得重复加入基本工资。');
    const originals=groups.filter(g=>g.remaining>0n&&!g.batches.some(p=>paid(f,p.id)<BigInt(p.amount))).flatMap(g=>g.entries.filter(e=>!e.batch));
    const entries=originals.map(e=>({...e,amount:(BigInt(e.amount)-entryPaid(f,e)).toString()}));
    const worker=entries[0]||matched[0]||(role==='sales'&&options.worker?.id===person?{person:options.worker.name,personId:person}:null);
    if((!entries.length&&(!baseSalary||supplement))||!worker?.person?.trim())fail('没有可归集明细；工资可在确认员工与基本工资后生成。');
    const commissionTotal=sum(entries.map(e=>e.amount)),total=commissionTotal+baseSalary;
    if(total<=0n)fail('净应付不为正：列为待追回，不生成负数付款。');
    const id=(role==='sales'?'SAL':'AG')+'-'+stamp.slice(0,10).replaceAll('-','')+'-'+String(f.payouts.length+1).padStart(3,'0');
    const batch={id,role,person:worker.person,personId:worker.personId,month,payoutMonth:moveMonth(month),kind:supplement?'supplement':'monthly',baseSalary:baseSalary.toString(),commissionTotal:commissionTotal.toString(),amount:total.toString(),entries:structuredClone(entries),recipient:null,time:stamp,history:[{time:stamp,action:'上月全部订单归集，核对后整单全额发放'}]};
    originals.forEach(e=>e.batch=id);f.payouts.push(batch);return batch;
  }
  function adjustCompletion(store,s,d,stamp,id) {
    if(!d.reason?.trim()||!d.proof?.trim())fail('请填写调整原因及依据凭证。');
    if(s.adjustments.some(a=>a.id===id))return s.adjustments.find(a=>a.id===id);
    const c=commission(amount(d.income)-amount(d.cost),s.snapshot),last=s.adjustments.at(-1)?.result||s;
    const a={id,reason:d.reason,proof:d.proof,time:stamp,result:{...c,income:amount(d.income).toString(),cost:amount(d.cost).toString()},profit:(BigInt(c.final)-BigInt(last.final)).toString(),sales:(BigInt(c.sales)-BigInt(last.sales)).toString(),agent:(BigInt(c.agent)-BigInt(last.agent)).toString()};
    const f=store.finance;
    const changes=[['sales',a.sales],['agent',a.agent]].filter(([,delta])=>BigInt(delta)!==0n);
    if(changes.some(([role])=>!f.entitlements.some(e=>e.completion===s.id&&e.role===role)))fail('缺少原计提身份，请核对订单完结记录。');
    if(f.payouts.some(p=>p.entries.some(e=>e.completion===s.id)&&f.requests.find(r=>r.source===p.id)?.unresolved))fail('原支付结果待核对，请先确认原交易再调整。');
    for(const [role,delta]of [['sales',a.sales],['agent',a.agent]])if(BigInt(delta)!==0n){const base=f.entitlements.find(e=>e.completion===s.id&&e.role===role);if(!base)fail('缺少原计提身份，请核对订单完结记录。');f.entitlements.push({...base,id:id+'-'+role,amount:delta,a1:(BigInt(c.a1)-BigInt(last.a1)).toString(),a2:(BigInt(c.a2)-BigInt(last.a2)).toString(),batch:null,adjustment:id});for(const p of f.payouts.filter(p=>p.state!=='已撤销'&&p.role===role&&p.entries.some(e=>e.completion===s.id)&&(paid(f,p.id)<BigInt(p.amount)||commissionGroups(f).some(g=>g.completion===s.id&&g.role===role&&g.recovery>0n)))){let r=f.requests.find(r=>r.source===p.id);if(!r){r={source:p.id};f.requests.push(r);}r.status='因调整暂停';p.history??=[];p.history.push({time:stamp,action:'订单差额调整，暂停未付部分',adjustment:id});}}
    s.adjustments.push(a);return a;
  }
  function reconcilePayout(f,id,d,stamp,cancel=false) {
    const p=f.payouts.find(p=>p.id===id),r=f.requests.find(r=>r.source===id);
    if(!p||p.state==='已撤销'||r?.unresolved)fail('发放单不可变更或原支付结果待核对。');
    if(!d.reason?.trim()||!d.proof?.trim())fail('请填写撤回／重核原因及依据凭证。');
    const already=paid(f,id);if(cancel&&hasPayoutPayment(f,id))fail('已有实付不能撤销，请重核原单未付部分。');
    const before={amount:p.amount,entries:structuredClone(p.entries)};
    if(cancel){p.state='已撤销';for(const e of f.entitlements.filter(e=>e.batch===id))e.batch=null;if(r)r.status='已撤销';}
    else {
      const related=new Set(p.entries.map(e=>e.completion));
      const groups=commissionGroups(f).filter(g=>g.role===p.role&&related.has(g.completion));
      if(groups.some(g=>g.recovery>0n))fail('已多付，请先登记真实退回，再重核原单。');
      const entries=f.entitlements.filter(e=>e.role===p.role&&related.has(e.completion)&&(e.batch===id||!e.batch));
      const inBatch=allocations(f,id);
      const updated=entries.map(e=>({...e,amount:(BigInt(e.amount)-entryPaid(f,e)+sum(inBatch.filter(a=>a.entry===e.id).map(a=>a.amount))).toString()}));
      const commissionTotal=sum(updated.map(e=>e.amount)),total=commissionTotal+BigInt(p.baseSalary||'0');if(total<already)fail('重核金额低于原实付，请先核对真实退回。');
      p.entries=structuredClone(updated);p.commissionTotal=commissionTotal.toString();p.amount=total.toString();entries.forEach(e=>e.batch=id);
      const data={source:id,status:total===already?'已结清':'待复核',reason:d.reason,recipient:structuredClone(p.recipient),time:stamp};if(r)Object.assign(r,data);else f.requests.push(data);
    }
    p.history??=[];p.history.push({time:stamp,action:cancel?'撤销未付款发放单，释放来源':'撤回复核并重核原单，保留实付',reason:d.reason,proof:d.proof,before,after:{amount:p.amount,entries:structuredClone(p.entries)}});return p;
  }
  function recoverySources(f,g) {
    const ids=new Set(g.entries.map(e=>e.id));
    return [...f.ledger.filter(l=>BigInt(l.amount)<0n&&(!l.correction||l.correction==='replacement')&&!l.correctedBy&&!l.refundOf).map(l=>({...l,available:sum((l.allocations||[]).filter(a=>ids.has(a.entry)).map(a=>a.amount))+sum(f.ledger.filter(x=>x.refundOf===l.id).flatMap(x=>x.allocations||[]).filter(a=>ids.has(a.entry)).map(a=>a.amount))}))].filter(l=>l.available>0n);
  }
  function recoverCommission(f,groupId,d,stamp,id) {
    const old=f.ledger.find(l=>l.id===id);if(old){if(old.commissionGroup!==groupId)fail('交易号已用于其他提成来源。');return old;}
    const g=commissionGroups(f).find(g=>g.id===groupId),n=positive(d.amount),original=g&&recoverySources(f,g).find(l=>l.id===d.original);
    if(g&&(g.batches.some(p=>f.requests.find(r=>r.source===p.id)?.unresolved)||f.requests.find(r=>r.source===original?.source)?.unresolved))fail('原付款结果待核对，请先确认原交易后再登记退回。');
    if(!original||n>g.recovery||n>original.available)fail('退回金额超过该订单待追回金额或原付款可退余额。');
    if(!d.reason?.trim()||!d.proof?.trim())fail('请填写真实退回原因及到账凭证。');
    if(!d.time||d.time<original.time.replace(' ','T'))fail('实际退回时间不能早于原付款。');
    if(f.accounts.find(a=>a.id===d.account)?.use==='out')fail('请选择可收款的公司 CNY 账户。');
    const ids=new Set(g.entries.map(e=>e.id)),available=original.allocations.filter(a=>ids.has(a.entry)).map(a=>({...a,id:a.entry}));
    const restored=allocate(available,n,f.ledger.filter(x=>x.refundOf===original.id).flatMap(x=>x.allocations||[]).map(a=>({...a,amount:(-BigInt(a.amount)).toString()})));
    const l=post(f,{id,source:original.source,account:d.account,amount:n,time:d.time,booked:stamp,type:'提成真实退回',party:g.person,order:g.order,proof:d.proof,note:d.reason,direction:'payment'});l.refundOf=original.id;l.commissionGroup=groupId;l.allocations=restored.map(a=>({...a,amount:(-BigInt(a.amount)).toString()}));return l;
  }
  function correctAccount(f,id,target,reason,proof,time,stamp,key) {
    const original=f.ledger.find(l=>l.id===id);
    if(!original || original.correctedBy || original.correction || original.refundOf)fail('此流水已更正或不支持账户更正，请核对当前有效来源。');
    if(original.account===target)fail('请选择正确的另一公司账户。');
    if(!reason?.trim() || !proof?.trim())fail('请填写更正原因及核对依据。');
    if(f.ledger.some(l=>l.refundOf===id))fail('原流水已有退款，请先人工核对来源及退款链。');
    const targetAccount=f.accounts.find(a=>a.id===target);if((BigInt(original.amount)>0n&&targetAccount?.use==='out')||(BigInt(original.amount)<0n&&targetAccount?.use==='in'))fail('正确账户的收付款用途不符。');
    const trial=structuredClone(f),common={source:original.source,time,booked:stamp,type:'记账更正',party:original.party,order:original.order,proof,note:'记账更正，无新增银行收付。'+reason,direction:original.direction};
    const reversal=post(trial,{...common,id:key+'-R',account:original.account,amount:-BigInt(original.amount)});
    const corrected=post(trial,{...common,id:key+'-C',account:target,amount:original.amount});
    reversal.correction='reversal';corrected.correction='replacement';
    for(const l of [reversal,corrected])l.correctionOf=id;
    if(original.allocations){reversal.allocations=original.allocations.map(a=>({...a,amount:(-BigInt(a.amount)).toString()}));corrected.allocations=structuredClone(original.allocations);}
    f.ledger.push(reversal,corrected);original.correctedBy=corrected.id;
    return corrected;
  }
  host.FinanceModel={amount,positive,commission,balance,paid,post,complete,pay,allocate,generate,correctAccount,purchaseRows,purchaseTotal,allocations,entryPaid,personKey,moveMonth,payoutEntries,hasPayoutPayment,commissionGroups,adjustCompletion,reconcilePayout,recoverySources,recoverCommission};
})(typeof window==='undefined'?module.exports:window);
