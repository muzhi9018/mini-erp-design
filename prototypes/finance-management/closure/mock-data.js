window.createFinanceDemo = store => {
  const recipient={holder:'森原设备有限公司',bank:'中国建设银行',number:'001900008812'};
  const f={accounts:[
    {id:'fa1',title:'公司基本户',number:'001234880000',holder:'築绿商业设备有限公司',bank:'中国建设银行 · 上海长宁支行',use:'both',enabled:true,opened:'2026-10-01T00:00',opening:'714000'},
    {id:'fa2',title:'日常费用户',number:'000018823000',holder:'築绿商业设备有限公司',bank:'招商银行 · 上海分行',use:'out',enabled:true,opened:'2026-12-01T00:00',opening:'500000'},
    {id:'fa3',title:'备用账户',number:'000089000123',holder:'築绿商业设备有限公司',bank:'中国银行',use:'both',enabled:false,opened:null,opening:'0'}
  ],ledger:[],payables:[],reimbursements:[],paymentOrders:[],companyTitle:'築绿商业设备有限公司',employees:[{id:'EMP-001',name:'王采购',holder:'王采购',bank:'中国工商银行',number:'000013882233'},{id:'EMP-002',name:'李安装',holder:'李安装',bank:'招商银行',number:'000009912345'},{id:'EMP-003',name:'林青',holder:'林青',bank:'中国建设银行',number:'000013990088',account:'sales.lin'}],entitlements:[],payouts:[],payrollRuns:[],payrollFailures:{},requests:[],checks:[],suppliers:[{id:'v1',name:'森原设备有限公司',contact:'刘先生',phone:'13800001234',enabled:true,...recipient}],drafts:{},adjustments:[]};
  store.finance=f;
  const original=store.orders.find(o=>o.id==='o2'),o=structuredClone(original);
  o.id='o6';o.number='SO-1151204-006';o.customer='青屿空间设计';o.agent='青禾代理 · A-001';o.created='2026-12-04 09:00';
  o.receipts.forEach((r,i)=>r.id='finance-demo-r'+i);
  o.purchases.forEach((p,i)=>p.number='PO-20261204-000'+(i+1));
  o.costs.filter(c=>c.source).forEach((c,i)=>c.source=o.purchases[i].number);
  o.commissionSnapshot={sales:'10',agentSales:'20',agentCompany:'5',salesId:'S-001',salesperson:'林青',agent:'青禾代理 · A-001',agentId:'A-001',basis:'建单时读取团队档案 S-001 · 版本 1',actor:'sales.lin',time:'2026-12-04 09:00'};
  store.orders.push(o);
  for(const order of store.orders)for(const p of order.purchases){p.supplier='v1';p.payableConfirmed=order.id==='o6';p.recipient=structuredClone(recipient);p.description='承接订单商品采购';p.owner='王采购';p.time='2026-12-02';p.proof='采购确认样例';p.version=0;p.rows=[{name:order.rows[0].name,spec:order.rows[0].spec||'',qty:'1',unit:'批',sku:null,scale:2,price:`${BigInt(p.amount)/100n}.${String(BigInt(p.amount)%100n).padStart(2,'0')}`,note:'历史采购金额核对样例',origin:order.number}];}
  for(const order of store.orders)for(const c of order.costs.filter(c=>!c.source)){c.payableConfirmed=order.id==='o6';c.recipient={holder:'顺路物流有限公司',bank:'中国工商银行',number:'000010089900'};}
  const P=window.PurchasePaymentModel,F=window.FinanceModel;
  const raw=value=>{const n=BigInt(value);return `${n/100n}.${String(n%100n).padStart(2,'0')}`;};
  for(const order of store.orders)for(const p of order.purchases){
    p.legacy=order.id!=='o6';p.supplierSnapshot=structuredClone(f.suppliers[0]);p.thirdPartyNumber='';p.advanceMode='none';p.employeeAmount='0';p.supplierAmount=p.amount;p.employee=null;p.employeeSnapshot=null;p.advanceProof='';p.version=1;p.history=[];p.paymentTerms='after-receipt';p.depositAmount='0';p.invoiceRequired=true;
    if(!p.legacy){p.approval='approved';p.acceptance={rows:p.rows.map(r=>({qty:r.qty})),time:'2026-12-04',proof:'收货验收凭证（演示）'};p.invoice={number:'INV-'+p.number,time:'2026-12-04',title:f.companyTitle,supplier:p.supplierSnapshot.name,amount:p.amount,rows:structuredClone(p.rows),proof:'公司发票（演示）'};P.downstream(store,P.key(order,p),'2026-12-04 10:00');}
  }
  const employeeOrder=store.orders.find(order=>order.id==='o5');
  const employeePurchase={...structuredClone(o.purchases[0]),number:'PO-20261208-0001',thirdPartyNumber:'TP-1688-2026120803',legacy:false,state:'已确认',approval:'approved',paymentTerms:'after-receipt',depositAmount:'0',invoiceRequired:false,amount:'10000',supplierAmount:'7000',employeeAmount:'3000',advanceMode:'partial',employee:'EMP-001',employeeSnapshot:structuredClone(f.employees[0]),advanceProof:'王采购先付 30 元回单（演示）',advanceTime:'2026-12-08T09:00',time:'2026-12-08',description:'采购 100：员工垫付 30，供应商尾款 70；共同核销一条全额应付。',rows:[{name:'采购用板材',spec:'部分垫付闭环演示',qty:'2',unit:'块',sku:null,scale:2,price:'50',note:'独立采购明细',origin:employeeOrder.number}],history:[{time:'2026-12-08 09:30',action:'采购业务审批通过；锁定员工 30 / 供应商 70'}],acceptance:null,invoice:null,proof:''};
  employeePurchase.invoice=null;
  employeeOrder.purchases.push(employeePurchase);P.downstream(store,P.key(employeeOrder,employeePurchase),'2026-12-08 09:30');
  f.suppliers.push(
    {id:'v2',name:'禾森板材有限公司',contact:'黄女士',phone:'13900002680',enabled:true,holder:'禾森板材有限公司',bank:'中国农业银行 · 上海普陀支行',number:'000012360028'},
    {id:'v3',name:'启固五金商行',contact:'赵先生',phone:'13700003560',enabled:true,holder:'启固五金商行',bank:'招商银行 · 上海虹桥支行',number:'000086600035'}
  );
  const item=(name,spec,qty,unit,price,note='',fromOrder=false)=>({name,spec,qty,unit,price,note,sku:fromOrder?(employeeOrder.rows[0]?.sku||null):null,scale:fromOrder?(employeeOrder.rows[0]?.scale??0):2,...(fromOrder?{origin:employeeOrder.number+' · 第 1 项',orderLine:0}:{})});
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
    const isDraft=scene.stage==='draft';
    const number=isDraft?'':('PO-20261208-'+String(Number(scene.code)).padStart(4,'0'));
    const total=F.purchaseTotal(scene.rows);
    const employee=f.employees.find(e=>e.id===(scene.employee||'EMP-001')),advance=scene.mode==='full'?total:F.amount(scene.advance||'0');
    const data={supplier:scene.supplier,owner:employee.name,time:'2026-12-08',thirdPartyNumber:scene.thirdPartyNumber||'',rows:scene.rows,paymentTerms:scene.terms||'prepay',depositAmount:scene.deposit||'0',invoiceRequired:!!scene.invoiceRequired,advanceMode:scene.mode,employeeAmount:raw(advance),supplierAmount:raw(total-advance),employee:employee.id,advanceTime:'2026-12-08T09:00',advanceProof:advance>0n?employee.name+'采购垫付回单（演示）':'',description:scene.label+'；演示采购，与订单商品独立维护。'};
    const p=P.save(store,employeeOrder.id,data,'2026-12-08 09:10',number,!isDraft);p.demoLabel=scene.label;
    const id=employeeOrder.id+':'+p.number;
    if(isDraft||scene.stage==='pending')continue;
    if(scene.stage==='rejected'){P.review(store,id,false,'请补充材料用量依据，并确认供应商报价有效期。',false,'2026-12-08 09:30');continue;}
    P.review(store,id,true,'预算、供应商及价格已核对。',true,'2026-12-08 09:30');
    if(scene.receive)P.receive(store,id,{time:'2026-12-08',proof:'逐项收货验收单（演示）',quality:scene.quality||'pass',note:scene.receiveNote||'',rows:p.rows.map((r,n)=>({qty:n===0&&scene.actualQty?scene.actualQty:r.qty}))},'2026-12-08 10:00');
    if(scene.invoice){
      const rows=structuredClone(p.rows);if(scene.invoice==='difference')rows[0].price='81';
      P.invoice(store,id,{number:'INV-20261208-'+String(Number(scene.code)).padStart(4,'0'),time:'2026-12-08',title:scene.invoice==='personal'?employee.name+'（个人）':f.companyTitle,supplier:p.supplierSnapshot.name,amount:raw(F.purchaseTotal(rows)),rows,proof:'采购发票凭证（演示）'},'2026-12-08 10:10');
    }
    if(scene.bill)P.auditBill(store,P.reimbursementFor(f,id).id,scene.bill==='approved',{proofChecked:true,advanceChecked:true,personChecked:true,reason:scene.bill==='rejected'?'垫付凭证截图不清晰，请补充能确认实际支付金额及员工的原回单。':''},'2026-12-08 10:20');
    for(const [kind,amount]of Object.entries(scene.pay||{})){
      const payment=P.paymentsFor(f,id).find(x=>x.kind===kind||x.stage===kind);
      P.execute(store,payment.id,{amount,account:'fa2',time:'2026-12-08T10:30',proof:'采购付款银行回单（演示）',note:scene.label},'2026-12-08 10:35','DEMO-'+scene.code+'-'+kind);
    }
    if(scene.change){const rows=structuredClone(p.rows);rows[0].price='700';P.change(store,id,{...data,rows,employeeAmount:'300',supplierAmount:'600',reason:'柜体加厚并增加采购预算，员工垫付由 200 调整至 300，待原采购业务审批。'},'2026-12-08 10:40');}
    if(scene.unknown){const payment=P.paymentsFor(f,id)[0];payment.unknown={amount:raw(payment.amount),account:'fa2',time:'2026-12-08T10:30',proof:'银行受理回执，实际扣款待核对（演示）',note:'先核对原交易结果，禁止重复支付。',transaction:'DEMO-UNKNOWN-'+scene.code};}
  }
  // 不关联销售订单的独立采购：只记录公司内部支出，不向任何订单归集成本或生成提成。
  const standaloneBase=(label,rows,extra={})=>({supplier:'v2',owner:'陈会计',actor:'陈会计',time:'2026-12-09',thirdPartyNumber:'',description:label+'；独立采购，与销售订单无关。',paymentTerms:'prepay',depositAmount:'0',invoiceRequired:false,advanceMode:'none',employeeAmount:'0',rows,...extra});
  const standaloneDraft=P.save(store,'',standaloneBase('独立采购草稿 · 办公耗材',[{name:'办公耗材套装',spec:'独立采购手工明细',qty:'2',unit:'套',sku:null,scale:2,price:'60',note:'无需关联订单'}]),'2026-12-09 08:40','',false);
  standaloneDraft.demoLabel='独立采购 · 草稿（未关联订单）';
  const standaloneFlow=P.save(store,'',standaloneBase('独立采购闭环 · 员工垫付＋公司直付',[{name:'门店陈列耗材',spec:'独立采购完整流程',qty:'1',unit:'批',sku:null,scale:2,price:'100',note:'不关联订单'}],{supplier:'v1',advanceMode:'partial',employeeAmount:'30',supplierAmount:'70',employee:'EMP-001',advanceTime:'2026-12-09T09:00',advanceProof:'员工独立采购垫付回单（演示）'}),'2026-12-09 09:30','',true);
  const standaloneId=standaloneFlow.number;
  P.review(store,standaloneId,true,'独立采购预算及供应商核对通过。',true,'2026-12-09 09:40');
  const standaloneBill=P.reimbursementFor(f,standaloneId);
  P.auditBill(store,standaloneBill.id,true,{proofChecked:true,advanceChecked:true,personChecked:true},'2026-12-09 09:50');
  P.invoice(store,standaloneId,{number:'INV-'+standaloneId,time:'2026-12-09',title:f.companyTitle,supplier:standaloneFlow.supplierSnapshot.name,amount:raw(F.purchaseTotal(standaloneFlow.rows)),rows:structuredClone(standaloneFlow.rows),proof:'独立采购发票（演示）'},'2026-12-09 10:00');
  P.receive(store,standaloneId,{time:'2026-12-09',proof:'独立采购验收单（演示）',quality:'pass',note:'',rows:standaloneFlow.rows.map(r=>({qty:r.qty}))},'2026-12-09 10:05');
  for(const payment of P.paymentsFor(f,standaloneId))P.execute(store,payment.id,{amount:raw(payment.amount),account:'fa2',time:'2026-12-09T10:20',proof:'独立采购付款回单（演示）',note:'独立采购资金流水'},'2026-12-09 10:25','DEMO-'+standaloneId+'-'+payment.kind);
  standaloneFlow.demoLabel='独立采购 · 完整闭环（员工垫付＋公司直付，不计订单成本）';
  const salesAdvance=P.save(store,'',{supplier:'v3',owner:'陈会计',actor:'陈会计',time:'2026-12-10',rows:[{name:'销售本人垫付样品',spec:'销售作为实际垫付员工的报销演示',qty:'1',unit:'批',sku:null,scale:2,price:'50',note:'采购发起人为陈会计，实际垫付员工为林青'}],paymentTerms:'prepay',depositAmount:'0',invoiceRequired:false,advanceMode:'partial',employeeAmount:'20',supplierAmount:'30',employee:'EMP-003',advanceTime:'2026-12-10T09:00',advanceProof:'林青本人垫付回单（演示）',description:'销售本人垫付报销演示；采购发起人、订单销售员与实际垫付员工分别记录。'},'2026-12-10 09:00','',true);
  P.review(store,salesAdvance.number,true,'预算及供应商核对通过。',true,'2026-12-10 09:10');
  salesAdvance.demoLabel='销售本人垫付 · 独立采购（报销待核对）';
  const standaloneCancelled=P.save(store,'',standaloneBase('待取消独立采购 · 行政用品',[{name:'行政用品补给',spec:'尚未发生实际业务',qty:'1',unit:'批',sku:null,scale:2,price:'50',note:'用于采购取消演示'}],{supplier:'v3'}),'2026-12-09 11:00','',true);
  P.review(store,standaloneCancelled.number,true,'预算核对通过。',true,'2026-12-09 11:05');
  P.cancel(store,standaloneCancelled.number,{reason:'行政用品改为集中季度采购，本单尚未发生实际款项或收货。',actor:'陈会计',role:'财务',time:'2026-12-09 11:20'});
  standaloneCancelled.demoLabel='独立采购 · 已取消（无实际业务，原单号保留）';
  P.sync(store);
  const completed=store.orders.find(order=>order.id==='o3');
  completed.closed=null;
  completed.commissionSnapshot={sales:'10',agentSales:'20',agentCompany:'5',salesId:completed.salesId,salesperson:completed.salesperson,agent:completed.agent,agentId:'A-001',basis:'建单时确认的销售及代理比例（演示）',time:completed.created};
  F.complete(store,completed,{settlementAmount:'800',account:'fa1',time:'2026-12-02T16:20',proof:'订单完结结算回单（演示）',revision:completed.revision,actor:'陈会计',role:'财务'},'2026-12-02 16:20');
  F.bookOrder(store,completed,{source:'manual',actor:'陈会计',role:'财务',time:'2026-12-02 16:30'});
  // 跨月 10 天自动入账演示单：10 月 31 日完结 -> 11 月 10 日自动入账，提成归属 10 月完结月、11 月 15 日发放
  const crossMonthOrder={...structuredClone(o),id:'o7',number:'SO-20261031-007',customer:'云岫展陈设计',salesperson:'林青',salesId:'S-001',agent:'青禾代理 · A-001',currency:'CNY',total:'150000',tax:'0',invoice:'none',taxInput:'',payment:'全款',created:'2026-10-20 10:00',rows:[{source:'manual',name:'展厅定制主背景墙',spec:'跨月自动入账演示',qty:'1',price:'1500',unit:'项',scale:0,confirmed:true,note:'月末交付验收'}],note:'月末完结、满 10 天跨月自动入账演示单。',noteLogs:[],purchases:[],costs:[{id:'co-o7-1',name:'运输费',amount:'30000',source:null,time:'2026-10-30',actor:'陈会计',note:'跨城物流'}],receipts:[{id:'r-o7-1',amount:'150000',status:'effective',category:'全款收款',source:'finance',version:1,editLogs:[],account:structuredClone(store.accounts[1]),time:'2026-10-31T15:00',created:'2026-10-31 15:05',actor:'陈会计 · finance.chen',files:[{name:'r-o7-1-回单.svg',demo:true,status:'success'}],note:'客户全款到账',history:['陈会计 · 2026-10-31 15:05 财务直接录入生效']}],closed:null,cancelled:null,revision:0,commissionSnapshot:{sales:'10',agentSales:'20',agentCompany:'5',salesId:'S-001',salesperson:'林青',agentId:'A-001',agent:'青禾代理 · A-001',teamVersion:1,basis:'建单时读取团队档案 S-001 · 版本 1',time:'2026-10-20 10:00',actor:'sales.lin'}};
  store.orders.push(crossMonthOrder);
  F.complete(store,crossMonthOrder,{settlementAmount:'1500',account:'fa1',time:'2026-10-31T16:00',proof:'服务商 10 月末结算回单（演示）',note:'10 月 31 日完结，计划 11 月 10 日自动入账',revision:crossMonthOrder.revision,actor:'陈会计',role:'财务'},'2026-10-31 16:30');
  F.revisePendingBooking(store,crossMonthOrder,{settlementAmount:'1480',account:'fa1',time:'2026-10-31T16:00',proof:'服务商 10 月末结算回单（核对修订版）',note:'扣除服务商手续费差额 20 元',reason:'核对服务商最终结算单，扣除 20 元汇款手续费',expectedVersion:1,actor:'陈会计',role:'财务'},'2026-11-02 10:15');
  F.runAutoBooking(store,'2026-11-10 16:30',{orderId:'o7'});
  // 已完结待入账（到期且含历史失败原因演示，可修订、重试手动入账或触发自动入账）
  const pendingBookOrder={...structuredClone(o),id:'o8',number:'SO-20261201-008',customer:'屿白空间营造',salesperson:'林青',salesId:'S-001',agent:'青禾代理 · A-001',currency:'CNY',total:'220000',tax:'0',invoice:'none',taxInput:'',payment:'全款',created:'2026-11-28 09:30',rows:[{source:'manual',name:'模块化铝型材展柜',spec:'待入账修订与重试演示',qty:'2',price:'1100',unit:'套',scale:0,confirmed:true,note:'含现场定位安装'}],note:'待入账订单，支持入账前修订与手动／自动入账。',noteLogs:[],purchases:[],costs:[{id:'co-o8-1',name:'运输费',amount:'20000',source:null,time:'2026-12-01',actor:'陈会计',note:'专车运输'}],receipts:[{id:'r-o8-1',amount:'220000',status:'effective',category:'全款收款',source:'finance',version:1,editLogs:[],account:structuredClone(store.accounts[1]),time:'2026-12-01T11:00',created:'2026-12-01 11:05',actor:'陈会计 · finance.chen',files:[{name:'r-o8-1-回单.svg',demo:true,status:'success'}],note:'全款核对通过',history:['陈会计 · 2026-12-01 11:05 财务直接录入生效']}],closed:null,cancelled:null,revision:0,commissionSnapshot:{sales:'10',agentSales:'20',agentCompany:'5',salesId:'S-001',salesperson:'林青',agentId:'A-001',agent:'青禾代理 · A-001',teamVersion:1,basis:'建单时读取团队档案 S-001 · 版本 1',time:'2026-11-28 09:30',actor:'sales.lin'}};
  store.orders.push(pendingBookOrder);
  F.complete(store,pendingBookOrder,{settlementAmount:'2200',account:'fa1',time:'2026-12-01T13:30',proof:'服务商结算回单（演示）',note:'12 月 1 日完结，12 月 11 日到期自动入账',revision:pendingBookOrder.revision,actor:'陈会计',role:'财务'},'2026-12-01 14:00');
  F.runAutoBooking(store,'2026-12-11 14:00',{orderId:'o8',simulateFailure:'模拟自动入账时结算对账批次校验超时，请核对后重试或手动入账。'});
  // 销售员改绑代理后新单：周明（S-002）改绑至王美玲（AG-002）后创建；历史单 o5 仍冻结归青禾代理（A-001）
  const reboundAgentOrder={...structuredClone(o),id:'o9',number:'SO-20261209-009',customer:'沐光生活提案所',salesperson:'周明',salesId:'S-002',creator:'sales.zhou',agent:'王美玲 · AG-002',currency:'CNY',total:'180000',tax:'0',invoice:'none',taxInput:'',payment:'全款',created:'2026-12-09 09:30',rows:[{source:'manual',name:'实木中岛展桌',spec:'周明改绑至 AG-002 后订单',qty:'1',price:'1800',unit:'组',scale:0,confirmed:true,note:''}],note:'周明由青禾代理改绑至王美玲代理后的新订单。',noteLogs:[],purchases:[],costs:[{id:'co-o9-1',name:'安装费',amount:'30000',source:null,time:'2026-12-09',actor:'陈会计',note:'现场安装'}],receipts:[{id:'r-o9-1',amount:'180000',status:'effective',category:'全款收款',source:'finance',version:1,editLogs:[],account:structuredClone(store.accounts[1]),time:'2026-12-09T10:30',created:'2026-12-09 10:35',actor:'陈会计 · finance.chen',files:[{name:'r-o9-1-回单.svg',demo:true,status:'success'}],note:'全款到账',history:['陈会计 · 2026-12-09 10:35 财务直接录入生效']}],closed:null,cancelled:null,revision:0,commissionSnapshot:{sales:'12',agentSales:'15',agentCompany:'4',salesId:'S-002',salesperson:'周明',agentId:'AG-002',agent:'王美玲 · AG-002',teamVersion:2,basis:'建单时读取团队档案 S-002 · 版本 2（已改绑至 AG-002）',time:'2026-12-09 09:30',actor:'sales.zhou'}};
  store.orders.push(reboundAgentOrder);
  F.complete(store,reboundAgentOrder,{settlementAmount:'1800',account:'fa1',time:'2026-12-09T15:00',proof:'服务商结算回单（演示）',note:'计划 2026-12-19 自动入账',revision:reboundAgentOrder.revision,actor:'陈会计',role:'财务'},'2026-12-09 15:30');
  // 已取消订单演示单：含取消前有效订金与待审尾款（已作废留痕），以及独立保留的已审批采购单（可显式解除关联）
  const cancelledOrder={...structuredClone(o),id:'o10',number:'SO-1151205-010',customer:'南风概念书店',salesperson:'林青',salesId:'S-001',creator:'sales.lin',agent:'青禾代理 · A-001',currency:'TWD',total:'600000',tax:'30000',invoice:'rate',taxInput:'5',payment:'订金加尾款',created:'2026-12-05 10:00',rows:[{...structuredClone(o.rows[0]),qty:'1',price:'6000',note:'原定展架方案'}],note:'客户门店装修延期导致取消订单。',noteLogs:[],purchases:[],costs:[],receipts:[{id:'r-o10-1',amount:'200000',status:'effective',category:'订金',source:'sales',version:1,editLogs:[],account:structuredClone(store.accounts[0]),time:'2026-12-05T14:00',created:'2026-12-05 14:05',actor:'林青 · sales.lin',files:[{name:'r-o10-1-订金回单.svg',demo:true,status:'success'}],note:'首期订金',history:['陈会计 · 2026-12-05 15:00 审核通过']},{id:'r-o10-2',amount:'430000',status:'pending',category:'尾款',source:'sales',version:1,editLogs:[],account:structuredClone(store.accounts[0]),time:'2026-12-06T09:00',created:'2026-12-06 09:05',actor:'林青 · sales.lin',files:[{name:'r-o10-2-尾款回单.svg',demo:true,status:'success'}],note:'尾款待审',history:['2026-12-06 09:05 销售提交待审核']}],closed:null,cancelled:null,revision:0,commissionSnapshot:{sales:'10',agentSales:'20',agentCompany:'5',salesId:'S-001',salesperson:'林青',agentId:'A-001',agent:'青禾代理 · A-001',teamVersion:1,basis:'建单时读取团队档案 S-001 · 版本 1',time:'2026-12-05 10:00',actor:'sales.lin'}};
  store.orders.push(cancelledOrder);
  const cancelledOrderPurchase=P.save(store,cancelledOrder.id,{supplier:'v1',owner:'王采购',actor:'王采购',time:'2026-12-05',thirdPartyNumber:'1688-CANCEL-010',rows:[{name:'三门金属置物柜',spec:'砂岩白 · 宽 1,200 mm',qty:'1',unit:'座',sku:'CAB-3D-SD',scale:0,price:'450',note:'已向工厂下单备料',origin:'SO-1151205-010 · 第 1 项'}],paymentTerms:'prepay',depositAmount:'0',invoiceRequired:false,advanceMode:'none',employeeAmount:'0',supplierAmount:'450',description:'南风书店原订单备货采购，原订单取消后独立保留'},'2026-12-05 16:00','PO-20261205-0001',true);
  P.review(store,P.key(cancelledOrder,cancelledOrderPurchase),true,'预算及供应商核对通过。',true,'2026-12-05 16:30');
  window.OrderModel.cancelOrder(cancelledOrder,{reason:'客户门店装修延期半年，双方确认取消原订单。',actor:'林青 · sales.lin',role:'销售',time:'2026-12-06 11:20'});
  const commissionScenes=[
    {suffix:'001',label:'未归集',person:'陈雅婷',salesId:'SP-001',profit:'100000'},
    {suffix:'002',label:'月度待全额发放',person:'黄柏翰',salesId:'SP-002',profit:'80000',batch:true,paid:'0'},
    {suffix:'003',label:'已付清',person:'吴佳蓉',salesId:'SP-003',profit:'60000',batch:true,paid:'all'},
    {suffix:'004',label:'已发含问题单',person:'林志明',salesId:'SP-005',profit:'100000',batch:true,paid:'all'},
    {suffix:'005',label:'亏损无需发放',person:'张承恩',salesId:'SP-004',profit:'-10000',noAgent:true},
    {suffix:'006',label:'林青本人已发工资演示',person:'林青',salesId:'S-001',profit:'60000',batch:true,paid:'all'}
  ];
  for(const scene of commissionScenes){
    const number='SO-CM-202611-'+scene.suffix,income=100000n+BigInt(scene.profit),order={...structuredClone(o),id:'cm'+scene.suffix,number,customer:'提成场景 · '+scene.label,salesperson:scene.person,salesId:scene.salesId,agent:scene.noAgent?'无代理':scene.salesId==='S-001'?'青禾代理 · A-001':'提成演示代理 · CM-AG-'+scene.suffix,currency:'CNY',total:income.toString(),rows:[{source:'manual',name:'月度提成订单样例',spec:scene.label,qty:'1',price:raw(income),unit:'项',scale:0,confirmed:true}],tax:'0',invoice:'none',purchases:[],costs:[{id:'CM-COST-'+scene.suffix,name:'订单成本',amount:'100000',source:null,time:'2026-11-20',actor:'陈会计'}],receipts:[{id:'CM-RECEIPT-'+scene.suffix,amount:income.toString(),status:'effective',category:'全款收款',source:'finance',version:1,editLogs:[],account:structuredClone(store.accounts[1]),time:'2026-11-20T09:00',created:'2026-11-20 09:05',actor:'陈会计 · finance.chen',files:[{name:`CM-${scene.suffix}-回单.svg`,demo:true,status:'success'}],note:'提成场景收款',history:['陈会计 · 2026-11-20 09:05 财务直接录入生效']}],closed:null,cancelled:null,noteLogs:[],created:'2026-11-10 09:00',commissionSnapshot:{sales:'10',agentSales:'20',agentCompany:'5',salesId:scene.salesId,salesperson:scene.person,agent:scene.noAgent?null:(scene.salesId==='S-001'?'青禾代理 · A-001':'提成演示代理 · CM-AG-'+scene.suffix),agentId:scene.noAgent?null:(scene.salesId==='S-001'?'A-001':'CM-AG-'+scene.suffix),basis:'建单时确认的销售及代理比例（演示）',time:'2026-11-10 09:00'}};
    store.orders.push(order);
    F.complete(store,order,{settlementAmount:raw(income),account:'fa1',time:'2026-11-20T10:00',proof:'订单完结结算回单（演示）',revision:order.revision,actor:'陈会计',role:'财务'},'2026-11-20 10:00');
    F.bookOrder(store,order,{source:'manual',actor:'陈会计',role:'财务',time:'2026-11-20 10:10'});
    if(scene.batch)for(const role of ['sales','agent']){
      const e=f.entitlements.find(e=>e.completion===number&&e.role===role);
      const teamProfile=role==='sales'&&(typeof window!=='undefined'&&window.TeamDemoData?.salespeople?.find(s=>s.id===F.personKey(e)));
      const seededBase=role==='sales'?(String(teamProfile?.baseSalary||'').trim()||'3000'):'0';
      const batch=F.generate(f,role,'2026-11',F.personKey(e),'2026-12-12 10:00',{baseSalary:seededBase,profileVersion:teamProfile?.version||1,generationSource:'auto',generatedBy:role==='sales'?'月度工资自动任务':'财务月度结算',generatedRole:role==='sales'?'系统任务':'财务'});
      batch.recipient={holder:e.person,bank:'演示银行',number:'0000123456'};
      f.requests.push({source:batch.id,status:'待付款',recipient:structuredClone(batch.recipient),note:'收款资料与整单金额已复核',time:'2026-12-12 10:00',reviewer:'陈会计',reviewerRole:'财务'});
      batch.history.push({time:'2026-12-12 10:00',actor:'陈会计',role:'财务',eventType:'review-approve',action:'收款资料核对并复核通过',reason:'收款资料与整单金额已复核，待次月 15 日整单发放'});
      if(scene.paid==='all'){
        const source={id:batch.id,amount:batch.amount,recipient:batch.recipient,batch,type:role==='sales'?'销售工资':'代理佣金',party:batch.person,order:number};
        const payment=F.pay(f,source,{amount:raw(batch.amount),account:'fa1',time:'2026-12-15T11:00',proof:'次月 15 日整单发放银行回单（演示）'},'2026-12-15 11:00','DEMO-PAYOUT-'+scene.suffix+'-'+role);
        payment.allocations=F.allocate(F.payoutEntries(batch),BigInt(batch.amount));
        batch.history.push({time:'2026-12-15 11:00',actor:'陈会计',role:'财务',eventType:'payment',amount:batch.amount,proof:payment.proof,ledgerId:payment.id,action:'登记实际整单发放',reason:`流水 ${payment.id} · 实付 ${raw(batch.amount)} CNY · 次月 15 日整单发放银行回单（演示）`});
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
    // 样例 4：未完结订单问题草稿（人民币损失留空待确认，不自动转为 0、不计损、不伪造利润）
    PO.save(store,{number:'PRB-202612-004',orderId:'o5',title:'交期延误风险跟进',type:'交期延误',discoveredDate:'2026-12-08',description:'定制件排产顺延 3 天，正与客户沟通是否需要折让，人民币损失待核实确认。',reason:'待核实',handlingNote:'已通知客户最新出货排期。',attachments:[],saleLossAmount:'',cnyLossAmount:'',lossComposition:'待确认',lossSourceType:'new',needCompensation:false,deductCommission:false,submit:false},'2026-12-08 10:00','林青');
    // 样例 5：例外扣销售提成（仅形成待处理责任记录，不改原提成 48 或原工资 3,048）
    const p5=PO.save(store,{number:'PRB-202612-005',orderId:'cm003',title:'下单尺寸录入失误返工损失',type:'质量异常',discoveredDate:'2026-12-07',description:'业务下单规格录错导致重做返工，人民币损失 CNY 120，无需另赔客户；例外决定扣除销售提成 CNY 30（待处理）。',reason:'销售录单尺寸未二次复核',handlingNote:'已完成重做交付，责任扣成记录待后续薪资执行机制衔接。',attachments:['返工确认单.pdf（演示）'],saleLossAmount:'120',cnyLossAmount:'120',lossComposition:'返工材料与加工损失 CNY 120.00',lossSourceType:'new',needCompensation:false,deductCommission:true,deductAmount:'30',deductReason:'经负责人确认，因录单失误例外扣除销售提成 CNY 30（仅记录待处理）',submit:true},'2026-12-07 09:00','陈会计');
    PO.confirm(store,p5.id,{confirmNote:'确认新增损失 120.00 及例外扣提成 30.00（待处理），原工资与代理佣金保持不变'},'2026-12-07 11:00','陈会计');
  }
  return f;
};
