window.createFinanceDemo = store => {
  const recipient={holder:'森原设备有限公司',bank:'中国建设银行',number:'001900008812'};
  const f={accounts:[
    {id:'fa1',title:'公司基本户',number:'001234880000',holder:'築绿商业设备有限公司',bank:'中国建设银行 · 上海长宁支行',use:'both',enabled:true,opened:'2026-11-01T00:00',opening:'714000'},
    {id:'fa2',title:'日常费用户',number:'000018823000',holder:'築绿商业设备有限公司',bank:'招商银行 · 上海分行',use:'out',enabled:true,opened:'2026-12-01T00:00',opening:'500000'},
    {id:'fa3',title:'备用账户',number:'000089000123',holder:'築绿商业设备有限公司',bank:'中国银行',use:'both',enabled:false,opened:null,opening:'0'}
  ],ledger:[],payables:[],reimbursements:[],paymentOrders:[],companyTitle:'築绿商业设备有限公司',employees:[{id:'EMP-001',name:'王采购',holder:'王采购',bank:'中国工商银行',number:'000013882233'},{id:'EMP-002',name:'李安装',holder:'李安装',bank:'招商银行',number:'000009912345'}],entitlements:[],payouts:[],requests:[],checks:[],suppliers:[{id:'v1',name:'森原设备有限公司',contact:'刘先生',phone:'13800001234',enabled:true,...recipient}],drafts:{},adjustments:[]};
  store.finance=f;
  const original=store.orders.find(o=>o.id==='o2'),o=structuredClone(original);
  o.id='o6';o.number='SO-1151204-006';o.customer='青屿空间设计';o.agent='青禾代理 · A-001';o.created='2026-12-04 09:00';
  o.receipts.forEach((r,i)=>r.id='finance-demo-r'+i);
  o.purchases.forEach((p,i)=>p.number='PO-1151204-00'+(i+1));
  o.costs.filter(c=>c.source).forEach((c,i)=>c.source=o.purchases[i].number);
  o.commissionSnapshot={sales:'10',agentSales:'20',agentCompany:'5',salesId:'S-001',salesperson:'林青',agent:'青禾代理 · A-001',agentId:'A-001',basis:'建单时读取团队档案 S-001 · 版本 1',actor:'sales.lin',time:'2026-12-04 09:00'};
  store.orders.push(o);
  for(const order of store.orders)for(const p of order.purchases){p.supplier='v1';p.payableConfirmed=order.id==='o6';p.recipient=structuredClone(recipient);p.description='承接订单商品采购';p.owner='王采购';p.time='2026-12-02';p.proof='采购确认样例';p.version=0;p.rows=[{name:order.rows[0].name,spec:order.rows[0].spec||'',qty:'1',unit:'批',scale:6,price:`${BigInt(p.amount)/100n}.${String(BigInt(p.amount)%100n).padStart(2,'0')}`,note:'历史采购金额核对样例',origin:order.number}];}
  for(const order of store.orders)for(const c of order.costs.filter(c=>!c.source)){c.payableConfirmed=order.id==='o6';c.recipient={holder:'顺路物流有限公司',bank:'中国工商银行',number:'000010089900'};}
  const P=window.PurchasePaymentModel,F=window.FinanceModel;
  const raw=value=>{const n=BigInt(value);return `${n/100n}.${String(n%100n).padStart(2,'0')}`;};
  for(const order of store.orders)for(const p of order.purchases){
    p.legacy=order.id!=='o6';p.supplierSnapshot=structuredClone(f.suppliers[0]);p.thirdPartyNumber='';p.advanceMode='none';p.employeeAmount='0';p.supplierAmount=p.amount;p.employee=null;p.employeeSnapshot=null;p.advanceProof='';p.version=1;p.history=[];p.paymentTerms='after-receipt';p.depositAmount='0';p.invoiceRequired=true;
    if(!p.legacy){p.approval='approved';p.acceptance={rows:p.rows.map(r=>({qty:r.qty})),time:'2026-12-04',proof:'收货验收凭证（演示）'};p.invoice={number:'INV-'+p.number,time:'2026-12-04',title:f.companyTitle,supplier:p.supplierSnapshot.name,amount:p.amount,rows:structuredClone(p.rows),proof:'公司发票（演示）'};P.downstream(store,P.key(order,p),'2026-12-04 10:00');}
  }
  const employeeOrder=store.orders.find(order=>order.id==='o5');
  const employeePurchase={...structuredClone(o.purchases[0]),number:'PO-1151207-003',thirdPartyNumber:'TP-1688-2026120803',legacy:false,state:'已确认',approval:'approved',paymentTerms:'after-receipt',depositAmount:'0',invoiceRequired:false,amount:'10000',supplierAmount:'7000',employeeAmount:'3000',advanceMode:'partial',employee:'EMP-001',employeeSnapshot:structuredClone(f.employees[0]),advanceProof:'王采购先付 30 元回单（演示）',advanceTime:'2026-12-08T09:00',time:'2026-12-08',description:'采购 100：员工垫付 30，供应商尾款 70；共同核销一条全额应付。',rows:[{name:'采购用板材',spec:'部分垫付闭环演示',qty:'2',unit:'块',scale:6,price:'50',note:'独立采购明细',origin:employeeOrder.number}],history:[{time:'2026-12-08 09:30',action:'采购业务审批通过；锁定员工 30 / 供应商 70'}],acceptance:null,invoice:null,proof:''};
  employeePurchase.invoice=null;
  employeeOrder.purchases.push(employeePurchase);P.downstream(store,P.key(employeeOrder,employeePurchase),'2026-12-08 09:30');
  f.suppliers.push(
    {id:'v2',name:'禾森板材有限公司',contact:'黄女士',phone:'13900002680',enabled:true,holder:'禾森板材有限公司',bank:'中国农业银行 · 上海普陀支行',number:'000012360028'},
    {id:'v3',name:'启固五金商行',contact:'赵先生',phone:'13700003560',enabled:true,holder:'启固五金商行',bank:'招商银行 · 上海虹桥支行',number:'000086600035'}
  );
  const item=(name,spec,qty,unit,price,note='',fromOrder=false)=>({name,spec,qty,unit,price,note,scale:6,...(fromOrder?{origin:employeeOrder.number+' · 第 1 项',orderLine:0}:{})});
  const cabinet=(qty='2',price='450')=>item('三门金属置物柜','砂岩白 · 宽 1,200 mm',qty,'座',price,'由订单带入后独立确认采购价',true);
  const board=(qty='3.5',price='80')=>item('环保饰面板','E0 级 · 暖白 · 厚 18 mm',qty,'平方米',price,'按实测面积裁切，边角料由供应商回收');
  const hinge=(qty='10',price='12')=>item('缓冲铰链','110° 开合 · 不锈钢',qty,'套',price);
  const fastener=()=>item('安装固定件','M6 × 40 · 含防松垫片', '20','套','5','到货逐包清点');
  const scenarios=[
    {code:'001',label:'草稿 · 多项混合明细',supplier:'v2',stage:'draft',mode:'none',rows:[cabinet(),board(),hinge(),item('同色收边条','暖白 · 宽 22 mm','12.5','米','2.4','与饰面板同批交付'),item('色板样片','','1','份','0','随货赠送样片，单价为零'),item('内六角固定件及防松垫片组合包','M6 × 40 / 镀锌 / 含备用垫片，按现场安装方案配套','100','颗','0.356789','单价保留 6 位小数，行小计按分舍入'),item('配送费','供应商统一配送','1','项','34.32','本批货物配送')]},
    {code:'002',label:'待审批 · 部分垫付',supplier:'v1',stage:'pending',mode:'partial',advance:'300',thirdPartyNumber:'1688-40261208002',rows:[cabinet(),fastener()]},
    {code:'003',label:'已驳回 · 补充采购依据',supplier:'v2',stage:'rejected',mode:'none',rows:[board('5'),item('配送费','板材配送','1','项','20')]},
    {code:'004',label:'先付款 · 待执行／待收货及发票',supplier:'v1',mode:'none',thirdPartyNumber:'TB-20261208-0041',rows:[cabinet(),hinge('5')]},
    {code:'005',label:'验收后付款 · 已验收待票',supplier:'v2',mode:'none',terms:'after-receipt',receive:true,rows:[board('3'),hinge('5')]},
    {code:'006',label:'全额垫付 · 无票待报销核对',supplier:'v2',mode:'full',rows:[board('8'),hinge('2'),item('配送费','板材及配件配送','1','项','16')]},
    {code:'007',label:'全额垫付 · 报销凭证驳回／发票待补正',supplier:'v3',mode:'full',invoice:'personal',bill:'rejected',rows:[hinge('20'),item('开孔定位器','','1','件','60')]},
    {code:'008',label:'见票后付款 · 发票金额差异',supplier:'v2',mode:'none',terms:'after-receipt',invoiceRequired:true,receive:true,invoice:'difference',rows:[board('5'),fastener()]},
    {code:'009',label:'全额垫付 · 报销待执行',supplier:'v3',mode:'full',employee:'EMP-002',receive:true,invoice:'matched',bill:'approved',rows:[hinge('20'),item('开孔定位器','可重复使用','1','件','60','李安装现场采购')]},
    {code:'010',label:'部分垫付 · 员工已报销／供应商部分付款',supplier:'v1',mode:'partial',terms:'after-receipt',advance:'300',thirdPartyNumber:'SUP-SY-2026120810',receive:true,invoice:'matched',bill:'approved',pay:{employee:'300',supplier:'200'},rows:[cabinet(),fastener()]},
    {code:'011',label:'部分垫付 · 两路付款已结清',supplier:'v1',mode:'partial',terms:'after-receipt',advance:'360',thirdPartyNumber:'SUP-SY-2026120811',receive:true,invoice:'matched',bill:'approved',pay:{employee:'360',supplier:'840'},rows:[cabinet('2','500'),hinge(),item('配送费','柜体及五金配送','1','项','80')]},
    {code:'012',label:'采购变更 · 下游暂停执行',supplier:'v1',mode:'partial',terms:'after-receipt',advance:'200',receive:true,invoice:'matched',bill:'approved',change:true,rows:[cabinet('1','600'),hinge('10','20')]},
    {code:'013',label:'先付款 · 原结果待核对',supplier:'v1',mode:'none',unknown:true,rows:[cabinet('1','500'),fastener()]},
    {code:'014',label:'先付款 · 已付清／待收货／待补票',supplier:'v1',mode:'none',pay:{supplier:'600'},rows:[cabinet('1','500'),fastener()]},
    {code:'015',label:'订金已付 · 待收货后支付尾款',supplier:'v1',mode:'none',terms:'deposit',deposit:'300',thirdPartyNumber:'1688-40261208015',pay:{deposit:'300'},rows:[cabinet(),fastener()]},
    {code:'016',label:'验收异常 · 短少及质量问题待处理',supplier:'v2',mode:'none',terms:'after-receipt',receive:true,actualQty:'1',quality:'issue',receiveNote:'饰面板少到 1 平方米且表面划伤，已联系供应商补发更换。',invoice:'matched',rows:[board('2'),hinge()]}
  ];
  for(const scene of scenarios){
    const number='PO-1151208-'+scene.code,id=employeeOrder.id+':'+number,total=F.purchaseTotal(scene.rows);
    const employee=f.employees.find(e=>e.id===(scene.employee||'EMP-001')),advance=scene.mode==='full'?total:F.amount(scene.advance||'0');
    const data={supplier:scene.supplier,owner:employee.name,time:'2026-12-08',thirdPartyNumber:scene.thirdPartyNumber||'',rows:scene.rows,paymentTerms:scene.terms||'prepay',depositAmount:scene.deposit||'0',invoiceRequired:!!scene.invoiceRequired,advanceMode:scene.mode,employeeAmount:raw(advance),supplierAmount:raw(total-advance),employee:employee.id,advanceTime:'2026-12-08T09:00',advanceProof:advance>0n?employee.name+'采购垫付回单（演示）':'',description:scene.label+'；演示采购，与订单商品独立维护。'};
    const p=P.save(store,employeeOrder.id,data,'2026-12-08 09:10',number,scene.stage!=='draft');p.demoLabel=scene.label;
    if(scene.stage==='draft'||scene.stage==='pending')continue;
    if(scene.stage==='rejected'){P.review(store,id,false,'请补充材料用量依据，并确认供应商报价有效期。',false,'2026-12-08 09:30');continue;}
    P.review(store,id,true,'预算、供应商及价格已核对。',true,'2026-12-08 09:30');
    if(scene.receive)P.receive(store,id,{time:'2026-12-08',proof:'逐项收货验收单（演示）',quality:scene.quality||'pass',note:scene.receiveNote||'',rows:p.rows.map((r,n)=>({qty:n===0&&scene.actualQty?scene.actualQty:r.qty}))},'2026-12-08 10:00');
    if(scene.invoice){
      const rows=structuredClone(p.rows);if(scene.invoice==='difference')rows[0].price='81';
      P.invoice(store,id,{number:'INV-1151208-'+scene.code,time:'2026-12-08',title:scene.invoice==='personal'?employee.name+'（个人）':f.companyTitle,supplier:p.supplierSnapshot.name,amount:raw(F.purchaseTotal(rows)),rows,proof:'采购发票凭证（演示）'},'2026-12-08 10:10');
    }
    if(scene.bill)P.auditBill(store,P.reimbursementFor(f,id).id,scene.bill==='approved',{proofChecked:true,advanceChecked:true,personChecked:true,reason:scene.bill==='rejected'?'垫付凭证截图不清晰，请补充能确认实际支付金额及员工的原回单。':''},'2026-12-08 10:20');
    for(const [kind,amount]of Object.entries(scene.pay||{})){
      const payment=P.paymentsFor(f,id).find(x=>x.kind===kind||x.stage===kind);
      P.execute(store,payment.id,{amount,account:'fa2',time:'2026-12-08T10:30',proof:'采购付款银行回单（演示）',note:scene.label},'2026-12-08 10:35','DEMO-'+scene.code+'-'+kind);
    }
    if(scene.change){const rows=structuredClone(p.rows);rows[0].price='700';P.change(store,id,{...data,rows,employeeAmount:'300',supplierAmount:'600',reason:'柜体加厚并增加采购预算，员工垫付由 200 调整至 300，待原采购业务审批。'},'2026-12-08 10:40');}
    if(scene.unknown){const payment=P.paymentsFor(f,id)[0];payment.unknown={amount:raw(payment.amount),account:'fa2',time:'2026-12-08T10:30',proof:'银行受理回执，实际扣款待核对（演示）',note:'先核对原交易结果，禁止重复支付。',transaction:'DEMO-UNKNOWN-'+scene.code};}
  }
  P.sync(store);
  const completed=store.orders.find(order=>order.id==='o3');
  completed.closed=null;
  completed.commissionSnapshot={sales:'10',agentSales:'20',agentCompany:'5',agent:completed.agent,agentId:'A-001',basis:'建单时确认的销售及代理比例（演示）',time:completed.created};
  F.complete(store,completed,{income:'800',received:'800',account:'fa1',time:'2026-12-02T16:20',proof:'订单完结到账回单（演示）',revision:completed.revision},'2026-12-02 16:20');
  const commissionScenes=[
    {suffix:'001',label:'未归集',person:'陈雅婷',salesId:'SP-001',profit:'100000'},
    {suffix:'002',label:'月度待全额发放',person:'黄柏翰',salesId:'SP-002',profit:'80000',batch:true,paid:'0'},
    {suffix:'003',label:'已付清',person:'吴佳蓉',salesId:'SP-003',profit:'60000',batch:true,paid:'all'},
    {suffix:'004',label:'已发含问题单',person:'林志明',salesId:'SP-005',profit:'100000',batch:true,paid:'all'},
    {suffix:'005',label:'亏损无需发放',person:'张承恩',salesId:'SP-004',profit:'-10000',noAgent:true}
  ];
  for(const scene of commissionScenes){
    const number='SO-CM-202611-'+scene.suffix,income=100000n+BigInt(scene.profit),order={...structuredClone(o),id:'cm'+scene.suffix,number,customer:'提成场景 · '+scene.label,salesperson:scene.person,salesId:scene.salesId,agent:scene.noAgent?'无代理':'提成演示代理 · CM-AG-'+scene.suffix,currency:'CNY',total:income.toString(),rows:[{source:'manual',name:'月度提成订单样例',spec:scene.label,qty:'1',price:raw(income),unit:'项',scale:0,confirmed:true}],tax:'0',invoice:'none',purchases:[],costs:[{id:'CM-COST-'+scene.suffix,name:'订单成本',amount:'100000',source:null,time:'2026-11-20',actor:'陈会计'}],receipts:[{id:'CM-RECEIPT-'+scene.suffix,amount:income.toString(),status:'effective',category:'全款收款',source:'finance',account:structuredClone(store.accounts[1]),time:'2026-11-20T09:00'}],closed:null,created:'2026-11-10 09:00',commissionSnapshot:{sales:'10',agentSales:'20',agentCompany:'5',agent:scene.noAgent?null:'提成演示代理 · CM-AG-'+scene.suffix,basis:'建单时确认的销售及代理比例（演示）',time:'2026-11-10 09:00'}};
    store.orders.push(order);
    F.complete(store,order,{income:raw(income),received:raw(income),account:'fa1',time:'2026-11-20T10:00',proof:'订单完结到账回单（演示）',revision:order.revision,negative:true},'2026-11-20 10:00');
    if(scene.batch)for(const role of ['sales','agent']){
      const e=f.entitlements.find(e=>e.completion===number&&e.role===role),batch=F.generate(f,role,'2026-11',F.personKey(e),'2026-12-04 10:00',{baseSalary:role==='sales'?'3000':'0'});
      batch.recipient={holder:e.person,bank:'演示银行',number:'0000123456'};

      f.requests.push({source:batch.id,status:'待付款',recipient:structuredClone(batch.recipient),note:'收款资料与整单金额已复核',time:'2026-12-04 10:00'});
      if(scene.paid==='all'){
        const source={id:batch.id,amount:batch.amount,recipient:batch.recipient,batch,type:role==='sales'?'销售工资':'代理佣金',party:batch.person,order:number};
        const payment=F.pay(f,source,{amount:raw(batch.amount),account:'fa1',time:'2026-12-04T11:00',proof:'整单发放银行回单（演示）'},'2026-12-04 11:00','DEMO-PAYOUT-'+scene.suffix+'-'+role);
        payment.allocations=F.allocate(F.payoutEntries(batch),BigInt(batch.amount));
      }
    }
  }
  const PO=(typeof window!=='undefined'&&window.ProblemOrderModel)||globalThis.ProblemOrderModel;
  f.problemOrders=[];
  if(PO){
    // 样例 1：默认公司承担，确认 CNY 新增损失 200、需赔付 200（尚未出账，原提成 80 与代理佣金 70 不变）
    const p1=PO.save(store,{number:'PRB-202612-001',orderId:'cm004',title:'到货破损客诉赔付',type:'破损短少',discoveredDate:'2026-12-05',description:'客户反馈 2 件板材运输边角破损，协商人民币折让赔付，不重算原销售提成与代理佣金。',reason:'物流打包防护不足',handlingNote:'已与客户确认破损照片并协商 CNY 200 一次性赔付方案。',attachments:['客户破损照片.jpg（演示）'],saleLossAmount:'200',cnyLossAmount:'200',lossComposition:'客户破损折让赔付 CNY 200.00',lossSourceType:'new',needCompensation:true,compensationTotal:'200',compensationNote:'协商以人民币转账给客户指定收款方',deductCommission:false,submit:true},'2026-12-05 10:30','林志明');
    PO.confirm(store,p1.id,{confirmNote:'确认默认公司承担，原完结利润 850.00 保留，处理后经营结果 650.00'},'2026-12-05 14:00','陈会计');
    // 样例 2：TWD 原币溯源（TWD 1,000）与独立 CNY 损失（CNY 220），无汇率转换，已生成待执行赔付单接入付款管理
    const p2=PO.save(store,{number:'PRB-202612-002',orderId:'o2',title:'色差折让与人民币赔付',type:'客诉折让',discoveredDate:'2026-12-06',description:'台湾客户反馈门板批次轻微色差，原币折让口径 TWD 1,000，公司独立确认人民币损失与赔付 CNY 220（不做汇率换算）。',reason:'产线色号复核遗漏',handlingNote:'已确认客户收款账号并生成待执行赔付单，等待出纳分笔或一次支付。',attachments:['色差对比图.png（演示）'],saleLossAmount:'1000',cnyLossAmount:'220',lossComposition:'客户人民币折让赔付 CNY 220.00',lossSourceType:'new',needCompensation:true,compensationTotal:'220',compensationNote:'收款资料由业务与客户确认',deductCommission:false,submit:true},'2026-12-06 09:20','林青');
    PO.confirm(store,p2.id,{confirmNote:'确认 TWD 原币仅溯源，CNY 220 计入一次新增损失并开放赔付'},'2026-12-06 11:00','陈会计');
    PO.createPayment(store,p2.id,{paymentId:'PAY-PRB-202612-002-1',holder:'序物工作室',bank:'招商银行深圳分行',number:'00088123456',amount:'220'},'2026-12-06 11:30','陈会计');
    // 样例 3：同一订单第二张问题单，损失已在原订单成本体现、无需赔付且已关闭，验证不重复计损
    const p3=PO.save(store,{number:'PRB-202612-003',orderId:'cm004',title:'补发配件运费（已计原成本）',type:'售后补发',discoveredDate:'2026-12-06',description:'随单补发 1 套五金配件，相关运费 CNY 50 已计入原订单成本，仅作问题溯源不重复计损。',reason:'仓库配货漏装',handlingNote:'已补发并签收，无需另行赔付。',attachments:['补发快递底单.jpg（演示）'],saleLossAmount:'50',cnyLossAmount:'50',lossComposition:'补发运费 CNY 50.00（已含于原订单成本）',lossSourceType:'existing',existingSourceRef:'原订单成本 CM-COST-004 已包含此费用',needCompensation:false,deductCommission:false,submit:true},'2026-12-06 15:00','林志明');
    PO.confirm(store,p3.id,{confirmNote:'确认已在原成本体现，本次新增计损 0.00，无需赔付'},'2026-12-06 16:00','陈会计');
    PO.close(store,p3.id,'配件补发签收完毕，无新增损失或赔付，问题结案。','2026-12-06 17:00','陈会计');
    // 样例 4：未完结订单问题草稿（未确认、不计损、不伪造利润）
    PO.save(store,{number:'PRB-202612-004',orderId:'o5',title:'交期延误风险跟进',type:'交期延误',discoveredDate:'2026-12-08',description:'定制件排产顺延 3 天，正与客户沟通是否需要折让，人民币损失待核实确认。',reason:'待核实',handlingNote:'已通知客户最新出货排期。',attachments:[],saleLossAmount:'',cnyLossAmount:'0',lossComposition:'待确认',lossSourceType:'new',needCompensation:false,deductCommission:false,submit:false},'2026-12-08 10:00','林青');
    // 样例 5：例外扣销售提成（仅形成待处理责任记录，不改原提成 48 或原工资 3,048）
    const p5=PO.save(store,{number:'PRB-202612-005',orderId:'cm003',title:'下单尺寸录入失误返工损失',type:'质量异常',discoveredDate:'2026-12-07',description:'业务下单规格录错导致重做返工，人民币损失 CNY 120，无需另赔客户；例外决定扣除销售提成 CNY 30（待处理）。',reason:'销售录单尺寸未二次复核',handlingNote:'已完成重做交付，责任扣成记录待后续薪资执行机制衔接。',attachments:['返工确认单.pdf（演示）'],saleLossAmount:'120',cnyLossAmount:'120',lossComposition:'返工材料与加工损失 CNY 120.00',lossSourceType:'new',needCompensation:false,deductCommission:true,deductAmount:'30',deductReason:'经负责人确认，因录单失误例外扣除销售提成 CNY 30（仅记录待处理）',submit:true},'2026-12-07 09:00','陈会计');
    PO.confirm(store,p5.id,{confirmNote:'确认新增损失 120.00 及例外扣提成 30.00（待处理），原工资与代理佣金保持不变'},'2026-12-07 11:00','陈会计');
  }
  return f;
};
