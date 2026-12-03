window.OrderDemoData = (() => {
  const accounts = [
    {id:'a1',title:'公司一号收款账户',number:'001234567890',holder:'築綠商业设备有限公司',code:'004',bank:'台湾银行',branch:'板桥分行',enabled:true},
    {id:'a2',title:'公司大陆收款账户',number:'002880018800',holder:'築绿商业设备有限公司',code:'0105',bank:'建设银行',branch:'上海长宁支行',enabled:true},
    {id:'a3',title:'旧项目专用账户',number:'0009887766',holder:'築綠商业设备有限公司',code:'012',bank:'台北富邦银行',branch:'中山分行',enabled:false}
  ];
  const costItems = [{id:'purchase',name:'采购成本',note:'系统来源 · 按关联采购单归集',system:true,enabled:true},{id:'c1',name:'运输费',note:'订单运输及配送费用',enabled:true},{id:'c2',name:'安装费',note:'现场安装及施工费用',enabled:true},{id:'c3',name:'包装费',note:'额外包装材料费用',enabled:false}];
  const cabinetSnapshot = {id:'CAB-3D-SD',productId:'CAB-3D-SD',name:'三门金属置物柜',model:'LM-03',spec:'砂岩白 · 宽 1,200 mm',category:'储物设备',unit:'座',scale:0,price:'4850.00',currency:'TWD',stock:18,productVersion:1,skuVersion:1,productImages:[{id:'order-cabinet-v1',src:'../assets/images/demo-cabinet.svg',cover:true}],skuImages:[]};
  const shelfSnapshot = {id:'SHE-4L-WH',productId:'SHE-4L-WH',name:'四层展示架',model:'DS-400',spec:'暖白 · 四层',category:'展示道具',unit:'组',scale:0,price:'120.00',currency:'CNY',stock:18,productVersion:1,skuVersion:1,productImages:[{id:'order-shelf-main-v1',src:'../assets/images/demo-shelf.svg',cover:true}],skuImages:[{id:'order-shelf-sku-v1',src:'../assets/images/demo-shelf.svg',cover:true}]};
  const row = {source:'sku',sku:'CAB-3D-SD',name:'三门金属置物柜',spec:'砂岩白 · 宽 1,200 mm',unit:'座',scale:0,qty:'2',price:'5000',confirmed:true,version:1,skuVersion:1,snapshot:cabinetSnapshot,note:''};
  const receipt = (id, amount, status, category, source = 'sales') => ({id,amount,status,category,source,account:{...accounts[0]},time:'2026-12-02T10:30',created:'2026-12-02 10:32',actor:source === 'sales' ? '林青 · sales.lin' : '陈会计 · finance.chen',files:[{name:`${id}-银行回单.svg`,demo:true,status:'success'}],note:'客户转账',history:status === 'rejected' ? ['陈会计 · 2026-12-02 11:00 驳回：凭证金额不清晰，请重新上传。'] : status === 'effective' ? ['陈会计 · 2026-12-02 11:00 审核通过'] : []});
  const base = {salesperson:'林青',salesId:'S-001',agent:'青禾代理 · A-001',creator:'sales.lin',created:'2026-12-01 09:30',currency:'TWD',customer:'向野展示设计',contact:'陈怡君',phone:'02-5550-0128',recipient:'陈怡君',recipientPhone:'02-5550-0128',address:'新北市板桥区文景路二段 128 号 6 楼',payment:'订金加尾款',invoice:'rate',taxInput:'5',total:'1000000',tax:'50000',rows:[row],note:'请在送货前一天联系收货人。',quote:null,receipts:[],costs:[],purchases:[],revision:0,closed:null};
  const costs = [{id:'co1',name:'采购成本',amount:'100000',source:'PO-1151201-001',time:'2026-12-02',actor:'采购完成样例'},{id:'co2',name:'采购成本',amount:'50000',source:'PO-1151201-002',time:'2026-12-02',actor:'采购完成样例'},{id:'co3',name:'运输费',amount:'10000',source:null,time:'2026-12-02',actor:'陈会计',note:'首批配送'}];
  const purchases = [{number:'PO-1151201-001',state:'已完成',amount:'100000'},{number:'PO-1151201-002',state:'已完成',amount:'50000'}];
  const clone = value => JSON.parse(JSON.stringify(value));
  const orders = [
    {...clone(base),id:'o1',number:'SO-1151201-001',receipts:[receipt('r1','300000','effective','订金'),receipt('r2','750000','pending','尾款')],costs:clone(costs),purchases:[...clone(purchases),{number:'PO-1151202-006',state:'待完成',amount:'30000'}]},
    {...clone(base),id:'o2',number:'SO-1151201-002',customer:'序物工作室',agent:'无代理',receipts:[receipt('r3','1000000','effective','订金'),receipt('r4','50000','effective','尾款','finance')],costs:clone(costs),purchases:clone(purchases)},
    {...clone(base),id:'o3',number:'SO-20261201-003',currency:'CNY',customer:'禾木设计事务所',payment:'全款',invoice:'none',taxInput:'',total:'80000',tax:'0',rows:[{...row,name:'四层展示架',sku:'SHE-4L-WH',spec:shelfSnapshot.spec,snapshot:clone(shelfSnapshot),qty:'4',price:'200',unit:'组'}],receipts:[{...receipt('r5','80000','effective','全款收款','finance'),account:{...accounts[1]}}],costs:[{id:'co4',name:'采购成本',amount:'50000',source:'PO-20261201-003',time:'2026-12-02',actor:'采购完成样例'}],closed:{amount:'80000',profit:'30000',purchase:'50000',other:'0',total:'50000',reference:'1000000',rateSource:'自动推导',actor:'陈会计',time:'2026-12-02 16:20'}},
    {...clone(base),id:'o4',number:'SO-20261202-004',created:'2026-12-02 09:30',currency:'CNY',customer:'松岸商业设计',payment:'货到付款',invoice:'none',taxInput:'',total:'120000',tax:'0',rows:[{source:'manual',name:'定制展示台',spec:'按确认图制作',unit:'套',scale:6,qty:'1',price:'1200',confirmed:true}],receipts:[{...receipt('r6','120000','rejected','货到付款收款'),account:{...accounts[1]}}]},
    {...clone(base),id:'o5',number:'SO-1151202-005',created:'2026-12-02 10:00',salesperson:'周明',salesId:'S-002',creator:'sales.zhou',customer:'日和生活选物',receipts:[]}
  ];
  return {accounts,costItems,orders};
})();
