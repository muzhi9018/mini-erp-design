(function (host) {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const ratioKeys = ['commission', 'share', 'profit'];
  const salaryKeys = ['baseSalary'];
  const fields = ['name', 'phone', 'note', 'commission', 'baseSalary', 'agent', 'share', 'profit', 'account'];
  const profiles = {
    full: {salesRead:true, salesWrite:true, salesStatus:true, agentRead:true, agentWrite:true, agentStatus:true, rateRead:true, rateWrite:true, salaryRead:true, salaryWrite:true, accountWrite:true, ownSalesRead:true},
    basic: {salesRead:true, salesWrite:true, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:false, rateRead:false, rateWrite:false, salaryRead:false, salaryWrite:false, accountWrite:false},
    basicRead: {salesRead:true, salesWrite:true, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:false, rateRead:true, rateWrite:false, salaryRead:false, salaryWrite:false, accountWrite:false},
    salaryRead: {salesRead:true, salesWrite:true, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:false, rateRead:true, rateWrite:false, salaryRead:true, salaryWrite:false, accountWrite:false},
    readonly: {salesRead:true, salesWrite:false, salesStatus:false, agentRead:true, agentWrite:false, agentStatus:false, rateRead:true, rateWrite:false, salaryRead:true, salaryWrite:false, accountWrite:false},
    agentOnly: {salesRead:false, salesWrite:false, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:true, rateRead:false, rateWrite:false, salaryRead:false, salaryWrite:false, accountWrite:false},
    agentSelf: {ownSalesRead:true},
    none: {}
  };
  function ownSales(store, userId, permission) {
    const denied = state => ({state, people:[]});
    if (!permission.ownSalesRead) return denied('forbidden');
    const user = userId && store.accounts.find(item => item.id === userId);
    if (!user || user.status !== 'ENABLED') return denied('unavailable');
    const agents = store.agents.filter(item => item.account === userId);
    if (!agents.length) return denied('unbound');
    if (agents.length !== 1 || agents[0].status !== 'ENABLED') return denied('unavailable');
    const agent = agents[0];
    const people = store.salespeople.filter(item => item.agent === agent.id).map(({id,name,status,share,profit}) => ({id,name,status,share,profit}));
    return {state:'ready', agent:{id:agent.id,name:agent.name}, people};
  }
  function ratioError(value) {
    const text = String(value ?? '').trim();
    if (!text) return '请填写比例，0% 请明确输入 0。';
    if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) > 100) return '请输入 0～100 的数字，最多两位小数。';
    return '';
  }
  function baseSalaryError(value) {
    const text = String(value ?? '').trim();
    if (!text) return '';
    if (!/^\d{1,14}(\.\d{1,2})?$/.test(text)) return '请输入非负人民币金额，最多两位小数；留空表示未配置，0 请显式填写。';
    return '';
  }
  function salaryCents(value) {
    const text = String(value ?? '').trim();
    if (!text || baseSalaryError(text)) return null;
    const [whole, fraction = ''] = text.split('.');
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  }
  function formatSalary(value) {
    const cents = salaryCents(value);
    if (cents === null) return '';
    return `CNY ${(cents / 100n).toLocaleString('en-US')}.${String(cents % 100n).padStart(2, '0')}`;
  }
  function setAgent(draft, agent) {
    if (draft.agent === agent) return;
    draft.agent = agent;
    draft.share = draft.profit = !agent ? null : '';
  }
  function editable(kind, permission) {
    const keys = permission[kind === 'salespeople' ? 'salesWrite' : 'agentWrite'] ? ['name','phone','note'] : [];
    if (kind === 'salespeople' && permission.salesWrite && permission.rateWrite) keys.push('commission','agent','share','profit');
    if (kind === 'salespeople' && permission.salesWrite && permission.salaryWrite) keys.push('baseSalary');
    if (keys.length && permission.accountWrite) keys.push('account');
    return keys;
  }
  function prepare(kind, original, draft, permission) {
    const next = original ? copy(original) : {status:'ENABLED', name:'', phone:'', note:'', account:'', ...(kind === 'salespeople' ? {commission:'', baseSalary:'', agent:'', share:null, profit:null} : {})};
    if (kind === 'salespeople' && next.baseSalary === undefined) next.baseSalary = '';
    for (const key of editable(kind, permission)) next[key] = draft[key];
    next.name = next.name.trim();
    if (kind === 'salespeople') {
      next.baseSalary = String(next.baseSalary ?? '').trim();
      if (!next.agent) next.share = next.profit = null;
    }
    return next;
  }
  function validate(kind, next, original, store) {
    const errors = {};
    if (!next.name || [...next.name].length > 128) errors.name = '请填写 1～128 个字符的名称。';
    if ([...next.phone].length > 64) errors.phone = '联系电话最多 64 个字符。';
    if ([...next.note].length > 1000) errors.note = '备注最多 1000 个字符。';
    if (kind === 'salespeople') {
      errors.commission = ratioError(next.commission);
      errors.baseSalary = baseSalaryError(next.baseSalary);
      if (next.agent) {
        const agent = store.agents.find(item => item.id === next.agent);
        if (!agent || (agent.status !== 'ENABLED' && original?.agent !== next.agent)) errors.agent = '所选代理已停用或不可用，请重新选择。';
        errors.share = ratioError(next.share);
        errors.profit = ratioError(next.profit);
      }
    }
    if (next.account) {
      const account = store.accounts.find(item => item.id === next.account);
      if ((!account || account.status !== 'ENABLED') && original?.account !== next.account) errors.account = '所选账号已停用或不可用，请重新选择。';
      const occupied = store[kind].find(item => item.account === next.account && item.id !== original?.id);
      if (occupied) errors.account = `该账号已关联${kind === 'salespeople' ? '销售' : '代理'}档案 ${occupied.id}（${occupied.name}），请先解除原绑定。`;
    }
    return Object.fromEntries(Object.entries(errors).filter(([,message]) => message));
  }
  function orderIdentity(store,login,time) {
    const account=store.accounts.find(a=>a.login===login&&a.status==='ENABLED'),people=store.salespeople.filter(s=>s.account===account?.id&&s.status==='ENABLED');
    if(!account||people.length!==1)throw Error('当前账号须绑定唯一启用的销售档案后才能建单。');
    const s=people[0],linkedAgent=s.agent?store.agents.find(a=>a.id===s.agent):null;
    if(s.agent&&!linkedAgent)throw Error('销售员代理资料缺失，请先核对团队档案。');
    const activeAgent=linkedAgent&&linkedAgent.status==='ENABLED'?linkedAgent:null;
    if(ratioError(s.commission)||(activeAgent&&(ratioError(s.share)||ratioError(s.profit))))throw Error('团队提成比例缺失或无效，请先补正档案。');
    const basis=linkedAgent&&!activeAgent
      ?`建单时读取团队档案 ${s.id} · 版本 ${s.version}（所属代理 ${linkedAgent.id} 已停用，本单不挂代理且无佣金）`
      :`建单时读取团队档案 ${s.id} · 版本 ${s.version}`;
    return {salesperson:s.name,salesId:s.id,agent:activeAgent?`${activeAgent.name} · ${activeAgent.id}`:'无代理',commissionSnapshot:{sales:s.commission,agentSales:activeAgent?s.share:null,agentCompany:activeAgent?s.profit:null,salesId:s.id,salesperson:s.name,agentId:activeAgent?.id||null,agent:activeAgent?`${activeAgent.name} · ${activeAgent.id}`:null,teamVersion:s.version,basis,time,actor:login}};
  }
  function resolveSales(store,login){
    const account=(store.accounts||[]).find(a=>a.login===login);
    if(!account)return {state:'unbound',login,reason:'当前演示登录账号未关联销售档案。'};
    if(account.status!=='ENABLED')return {state:'disabled',account,login,reason:'当前演示登录账号已停用。'};
    const bound=(store.salespeople||[]).filter(s=>s.account===account.id);
    if(!bound.length)return {state:'unbound',account,login,reason:'当前演示登录账号未绑定销售档案。'};
    if(bound.length!==1)return {state:'ambiguous',account,login,reason:'当前演示登录账号绑定了多份销售档案，请先核对。'};
    const salesperson=bound[0];
    if(salesperson.status!=='ENABLED')return {state:'inactive',account,salesperson,login,reason:'当前绑定销售档案已停用，历史订单仍保留原归属。'};
    return {state:'ready',account,salesperson,login};
  }
  function resolveAgent(store,login){
    const account=(store.accounts||[]).find(a=>a.login===login);
    if(!account)return {state:'unbound',login,reason:'当前演示登录账号未关联代理档案。'};
    if(account.status!=='ENABLED')return {state:'disabled',account,login,reason:'当前演示登录账号已停用。'};
    const bound=(store.agents||[]).filter(a=>a.account===account.id);
    if(!bound.length)return {state:'unbound',account,login,reason:'当前演示登录账号未绑定代理档案。'};
    if(bound.length!==1)return {state:'ambiguous',account,login,reason:'当前演示登录账号绑定了多份代理档案，请先核对。'};
    const agent=bound[0];
    if(agent.status!=='ENABLED')return {state:'inactive',account,agent,login,reason:'当前绑定代理档案已停用。'};
    return {state:'ready',account,agent,login};
  }
  function logProfile(profile,stamp,action){
    profile.updated=stamp;
    profile.logs??=[];
    profile.logs.push({time:stamp,actor:'演示账号',action});
  }
  // 仅用于原型演示：重置/换绑账号、启停档案，不构成正式账号管理能力。
  function demoBindSales(store,accountId,salesId,stamp=''){
    const target=(store.salespeople||[]).find(s=>s.id===salesId);
    if(!target)throw Error('销售档案不存在。');
    for(const s of store.salespeople)if(s.id!==salesId&&s.account===accountId){s.account='';logProfile(s,stamp,`账号 ${accountId} 换绑至 ${salesId}，原档案解除绑定`);}
    target.account=accountId;logProfile(target,stamp,`绑定演示账号 ${accountId}`);
    return target;
  }
  function demoUnbindSales(store,accountId,stamp=''){
    for(const s of store.salespeople)if(s.account===accountId){s.account='';logProfile(s,stamp,`解除演示账号 ${accountId} 绑定`);}
  }
  function demoToggleSales(store,salesId,stamp=''){
    const target=(store.salespeople||[]).find(s=>s.id===salesId);
    if(!target)throw Error('销售档案不存在。');
    target.status=target.status==='ENABLED'?'DISABLED':'ENABLED';
    logProfile(target,stamp,`演示${target.status==='ENABLED'?'启用':'停用'}销售档案`);
    return target;
  }
  function payrollProfiles(store){
    return (store.salespeople||[]).map(s=>({id:s.id,name:s.name,status:s.status,baseSalary:String(s.baseSalary??'').trim(),version:s.version||1,updated:s.updated||''}));
  }
  function demoSetBaseSalary(store,salesId,value,stamp=''){
    const target=(store.salespeople||[]).find(s=>s.id===salesId);
    if(!target)throw Error('销售档案不存在。');
    const text=String(value??'').trim();
    const err=baseSalaryError(text);
    if(err)throw Error(err);
    const before=String(target.baseSalary??'').trim();
    if(before===text)return target;
    target.baseSalary=text;
    target.version=(target.version||1)+1;
    target.updated=stamp||target.updated;
    target.logs??=[];
    target.logs.unshift({time:stamp||target.updated,actor:'演示情境',action:'演示调整基本工资配置',changes:[{key:'baseSalary',before,after:text}]});
    return target;
  }
  function rateTable(store){
    return {
      salespeople:(store.salespeople||[]).map(s=>({id:s.id,name:s.name,status:s.status,commission:s.commission,agent:s.agent,share:s.share,profit:s.profit})),
      agents:(store.agents||[]).map(a=>({id:a.id,name:a.name,status:a.status,salesCount:(store.salespeople||[]).filter(s=>s.agent===a.id).length}))
    };
  }
  host.TeamModel = {copy, ratioKeys, salaryKeys, fields, profiles, ownSales, ratioError, baseSalaryError, salaryCents, formatSalary, setAgent, editable, prepare, validate, orderIdentity,resolveSales,resolveAgent,demoBindSales,demoUnbindSales,demoToggleSales,demoSetBaseSalary,payrollProfiles,rateTable};
})(typeof window === 'undefined' ? module.exports : window);
