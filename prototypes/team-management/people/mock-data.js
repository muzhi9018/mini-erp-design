window.TeamDemoData = {
  accounts: [
    {id:'U-SALES-LIN',name:'林青',login:'sales.lin',status:'ENABLED'},
    {id:'U-001', name:'陈雅婷', login:'yating.chen', status:'ENABLED'},
    {id:'U-002', name:'林志明', login:'zhiming.lin', status:'ENABLED'},
    {id:'U-003', name:'王美玲', login:'meiling.wang', status:'ENABLED'},
    {id:'U-004', name:'张家豪', login:'jiahao.zhang', status:'DISABLED'},
    {id:'U-005', name:'李文杰', login:'wenjie.li', status:'ENABLED'}
  ],
  agents: [
    {id:'A-001',name:'青禾代理',phone:'',status:'ENABLED',account:'',note:'订单与提成衔接演示档案。',version:1,created:'2026-12-01 09:00',updated:'2026-12-01 09:00',logs:[]},
    {id:'AG-001', name:'林志明', phone:'+886 912 345 678', status:'ENABLED', account:'U-002', note:'北区合作代理。', version:1, created:'2026-11-24 09:30', updated:'2026-12-01 09:20', logs:[]},
    {id:'AG-002', name:'王美玲', phone:'+886 933 620 188', status:'ENABLED', account:'U-003', note:'中区合作代理。', version:1, created:'2026-11-25 10:00', updated:'2026-11-30 15:40', logs:[]},
    {id:'AG-003', name:'张家豪', phone:'+886 975 200 316', status:'DISABLED', account:'U-004', note:'暂时停止新增合作，保留原有关系。', version:1, created:'2026-11-25 11:00', updated:'2026-11-29 16:20', logs:[]},
    {id:'AG-004', name:'李文杰', phone:'02-2778-6900 分机 12', status:'ENABLED', account:'', note:'', version:1, created:'2026-11-27 09:00', updated:'2026-11-28 11:50', logs:[]}
  ],
  salespeople: [
    {id:'S-001',name:'林青',phone:'',status:'ENABLED',commission:'10',baseSalary:'3000',agent:'A-001',share:'20',profit:'5',account:'U-SALES-LIN',note:'与订单演示账号一致；新订单保存本次比例快照。',version:1,created:'2026-12-01 09:00',updated:'2026-12-01 09:00',logs:[]},
    {id:'S-002',name:'周明',phone:'',status:'ENABLED',commission:'12',baseSalary:'3000',agent:'AG-002',share:'15',profit:'4',account:'',note:'已改绑至王美玲（AG-002），与订单演示数据一致。',version:2,created:'2026-11-28 09:30',updated:'2026-12-09 09:30',logs:[]},
    {id:'SP-001', name:'陈雅婷', phone:'+886 922 180 568', status:'ENABLED', commission:'10', baseSalary:'3000', agent:'AG-001', share:'20', profit:'5', account:'U-001', note:'北区销售联络窗口。', version:2, created:'2026-11-24 10:20', updated:'2026-12-01 10:35', logs:[{time:'2026-12-01 10:35', actor:'设计演示员', action:'调整提成配置', changes:[{key:'commission', before:'8', after:'10'}]}]},
    {id:'SP-002', name:'黄柏翰', phone:'+886 936 780 215', status:'ENABLED', commission:'8', baseSalary:'3000', agent:'AG-001', share:'15', profit:'3', account:'', note:'与陈雅婷归属同一代理，分配配置分别维护。', version:1, created:'2026-11-25 09:10', updated:'2026-11-30 16:20', logs:[]},
    {id:'SP-003', name:'吴佳蓉', phone:'021-6200-8800', status:'ENABLED', commission:'12.5', baseSalary:'3000', agent:'AG-002', share:'10.5', profit:'2.25', account:'', note:'', version:1, created:'2026-11-26 10:30', updated:'2026-11-30 11:10', logs:[]},
    {id:'SP-004', name:'张承恩', phone:'+886 910 650 330', status:'ENABLED', commission:'0', baseSalary:'3000', agent:'', share:null, profit:null, account:'', note:'暂未关联代理。', version:1, created:'2026-11-26 14:30', updated:'2026-11-29 14:30', logs:[]},
    {id:'SP-005', name:'林志明', phone:'+886 912 345 678', status:'ENABLED', commission:'9', baseSalary:'3000', agent:'AG-003', share:'18', profit:'4', account:'U-002', note:'同时拥有销售员与代理档案，资料独立维护。', version:1, created:'2026-11-27 10:00', updated:'2026-11-29 10:00', logs:[]},
    {id:'SP-006', name:'黄柏翰', phone:'+886 936 780 215', status:'DISABLED', commission:'8', baseSalary:'', agent:'AG-001', share:'0', profit:'0', account:'U-004', note:'同名同电话的独立档案，以档案 ID 区分；基本工资暂未配置。', version:1, created:'2026-11-27 16:00', updated:'2026-11-28 16:10', logs:[]},
    {id:'SP-007', name:'李思妤', phone:'', status:'ENABLED', commission:'6', baseSalary:'0', agent:'', share:null, profit:null, account:'U-099', note:'保留原账号关联记录，当前账号不可查询；基本工资显式配置为 0。', version:1, created:'2026-11-28 09:20', updated:'2026-11-28 09:20', logs:[]}
  ]
};
