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
    const p=BigInt(profit),b=p>0n?p:0n,b6=b*10000n;
    const s6=M.round(b6*rates[0],10000n),a1_6=M.round(s6*rates[1],10000n),a2_6=M.round(b6*rates[2],10000n);
    const sales=M.round(s6-a1_6,10000n),agent=M.round(a1_6+a2_6,10000n),final=p-sales-agent;
    return {profit:p.toString(),originalSales:s6.toString(),a1:a1_6.toString(),a2:a2_6.toString(),sales:sales.toString(),agent:agent.toString(),final:final.toString()};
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
  const payoutDate=month=>`${moveMonth(month)}-15`;
  const payoutEntries=p=>[...p.entries,...(BigInt(p.baseSalary||'0')>0n?[{id:'BASE-'+p.id,order:'基本工资',amount:p.baseSalary,role:'base'}]:[])];
  const hasPayoutPayment=(f,id)=>f.ledger.some(l=>l.source===id&&l.direction==='payment'&&BigInt(l.amount)<0n&&!l.correction&&!l.refundOf);
  function payoutCashflow(f,id) {
    const logs=f.ledger.filter(l=>l.source===id);
    const payments=logs.filter(l=>!l.correction&&!l.refundOf&&l.direction==='payment'&&BigInt(l.amount)<0n);
    const refunds=logs.filter(l=>!l.correction&&Boolean(l.refundOf)&&l.direction==='payment');
    const corrections=logs.filter(l=>Boolean(l.correction));
    const realPaid=-sum(payments.map(l=>l.amount));
    const realRefunded=sum(refunds.map(l=>l.amount));
    const netPaid=realPaid-realRefunded;
    const realEvents=[
      ...payments.map(l=>{
        const replacement=l.correctedBy?f.ledger.find(x=>x.id===l.correctedBy):null;
        return {
          id:l.id,kind:'payment',label:'实际整单发放',time:l.time,booked:l.booked,
          netDelta:-BigInt(l.amount),proof:l.proof,note:l.note,
          accountTitle:(replacement||l).accountSnapshot?.title||'',
          originalAccountTitle:l.accountSnapshot?.title||'',
          corrected:Boolean(replacement),effectiveLedgerId:replacement?replacement.id:l.id,
          recipient:l.recipient||l.recipientSnapshot||null,ledger:l
        };
      }),
      ...refunds.map(l=>({
        id:l.id,kind:'refund',label:'真实 CNY 退回',time:l.time,booked:l.booked,
        netDelta:-BigInt(l.amount),proof:l.proof,note:l.note,
        accountTitle:l.accountSnapshot?.title||'',refundOf:l.refundOf,ledger:l
      }))
    ].sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
    const correctionChain=corrections.length?logs.filter(l=>Boolean(l.correction)||Boolean(l.correctedBy)):[];
    return {logs,payments,refunds,corrections,realPaid,realRefunded,netPaid,realEvents,correctionChain};
  }
  function payoutState(f,p) {
    if(!p)return null;
    const r=f.requests.find(x=>x.source===p.id);
    const cf=payoutCashflow(f,p.id);
    const isZero=Boolean(p.zeroNoPayout||p.kind==='zero'||BigInt(p.amount||'0')===0n);
    const hasPaid=cf.payments.length>0;
    const unresolved=Boolean(r?.status==='结果待核对'||r?.unresolved);
    const paused=r?.status==='因调整暂停';
    const cancelled=p.state==='已撤销';
    const reviewerSuffix=r?.reviewer?` · ${r.reviewer}${r.reviewerRole?`（${r.reviewerRole}）`:''}`:'';
    let status,reviewLabel;
    if(cancelled){status='已撤销';reviewLabel='已撤销';}
    else if(isZero){status='无需发放';reviewLabel='无需复核（零应发留痕）';}
    else if(unresolved){status='结果待核对';reviewLabel='复核通过 · 原付款结果待核对';}
    else if(paused){status='调整待复核';reviewLabel='因调整暂停（需重核原单）';}
    else if(hasPaid){
      status=cf.realRefunded>0n?'已发放（含退回）':'已发放';
      reviewLabel=`已复核并完成发放${reviewerSuffix}`;
    }else if(r?.status==='待付款'){status='待付款';reviewLabel=`已复核待发放${reviewerSuffix}`;}
    else if(r?.status==='待复核'){status='待复核';reviewLabel='待复核';}
    else if(r?.status==='已驳回'){status='已驳回';reviewLabel=`已驳回${r.reason?' · '+r.reason:''}`;}
    else{status='待申请';reviewLabel='待提交复核';}
    const locked=cancelled||isZero||unresolved||hasPaid;
    const lockReason=cancelled?'发放单已撤销，不可修改。'
      :isZero?'本期应发 CNY 0.00（无需发放），不发起收款资料核对、复核或付款。'
      :unresolved?'原付款结果待核对，已锁定收款资料与原交易，核实前禁止修改、重新申请或重付。'
      :hasPaid?'本单已实际发放，收款资料已按实付快照只读锁定；禁止保存改写、重新申请／复核或重复发放。如需办理退回或更正记账账户，请回原资金流水处理。':'';
    const paymentRecipient=cf.payments[0]?.recipient||cf.payments[0]?.recipientSnapshot||null;
    return {
      status,reviewLabel,isZero,hasPaid,unresolved,paused,cancelled,locked,lockReason,
      realPaid:cf.realPaid,realRefunded:cf.realRefunded,netPaid:cf.netPaid,
      recipientSnapshot:hasPaid?(paymentRecipient||p.recipient):p.recipient,
      cashflow:cf
    };
  }
  function commissionGroups(f) {
    const groups=new Map();
    for(const e of f.entitlements){const id=e.completion+':'+e.role;let g=groups.get(id);if(!g){g={id,completion:e.completion,order:e.order,role:e.role,person:e.person,personId:e.personId,month:e.month,entries:[],amount:0n,paid:0n,originalAmount:0n};groups.set(id,g);}g.entries.push(e);g.amount+=BigInt(e.amount);if(!e.adjustment)g.originalAmount+=BigInt(e.amount);g.paid+=entryPaid(f,e);}
    return [...groups.values()].map(g=>{const ids=new Set(g.entries.map(e=>e.id));g.recovered=-sum(f.ledger.filter(l=>l.refundOf&&!l.correction).flatMap(l=>l.allocations||[]).filter(a=>ids.has(a.entry)&&BigInt(a.amount)<0n).map(a=>a.amount));g.payoutMonth=moveMonth(g.month);g.payoutDate=payoutDate(g.month);g.remaining=g.amount>g.paid?g.amount-g.paid:0n;g.recovery=g.paid>g.amount?g.paid-g.amount:0n;g.batches=f.payouts.filter(p=>p.state!=='已撤销'&&p.entries.some(e=>ids.has(e.id)));const hasPaidBatch=g.batches.some(p=>hasPayoutPayment(f,p.id));g.status=g.recovery>0n?'待追回':g.batches.some(p=>f.requests.find(r=>r.source===p.id)?.status==='因调整暂停')?'调整待复核':g.amount===0n?'无需发放':g.paid>=g.amount?'已发放':g.recovered>0n&&hasPaidBatch?'已发放（含退回）':g.paid>0n?(g.entries.some(e=>e.adjustment)&&g.batches.every(p=>paid(f,p.id)>=BigInt(p.amount))?'待补发':'发放差额待核对'):g.batches.some(p=>paid(f,p.id)<BigInt(p.amount))?'已归集待发放':'未归集';return g;});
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
  function addNaturalDays(stamp,days=10){
    const text=String(stamp||'').trim().replace('T',' ');
    const m=/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2}))?/.exec(text);
    if(!m)fail('无效的完结时间格式。');
    const dt=new Date(Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3])+days));
    const y=String(dt.getUTCFullYear()).padStart(4,'0'),mo=String(dt.getUTCMonth()+1).padStart(2,'0'),day=String(dt.getUTCDate()).padStart(2,'0');
    return `${y}-${mo}-${day} ${m[4]||'00:00'}`;
  }
  function formatCents(value){
    const n=BigInt(value),a=n<0n?-n:n;
    return `CNY ${n<0n?'−':''}${(a/100n).toLocaleString('en-US')}.${String(a%100n).padStart(2,'0')}`;
  }
  function purchaseClosureIssues(store, o) {
    const P = host.PurchasePaymentModel || (typeof require === 'function' ? require('./procurement-model.js').PurchasePaymentModel : null);
    const issues = [];
    for (const p of (o.purchases || [])) {
      if (p.state === '已取消' || p.orderUnlinked) continue;
      if (p.legacy) { issues.push(`${p.number}（历史采购尚未核对闭环）`); continue; }
      if (!P) { issues.push(`${p.number}（采购闭环状态未核对）`); continue; }
      const prog = P.progress(store, P.key(o, p));
      if (!prog.closed) {
        const reasons = [];
        if (p.approval !== 'approved') reasons.push('未审批通过');
        if (p.change) reasons.push('存在待审批变更');
        if (prog.payment !== '已付清') reasons.push('付款' + prog.payment);
        if (prog.receipt !== '验收通过') reasons.push('验收' + prog.receipt);
        if (prog.invoice !== '核对完成') reasons.push('票据' + prog.invoice);
        issues.push(`${p.number}（${reasons.join('、') || '尚未闭环'}）`);
      }
    }
    return issues;
  }
  function complete(store,o,d,stamp) {
    const f=store.finance;
    if(!o)fail('订单不存在。');
    if(o.cancelled)fail('订单已取消，不能完结或入账。');
    if(o.closed?.bookingStatus)return o.closed;
    if(o.closed)fail('订单已完结，不能重复完结。');
    if(M.status(o)!=='待完结')fail('客户有效收款尚未收齐。');
    if(o.revision!==d.revision)fail('收款、成本或订单状态已变化，请重新打开完结表单核对最新值。');
    if(o.receipts.some(r=>r.status==='pending'))fail('存在待审核收款，请先完成收款审核后再完结。');
    const purchaseIssues=purchaseClosureIssues(store,o);
    if(purchaseIssues.length)fail('有效关联采购须付款付清、验收通过、核票完成且无待处理变更或差异：'+purchaseIssues.join('；'));
    const rawSettlement=d.settlementAmount??d.income;
    const settlement=amount(rawSettlement),cost=M.costs(o),reference=M.settlement(o,rawSettlement,d.rate||'');
    if(!reference)fail('参考汇率须为正数，最多 6 位小数。');
    if(!cost.total && !d.zeroReason?.trim())fail('成本为零时，请补充核对说明。');
    const targetAccount=account(f,d.account,d.time);
    if(targetAccount.use==='out')fail('所选账户仅供付款，不能用于完结入账。');
    if(!d.proof?.trim())fail('请添加已成功的结算凭证。');
    const c=commission(settlement-cost.total,o.commissionSnapshot);
    if(BigInt(c.profit)>0n && BigInt(c.final)<0n && !d.negative)fail('正利润比例组合导致公司最终利润为负，请额外核对风险。');
    const note=d.note??d.difference??'',actor=d.actor||'陈会计',role=d.role||'财务';
    const id=o.number,plannedBookAt=addNaturalDays(stamp,10);
    const result={
      id,orderId:o.id,order:o.number,customer:o.customer,
      settlementAmount:settlement.toString(),income:settlement.toString(),received:settlement.toString(),
      costs:structuredClone(o.costs),cost:cost.total.toString(),...c,
      rate:d.rate||'',reference:reference.reference,rateSource:reference.rateSource,
      snapshot:structuredClone(o.commissionSnapshot),account:d.account,time:d.time,
      closedAt:stamp,month:stamp.slice(0,7),plannedBookAt,
      booked:null,bookedAt:null,bookSource:null,bookedBy:null,bookedRole:null,bookedVersion:null,ledgerId:null,
      bookingStatus:'pending',lastBookingFailed:false,bookingError:null,
      version:1,revisions:[],bookingLogs:[],
      proof:d.proof,note,difference:note,zeroReason:d.zeroReason||'',negative:!!d.negative,
      actor,actorRole:role,adjustments:[]
    };
    o.closed={...result,financeComplete:false,amount:result.settlementAmount,profit:c.profit,purchase:cost.purchase.toString(),other:cost.other.toString(),total:cost.total.toString(),completion:id,final:c.final,sales:c.sales,agent:c.agent};
    o.revision++;
    return o.closed;
  }
  let revCostSeq=0;
  function revisePendingBooking(store,o,d,stamp) {
    const f=store.finance;
    if(!o||o.cancelled)fail('订单不存在或已取消，不可修订。');
    if(!o.closed)fail('订单尚未完结，请先确认完结。');
    const s=o.closed;
    if(s.bookingStatus==='booked'||s.financeComplete)fail('订单已完成入账，财务结果已锁定，不可修改。');
    if(d.expectedVersion!=null&&s.version!==d.expectedVersion)fail(`待入账数据已更新至版本 V${s.version}，请重新核对后再修订。`);
    const reason=String(d.reason||'').trim();
    if(!reason)fail('入账前修订必须填写修改原因。');
    const rawSettlement=d.settlementAmount??d.income;
    const settlement=amount(rawSettlement);
    const targetAccount=account(f,d.account,d.time);
    if(targetAccount.use==='out')fail('所选账户仅供付款，不能用于完结入账。');
    if(!d.proof?.trim())fail('请保留或补充有效的结算凭证。');
    const rateInput=String(d.rate??'').trim();
    const purchaseCosts=o.costs.filter(c=>c.source);
    const oldManualCosts=o.costs.filter(c=>!c.source);
    let nextManualCosts=oldManualCosts;
    if(Array.isArray(d.manualCosts)){
      nextManualCosts=d.manualCosts.map((item,idx)=>{
        const name=String(item.name||'').trim();
        if(!name||name==='采购成本')fail(`第 ${idx+1} 项人工成本名称无效；采购成本须回原采购来源处理。`);
        const val=positive(item.amount);
        if(!item.time)fail(`请填写第 ${idx+1} 项人工成本发生日期。`);
        return {id:item.id||`co-rev-${Date.now()}-${++revCostSeq}`,name,amount:val.toString(),source:null,time:item.time,note:String(item.note||'').trim(),actor:item.actor||d.actor||'陈会计',payableConfirmed:item.payableConfirmed??true,recipient:item.recipient};
      });
    }
    const trialOrder={...o,costs:[...purchaseCosts,...nextManualCosts]};
    const cost=M.costs(trialOrder),reference=M.settlement(trialOrder,rawSettlement,rateInput);
    if(!reference)fail('参考汇率须为正数，最多 6 位小数。');
    const zeroReason=String(d.zeroReason??s.zeroReason??'').trim();
    if(!cost.total&&!zeroReason)fail('总成本为零时，请补充核对说明。');
    const c=commission(settlement-cost.total,s.snapshot);
    const negativeChecked=d.negative!=null?!!d.negative:!!s.negative;
    if(BigInt(c.profit)>0n&&BigInt(c.final)<0n&&!negativeChecked)fail('正利润比例组合导致公司最终利润为负，请额外核对风险。');
    const nextNote=String(d.note??'');
    const oldAcc=f.accounts.find(a=>a.id===s.account),newAcc=targetAccount;
    const changes=[];
    if(settlement.toString()!==String(s.settlementAmount))changes.push({label:'服务商人民币结算金额',before:formatCents(s.settlementAmount),after:formatCents(settlement)});
    if(d.account!==s.account)changes.push({label:'公司入账账户',before:oldAcc?.title||s.account,after:newAcc.title});
    if(d.time!==s.time)changes.push({label:'结算到账时间',before:String(s.time||'').replace('T',' '),after:String(d.time).replace('T',' ')});
    if(d.proof!==s.proof)changes.push({label:'结算凭证',before:s.proof||'无',after:d.proof});
    if(nextNote!==String(s.note||''))changes.push({label:'结算说明',before:s.note||'（空）',after:nextNote||'（空）'});
    if(rateInput!==String(s.rate||''))changes.push({label:'手填参考汇率',before:s.rate||'自动推导',after:rateInput||'自动推导'});
    const fmtCostLine=item=>`${item.name} · ${formatCents(item.amount)} · 发生日期 ${item.time||'—'} · 备注：${item.note||'（空）'}`;
    const oldById=new Map(oldManualCosts.map((item,idx)=>[item.id||`__old_${idx}`,item]));
    const matchedOldIds=new Set();
    for(const item of nextManualCosts){
      const oldItem=item.id&&oldById.has(item.id)?oldById.get(item.id):null;
      if(oldItem){
        matchedOldIds.add(oldItem.id);
        const tagName=oldItem.name!==item.name?`${oldItem.name} → ${item.name}`:item.name;
        if(oldItem.name!==item.name)changes.push({label:'人工成本 · 名称',before:oldItem.name,after:item.name});
        if(String(oldItem.amount)!==String(item.amount))changes.push({label:`人工成本（${tagName}）· 金额`,before:formatCents(oldItem.amount),after:formatCents(item.amount)});
        if(String(oldItem.time||'')!==String(item.time||''))changes.push({label:`人工成本（${tagName}）· 发生日期`,before:oldItem.time||'（空）',after:item.time||'（空）'});
        if(String(oldItem.note||'')!==String(item.note||''))changes.push({label:`人工成本（${tagName}）· 备注`,before:oldItem.note||'（空）',after:item.note||'（空）'});
      }else{
        changes.push({label:`新增人工成本（${item.name}）`,before:'无',after:fmtCostLine(item)});
      }
    }
    for(const oldItem of oldManualCosts){
      if(!matchedOldIds.has(oldItem.id)){
        changes.push({label:`移除人工成本（${oldItem.name}）`,before:fmtCostLine(oldItem),after:'已移除'});
      }
    }
    if(!changes.length)fail('财务结算及人工成本未发生变化，无需保存修订。');
    o.costs=[...purchaseCosts,...nextManualCosts];
    const fromVersion=s.version||1,nextVersion=fromVersion+1;
    Object.assign(s,{
      settlementAmount:settlement.toString(),income:settlement.toString(),received:settlement.toString(),amount:settlement.toString(),
      account:d.account,time:d.time,proof:d.proof,note:nextNote,difference:nextNote,zeroReason,rate:rateInput,
      reference:reference.reference,rateSource:reference.rateSource,negative:negativeChecked,
      costs:structuredClone(o.costs),cost:cost.total.toString(),purchase:cost.purchase.toString(),other:cost.other.toString(),total:cost.total.toString(),
      ...c,profit:c.profit,final:c.final,sales:c.sales,agent:c.agent,
      version:nextVersion
    });
    s.revisions??=[];
    s.revisions.push({version:nextVersion,fromVersion,time:stamp,actor:d.actor||'陈会计',role:d.role||'财务',reason,changes});
    o.revision++;
    return s;
  }
  function bookOrder(store,o,options={}) {
    const f=store.finance;
    const {source='manual',actor='陈会计',role='财务',time:stamp='',expectedVersion=null,simulateFailure='',swallowError=false}=options;
    if(!o)fail('订单不存在。');
    if(o.cancelled)fail('订单已取消，不可执行入账。');
    if(!o.closed)fail('订单尚未完结，不能入账。');
    const s=o.closed,ledgerId='IN-'+o.number;
    if(s.bookingStatus==='booked'||s.financeComplete){
      return {closed:s,ledger:f.ledger.find(l=>l.id===ledgerId)||null,alreadyBooked:true};
    }
    if(expectedVersion!=null&&s.version!==expectedVersion){
      fail(`待入账财务数据已更新至版本 V${s.version}，请刷新核对最新预览后再入账。`);
    }
    s.bookingLogs??=[];
    try{
      if(simulateFailure)fail(simulateFailure);
      const targetAccount=account(f,s.account,s.time);
      if(targetAccount.use==='out')fail('所选公司账户仅供付款，不能用于完结入账；请先修订入账账户后重试。');
      if(!s.proof?.trim())fail('缺少有效的结算凭证，请先修订补充凭证后重试。');
      const settlement=BigInt(s.settlementAmount??s.income),cost=M.costs(o);
      if(settlement<0n)fail('服务商人民币结算金额不能为负，请先修订后重试。');
      if(!cost.total&&!s.zeroReason?.trim())fail('总成本为零且缺少核对说明，请先修订补充说明后重试。');
      const c=commission(settlement-cost.total,s.snapshot);
      if(BigInt(c.profit)>0n&&BigInt(c.final)<0n&&!s.negative)fail('正利润比例组合导致公司最终利润为负，请核对风险后重试。');
      const ledger=post(f,{id:ledgerId,source:o.number,account:s.account,amount:settlement,time:s.time,booked:stamp,type:'订单完结入账',party:o.customer||'未填写客户',order:o.number,proof:s.proof,direction:'income',note:s.note||''});
      ledger.actor=actor;ledger.confirmer=actor;ledger.bookSource=source;ledger.bookingVersion=s.version;
      for(const [entRole,value,person] of [['sales',c.sales,o.salesperson],['agent',c.agent,s.snapshot.agent]]){
        if(!person)continue;
        const entId=o.number+'-'+entRole;
        if(!f.entitlements.some(e=>e.id===entId)){
          f.entitlements.push({id:entId,completion:o.number,order:o.number,role:entRole,person,personId:entRole==='sales'?o.salesId:s.snapshot.agentId,month:s.month,bookedAt:stamp,bookSource:source,bookedVersion:s.version,amount:value,a1:c.a1,a2:c.a2,batch:null});
        }
      }
      Object.assign(s,{
        costs:structuredClone(o.costs),cost:cost.total.toString(),purchase:cost.purchase.toString(),other:cost.other.toString(),total:cost.total.toString(),
        ...c,profit:c.profit,final:c.final,sales:c.sales,agent:c.agent,
        bookingStatus:'booked',financeComplete:true,booked:stamp,bookedAt:stamp,bookSource:source,bookedBy:actor,bookedRole:role,bookedVersion:s.version,ledgerId,
        lastBookingFailed:false,bookingError:null
      });
      s.bookingLogs.push({time:stamp,source,actor,role,version:s.version,result:'success',ledgerId,message:source==='auto'?'完结满 10 个自然日自动入账成功':'财务手动确认入账成功'});
      o.revision++;
      return {closed:s,ledger,alreadyBooked:false};
    }catch(e){
      s.lastBookingFailed=true;s.bookingError=e.message;
      s.bookingLogs.push({time:stamp,source,actor,role,version:s.version,result:'failed',message:e.message});
      if(swallowError)return {closed:s,ledger:null,alreadyBooked:false,failed:true,error:e.message};
      throw e;
    }
  }
  function runAutoBooking(store,nowStamp,{orderId=null,simulateFailure=''}={}) {
    const due=store.orders.filter(o=>o.closed&&o.closed.bookingStatus==='pending'&&!o.cancelled&&(!orderId||o.id===orderId)&&nowStamp>=o.closed.plannedBookAt);
    const results={processed:due.length,succeeded:[],failed:[]};
    for(const o of due){
      const res=bookOrder(store,o,{source:'auto',actor:'系统自动入账任务',role:'系统任务',time:nowStamp,simulateFailure,swallowError:true});
      if(res.failed)results.failed.push({orderId:o.id,number:o.number,error:res.error});
      else results.succeeded.push({orderId:o.id,number:o.number,ledgerId:res.ledger?.id,version:o.closed.bookedVersion});
    }
    return results;
  }
  function pay(f,source,d,stamp,id) {
    const existing=f.ledger.find(l=>l.id===id);if(existing){if(existing.source!==source.id)fail('交易号已用于其他来源。');return existing;}
    if(f.accounts.find(a=>a.id===d.account)?.use==='in')fail('所选账户仅供收款，不能用于付款。');
    const n=positive(d.amount),remaining=BigInt(source.amount)-paid(f,source.id);
    const batch=source.batch||f.payouts.find(p=>p.id===source.id);
    if(batch&&(BigInt(batch.amount)===0n||batch.zeroNoPayout))fail('本期应发为 CNY 0.00（无需发放），不执行付款。');
    if(batch&&(n!==BigInt(batch.amount)||hasPayoutPayment(f,batch.id)))fail('工资和代理佣金须整单全额发放，不能拆分或再次发放原单；差额另行处理。');
    const plannedDate=batch?(batch.payoutDate||payoutDate(batch.month)):null;
    if(batch&&(!d.time||d.time.slice(0,10)<plannedDate))fail(`实际发放日期不能早于计划发放日（${plannedDate}），归完结月份、次月 15 日整单全额发放。`);
    if(n>remaining)fail('本次付款超过来源未付余额，请重新核对。');
    const request=f.requests.find(r=>r.source===source.id);
    if(!request || request.status!=='待付款')fail('付款申请尚未复核，或结果待核对／因调整暂停。');
    if(!source.recipient?.number?.trim() || !source.recipient?.holder?.trim() || !source.recipient?.bank?.trim())fail('请先核对收款户名、银行及账号。');
    if(source.batch?.state==='已撤销')fail('发放单已撤销。');
    if(request.unresolved&&(id!==request.unresolved.transaction||n!==amount(request.unresolved.amount)||d.account!==request.unresolved.account||d.time!==request.unresolved.time))fail('补记必须保留原交易号、金额、账户和时间。');
    const l=post(f,{id,source:source.id,account:d.account,amount:-n,time:d.time,booked:stamp,type:source.type,party:source.party,order:source.order,proof:d.proof,note:d.note,direction:'payment'});
    if(source.recipient)l.recipientSnapshot=structuredClone(source.recipient);
    if(batch&&request)request.status='已发放';
    return l;
  }
  const purchaseRows=o=>o.rows.map((r,i)=>({name:r.name,spec:r.spec||'',qty:r.qty,unit:r.unit||'',sku:r.source==='sku'?(r.sku||null):null,scale:r.source==='sku'&&r.scale!=null?Number(r.scale):2,price:'',note:r.note||'',origin:`${o.number} · 第 ${i+1} 项`,orderLine:i}));
  function purchaseTotal(rows) {
    if(!rows?.length)fail('请至少保留一条采购明细。');
    return sum(rows.map((r,i)=>{
      if(!r.name?.trim())fail(`第 ${i+1} 项须填写采购项名称。`);
      const rowScale=r.sku!=null&&r.scale!=null?Number(r.scale):2;
      const value=M.line({...r,scale:rowScale});if(value==null)fail(`第 ${i+1} 项数量须大于 0，${rowScale===0?'仅支持整数':`最多 ${rowScale} 位小数`}；采购单价须非负，最多 6 位小数。`);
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
    const genSource=options.generationSource||'auto';
    const genBy=options.generatedBy||(role==='sales'?(genSource==='manual'?'财务手动补生成':'月度工资自动任务'):'财务月度结算');
    const genRole=options.generatedRole||(role==='sales'?(genSource==='manual'?'财务':'系统任务'):'财务');
    const batch={
      id,role,person:worker.person,personId:worker.personId,month,payoutMonth:moveMonth(month),payoutDate:payoutDate(month),
      kind:supplement?'supplement':'monthly',
      baseSalary:baseSalary.toString(),
      ...(role==='sales'?{baseSalarySnapshot:{amount:baseSalary.toString(),raw:String(options.baseSalary??'').trim(),profileVersion:options.profileVersion||1,salesId:worker.personId,capturedAt:stamp}}:{}),
      commissionTotal:commissionTotal.toString(),amount:total.toString(),entries:structuredClone(entries),recipient:null,time:stamp,
      generationSource:genSource,generatedBy:genBy,generatedRole:genRole,generationRunId:options.generationRunId||null,
      history:[{time:stamp,actor:genBy,role:genRole,source:genSource,eventType:'generate',action:`归属 ${month} 完结订单，计划 ${payoutDate(month)} 整单全额发放`,reason:role==='sales'?`来源：${genSource==='manual'?'任务失败后手动补生成':'月度自动任务生成'}；基本工资快照 ${formatCents(baseSalary)}＋订单销售提成 ${formatCents(commissionTotal)}`:'代理佣金独立月结'}]
    };
    originals.forEach(e=>e.batch=id);f.payouts.push(batch);return batch;
  }
  function unbookedOrdersForMonth(store,completionMonth) {
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(completionMonth))fail('请选择有效月份。');
    return (store.orders||[]).filter(o=>!o.cancelled&&o.closed&&o.closed.month===completionMonth&&(o.closed.bookingStatus==='pending'||!o.closed.financeComplete)).map(o=>({
      orderId:o.id,number:o.number,customer:o.customer||'',salesId:o.salesId,salesperson:o.salesperson,
      closedAt:o.closed.closedAt||'',plannedBookAt:o.closed.plannedBookAt||'',
      failed:Boolean(o.closed.lastBookingFailed),error:o.closed.bookingError||''
    }));
  }
  function planMonthlyPayroll(store,payoutMonth,teamProfiles=[]) {
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(payoutMonth))fail('请选择有效的发放月份（YYYY-MM）。');
    const f=store.finance;
    const completionMonth=moveMonth(payoutMonth,-1),plannedDate=`${payoutMonth}-15`;
    const unbookedOrders=unbookedOrdersForMonth(store,completionMonth);
    const profileMap=new Map((teamProfiles||[]).map(p=>[p.id,p]));
    const monthGroups=commissionGroups(f).filter(g=>g.role==='sales'&&g.month===completionMonth);
    const existingBatches=f.payouts.filter(p=>p.state!=='已撤销'&&p.role==='sales'&&p.month===completionMonth&&p.kind!=='supplement');
    const candidateIds=new Set();
    for(const p of (teamProfiles||[]))if(p.status==='ENABLED')candidateIds.add(p.id);
    for(const g of monthGroups)if(g.personId)candidateIds.add(g.personId);
    for(const b of existingBatches)if(personKey(b))candidateIds.add(personKey(b));
    const existing=[],ready=[],zeroReady=[],blocked=[],zeroSkipped=[];
    for(const salesId of candidateIds){
      const profile=profileMap.get(salesId)||null;
      const myGroups=monthGroups.filter(g=>personKey(g)===salesId);
      const batch=existingBatches.find(p=>personKey(p)===salesId);
      const name=profile?.name||batch?.person||myGroups[0]?.person||salesId;
      if(batch){
        const st=payoutState(f,batch);
        existing.push({salesId,name,payoutId:batch.id,baseSalary:batch.baseSalary||'0',commissionTotal:batch.commissionTotal||'0',amount:batch.amount,paid:st.netPaid.toString(),status:st.status,zeroNoPayout:st.isZero,generationSource:batch.generationSource||'auto'});
        continue;
      }
      if(myGroups.some(g=>g.recovery>0n||['调整待复核','发放差额待核对'].includes(g.status))){
        blocked.push({salesId,name,code:'pending_adjustment',reason:'存在待追回或发放差额待核对记录，请先处理原单。',missingBaseSalary:false});
        continue;
      }
      // 保留该完结月全部已入账订单（含零／亏损订单提成 0），确保工资详情可回查完整订单来源
      const originals=myGroups.filter(g=>(g.remaining>0n||g.amount===0n)&&!g.batches.some(p=>paid(f,p.id)<BigInt(p.amount))).flatMap(g=>g.entries.filter(e=>!e.batch));
      const entries=originals.map(e=>({...e,amount:(BigInt(e.amount)-entryPaid(f,e)).toString()}));
      const commissionTotal=sum(entries.map(e=>e.amount));
      const orders=[...new Set(entries.map(e=>e.order))];
      if(!profile){
        blocked.push({salesId,name,code:'missing_profile',reason:'团队销售档案缺失，无法读取已保存的基本工资，请先维护档案配置。',missingBaseSalary:true,commissionTotal:commissionTotal.toString(),orderCount:entries.length,orders});
        continue;
      }
      const baseText=String(profile.baseSalary??'').trim();
      if(!baseText){
        blocked.push({salesId,name,code:'missing_base_salary',reason:'基本工资未配置（不能自动补零），请先前往「团队管理 → 销售档案」补齐基本工资配置。',missingBaseSalary:true,commissionTotal:commissionTotal.toString(),orderCount:entries.length,orders});
        continue;
      }
      const baseCents=M.decimal(baseText);
      if(baseCents==null||baseCents<0n){
        blocked.push({salesId,name,code:'invalid_base_salary',reason:'已保存的基本工资金额无效，请先在销售档案修正为非负且最多两位小数的 CNY 金额。',missingBaseSalary:true,commissionTotal:commissionTotal.toString(),orderCount:entries.length,orders});
        continue;
      }
      const total=baseCents+commissionTotal;
      // 上月订单尚未全部入账时，即使当前基本工资为 0 也不得提前固化为 0 元记录
      if(unbookedOrders.length){
        blocked.push({salesId,name,code:'unbooked_orders',reason:`上月（${completionMonth}）仍有 ${unbookedOrders.length} 笔已完结订单未完成入账，需全部入账后再生成工资，不得将未计提金额当作 0 或提前固化。`,missingBaseSalary:false,baseSalary:baseCents.toString(),commissionTotal:commissionTotal.toString(),amount:total.toString(),orderCount:entries.length,orders});
        continue;
      }
      if(total===0n){
        const zItem={salesId,name,status:profile.status,profileVersion:profile.version||1,baseSalary:baseCents.toString(),baseSalaryRaw:baseText,commissionTotal:commissionTotal.toString(),amount:'0',entries,originals,orderCount:entries.length,orders,zeroNoPayout:true,reason:'已配置基本工资 CNY 0.00 且上月无正销售提成，本期应发 CNY 0.00（无需发放，原型建议留存已处理月份快照）。'};
        zeroReady.push(zItem);
        zeroSkipped.push(zItem);
        continue;
      }
      ready.push({salesId,name,status:profile.status,profileVersion:profile.version||1,baseSalary:baseCents.toString(),baseSalaryRaw:baseText,commissionTotal:commissionTotal.toString(),amount:total.toString(),entries,originals,orderCount:entries.length,orders,zeroNoPayout:false});
    }
    return {payoutMonth,completionMonth,payoutDate:plannedDate,unbookedOrders,existing,ready,zeroReady,blocked,zeroSkipped,hasMissing:ready.length>0||zeroReady.length>0||blocked.length>0||unbookedOrders.length>0};
  }
  function runMonthlyPayroll(store,payoutMonth,teamProfiles=[],options={}) {
    const f=store.finance;
    f.payrollRuns??=[];f.payrollFailures??={};
    const source=options.source==='manual'?'manual':'auto';
    const actor=options.actor||(source==='manual'?'陈会计':'月度工资自动任务');
    const role=options.role||(source==='manual'?'财务':'系统任务');
    const stamp=options.time||`${payoutMonth}-12 09:00`;
    const simulateMode=options.simulateMode||'';
    const plan=planMonthlyPayroll(store,payoutMonth,teamProfiles);
    const runId=`PRUN-${payoutMonth.replace('-','')}-${String(f.payrollRuns.length+1).padStart(3,'0')}`;
    const run={id:runId,payoutMonth,completionMonth:plan.completionMonth,payoutDate:plan.payoutDate,source,actor,role,time:stamp,generated:[],zeroRecorded:[],existing:structuredClone(plan.existing),failed:[],zeroSkipped:[],unbookedOrders:structuredClone(plan.unbookedOrders),status:'success',error:''};
    if(simulateMode==='task-failure'){
      run.status='failed';
      run.error=options.simulateError||`模拟 ${payoutMonth} 月度工资自动生成任务执行失败（批次服务超时中断），本次未生成新工资单，无半份工资残留。`;
      run.failed=[
        ...plan.ready.map(item=>({salesId:item.salesId,name:item.name,code:'task_failure',reason:'月度工资任务整体执行失败，待手动补生成。',missingBaseSalary:false,baseSalary:item.baseSalary,commissionTotal:item.commissionTotal,amount:item.amount})),
        ...plan.zeroReady.map(item=>({salesId:item.salesId,name:item.name,code:'task_failure',reason:'月度工资任务整体执行失败，待补生成零应发月份留痕记录。',missingBaseSalary:false,baseSalary:item.baseSalary,commissionTotal:item.commissionTotal,amount:'0'})),
        ...plan.blocked.map(item=>({salesId:item.salesId,name:item.name,code:item.code,reason:item.reason,missingBaseSalary:item.missingBaseSalary}))
      ];
      if(plan.ready.length||plan.zeroReady.length||plan.blocked.length||plan.unbookedOrders.length){
        f.payrollFailures[payoutMonth]={payoutMonth,completionMonth:plan.completionMonth,payoutDate:plan.payoutDate,lastRunId:runId,status:'failed',error:run.error,generated:[],failed:structuredClone(run.failed),unbookedOrders:structuredClone(plan.unbookedOrders),updatedAt:stamp,source,actor};
      }
      f.payrollRuns.unshift(run);
      return run;
    }
    if(plan.unbookedOrders.length){
      run.status='blocked';
      run.error=`上月（${plan.completionMonth}）仍有 ${plan.unbookedOrders.length} 笔已完结订单未完成入账，为避免遗漏提成或将未计提金额当作 0，暂不能生成 ${payoutMonth} 工资。`;
      run.failed=plan.blocked.map(item=>({salesId:item.salesId,name:item.name,code:item.code,reason:item.reason,missingBaseSalary:item.missingBaseSalary}));
      f.payrollFailures[payoutMonth]={payoutMonth,completionMonth:plan.completionMonth,payoutDate:plan.payoutDate,lastRunId:runId,status:'blocked',error:run.error,generated:[],failed:structuredClone(run.failed),unbookedOrders:structuredClone(plan.unbookedOrders),updatedAt:stamp,source,actor};
      f.payrollRuns.unshift(run);
      return run;
    }
    const partialCutoff=simulateMode==='partial-failure'?(plan.ready.length>1?Math.max(1,Math.floor(plan.ready.length/2)):0):plan.ready.length;
    const commitBatch=(item,isZero)=>{
      const already=f.payouts.find(p=>p.state!=='已撤销'&&p.role==='sales'&&p.month===plan.completionMonth&&p.kind!=='supplement'&&personKey(p)===item.salesId);
      if(already){
        if(!run.existing.some(x=>x.salesId===item.salesId)){
          const st=payoutState(f,already);
          run.existing.push({salesId:item.salesId,name:item.name,payoutId:already.id,baseSalary:already.baseSalary||'0',commissionTotal:already.commissionTotal||'0',amount:already.amount,paid:st.netPaid.toString(),status:st.status,zeroNoPayout:st.isZero,generationSource:already.generationSource||'auto'});
        }
        return;
      }
      if(item.originals.some(e=>e.batch)){
        run.failed.push({salesId:item.salesId,name:item.name,code:'entry_already_batched',reason:'部分订单提成已被其他工资单归集，本次未重复归集，请核对来源。',missingBaseSalary:false});
        return;
      }
      const prefix=isZero?'SAL0':'SAL';
      const id=prefix+'-'+stamp.slice(0,10).replaceAll('-','')+'-'+String(f.payouts.length+1).padStart(3,'0');
      const zeroOrderNote=item.entries.length?`（含 ${item.entries.length} 笔已入账订单，其中零提成订单已关联留痕）`:'（本期无归属完结订单）';
      const batch={
        id,role:'sales',person:item.name,personId:item.salesId,month:plan.completionMonth,payoutMonth:plan.payoutMonth,payoutDate:plan.payoutDate,
        kind:isZero?'zero':'monthly',zeroNoPayout:isZero,baseSalary:item.baseSalary,
        baseSalarySnapshot:{amount:item.baseSalary,raw:item.baseSalaryRaw,profileVersion:item.profileVersion,salesId:item.salesId,capturedAt:stamp},
        commissionTotal:item.commissionTotal,amount:item.amount,entries:structuredClone(item.entries),recipient:null,time:stamp,
        generationSource:source,generatedBy:actor,generatedRole:role,generationRunId:runId,
        ...(isZero?{proposalNote:'原型建议（待确认）：当月应发 CNY 0.00，留存无需发放记录并冻结当期配置快照，后续改档或重跑旧月不覆盖；不发起复核／付款，不产生流水。'}:{}),
        history:[{
          time:stamp,actor,role,source,eventType:isZero?'zero-generate':'generate',
          action:isZero
            ?(source==='manual'?'财务手动补生成零应发月份留痕（无需发放）':'月度自动任务生成零应发月份留痕（无需发放）')
            :(source==='manual'?'财务手动补生成销售工资单':'月度自动任务生成销售工资单'),
          reason:`读取团队档案 ${item.salesId} V${item.profileVersion} 基本工资快照 ${formatCents(item.baseSalary)}＋${plan.completionMonth} 完结订单销售提成 ${formatCents(item.commissionTotal)}${zeroOrderNote}；${isZero?'整单应发 CNY 0.00，无需发放，不发起复核或付款':'计划 '+plan.payoutDate+' 整单全额发放'}`
        }]
      };
      f.payouts.push(batch);
      item.originals.forEach(e=>{e.batch=id;});
      const rec={salesId:item.salesId,name:item.name,payoutId:id,baseSalary:item.baseSalary,commissionTotal:item.commissionTotal,amount:item.amount,orderCount:item.entries.length,zeroNoPayout:isZero};
      if(isZero){run.zeroRecorded.push(rec);run.zeroSkipped.push(rec);}
      else run.generated.push(rec);
    };
    plan.ready.forEach((item,index)=>{
      if(simulateMode==='partial-failure'&&index>=partialCutoff){
        run.failed.push({salesId:item.salesId,name:item.name,code:'execution_error',reason:'模拟单人写入异常（事务已回滚，未生成半份工资单），请使用「手动生成工资」补齐。',missingBaseSalary:false,baseSalary:item.baseSalary,commissionTotal:item.commissionTotal,amount:item.amount});
        return;
      }
      commitBatch(item,false);
    });
    if(simulateMode!=='partial-failure'){
      plan.zeroReady.forEach(item=>commitBatch(item,true));
    }else if(plan.zeroReady.length){
      plan.zeroReady.forEach(item=>{
        run.failed.push({salesId:item.salesId,name:item.name,code:'execution_error',reason:'部分执行异常中断，待手动补生成零应发月份留痕记录。',missingBaseSalary:false,baseSalary:item.baseSalary,commissionTotal:item.commissionTotal,amount:'0'});
      });
    }
    for(const item of plan.blocked){
      run.failed.push({salesId:item.salesId,name:item.name,code:item.code,reason:item.reason,missingBaseSalary:item.missingBaseSalary});
    }
    const createdTotal=run.generated.length+run.zeroRecorded.length;
    if(run.failed.length&&createdTotal){
      run.status='partial';
      run.error=`部分成功：本次生成 ${run.generated.length} 份应付工资单${run.zeroRecorded.length?`、${run.zeroRecorded.length} 份零应发留痕`:''}，另有 ${run.failed.length} 位销售员未能生成，请核对原因后补齐。`;
    }else if(run.failed.length){
      run.status='failed';
      run.error=`本次未能生成 ${run.failed.length} 位销售员的工资记录，请按以下原因核对处理。`;
    }else if(!createdTotal&&run.existing.length){
      run.status='noop';
    }else{
      run.status='success';
    }
    const afterPlan=planMonthlyPayroll(store,payoutMonth,teamProfiles);
    if(run.failed.length||afterPlan.ready.length||afterPlan.zeroReady.length||afterPlan.blocked.length||afterPlan.unbookedOrders.length){
      f.payrollFailures[payoutMonth]={payoutMonth,completionMonth:plan.completionMonth,payoutDate:plan.payoutDate,lastRunId:runId,status:run.status,error:run.error||'存在缺失工资单待手动补生成。',generated:structuredClone(run.generated),zeroRecorded:structuredClone(run.zeroRecorded),failed:structuredClone(run.failed),unbookedOrders:structuredClone(afterPlan.unbookedOrders),updatedAt:stamp,source,actor};
    }else{
      delete f.payrollFailures[payoutMonth];
    }
    f.payrollRuns.unshift(run);
    return run;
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
    for(const [role,delta]of [['sales',a.sales],['agent',a.agent]])if(BigInt(delta)!==0n){const base=f.entitlements.find(e=>e.completion===s.id&&e.role===role);if(!base)fail('缺少原计提身份，请核对订单完结记录。');f.entitlements.push({...base,id:id+'-'+role,amount:delta,a1:(BigInt(c.a1)-BigInt(last.a1)).toString(),a2:(BigInt(c.a2)-BigInt(last.a2)).toString(),batch:null,adjustment:id});for(const p of f.payouts.filter(p=>p.state!=='已撤销'&&p.role===role&&p.entries.some(e=>e.completion===s.id)&&(paid(f,p.id)<BigInt(p.amount)||commissionGroups(f).some(g=>g.completion===s.id&&g.role===role&&g.recovery>0n)))){let r=f.requests.find(r=>r.source===p.id);if(!r){r={source:p.id};f.requests.push(r);}r.status='因调整暂停';p.history??=[];p.history.push({time:stamp,eventType:'adjust-pause',action:'订单差额调整，暂停未付部分',adjustment:id});}}
    s.adjustments.push(a);return a;
  }
  function reconcilePayout(f,id,d,stamp,cancel=false) {
    if(cancel)fail('已生成工资及佣金单继续原单核对及支付，不提供普通撤销、释放来源或重新归集建单操作。');
    const p=f.payouts.find(p=>p.id===id),r=f.requests.find(r=>r.source===id);
    if(!p||p.state==='已撤销'||r?.unresolved)fail('发放单不可变更或原支付结果待核对。');
    if(!d.reason?.trim()||!d.proof?.trim())fail('请填写撤回复核／重核原因及依据凭证。');
    const already=paid(f,id);
    const before={amount:p.amount,entries:structuredClone(p.entries)};
    const related=new Set(p.entries.map(e=>e.completion));
    const groups=commissionGroups(f).filter(g=>g.role===p.role&&related.has(g.completion));
    if(groups.some(g=>g.recovery>0n))fail('已多付，请先登记真实退回，再重核原单。');
    const entries=f.entitlements.filter(e=>e.role===p.role&&related.has(e.completion)&&(e.batch===id||!e.batch));
    const inBatch=allocations(f,id);
    const updated=entries.map(e=>({...e,amount:(BigInt(e.amount)-entryPaid(f,e)+sum(inBatch.filter(a=>a.entry===e.id).map(a=>a.amount))).toString()}));
    const commissionTotal=sum(updated.map(e=>e.amount)),total=commissionTotal+BigInt(p.baseSalary||'0');if(total<already)fail('重核金额低于原实付，请先核对真实退回。');
    p.entries=structuredClone(updated);p.commissionTotal=commissionTotal.toString();p.amount=total.toString();entries.forEach(e=>e.batch=id);
    const data={source:id,status:total===already?'已结清':'待复核',reason:d.reason,recipient:structuredClone(p.recipient),time:stamp};if(r)Object.assign(r,data);else f.requests.push(data);
    p.history??=[];p.history.push({time:stamp,eventType:'reconcile',action:'撤回复核并重核原单，保留实付',reason:d.reason,proof:d.proof,before,after:{amount:p.amount,entries:structuredClone(p.entries)}});return p;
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
  function correctAccount(f,id,target,reason,proof,time,stamp,key,actor='陈会计',role='') {
    const original=f.ledger.find(l=>l.id===id);
    if(!original || original.correctedBy || original.correction || original.refundOf)fail('此流水已更正或不支持账户更正，请核对当前有效来源。');
    if(original.account===target)fail('请选择正确的另一公司账户。');
    if(!reason?.trim() || !proof?.trim())fail('请填写更正原因及核对依据。');
    if(f.ledger.some(l=>l.refundOf===id))fail('原流水已有退款，请先人工核对来源及退款链。');
    const targetAccount=f.accounts.find(a=>a.id===target);if((BigInt(original.amount)>0n&&targetAccount?.use==='out')||(BigInt(original.amount)<0n&&targetAccount?.use==='in'))fail('正确账户的收付款用途不符。');
    const trial=structuredClone(f),common={source:original.source,time,booked:stamp,type:'记账更正',party:original.party,order:original.order,proof,note:'记账更正，无新增银行收付。'+reason,direction:original.direction};
    const reversal=post(trial,{...common,id:key+'-R',account:original.account,amount:-BigInt(original.amount)});
    const corrected=post(trial,{...common,id:key+'-C',account:target,amount:original.amount});
    reversal.correction='reversal';corrected.correction='replacement';for(const l of [reversal,corrected]){l.actor=actor;l.confirmer=actor;l.role=role;}
    for(const l of [reversal,corrected])l.correctionOf=id;
    if(original.allocations){reversal.allocations=original.allocations.map(a=>({...a,amount:(-BigInt(a.amount)).toString()}));corrected.allocations=structuredClone(original.allocations);}
    f.ledger.push(reversal,corrected);original.correctedBy=corrected.id;
    return corrected;
  }
  function ledgerRefundState(f,id) {
    const entry=f.ledger.find(l=>l.id===id);
    if(!entry)return null;
    const isRefund=Boolean(entry.refundOf);
    const isReversal=entry.correction==='reversal';
    const isReplacement=entry.correction==='replacement';
    const isSuperseded=Boolean(entry.correctedBy);
    const origin=isRefund
      ?(f.ledger.find(x=>x.id===entry.refundOf)||null)
      :(isReversal||isReplacement)
        ?(f.ledger.find(x=>x.id===entry.correctionOf)||null)
        :entry;
    const effective=isRefund
      ?(origin?.correctedBy?(f.ledger.find(x=>x.id===origin.correctedBy)||origin):origin)
      :isSuperseded
        ?(f.ledger.find(x=>x.id===entry.correctedBy)||null)
        :isReversal
          ?(origin?.correctedBy?(f.ledger.find(x=>x.id===origin.correctedBy)||null):null)
          :entry;
    const effectiveIds=new Set([effective?.id,effective?.correctionOf].filter(Boolean));
    const refunds=effective
      ?f.ledger.filter(x=>!x.correction&&Boolean(x.refundOf)&&effectiveIds.has(x.refundOf))
      :[];
    const absVal=v=>{const n=BigInt(v||'0');return n<0n?-n:n;};
    const originalAmount=effective?absVal(effective.amount):absVal(entry.amount);
    const refundedAmount=sum(refunds.map(x=>absVal(x.amount)));
    const remainingAmount=originalAmount>refundedAmount?originalAmount-refundedAmount:0n;
    const exhausted=originalAmount>0n&&remainingAmount===0n;
    let canRefund=false,blockReason='';
    if(isRefund)blockReason='此记录本身为真实 CNY 退款／退回流水，不可再次作为原收付款办理退款。';
    else if(isReversal)blockReason='记账反向更正无新增银行收付，不可作为退款来源；请查看当前有效更正记录。';
    else if(isSuperseded)blockReason=`原流水已更正记账账户，请前往当前有效记录 ${effective?.id||''} 核对或办理真实退款／退回。`;
    else if(originalAmount<=0n)blockReason='原实际收付金额为 CNY 0.00，无可退金额。';
    else if(exhausted)blockReason='原实际收付已全额退回，剩余可退金额为 CNY 0.00，不可再登记退款／退回。';
    else canRefund=true;
    const canCorrect=!entry.correction&&!entry.correctedBy&&!isRefund&&refunds.length===0&&originalAmount>0n;
    const directionLabel=BigInt(effective?effective.amount:entry.amount)>=0n?'实际收款（收入）':'实际付款（支出）';
    return {
      entry,origin,effective,refunds,
      isRefund,isReversal,isReplacement,isSuperseded,
      originalAmount,refundedAmount,remainingAmount,exhausted,
      canRefund,canCorrect,blockReason,directionLabel
    };
  }
  function refundLedger(f,id,d,stamp,txId,actor='陈会计',role='') {
    const existing=f.ledger.find(x=>x.id===txId);
    if(existing){if(existing.refundOf!==id)fail('交易号已用于其他退款来源。');return existing;}
    const rs=ledgerRefundState(f,id);
    if(!rs)fail('原资金流水不存在。');
    if(!rs.canRefund)fail(rs.blockReason);
    const l=rs.entry,n=positive(d.amount);
    if(n>rs.remainingAmount)fail(`本次退回金额 ${formatCents(n)} 超过剩余可退上限 ${formatCents(rs.remainingAmount)}（原实际收付 ${formatCents(rs.originalAmount)}，累计已退 ${formatCents(rs.refundedAmount)}）；输入已保留，请修改后重试。`);
    if(!String(d.note||'').trim())fail('请填写真实退款原因。');
    const prevAlloc=rs.refunds.flatMap(x=>(x.allocations||[]).map(a=>({...a,amount:(-BigInt(a.amount)).toString()})));
    const restored=l.allocations?allocate(l.allocations.map(a=>({...a,id:a.entry})),n,prevAlloc).map(a=>({...a,amount:(-BigInt(a.amount)).toString()})):null;
    const r=post(f,{id:txId,source:l.source,account:l.account,amount:BigInt(l.amount)>0n?-n:n,time:d.time,booked:stamp,type:'真实 CNY 退款',party:l.party,order:l.order,proof:d.proof,note:String(d.note).trim(),direction:l.direction==='payment'?'payment':'income'});
    r.refundOf=l.id;r.actor=actor;r.confirmer=actor;r.role=role;
    if(restored)r.allocations=restored;
    if(l.offsets)r.offsets=l.offsets.map(x=>({...x,amount:(-n).toString()}));
    return r;
  }
  const supplierRecipientOf = s => s ? { holder:String(s.holder||''), bank:String(s.bank||''), number:String(s.number||'') } : null;
  const supplierRecipientChanged = (s, next) => {
    const before=supplierRecipientOf(s); if(!before||!next)return false;
    return ['holder','bank','number'].some(key => before[key] !== String(next[key] ?? before[key]).trim());
  };
  const purchaseForPayment = (store,id) => {
    for(const o of store.orders||[])for(const p of o.purchases||[])if(`${o.id}:${p.number}`===id)return p;
    return (store.purchases||[]).find(p=>p.number===id)||null;
  };
  // 已生成、有效且尚未发生实付的供应商付款单；已付、部分付、结果待核对及已作废不参与同步。
  function pendingSupplierPayments(store,supplierId){
    const f=store.finance;
    return (f.paymentOrders||[]).filter(po=>{
      if(po.kind!=='supplier'||po.state==='已作废'||po.unknown)return false;
      if(paid(f,po.id)>0n)return false;
      const purchase=purchaseForPayment(store,po.purchase);
      return Boolean(purchase && purchase.supplier===supplierId);
    });
  }
  // 保存供应商收款资料变更选择；sync=true 时按确认时最新状态重新筛选后同步快照。
  function recordSupplierRecipientChange(store,supplierId,next,{sync=false,actor='',role='',time='',expectedIds=[]}={}){
    const supplier=(store.finance.suppliers||[]).find(s=>s.id===supplierId);
    if(!supplier)throw Error('供应商不存在。');
    const before=supplierRecipientOf(supplier);
    const after={holder:String(next.holder??supplier.holder).trim(),bank:String(next.bank??supplier.bank).trim(),number:String(next.number??supplier.number).trim()};
    const updated=[];
    if(sync){
      for(const payment of pendingSupplierPayments(store,supplierId)){
        const old=structuredClone(payment.recipient);
        payment.recipient=structuredClone(after);
        payment.history??=[];
        payment.history.push({time,actor,role,action:'供应商收款资料变更，同步更新未付款单收款快照',before:old,after:structuredClone(after)});
        updated.push(payment.id);
      }
    }
    const declared=[...new Set((expectedIds&&expectedIds.length?expectedIds:updated).map(String))];
    const skipped=sync?declared.filter(id=>!updated.includes(id)):[];
    supplier.recipientLogs??=[];
    supplier.recipientLogs.push({time,actor,role,choice:sync?'同步修改未付款单':'仅修改供应商档案',before,after,declared,updated,skipped});
    return {before,after,declared,updated,skipped};
  }
  host.FinanceModel={amount,positive,commission,balance,paid,post,addNaturalDays,purchaseClosureIssues,complete,revisePendingBooking,bookOrder,runAutoBooking,pay,allocate,generate,unbookedOrdersForMonth,planMonthlyPayroll,runMonthlyPayroll,correctAccount,ledgerRefundState,refundLedger,purchaseRows,purchaseTotal,allocations,entryPaid,personKey,moveMonth,payoutDate,payoutEntries,hasPayoutPayment,payoutCashflow,payoutState,commissionGroups,adjustCompletion,reconcilePayout,recoverySources,recoverCommission,supplierRecipientOf,supplierRecipientChanged,pendingSupplierPayments,purchaseForPayment,recordSupplierRecipientChange};
})(typeof window==='undefined'?module.exports:window);
