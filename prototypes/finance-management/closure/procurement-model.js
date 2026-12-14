(function(host){
  'use strict';
  const F=host.FinanceModel||require('./model.js').FinanceModel;
  const M=host.OrderModel||require('../../sales-management/order/model.js').OrderModel;
  const fail=message=>{throw Error(message);};
  const key=(o,p)=>`${o.id}:${p.number}`;
  // 独立采购不依附销售订单：存于 store.purchases，o 为 null，id 即采购单号。
  const standalone=store=>store.purchases??(store.purchases=[]);
  const purchases=store=>[
    ...store.orders.flatMap(o=>o.purchases.map(p=>({o,p,id:key(o,p)}))),
    ...standalone(store).map(p=>({o:null,p,id:p.number}))
  ];
  const find=(store,id)=>{const entry=purchases(store).find(x=>x.id===id);if(!entry)fail('采购来源不存在。');return entry;};
  const paymentPaid=(f,p)=>F.paid(f,p.id);
  const payableFor=(f,id)=>f.payables.find(a=>a.purchase===id);
  const reimbursementFor=(f,id)=>f.reimbursements.find(r=>r.purchase===id&&r.state!=='已作废');
  const paymentsFor=(f,id)=>f.paymentOrders.filter(p=>p.purchase===id&&p.state!=='已作废');
  const n6=value=>M.decimal(value,6,true);
  const isDraftKey=value=>!String(value||'').trim()||/^DRAFT-\d+$/.test(String(value||'').trim());
  const isFormalNumber=value=>!isDraftKey(value);
  function dateStamp(value){
    if(value instanceof Date)return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(value).replaceAll('-','');
    const text=String(value||'').trim();
    // 已生成的 YYYYMMDD 业务日期直接返回，避免再次解析失败后回退到系统当天。
    if(/^\d{8}$/.test(text))return text;
    const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if(m)return m[1]+m[2]+m[3];
    return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replaceAll('-','');
  }
  function formalNumber(dateOrStamp,sequence){
    if(!Number.isInteger(sequence)||sequence<1)fail('采购流水须为正整数。');
    return `PO-${dateStamp(dateOrStamp)}-${String(sequence).padStart(4,'0')}`;
  }
  function recordFormalSeq(store,number){
    const m=/^PO-(\d{8})-(\d{4,})$/.exec(String(number||''));
    if(!m)return;
    store.finance.purchaseSeq??={};
    const seq=Number(m[2]);
    if(seq>(store.finance.purchaseSeq[m[1]]||0))store.finance.purchaseSeq[m[1]]=seq;
  }
  function nextFormalNumber(store,dateOrStamp){
    const ymd=dateStamp(dateOrStamp);
    store.finance.purchaseSeq??={};
    let max=store.finance.purchaseSeq[ymd]||0;
    const prefix=`PO-${ymd}-`;
    for(const {p}of purchases(store)){
      if(String(p.number||'').startsWith(prefix)){
        const seq=Number(p.number.slice(prefix.length));
        if(Number.isInteger(seq)&&seq>max)max=seq;
      }
    }
    const next=max+1;
    store.finance.purchaseSeq[ymd]=next;
    return formalNumber(ymd,next);
  }
  function nextDraftKey(store){
    store.finance.draftSeq=(store.finance.draftSeq||0)+1;
    return `DRAFT-${store.finance.draftSeq}`;
  }
  function draft(store,d,existing=null){
    const supplier=store.finance.suppliers.find(s=>s.id===d.supplier);
    const keepingOriginal=Boolean(existing&&existing.supplier===d.supplier);
    if(!supplier)fail('请选择供应商。');
    if(!supplier.enabled&&!keepingOriginal)fail('所选供应商已停用，新建采购或更换供应商时不可选择。');
    const owner=existing?.owner||String(d.owner||'').trim();
    if(!owner||!d.time)fail('请填写采购人及业务日期。');
    const normalizedRows=(d.rows||[]).map(r=>({...r,unit:r.unit||'',sku:r.sku??null,scale:r.sku!=null&&r.scale!=null?Number(r.scale):2}));
    const total=F.purchaseTotal(normalizedRows),advance=F.amount(d.employeeAmount||'0'),supplierAmount=d.supplierAmount==null?total-advance:F.amount(d.supplierAmount);
    if(!['none','full','partial'].includes(d.advanceMode))fail('请选择不垫付、全额垫付或部分垫付。');
    if(advance+supplierAmount!==total)fail('员工垫付金额加公司直付供应商金额必须等于采购总额。');
    if(d.advanceMode==='none'&&advance!==0n)fail('不垫付时员工垫付金额须为零。');
    if(d.advanceMode==='full'&&(advance!==total||advance===0n))fail('全额垫付金额须等于采购总额。');
    if(d.advanceMode==='partial'&&(advance<=0n||advance>=total))fail('部分垫付金额须大于零且小于采购总额。');
    const employee=advance>0n?store.finance.employees.find(e=>e.id===d.employee):null;
    if(advance>0n&&(!employee||!d.advanceProof?.trim()||!d.advanceTime))fail('垫付时须填写实际员工、实际时间及垫付凭证。');
    const paymentTerms=supplierAmount===0n?'prepay':d.paymentTerms||'prepay',deposit=paymentTerms==='deposit'?F.amount(d.depositAmount||'0'):0n;
    if(!['prepay','after-receipt','deposit'].includes(paymentTerms))fail('请选择供应商付款约定。');
    if(paymentTerms==='deposit'&&(deposit<=0n||deposit>=supplierAmount))fail('订金须大于零且小于公司直付供应商金额。');
    const thirdPartyNumber=String(d.thirdPartyNumber||'').trim();
    if(thirdPartyNumber.length>128)fail('第三方采购单号不能超过 128 个字符。');
    const supplierSnapshot=keepingOriginal&&existing.supplierSnapshot?structuredClone(existing.supplierSnapshot):structuredClone(supplier);
    const recipient=keepingOriginal&&existing.recipient?structuredClone(existing.recipient):{holder:supplier.holder,bank:supplier.bank,number:supplier.number};
    return {rows:structuredClone(normalizedRows),amount:total.toString(),supplier:supplier.id,supplierSnapshot,recipient,owner,time:d.time,thirdPartyNumber,description:d.description||'',advanceMode:d.advanceMode,employeeAmount:advance.toString(),supplierAmount:supplierAmount.toString(),paymentTerms,depositAmount:deposit.toString(),invoiceRequired:supplierAmount>0n&&(d.invoiceRequired===true||d.invoiceRequired==='on'),employee:employee?.id||null,employeeSnapshot:employee?structuredClone(employee):null,advanceProof:employee?d.advanceProof:'',advanceTime:employee?d.advanceTime:''};
  }
  function save(store,orderId,d,stamp,number='',submit=true){
    const o=orderId?store.orders.find(x=>x.id===orderId):null;
    if(orderId&&(!o||o.closed))fail('已完结订单不能新增或改写采购。');
    const home=o?o.purchases:standalone(store),old=number?home.find(p=>p.number===number):null;
    if(!old&&o?.cancelled)fail('已取消订单不能新增采购关联。');
    if(old?.legacy)fail('历史采购须先核对，不自动补造应付和付款单。');
    if(old&&(!['草稿','已驳回'].includes(old.state)||old.approval==='approved'))fail('采购已提交或审批锁定，请从原采购发起变更。');
    if(old&&old.version!==d.version)fail('采购版本已变化，请重新打开。');
    const data=draft(store,d,old);
    let finalNumber;
    if(!submit){
      finalNumber=old?.number||(number&&isDraftKey(number)?number:nextDraftKey(store));
    }else if(old&&isFormalNumber(old.number)){
      finalNumber=old.number;
    }else if(number&&!isDraftKey(number)){
      finalNumber=number;
      recordFormalSeq(store,finalNumber);
    }else{
      finalNumber=nextFormalNumber(store,stamp);
    }
    const actor=d.actor||data.owner;
    const p={...data,number:finalNumber,version:(old?.version||0)+1,state:submit?'待审批':'草稿',approval:submit?'pending':'draft',invoice:old?.invoice||null,acceptance:null,history:[...(old?.history||[]),{time:stamp,actor,role:d.role||'',action:submit?(old&&isFormalNumber(old.number)?'驳回补正后重新提交采购业务审批（沿用原号）':`首次提交采购业务审批，取得正式编号 ${finalNumber}`):'保存采购草稿（未取正式编号）'}]};
    if(old)Object.assign(old,p);else home.push(p);
    if(o)o.revision++;
    return old||p;
  }
  function updateThirdPartyNumber(store,id,value,stamp,actor='经办人'){
    const {p}=find(store,id),next=String(value||'').trim(),previous=String(p.thirdPartyNumber||'').trim();
    if(next.length>128)fail('第三方采购单号不能超过 128 个字符。');
    if(next===previous)return {changed:false,value:previous,previous};
    p.thirdPartyNumber=next;
    if(p.change?.data)p.change.data.thirdPartyNumber=next;
    p.history??=[];
    p.history.push({time:stamp,actor,action:previous?(next?`修改第三方采购单号：${previous} → ${next}`:`清空第三方采购单号（原：${previous}）`):`补充第三方采购单号：${next}`});
    return {changed:true,value:next,previous};
  }
  function receiptPassed(p){return !!p.acceptance&&p.acceptance.passed!==false&&p.acceptance.quality!=='issue'&&p.acceptance.rows.length===p.rows.length&&p.acceptance.rows.every((r,n)=>n6(r.qty)===n6(p.rows[n].qty));}
  function invoiceIssues(f,p){
    const i=p.invoice,issues=[];
    if(!i)return ['发票未到'];
    if(!i.number||!i.proof||!i.time)issues.push('发票资料或凭证不完整');
    if(i.title!==f.companyTitle)issues.push('发票抬头不是本公司');
    if(i.supplier!==p.supplierSnapshot.name)issues.push('发票供应商不一致');
    if(i.amount!==p.amount)issues.push('发票全额与采购总额不一致');
    if(i.rows.length!==p.rows.length||i.rows.some((r,n)=>n6(r.qty)!==n6(p.rows[n]?.qty)||n6(r.price)!==n6(p.rows[n]?.price)))issues.push('发票数量／单价与采购明细不一致');
    return issues;
  }
  function match(store,id){
    const {p}=find(store,id),issues=invoiceIssues(store.finance,p);
    if(p.approval!=='approved')issues.unshift('采购业务审批未通过');
    if(p.change)issues.push('采购变更待审批');
    if(!receiptPassed(p))issues.push(p.acceptance?'验收异常待处理':'收货验收未完成');
    return {ok:issues.length===0,issues};
  }
  function paymentPlan(store,id){
    const {p}=find(store,id),terms=p.paymentTerms||'after-receipt',amount=BigInt(p.supplierAmount||'0');
    if(p.state==='已取消')return [];
    const stages=terms==='deposit'?[{stage:'deposit',label:'订金',amount:p.depositAmount,before:true},{stage:'balance',label:'尾款',amount:(amount-BigInt(p.depositAmount)).toString(),before:false}]:[{stage:'full',label:terms==='prepay'?'先付款':'验收后付款',amount:amount.toString(),before:terms==='prepay'}];
    return stages.filter(s=>BigInt(s.amount)>0n).map(s=>{
      const issues=[];if(p.approval!=='approved')issues.push('采购业务审批未通过');if(p.change)issues.push('采购变更待审批');
      if(!s.before&&!receiptPassed(p))issues.push('待验收通过');
      if(p.invoiceRequired&&s.stage!=='deposit')issues.push(...invoiceIssues(store.finance,p));
      return {...s,issues,ready:issues.length===0};
    });
  }
  function progress(store,id){
    const {p}=find(store,id),f=store.finance,t=totals(f,id),issues=invoiceIssues(f,p);
    const payment=paymentsFor(f,id).some(x=>x.unknown)?'结果待核对':t.total===BigInt(p.amount)?'已付清':t.total>0n?'部分付款':'未付款';
    const receipt=receiptPassed(p)?'验收通过':p.acceptance?'验收异常':'待收货';
    const invoice=!p.invoice?'待补票':issues.length?'差异待处理':!receiptPassed(p)?'已到票待匹配':'核对完成';
    return {payment,receipt,invoice,closed:p.approval==='approved'&&!p.change&&payment==='已付清'&&receipt==='验收通过'&&invoice==='核对完成',supplierReceived:BigInt(p.employeeAmount||'0')+t.supplier};
  }
  function totals(f,id){
    const payments=paymentsFor(f,id),employee=M.sum(payments.filter(p=>p.kind==='employee').map(p=>paymentPaid(f,p))),supplier=M.sum(payments.filter(p=>p.kind==='supplier').map(p=>paymentPaid(f,p)));
    return {employee,supplier,total:employee+supplier};
  }
  function payableTotals(f,a){
    if(a.cancelled)return {planned:0n,paid:paymentPaidTotal(f,a),remaining:BigInt(a.amount)-paymentPaidTotal(f,a),state:'已取消'};
    const payments=f.paymentOrders.filter(p=>p.state!=='已作废'&&p.offsets.some(x=>x.payable===a.id));
    const planned=M.sum(payments.flatMap(p=>p.offsets.filter(x=>x.payable===a.id).map(x=>x.amount))),paid=M.sum(payments.map(p=>paymentPaid(f,p)));
    return {planned,paid,remaining:BigInt(a.amount)-paid,state:paid===BigInt(a.amount)?'已结清':paid>0n?'部分核销':'未核销'};
  }
  function paymentPaidTotal(f,a){
    return M.sum(f.paymentOrders.filter(p=>p.offsets.some(x=>x.payable===a.id)).map(p=>paymentPaid(f,p)));
  }
  function paymentState(store,p){
    if(p.state==='已作废')return p.state;
    if(p.unknown)return '结果待核对';
    const paid=paymentPaid(store.finance,p);
    if(paid>=BigInt(p.amount))return '已支付';
    if(p.kind==='problem'){
      const po=(store.finance.problemOrders||[]).find(x=>x.id===p.source);
      if(!po||po.processStatus==='已作废')return '已作废';
      if(po.financeStatus!=='已确认')return '变更待确认';
      return paid>0n?'部分已支付':'待执行';
    }
    const {p:purchase}=find(store,p.purchase);
    if(purchase.state==='已取消'||purchase.cancelled)return '已作废';
    if(purchase.change)return '采购变更待审批';
    if(p.kind==='supplier'){const plan=paymentPlan(store,p.purchase).find(s=>s.stage===(p.stage||'full'));if(!plan?.ready)return plan?.issues.includes('待验收通过')?'待验收':'待付款条件';}
    if(p.kind==='employee'&&store.finance.reimbursements.find(r=>r.id===p.source)?.approval!=='approved')return '待报销核对';
    return paid>0n?'部分已支付':'待执行';
  }
  function sync(store){
    const f=store.finance;
    for(const a of f.payables){if(a.cancelled)continue;const t=payableTotals(f,a);a.paid=t.paid.toString();a.state=t.state;}
    for(const r of f.reimbursements){if(r.state==='已作废')continue;const paid=M.sum(paymentsFor(f,r.purchase).filter(p=>p.source===r.id).map(p=>paymentPaid(f,p)));r.paid=paid.toString();if(r.approval==='approved')r.state=paid>=BigInt(r.amount)?'已付清':paid>0n?'部分已付':'待执行';}
    for(const {p,id}of purchases(store)){if(p.legacy)continue;const t=totals(f,id);p.paidEmployee=t.employee.toString();p.paidSupplier=t.supplier.toString();p.unpaid=(BigInt(p.amount)-t.total).toString();}
  }
  function createPayment(store,id,kind,stamp,stage='full'){
    const f=store.finance,{o,p}=find(store,id),r=reimbursementFor(f,id),a=payableFor(f,id),plan=kind==='supplier'?paymentPlan(store,id).find(s=>s.stage===stage):null,value=kind==='employee'?p.employeeAmount:plan?.amount||'0';
    if(BigInt(value)<=0n)return null;
    if(kind==='employee'&&r?.approval!=='approved')fail('报销单财务核对未通过。');
    if(kind==='supplier'&&!plan.ready)fail(plan.issues.join('；'));
    const existing=paymentsFor(f,id).find(x=>x.kind===kind&&(kind==='employee'||(x.stage||'full')===stage));if(existing)return existing;
    if(payableTotals(f,a).planned+BigInt(value)>BigInt(a.amount))fail('付款核销占用超过供应商应付全额。');
    const recipient=kind==='employee'?p.employeeSnapshot:p.recipient;
    const payment={id:`PAY-${p.number}-${kind==='employee'?'E':stage==='deposit'?'D':stage==='balance'?'B':'S'}-${p.version}`,purchase:id,kind,stage:kind==='employee'?'employee':stage,stageLabel:kind==='employee'?'员工报销':plan.label,source:kind==='employee'?r.id:p.number,order:o?.number||'',amount:value,recipient:structuredClone(recipient),party:kind==='employee'?p.employeeSnapshot.name:p.supplierSnapshot.name,state:'待执行',offsets:[{payable:a.id,amount:value}],version:p.version,history:[{time:stamp,action:'上游条件满足，自动生成待执行付款单'}]};
    f.paymentOrders.push(payment);return payment;
  }
  function downstream(store,id,stamp){
    const f=store.finance,{p}=find(store,id);if(p.state==='已取消'||p.approval!=='approved'||p.change)return;
    let a=payableFor(f,id);
    if(!a){a={id:`AP-${p.number}`,purchase:id,supplier:p.supplier,party:p.supplierSnapshot.name,amount:p.amount,paid:'0',state:'未核销',time:stamp};f.payables.push(a);}
    if(BigInt(p.employeeAmount)>0n&&!reimbursementFor(f,id))f.reimbursements.push({id:`RB-${p.number}-${p.version}`,purchase:id,amount:p.employeeAmount,employee:p.employee,person:p.employeeSnapshot.name,recipient:structuredClone(p.employeeSnapshot),approval:'pending',state:'待报销核对',paid:'0',version:p.version,history:[{time:stamp,action:'采购审批通过，自动生成报销单；可先报销后补票'}]});
    if(reimbursementFor(f,id)?.approval==='approved')createPayment(store,id,'employee',stamp);
    for(const plan of paymentPlan(store,id))if(plan.ready)createPayment(store,id,'supplier',stamp,plan.stage);
    sync(store);
  }
  function review(store,id,approve,reason,checked,stamp,actor='采购审批人',role=''){
    const {o,p}=find(store,id);
    if(p.state==='已取消')fail('采购已取消，不能继续审批。');
    if(o?.closed||p.legacy)fail('此采购不能审批或改写。');
    if(p.change)return reviewChange(store,id,approve,reason,checked,stamp);
    if(p.approval==='approved'&&approve){downstream(store,id,stamp);return p;}
    if(p.approval!=='pending')fail('采购不在待审批状态。');
    if(approve&&!checked)fail('请核对采购必要性、预算、供应商、价格及金额权限。');
    if(!approve&&!reason?.trim())fail('驳回须填写原因。');
    p.approval=approve?'approved':'rejected';p.state=approve?'已确认':'已驳回';p.history.push({time:stamp,actor,role,action:approve?'采购业务审批通过，锁定明细及付款拆分':'采购驳回：'+reason});if(o)o.revision++;
    if(approve)downstream(store,id,stamp);return p;
  }
  function receive(store,id,d,stamp,actor='经办人',role=''){
    const {o,p}=find(store,id);if(p.state==='已取消')fail('采购已取消，不能登记收货验收。');if(p.approval!=='approved'||p.change||o?.closed)fail('采购未审批、变更待审批或订单已完结。');
    if(!d.proof||!d.time||!Array.isArray(d.rows)||d.rows.length!==p.rows.length||d.rows.some(r=>n6(r.qty)==null)||d.quality&&!['pass','issue'].includes(d.quality))fail('请填写有效实际收货数量、日期、规格质量及凭证。');
    const issues=d.rows.flatMap((r,n)=>n6(r.qty)!==n6(p.rows[n].qty)?[`第 ${n+1} 项实际数量与采购不一致`]:[]);
    if(d.quality==='issue')issues.push('规格或质量异常');
    if(issues.length&&!d.note?.trim())fail('请填写验收异常说明，差异可先登记，处理后再确认通过。');
    const previous=structuredClone(p.acceptance);
    const skipOrderCost=Boolean(!o||o.cancelled||p.orderUnlinked);
    p.acceptance={rows:structuredClone(d.rows),time:d.time,proof:d.proof,quality:d.quality||'pass',note:d.note||'',passed:issues.length===0,issues};p.state=issues.length?'验收异常':'已完成';
    p.history.push({time:stamp,actor,role,action:issues.length?'登记验收异常：'+issues.join('；')+'；'+d.note:!o?'收货验收通过（独立采购，不计入任何销售订单成本）':skipOrderCost?'收货验收通过（原订单已取消或已解除关联，不向原订单新增采购成本）':'收货验收通过，同一采购来源归集成本一次',before:previous,after:structuredClone(p.acceptance)});if(o)o.revision++;
    if(issues.length){downstream(store,id,stamp);return p.acceptance;}
    if(o&&!skipOrderCost){
      const cost=o.costs.find(c=>c.source===p.number);
      if(cost){if(cost.amount!==p.amount){cost.history??=[];cost.history.push({time:stamp,from:cost.amount,to:p.amount});cost.amount=p.amount;}}
      else o.costs.push({id:`COST-${p.number}`,name:'采购成本',source:p.number,amount:p.amount,time:d.time,actor:p.owner});
    }
    downstream(store,id,stamp);return p.acceptance;
  }
  function invoice(store,id,d,stamp,actor='票据经办人',role=''){
    const {p}=find(store,id),f=store.finance;
    if(p.state==='已取消')fail('采购已取消，不能登记或修改票据。');
    if(p.approval!=='approved'||p.change)fail('采购须先审批通过；变更审批期间不能修改票据。');
    if(!d.number?.trim()||!d.time||!d.proof||!d.title?.trim()||!d.supplier?.trim())fail('请填写发票编号、日期、抬头、供应商及有效凭证。');
    const total=F.purchaseTotal(d.rows),declared=F.amount(d.amount);
    if(total!==declared)fail('发票明细合计须等于发票全额。');
    const previous=structuredClone(p.invoice);
    p.invoice={number:d.number.trim(),time:d.time,title:d.title.trim(),supplier:d.supplier.trim(),amount:declared.toString(),rows:structuredClone(d.rows),proof:d.proof};
    p.history.push({time:stamp,actor,role,action:`发票到达：${p.invoice.number}`,before:previous,after:structuredClone(p.invoice)});downstream(store,id,stamp);
  }
  function correctAdvanceProof(store,id,proof,stamp,actor='经办人',role=''){
    const f=store.finance,r=f.reimbursements.find(r=>r.id===id);if(!r||r.state==='已作废'||r.approval==='approved')fail('仅待核对或已驳回报销可补正垫付凭证。');
    const {p}=find(store,r.purchase);if(p.change||!proof?.trim())fail('采购变更待审批或垫付凭证为空。');
    p.advanceProof=proof;r.approval='pending';r.state='待报销核对';r.history.push({time:stamp,actor,role,action:'补正垫付凭证，金额及实际员工保持采购锁定值'});p.history.push({time:stamp,actor,role,action:'报销补正垫付凭证，未修改采购金额或拆分'});
  }
  function auditBill(store,id,approve,d,stamp,actor='陈会计',role=''){
    const f=store.finance,r=f.reimbursements.find(r=>r.id===id);if(!r||r.state==='已作废')fail('报销单不存在或已作废。');
    const {p}=find(store,r.purchase);if(p.change)fail('采购变更待审批，暂停下游。');
    if(r.approval==='approved'&&approve)return createPayment(store,r.purchase,'employee',stamp);
    if(r.approval==='approved')fail('已通过报销不重新驳回；真实错付须保留原付款处理退回。');
    if(!approve&&!d.reason?.trim())fail('票据驳回须填写原因。');
    if(approve){if(p.approval!=='approved'||!p.advanceProof||r.amount!==p.employeeAmount||r.employee!==p.employee)fail('采购审批、垫付金额或实际员工与锁定资料不一致。');if(!d.proofChecked||!d.advanceChecked||!d.personChecked)fail('请逐项确认实际垫付凭证、锁定金额及实际收款员工。');}
    r.approval=approve?'approved':'rejected';r.state=approve?'待执行':'已驳回';r.history.push({time:stamp,actor,role,action:approve?'报销核对通过，可先报销后补票，不重复业务审批':'报销核对驳回：'+d.reason});
    if(approve)createPayment(store,r.purchase,'employee',stamp);sync(store);return r;
  }
  function execute(store,id,d,stamp,transaction,confirmed=false,actor='出纳',role=''){
    const f=store.finance,p=f.paymentOrders.find(p=>p.id===id),old=f.ledger.find(l=>l.id===transaction);
    if(old){if(old.source!==id)fail('交易号已用于其他付款单。');return old;}
    if(!p)fail('付款单不存在。');
    if(p.unknown&&(!confirmed||p.unknown.transaction!==transaction))fail('原付款结果待核对，禁止重付。');
    const originalSuccess=confirmed&&p.unknown?.transaction===transaction;
    if(originalSuccess&&(F.amount(d.amount)!==F.amount(p.unknown.amount)||d.account!==p.unknown.account||d.time!==p.unknown.time))fail('补记必须使用原交易的金额、账户和发生时间。');
    const current=paymentState(store,p);
    if(!['待执行','部分已支付'].includes(current)&&!(confirmed&&current==='结果待核对'))fail('付款单尚不可执行：'+current);
    const n=F.positive(d.amount),remaining=BigInt(p.amount)-paymentPaid(f,p);
    if(n>remaining)fail('实际执行金额超过付款单剩余金额。');
    if(f.accounts.find(a=>a.id===d.account)?.use==='in')fail('所选公司账户仅供收款。');
    if(!p.recipient?.holder?.trim()||!p.recipient?.bank?.trim()||!p.recipient?.number?.trim())fail('上游收款资料不完整，请先核对。');
    if(p.kind==='problem'){
      const po=(f.problemOrders||[]).find(x=>x.id===p.source);
      if(!po||po.processStatus==='已作废'||po.financeStatus!=='已确认'||!po.confirmed?.needCompensation)fail('源问题单状态已变化，请先重新确认后再支付。');
      const totalPaid=M.sum(f.paymentOrders.filter(x=>x.kind==='problem'&&x.source===po.id&&x.state!=='已作废').map(x=>paymentPaid(f,x)));
      if(totalPaid+n>BigInt(po.confirmed.compensationTotal))fail('本次实付将超过问题单确认赔付总额。');
      const l=F.post(f,{id:transaction,source:p.id,account:d.account,amount:-n,time:d.time,booked:stamp,type:'问题订单赔付',party:p.party,order:p.order,proof:d.proof,note:d.note,direction:'payment'});
      l.payment=p.id;l.problemOrder=po.id;l.actor=actor;l.confirmer=actor;l.role=role;l.recipient=structuredClone(p.recipient);delete p.unknown;
      p.history.push({time:stamp,actor,role,action:`确认问题订单赔付，流水 ${l.id}`,executed:n.toString()});
      po.updatedAt=stamp;po.history.push({time:stamp,actor,role,action:`执行赔付 ${p.id}（CNY ${(Number(n)/100).toFixed(2)}，流水 ${l.id}，收款：${p.recipient.holder}）`});
      return l;
    }
    const {p:purchase}=find(store,p.purchase);
    if(purchase.change||p.version!==purchase.version)fail('采购拆分已变化，请刷新原付款单。');
    if(p.kind==='supplier'&&!originalSuccess){const plan=paymentPlan(store,p.purchase).find(s=>s.stage===(p.stage||'full'));if(!plan?.ready||plan.amount!==p.amount)fail('采购付款约定或阶段金额尚未满足。');}
    const rb=f.reimbursements.find(r=>r.id===p.source);
    if(p.kind==='employee'&&(rb?.approval!=='approved'||rb.employee!==purchase.employee||p.amount!==rb.amount))fail('报销核对或员工金额不一致。');
    const seen=new Set();let offsetTotal=0n;
    for(const x of p.offsets){const a=f.payables.find(a=>a.id===x.payable);if(!a||a.purchase!==p.purchase||seen.has(a.id)||BigInt(x.amount)<=0n)fail('核销来源不符、金额无效或重复核销同一应付。');seen.add(a.id);offsetTotal+=BigInt(x.amount);const t=payableTotals(f,a);if(t.planned>BigInt(a.amount)||t.paid+n>BigInt(a.amount))fail('核销金额超过供应商应付未核销金额。');}
    if(p.offsets.length!==1||offsetTotal!==BigInt(p.amount))fail('本期一张付款单须完整关联一张供应商应付，核销金额须等于付款单金额。');
    const l=F.post(f,{id:transaction,source:p.id,account:d.account,amount:-n,time:d.time,booked:stamp,type:p.kind==='employee'?'员工报销付款':'供应商付款',party:p.party,order:p.order,proof:d.proof,note:d.note,direction:'payment'});
    l.payment=p.id;l.actor=actor;l.confirmer=actor;l.role=role;l.recipient=structuredClone(p.recipient);l.offsets=[{payable:p.offsets[0].payable,amount:n.toString()}];delete p.unknown;p.history.push({time:stamp,actor,role,action:`确认执行，流水 ${l.id}`,executed:n.toString()});sync(store);return l;
  }
  function change(store,id,d,stamp){
    const {o,p}=find(store,id);if(p.state==='已取消')fail('采购已取消，不能发起变更。');if(o?.closed||p.approval!=='approved'||p.legacy)fail('只有未完结订单的已审批采购可发起变更。');
    if(p.change)fail('已有采购变更待审批。');if(paymentsFor(store.finance,id).some(p=>p.unknown))fail('原付款结果待核对，请先核实资金。');
    if(!d.reason?.trim())fail('采购变更须填写原因。');
    p.change={data:draft(store,d,p),reason:d.reason,time:stamp,version:p.version};p.history.push({time:stamp,actor:d.actor||p.owner,role:d.role||'',action:'提交采购变更，暂停下游执行：'+d.reason});
  }
  function reviewChange(store,id,approve,reason,checked,stamp,actor='采购审批人',role=''){
    const {o,p}=find(store,id),f=store.finance,c=p.change;if(!c||p.version!==c.version)fail('采购变更版本已失效。');
    if(!approve){if(!reason?.trim())fail('驳回须填写原因。');p.history.push({time:stamp,actor,role,action:'采购变更驳回：'+reason});delete p.change;return p;}
    if(!checked)fail('采购变更仍须核对业务必要性、预算、供应商及价格。');
    const t=totals(f,id),d=c.data;
    if(BigInt(d.employeeAmount)<t.employee||BigInt(d.supplierAmount)<t.supplier)fail('变更金额低于对应实付净额，请先按原付款处理退回，不能抹去实付。');
    if((t.employee>0n&&p.employee!==d.employee)||(t.total>0n&&p.supplier!==d.supplier))fail('已有实付，不能把原付款移给另一员工或供应商。');
    if(t.supplier>0n&&(p.paymentTerms||'after-receipt')!==d.paymentTerms)fail('供应商已有实付，付款阶段顺序须保留；先核对原阶段再处理变更。');
    const stageAmount=payment=>payment.kind==='employee'?d.employeeAmount:(payment.stage||'full')==='deposit'?d.depositAmount:(payment.stage||'full')==='balance'?(BigInt(d.supplierAmount)-BigInt(d.depositAmount)).toString():d.supplierAmount;
    for(const payment of paymentsFor(f,id))if(paymentPaid(f,payment)>BigInt(stageAmount(payment)))fail('变更金额低于该付款阶段实付，请先处理原付款退回。');
    const reimbursementChanged=p.employeeAmount!==d.employeeAmount||p.employee!==d.employee||p.advanceProof!==d.advanceProof;
    const original=structuredClone({rows:p.rows,amount:p.amount,thirdPartyNumber:p.thirdPartyNumber||'',employeeAmount:p.employeeAmount,supplierAmount:p.supplierAmount,paymentTerms:p.paymentTerms,depositAmount:p.depositAmount,invoiceRequired:p.invoiceRequired,supplier:p.supplier,employee:p.employee,invoice:p.invoice,acceptance:p.acceptance}),materialChanged=JSON.stringify(p.rows)!==JSON.stringify(d.rows)||p.amount!==d.amount||p.supplier!==d.supplier;
    Object.assign(p,d,{version:p.version+1});delete p.change;
    if(materialChanged){p.invoice=null;p.acceptance=null;p.state='已确认';}
    const a=payableFor(f,id);a.amount=p.amount;a.supplier=p.supplier;a.party=p.supplierSnapshot.name;
    for(const payment of paymentsFor(f,id)){const paid=paymentPaid(f,payment);if(paid===0n){payment.state='已作废';payment.history.push({time:stamp,action:'采购变更通过，未执行付款单作废并保留来源'});}else{const before=payment.amount;payment.amount=stageAmount(payment);payment.offsets[0].amount=payment.amount;payment.version=p.version;payment.history.push({time:stamp,action:'采购变更调整本阶段剩余额度，原实付流水保留',from:before,to:payment.amount});}}
    const rb=reimbursementFor(f,id);if(rb){rb.history.push({time:stamp,actor,role,action:'采购变更联动报销锁定资料',from:rb.amount,to:p.employeeAmount});if(BigInt(p.employeeAmount)===0n)rb.state='已作废';else Object.assign(rb,{amount:p.employeeAmount,employee:p.employee,person:p.employeeSnapshot.name,recipient:structuredClone(p.employeeSnapshot),...(reimbursementChanged?{approval:'pending',state:'待报销核对'}:{}),version:p.version});}
    p.history.push({time:stamp,actor,role,action:'采购变更审批通过，联动全额应付、报销及付款额度',before:original,after:structuredClone(d)});if(o)o.revision++;downstream(store,id,stamp);return p;
  }
  function cancel(store,id,{reason='',actor='经办人',role='',time:stamp=''}={}){
    const {o,p}=find(store,id),f=store.finance;
    if(p.state==='已取消')return {purchase:p,alreadyCancelled:true};
    const text=String(reason||'').trim();
    if(!text)fail('请填写取消原因，不能以空白代替。');
    const pays=paymentsFor(f,id),blocked=[];
    if(BigInt(p.employeeAmount||'0')>0n)blocked.push('已有员工实际垫付');
    if(pays.some(x=>paymentPaid(f,x)>0n||f.ledger.some(l=>l.source===x.id)))blocked.push('已有公司实付');
    if(p.acceptance)blocked.push('已有收货／验收记录');
    if(o?.costs?.some(c=>c.source===p.number))blocked.push('已确认来源成本');
    if(pays.some(x=>x.unknown))blocked.push('存在付款结果待核对');
    if(o?.closed)blocked.push('关联订单已完结');
    if(blocked.length)fail('存在实际业务或已完结关联，禁止普通取消：'+blocked.join('；')+'。');
    const previousState=p.state;
    p.state='已取消';
    p.cancelled={reason:text,actor,role,time:stamp,previousState};
    if(p.change)delete p.change;
    const payable=payableFor(f,id);
    if(payable&&!payable.cancelled){payable.cancelled={reason:text,actor,role,time:stamp};payable.state='已取消';}
    for(const r of f.reimbursements.filter(r=>r.purchase===id&&r.state!=='已作废')){
      r.state='已作废';r.voided={reason:text,actor,role,time:stamp};
      r.history??=[];r.history.push({time:stamp,actor,action:'来源采购已取消，终止未执行报销；不生成退款或资金流水'});
    }
    for(const x of pays){if(x.state==='已作废'||paymentPaid(f,x)>0n)continue;x.state='已作废';x.history??=[];x.history.push({time:stamp,actor,action:'来源采购已取消，终止未执行付款；保留原付款待办留痕'});}
    p.history??=[];
    p.history.push({time:stamp,actor,role,action:`取消采购：${text}；终止未执行的审批、供应商应付、报销及付款待办，保留原单号与历史，不生成退款或资金流水`});
    if(o)o.revision++;
    return {purchase:p,alreadyCancelled:false};
  }
  function unlinkCancelledOrder(store,id,{note='',actor='经办人',role='',time=''}={}){
    const {o,p}=find(store,id);
    if(p.orderUnlinked)return {purchase:p,alreadyUnlinked:true};
    if(!o?.cancelled)fail('仅当关联的原订单已取消时，才允许显式解除订单关联。');
    const cleanNote=String(note||'').trim();
    const record={orderId:o.id,orderNumber:o.number,customer:o.customer,before:o.number,after:'无关联订单（独立采购）',actor,role,time,note:cleanNote};
    p.orderUnlinked=true;
    p.unlinkedOrder=record;
    p.history??=[];
    p.history.push({time,actor,action:`解除订单关联（${o.number} → 无关联）${cleanNote?'：'+cleanNote:''}；原采购金额、审批、报销、应付、实付及历史成本来源均保持不变`});
    o.unlinkLogs??=[];
    o.unlinkLogs.push({purchaseId:id,purchaseNumber:p.number,...record});
    return {purchase:p,alreadyUnlinked:false};
  }
  host.PurchasePaymentModel={key,purchases,find,isDraftKey,isFormalNumber,formalNumber,nextFormalNumber,save,updateThirdPartyNumber,unlinkCancelledOrder,cancel,review,receive,receiptPassed,invoice,match,invoiceIssues,paymentPlan,progress,downstream,auditBill,correctAdvanceProof,execute,change,totals,paymentPaid,paymentState,payableTotals,payableFor,reimbursementFor,paymentsFor,sync};
})(typeof window==='undefined'?module.exports:window);
