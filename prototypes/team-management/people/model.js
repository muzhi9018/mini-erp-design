(function (host) {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const ratioKeys = ['commission', 'share', 'profit'];
  const fields = ['name', 'phone', 'note', 'commission', 'agent', 'share', 'profit', 'account'];
  const profiles = {
    full: {salesRead:true, salesWrite:true, salesStatus:true, agentRead:true, agentWrite:true, agentStatus:true, rateRead:true, rateWrite:true, accountWrite:true, ownSalesRead:true},
    basic: {salesRead:true, salesWrite:true, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:false, rateRead:false, rateWrite:false, accountWrite:false},
    basicRead: {salesRead:true, salesWrite:true, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:false, rateRead:true, rateWrite:false, accountWrite:false},
    readonly: {salesRead:true, salesWrite:false, salesStatus:false, agentRead:true, agentWrite:false, agentStatus:false, rateRead:true, rateWrite:false, accountWrite:false},
    agentOnly: {salesRead:false, salesWrite:false, salesStatus:false, agentRead:true, agentWrite:true, agentStatus:true, rateRead:false, rateWrite:false, accountWrite:false},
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
  function setAgent(draft, agent, originalAgent = '') {
    if (draft.agent === agent) return;
    const first = !draft.agent && !originalAgent;
    draft.agent = agent;
    draft.share = draft.profit = !agent ? null : first ? '0' : '';
  }
  function editable(kind, permission) {
    const keys = permission[kind === 'salespeople' ? 'salesWrite' : 'agentWrite'] ? ['name','phone','note'] : [];
    if (kind === 'salespeople' && permission.salesWrite && permission.rateWrite) keys.push('commission','agent','share','profit');
    if (keys.length && permission.accountWrite) keys.push('account');
    return keys;
  }
  function prepare(kind, original, draft, permission) {
    const next = original ? copy(original) : {status:'ENABLED', name:'', phone:'', note:'', account:'', ...(kind === 'salespeople' ? {commission:'0', agent:'', share:null, profit:null} : {})};
    for (const key of editable(kind, permission)) next[key] = draft[key];
    next.name = next.name.trim();
    if (kind === 'salespeople' && !next.agent) next.share = next.profit = null;
    return next;
  }
  function validate(kind, next, original, store) {
    const errors = {};
    if (!next.name || [...next.name].length > 128) errors.name = '请填写 1～128 个字符的名称。';
    if ([...next.phone].length > 64) errors.phone = '联系电话最多 64 个字符。';
    if ([...next.note].length > 1000) errors.note = '备注最多 1000 个字符。';
    if (kind === 'salespeople') {
      errors.commission = ratioError(next.commission);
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
    const s=people[0],agent=s.agent?store.agents.find(a=>a.id===s.agent):null;
    if(s.agent&&!agent)throw Error('销售员代理资料缺失，请先核对团队档案。');
    if(ratioError(s.commission)||(agent&&(ratioError(s.share)||ratioError(s.profit))))throw Error('团队提成比例缺失或无效，请先补正档案。');
    return {salesperson:s.name,salesId:s.id,agent:agent?`${agent.name} · ${agent.id}`:'无代理',commissionSnapshot:{sales:s.commission,agentSales:agent?s.share:null,agentCompany:agent?s.profit:null,salesId:s.id,salesperson:s.name,agentId:agent?.id||null,agent:agent?`${agent.name} · ${agent.id}`:null,teamVersion:s.version,basis:`建单时读取团队档案 ${s.id} · 版本 ${s.version}`,time,actor:login}};
  }
  host.TeamModel = {copy, ratioKeys, fields, profiles, ownSales, ratioError, setAgent, editable, prepare, validate, orderIdentity};
})(typeof window === 'undefined' ? module.exports : window);
