const assert = require('node:assert/strict');
const {test} = require('node:test');
const M = require('./model.js').TeamModel;
const original = {id:'SP-1',name:'甲',phone:'',note:'',status:'DISABLED',commission:'10',agent:'AG-1',share:'20',profit:'5',account:'U-1',version:1};
const store = {agents:[{id:'AG-1',status:'DISABLED'},{id:'AG-2',status:'ENABLED'}],accounts:[{id:'U-1',status:'DISABLED'},{id:'U-2',status:'ENABLED'}],salespeople:[original]};

test('比例严格区分零、缺失、范围与两位小数，不静默舍入', () => {
  for (const value of ['0','100','10.5','10.25','0.01','100.00']) assert.equal(M.ratioError(value),'',value);
  for (const value of ['',null,undefined,'-1','100.01','1.001','NaN','Infinity','1e1','abc']) assert.notEqual(M.ratioError(value),'',String(value));
});

test('首次关联默认零，替换重新填写，解除同时清空，两项60%可并存', () => {
  const draft={...original,agent:'',share:null,profit:null};
  M.setAgent(draft,'AG-2');
  assert.equal(draft.share,'0');
  M.setAgent(draft,'AG-1');
  assert.equal(draft.share,''); assert.equal(draft.profit,'');
  M.setAgent(draft,'');
  assert.equal(draft.share,null); assert.equal(draft.profit,null);
  M.setAgent(draft,'AG-2',original.agent);
  assert.equal(draft.share,'');
  assert.deepEqual(M.validate('salespeople',{...original,share:'60',profit:'60'},original,store),{});
});

test('保留停用代理与账号可编辑电话，新绑定停用对象受阻', () => {
  assert.deepEqual(M.validate('salespeople',{...original,phone:'02-1234'},original,store),{});
  const errors=M.validate('salespeople',{...original,id:'SP-2'},null,store);
  assert.ok(errors.agent); assert.ok(errors.account);
});

test('普通维护只提取授权字段，新增自身提成为0且代理为空', () => {
  const input={...original,name:'  乙  ',commission:'90',agent:'',share:null,profit:null,account:'U-2',status:'ENABLED'};
  const prepared=M.prepare('salespeople',original,input,M.profiles.basic);
  assert.equal(prepared.name,'乙'); assert.equal(prepared.commission,'10');
  assert.equal(prepared.agent,'AG-1'); assert.equal(prepared.share,'20');
  assert.equal(prepared.account,'U-1'); assert.equal(prepared.status,'DISABLED');
  const created=M.prepare('salespeople',null,input,M.profiles.basic);
  assert.equal(created.commission,'0'); assert.equal(created.agent,'');
  assert.equal(created.share,null); assert.equal(created.profit,null);
  assert.equal(created.account,'');
});

test('同类账号绑定包含停用档案，异类可使用同一账号；代理不接收比例字段', () => {
  const errors=M.validate('salespeople',{...original,id:'SP-2',agent:'AG-2',account:'U-1'},null,store);
  assert.match(errors.account,/已关联销售员档案/);
  const agent=M.prepare('agents',null,{name:'代理甲',phone:'',note:'',account:'U-2',commission:'80',agent:'AG-2'},M.profiles.full);
  assert.equal(agent.commission,undefined); assert.equal(agent.agent,undefined);
  assert.deepEqual(M.validate('agents',agent,null,{...store,salespeople:[{...original,account:'U-2'}]}),{});
  assert.deepEqual(M.editable('salespeople',M.profiles.basicRead),['name','phone','note']);
});

test('代理本人从账号确定归属，只读取自己的销售与两项分配比例', () => {
  const data={accounts:[{id:'U-A',status:'ENABLED'},{id:'U-B',status:'ENABLED'}],agents:[{id:'AG-A',account:'U-A',status:'ENABLED',name:'代理甲'},{id:'AG-B',account:'U-B',status:'ENABLED',name:'代理乙'}],salespeople:[
    {id:'SP-A',agent:'AG-A',name:'销售甲',status:'ENABLED',share:'20',profit:'5',commission:'10',account:'private',note:'private'},
    {id:'SP-B',agent:'AG-A',name:'销售乙',status:'DISABLED',share:'15',profit:'3'},
    {id:'SP-C',agent:'AG-B',account:'U-A',name:'销售丙',status:'ENABLED',share:'30',profit:'8'}
  ]};
  const result=M.ownSales(data,'U-A',M.profiles.agentSelf);
  assert.equal(result.state,'ready');
  assert.deepEqual(result.people,[{id:'SP-A',name:'销售甲',status:'ENABLED',share:'20',profit:'5'},{id:'SP-B',name:'销售乙',status:'DISABLED',share:'15',profit:'3'}]);
  assert.deepEqual(M.editable('salespeople',M.profiles.agentSelf),[]);
  data.salespeople[0].agent='AG-B';
  assert.deepEqual(M.ownSales(data,'U-A',M.profiles.agentSelf).people.map(item=>item.id),['SP-B']);
  assert.deepEqual(M.ownSales(data,'U-B',M.profiles.agentSelf).people.map(item=>item.id),['SP-A','SP-C']);
});

test('本人列表在无权限、未绑定、账号或代理停用、重复绑定时不回退为全量销售', () => {
  const data={accounts:[{id:'U-1',status:'ENABLED'}],agents:[],salespeople:[original]};
  assert.deepEqual(M.ownSales(data,'U-1',M.profiles.agentOnly),{state:'forbidden',people:[]});
  assert.deepEqual(M.ownSales(data,'U-1',M.profiles.agentSelf),{state:'unbound',people:[]});
  assert.equal(M.ownSales(data,'',M.profiles.agentSelf).state,'unavailable');
  data.agents=[{id:'AG-1',account:'U-1',status:'DISABLED'}];
  assert.deepEqual(M.ownSales(data,'U-1',M.profiles.agentSelf),{state:'unavailable',people:[]});
  data.agents[0].status='ENABLED'; data.accounts[0].status='DISABLED';
  assert.deepEqual(M.ownSales(data,'U-1',M.profiles.agentSelf),{state:'unavailable',people:[]});
  data.accounts[0].status='ENABLED'; data.agents.push({...data.agents[0],id:'AG-2'});
  assert.deepEqual(M.ownSales(data,'U-1',M.profiles.agentSelf),{state:'unavailable',people:[]});
});
