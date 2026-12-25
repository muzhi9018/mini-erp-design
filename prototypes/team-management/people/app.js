(() => {
  'use strict';
  const root = document.getElementById('erp-team-prototype');
  const view = root.querySelector('.tm-view');
  const dialog = root.querySelector('dialog');
  const toast = root.querySelector('.tm-toast');
  const M = window.TeamModel;
  const store = M.copy(window.TeamDemoData);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const titles = {salespeople:'销售档案', agents:'代理档案'};
  const labels = {name:'名称', phone:'联系电话', note:'备注', commission:'销售员自身提成比例', baseSalary:'基本工资（CNY）', agent:'所属代理', share:'销售员提成分配比例', profit:'公司利润分配比例', account:'关联账号', status:'档案状态'};
  const state = {kind:'salespeople', mode:'list', id:'', draft:null, baseline:null, origin:null, profile:'full', userId:'U-002', scene:'normal', outcome:'success', busy:false, feedback:'', errors:{}, returnTo:null,
    filters:{salespeople:{q:'', status:'', agent:'', account:'', page:1}, agents:{q:'', status:'', account:'', page:1}, own:{q:'',status:'',page:1}}};
  let serial = 10;
  let toastTimer;
  let modalAction;
  let modalReturn;
  let picker;
  let queuedSalesId = '';
  const permission = () => M.profiles[state.profile];
  const isOwn = () => state.mode === 'own';
  const activeFilter = () => state.filters[isOwn() ? 'own' : state.kind];
  const isSales = () => state.kind === 'salespeople';
  const canRead = () => permission()[isOwn() ? 'ownSalesRead' : isSales() ? 'salesRead' : 'agentRead'];
  const canWrite = () => !isOwn() && permission()[isSales() ? 'salesWrite' : 'agentWrite'];
  const canStatus = () => !isOwn() && permission()[isSales() ? 'salesStatus' : 'agentStatus'];
  const current = () => store[state.kind].find(item => item.id === state.id);
  const agent = id => store.agents.find(item => item.id === id);
  const account = id => store.accounts.find(item => item.id === id);
  const related = id => store.salespeople.filter(item => item.agent === id);
  const now = () => new Date().toLocaleString('sv-SE', {timeZone:'Asia/Shanghai'}).slice(0,16);
  const matches = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase());
  const button = (text, action, cls='', attrs='') => `<button type="button" class="tm-button ${cls}" data-action="${action}" ${attrs}>${text}</button>`;
  const badge = status => `<span class="tm-badge ${status === 'ENABLED' ? 'tm-on' : 'tm-off'}">${status === 'ENABLED' ? '启用' : '停用'}</span>`;
  const pct = value => value === null ? '<span class="tm-muted">不适用</span>' : value === '' || value === undefined ? '<span class="tm-warning">数据缺失</span>' : `${safe(value)}<span class="tm-unit">%</span>`;
  const salaryText = value => {
    const text = String(value ?? '').trim();
    if (!text) return '<span class="tm-warning">未配置</span>';
    const formatted = M.formatSalary(text);
    return formatted ? safe(formatted) : '<span class="tm-warning">数据异常</span>';
  };
  const avatar = name => `<span class="tm-avatar" aria-hidden="true">${safe(name.slice(-2))}</span>`;
  const agentText = id => !id ? '<span class="tm-muted">未关联代理</span>' : agent(id) ? `${safe(agent(id).name)} <small class="tm-muted">${safe(id)}</small>${agent(id).status !== 'ENABLED' ? ' '+badge('DISABLED') : ''}` : '<span class="tm-warning">代理不可用</span>';
  const accountText = id => !id ? '<span class="tm-muted">未关联账号</span>' : account(id) ? `${safe(account(id).name)} <small class="tm-muted">${safe(account(id).login)}</small>${account(id).status !== 'ENABLED' ? ' '+badge('DISABLED') : ''}` : `<span class="tm-warning">账号不可用</span> <small>${safe(id)}</small>`;
  const table = (heads, rows, label) => `<div class="tm-tablewrap" tabindex="0" role="region" aria-label="${label}，可横向滚动"><table><thead><tr>${heads.map(h => `<th scope="col" class="${Array.isArray(h) ? h[1] : ''}">${Array.isArray(h) ? h[0] : h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const empty = (title, description, controls='') => `<div class="tm-empty"><span class="tm-empty-symbol" aria-hidden="true">▤</span><h2>${title}</h2><p>${description}</p>${controls}</div>`;
  const panel = (title, description, body, extra='') => `<section class="tm-panel"><div class="tm-panel-heading"><div><h2>${title}</h2>${description ? `<p>${description}</p>` : ''}</div>${extra}</div>${body}</section>`;
  const metadata = entries => `<dl class="tm-metadata">${entries.map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const opt = (items, selected) => items.map(([value,label]) => `<option value="${safe(value)}" ${value === selected ? 'selected' : ''}>${safe(label)}</option>`).join('');
  const dirty = () => Boolean(state.draft && JSON.stringify(state.draft) !== JSON.stringify(state.baseline));
  function announce(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4500);
  }
  function focusHeading() { root.closest('.app-workspace').scrollTop=0; view.querySelector('h1')?.focus({preventScroll:true}); }
  function syncSection() { root.dispatchEvent(new CustomEvent('erp:section', {bubbles:true, detail:{module:'team', page:isOwn() ? 'my-salespeople' : state.kind}})); }
  function header() {
    if (isOwn()) return `<header class="tm-header erp-page-header">${window.ERPBreadcrumb([{label:'团队管理'},{label:'我的销售'}])}<div class="tm-titlebar erp-page-headline"><div><h1 tabindex="-1">我的销售</h1><p class="erp-page-description">查看当前绑定的销售员，以及对应的两项代理分配比例。</p></div></div></header>`;
    const edit = state.mode === 'edit';
    const detail = state.mode === 'detail';
    const item = current();
    const title = edit ? `${state.id ? '编辑' : '新增'}${isSales() ? '销售员' : '代理'}` : detail ? safe(item.name) : titles[state.kind];
    const crumbs=[{label:'团队管理'}];
    if (state.mode !== 'list') crumbs.push({label:titles[state.kind],control:button(titles[state.kind],'list','tm-text')});
    crumbs.push({label:edit ? `${state.id ? '编辑' : '新增'}${isSales() ? '销售员' : '代理'}` : detail ? `${isSales() ? '销售员' : '代理'}详情` : titles[state.kind]});
    return `<header class="tm-header erp-page-header">${window.ERPBreadcrumb(crumbs)}
      <div class="tm-titlebar erp-page-headline"><div><h1 tabindex="-1">${title} ${detail ? badge(item.status) : ''}</h1><p class="erp-page-description">${edit ? '维护当前档案，保存后统一生效。' : detail ? `${safe(item.id)} · 更新于 ${safe(item.updated)}` : isSales() ? '独立维护销售员资料、提成配置与代理归属。' : '维护代理资料，按销售员查看各自的关联与分配配置。'}</p></div><div class="tm-actions">${state.mode === 'list' ? canWrite() ? button('+ 新增'+(isSales()?'销售员':'代理'), 'new', 'tm-primary') : '' : edit ? button('返回', 'back','',state.busy?'disabled':'') : `${canStatus() ? button(item.status === 'ENABLED' ? '停用档案' : '启用档案','status',item.status === 'ENABLED' ? 'tm-danger' : '') : ''}${canWrite() ? button('编辑资料', 'edit','tm-primary') : ''}`}</div></div></header>`;
  }
  function demoControls() {
    return `<details class="tm-demo"><summary>原型情境</summary><p>仅用于设计评审；身份、权限与保存结果均为本地模拟，刷新恢复样例。</p><div class="tm-demo-grid"><label>权限视角<select data-demo="profile" ${state.busy?'disabled':''}>${opt([['full','管理员 · 完整维护权限（含基本工资）'],['basic','资料维护 · 不可查比例与基本工资'],['basicRead','资料维护 · 比例只读（不可查基本工资）'],['salaryRead','资料维护 · 比例与基本工资只读'],['readonly','只读 · 可查比例与基本工资'],['agentOnly','仅代理管理权限'],['agentSelf','代理本人 · 只看我的销售'],['none','无查询权限']],state.profile)}</select></label><label>查询状态<select data-demo="scene" ${state.busy?'disabled':''}>${opt([['normal','正常'],['empty','首次无档案'],['loading','加载中'],['error','查询失败']],state.scene)}</select></label>${isOwn() ? `<label>模拟当前登录账号<select data-demo="userId">${opt(store.accounts.map(item=>[item.id,`${item.name} · ${item.login}${item.status !== 'ENABLED' ? '（停用）' : ''}`]),state.userId)}</select></label>` : `<label>下次保存结果<select data-demo="outcome" ${state.busy?'disabled':''}>${opt([['success','保存成功'],['error','保存失败'],['conflict','版本冲突'],['candidate','候选对象失效'],['unknown','超时 · 结果待确认']],state.outcome)}</select></label>`}</div></details>`;
  }
  function render() {
    const content = !canRead() ? empty('暂无查询权限','当前权限无法查看此页面，请联系管理员。',permission().agentRead && isSales() && !isOwn() ? button('查看代理档案','agents') : '') : isOwn() ? renderOwnList() : state.mode === 'list' ? renderList() : state.mode === 'detail' ? renderDetail() : renderForm();
    view.innerHTML = header()+`<div class="tm-content">${content}${demoControls()}</div>`;
  }
  function renderOwnList() {
    const scope = M.ownSales(store, state.userId, permission());
    if (scope.state === 'unbound') return panel('代理身份未绑定','当前登录账号尚未关联代理档案。',empty('尚未绑定代理档案','请联系管理员绑定账号后再查看，不会展示其他代理的销售员。'));
    if (scope.state !== 'ready') return panel('代理身份不可用','当前账号或代理档案不可用。',empty('暂时无法查看我的销售','请联系管理员核实账号与代理档案状态。'));
    const f = activeFilter();
    const people = (state.scene === 'empty' ? [] : scope.people).filter(item=>matches(item.name+' '+item.id,f.q) && (!f.status || item.status === f.status));
    const pages = Math.max(1,Math.ceil(people.length/6));
    f.page = Math.min(f.page,pages);
    const query = `<form class="tm-filters erp-filters" data-filter><label><span>销售员姓名 / 档案 ID</span><input type="search" name="q" value="${safe(f.q)}" placeholder="输入销售员姓名或档案 ID"></label><label><span>状态</span><select name="status">${opt([['','全部状态'],['ENABLED','启用'],['DISABLED','停用']],f.status)}</select></label><div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-action="reset">重置</button></div></form>`;
    let body;
    if (state.scene === 'loading') body = `<div class="tm-empty" role="status" aria-busy="true"><h2>正在加载我的销售…</h2>${button('完成加载演示','retry')}</div>`;
    else if (state.scene === 'error') body = empty('销售列表加载失败','查询尚未完成，请重新加载；这不表示没有绑定销售员。',button('重新加载','retry'));
    else if (!people.length) body = empty(f.q || f.status ? '没有符合条件的销售员' : '暂无绑定销售员',f.q || f.status ? '调整筛选条件后重新查询。' : '当前代理尚未绑定销售员。',f.q || f.status ? button('重置筛选','reset') : '');
    else body = table(['姓名 / 档案 ID','状态',['公司利润分配比例','tm-number'],['销售员提成分配比例','tm-number']],people.slice((f.page-1)*6,f.page*6).map(person=>`<tr><td><strong>${safe(person.name)}</strong><small class="tm-block">${safe(person.id)}</small></td><td>${badge(person.status)}</td><td class="tm-number">${pct(person.profit)}</td><td class="tm-number">${pct(person.share)}</td></tr>`).join(''),'我的销售')+`<footer class="tm-pagination"><span>共 ${people.length} 位销售员 · 每页 6 条</span><div class="tm-actions">${button('上一页','prev','',f.page===1?'disabled':'')}<span aria-live="polite">${f.page} / ${pages}</span>${button('下一页','next','',f.page===pages?'disabled':'')}</div></footer>`;
    return `<p class="tm-footnote">当前代理：${safe(scope.agent.name)} · ${safe(scope.agent.id)}。仅展示当前绑定关系，包含停用销售员。</p>${query}${panel('我的销售','每位销售员的两项比例分别配置，此页面仅供查看。',body)}<p class="tm-footnote">公司利润分配比例：代理从公司利润中取得的比例；销售员提成分配比例：代理从该销售员提成中取得的比例。</p>`;
  }
  function filters() {
    const f = state.filters[state.kind];
    return `<form class="tm-filters erp-filters" data-filter><label><span>${isSales() ? '姓名' : '名称'} / 电话</span><input name="q" value="${safe(f.q)}" placeholder="输入姓名或联系电话" type="search"></label><label><span>状态</span><select name="status">${opt([['','全部状态'],['ENABLED','启用'],['DISABLED','停用']],f.status)}</select></label>${isSales() ? `<label><span>所属代理</span><select name="agent">${opt([['','全部代理'],['none','未关联代理'],...store.agents.map(a=>[a.id,`${a.name} · ${a.id}${a.status !== 'ENABLED' ? '（停用）' : ''}`])], f.agent)}</select></label>` : ''}<label><span>关联账号</span><select name="account">${opt([['','全部'],['yes','已关联'],['no','未关联']],f.account)}</select></label><div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-action="reset">重置</button></div></form>`;
  }
  function renderList() {
    const f = state.filters[state.kind];
    const all = state.scene === 'empty' ? [] : store[state.kind];
    const items = all.filter(item => matches(item.name+' '+item.phone, f.q) && (!f.status || item.status === f.status) && (!f.account || Boolean(item.account) === (f.account === 'yes')) && (!isSales() || !f.agent || (f.agent === 'none' ? !item.agent : item.agent === f.agent)));
    const size = 6;
    const pages = Math.max(1,Math.ceil(items.length/size));
    f.page = Math.min(f.page,pages);
    const hasFilter = Object.entries(f).some(([key,value]) => key !== 'page' && value);
    let body;
    if (state.scene === 'loading') body = `<div class="tm-empty" role="status" aria-busy="true"><h2>正在加载${titles[state.kind]}…</h2><p>请稍候，档案内容加载后显示。</p>${button('完成加载演示','retry')}</div>`;
    else if (state.scene === 'error') body = empty('档案加载失败','查询未完成，请重试；当前状态不代表没有档案。',button('重新加载','retry'));
    else if (!items.length) body = empty(hasFilter ? '没有符合条件的档案' : `暂无${isSales() ? '销售' : '代理'}档案`,hasFilter ? '调整筛选条件后重新查询。' : '建立第一份档案，账号与代理关系可稍后配置。',hasFilter ? button('重置筛选','reset') : canWrite() ? button('新增'+(isSales()?'销售员':'代理'),'new','tm-primary') : '');
    else {
      const heads = isSales() ? ['姓名','联系电话','状态',...(permission().rateRead ? [['自身提成','tm-number']] : []),...(permission().salaryRead ? [['基本工资（CNY）','tm-number']] : []),'所属代理',...(permission().rateRead ? [['销售员提成分配','tm-number'],['公司利润分配','tm-number']] : []),'关联账号','更新时间','操作'] : ['名称','联系电话','状态','关联销售员','更新时间','操作'];
      const rows = items.slice((f.page-1)*size, f.page*size).map(item => `<tr><td><div class="tm-person">${avatar(item.name)}<div>${button(safe(item.name),'view','tm-text',`data-id="${item.id}"`)}<small>${item.id}</small></div></div></td><td class="tm-phone">${safe(item.phone)||'—'}</td><td>${badge(item.status)}</td>${isSales() ? `${permission().rateRead ? `<td class="tm-number">${pct(item.commission)}</td>` : ''}${permission().salaryRead ? `<td class="tm-number">${salaryText(item.baseSalary)}</td>` : ''}<td>${agentText(item.agent)}</td>${permission().rateRead ? `<td class="tm-number">${pct(item.share)}</td><td class="tm-number">${pct(item.profit)}</td>` : ''}<td>${accountText(item.account)}</td>` : `<td>${permission().salesRead ? button(`${related(item.id).length} 位销售员`,'relations','tm-text',`data-id="${item.id}"`) : `${related(item.id).length} 位 <small class="tm-muted">无名单权限</small>`}</td>`}<td class="tm-time">${safe(item.updated)}</td><td><div class="tm-row-actions">${button('查看','view','tm-text',`data-id="${item.id}"`)}${canWrite() ? button('编辑','edit','tm-text',`data-id="${item.id}"`) : ''}${canStatus() ? button(item.status === 'ENABLED' ? '停用' : '启用','status',item.status === 'ENABLED' ? 'tm-text tm-danger' : 'tm-text',`data-id="${item.id}"`) : ''}</div></td></tr>`).join('');
      body = table(heads, rows, titles[state.kind])+`<footer class="tm-pagination"><span>共 ${items.length} 份档案 · 每页 ${size} 条</span><div class="tm-actions">${button('上一页','prev','',f.page === 1 ? 'disabled' : '')}<span aria-live="polite">${f.page} / ${pages}</span>${button('下一页','next','',f.page === pages ? 'disabled' : '')}</div></footer>`;
    }
    return `${filters()}<section class="tm-panel tm-list-panel"><div class="tm-list-title"><h2>${isSales() ? '销售员' : '代理'}列表</h2><span>${isSales() ? '提成基数：利润' : '关联数量包含停用销售员'}</span></div>${body}</section><p class="tm-footnote">${isSales() ? '三个比例独立配置；未关联代理时，两项分配比例不适用。' : '代理不设统一分配比例，逐人配置在销售档案中维护。'}</p>`;
  }
  function renderDetail() {
    const item = current();
    const info = panel('基本资料','业务档案与登录账号分别维护。',metadata([['档案 ID',safe(item.id)],[isSales()?'姓名':'名称',safe(item.name)],['联系电话',safe(item.phone)||'—'],['状态',badge(item.status)],['备注',`<span class="tm-pre">${safe(item.note)||'—'}</span>`],['创建信息',`${safe(item.created)} · 设计演示员`],['更新信息',`${safe(item.updated)} · 设计演示员`]]));
    const ownEntries = [
      ...(permission().rateRead ? [['提成基数','利润'],['销售员自身提成比例',`<strong class="tm-rate">${pct(item.commission)}</strong>`]] : []),
      ...(permission().salaryRead ? [['基本工资',`<strong class="tm-rate">${salaryText(item.baseSalary)}</strong><small class="tm-block">固定人民币 CNY · 修改仅影响尚未生成的工资单，不覆盖历史工资或订单快照</small>`]] : [])
    ];
    const own = isSales() && ownEntries.length ? panel('销售员自身提成', permission().salaryRead ? '统一按利润配置提成，同区维护固定人民币基本工资；0 与未配置明确区分。' : '统一按利润配置；0% 表示不计提销售员提成。', metadata(ownEntries)) : '';
    const allocation = isSales() ? panel('所属代理与分配设置','两个分配比例只属于本销售员与当前代理的配置。',metadata([['所属代理',agentText(item.agent)],...(permission().rateRead ? [['销售员提成分配比例',pct(item.share)],['公司利润分配比例',pct(item.profit)]] : [])])+(!permission().rateRead ? '<p class="tm-inline-note">当前权限不可查看提成比例。</p>' : '')) : renderRelations(item);
    const binding = panel('账号关联','关联只用于标明登录身份，不修改账号角色、权限或状态。',metadata([['关联账号',accountText(item.account)]]));
    return `${state.returnTo ? `<p class="tm-return">${button('返回代理档案 · '+safe(agent(state.returnTo)?.name||''),'return-agent','tm-text')}</p>` : ''}<div class="tm-detail-grid ${!isSales()?'tm-agent-details':''}">${info}${own}${isSales()?allocation+binding:binding+allocation}</div>${renderLogs(item)}`;
  }
  function renderRelations(item) {
    if (!permission().salesRead) return panel('当前关联销售员','当前关系包含启用和停用销售员。',`<p class="tm-inline-note">共 ${related(item.id).length} 位关联销售员。当前无销售员查询权限，无法展开名单。</p>`);
    const people = related(item.id);
    const heads = ['姓名 / 档案 ID','联系电话','状态',...(permission().rateRead ? [['自身提成','tm-number'],['销售员提成分配','tm-number'],['公司利润分配','tm-number']] : []),'操作'];
    const rows = people.map(person => `<tr><td><strong>${safe(person.name)}</strong><small class="tm-block">${person.id}</small></td><td>${safe(person.phone)||'—'}</td><td>${badge(person.status)}</td>${permission().rateRead ? `<td class="tm-number">${pct(person.commission)}</td><td class="tm-number">${pct(person.share)}</td><td class="tm-number">${pct(person.profit)}</td>` : ''}<td><div class="tm-row-actions">${button('查看','related-view','tm-text',`data-id="${person.id}"`)}${permission().salesWrite ? button('编辑','related-edit','tm-text',`data-id="${person.id}"`) : ''}</div></td></tr>`).join('');
    return panel(`当前关联销售员 · ${people.length} 位`,'配置按销售员分别维护；修改一人不会影响其他人。',people.length ? table(heads, rows,'关联销售员') : empty('暂无关联销售员','请从销售档案设置所属代理。'));
  }
  function logValue(key,value) {
    if (key === 'baseSalary') {
      const text = String(value ?? '').trim();
      return text ? (M.formatSalary(text) || text) : '未配置';
    }
    if (value === undefined) return '未设置';
    if (M.ratioKeys.includes(key)) return value === null ? '不适用' : value === '' || value === undefined ? '数据缺失' : value+'%';
    if (key === 'agent') return value ? (agent(value)?.name||'代理不可用')+' · '+value : '未关联代理';
    if (key === 'account') return value ? (account(value)?.name||'账号不可用')+' · '+value : '未关联账号';
    if (key === 'status') return value === 'ENABLED' ? '启用' : '停用';
    return value || '未填写';
  }
  function renderLogs(item) {
    const canSee = key => (M.ratioKeys.includes(key) ? Boolean(permission().rateRead) : M.salaryKeys.includes(key) ? Boolean(permission().salaryRead) : true);
    const logs = (item.logs || []).map(log => ({...log,changes:(log.changes || []).filter(change => canSee(change.key))})).filter(log => log.changes.length);
    if (!item.logs.some(log=>log.action==='新增档案')) logs.push({time:item.created,actor:'设计演示员',action:'建立档案',changes:[]});
    const rows = logs.map(log => `<li><div class="tm-log-meta"><strong>${safe(log.action)}</strong><span>${safe(log.actor)} · ${safe(log.time)}</span></div>${log.changes.map(change => `<p>${labels[change.key]}：<span>${safe(logValue(change.key,change.before))}</span> <span aria-label="变更为">→</span> <strong>${safe(logValue(change.key,change.after))}</strong></p>`).join('')}</li>`).join('');
    return panel('变化记录','仅显示当前权限允许查询的字段。',`<ol class="tm-logs">${rows}</ol>`);
  }
  function field(key,label,help='',attrs='',cls='') {
    const editable = M.editable(state.kind, permission()).includes(key);
    const error = state.errors[key];
    const value = state.draft[key];
    const isMoney = key === 'baseSalary';
    const isRatio = M.ratioKeys.includes(key);
    const control = key === 'note'
      ? `<textarea id="tm-${key}" name="${key}" rows="3" maxlength="1000" ${error?'aria-invalid="true"':''} aria-describedby="tm-${key}-help${error?' tm-'+key+'-error':''}" ${!editable?'readonly':''}>${safe(value)}</textarea>`
      : isMoney
        ? `<div class="tm-money"><span aria-hidden="true">CNY</span><input id="tm-${key}" name="${key}" value="${safe(value)}" ${attrs} ${!editable?'readonly':''} ${error?'aria-invalid="true"':''} aria-describedby="tm-${key}-help${error?' tm-'+key+'-error':''}"></div>`
        : `<div class="${isRatio?'tm-percent':''}"><input id="tm-${key}" name="${key}" value="${safe(value)}" ${attrs} ${!editable?'readonly':''} ${error?'aria-invalid="true"':''} aria-describedby="tm-${key}-help${error?' tm-'+key+'-error':''}">${isRatio?'<span aria-hidden="true">%</span>':''}</div>`;
    return `<div class="tm-field ${cls}"><label for="tm-${key}">${label}</label>${control}<small id="tm-${key}-help">${help}${!editable?' · 只读':''}</small>${error?`<p class="tm-field-error" id="tm-${key}-error">${safe(error)}</p>`:''}</div>`;
  }
  function selector(key,label,html,help) {
    const editable = M.editable(state.kind, permission()).includes(key) && (key !== 'agent' || permission().agentRead);
    return `<div class="tm-field"><span id="tm-${key}-label">${label}</span><div class="tm-selection" id="tm-${key}" tabindex="-1" aria-labelledby="tm-${key}-label" aria-describedby="tm-${key}-help${state.errors[key]?' tm-'+key+'-error':''}" ${state.errors[key]?'aria-invalid="true"':''}><div>${html}</div><div class="tm-actions">${editable ? `${button('选择'+(key==='agent'?'代理':'账号'),'pick-'+key,'tm-text',`aria-labelledby="tm-${key}-label tm-pick-${key}" id="tm-pick-${key}" aria-haspopup="dialog"`)}${state.draft[key] ? button('解除','clear-'+key,'tm-text tm-danger',`aria-label="解除${label}"`) : ''}` : '<small class="tm-muted">只读</small>'}</div></div><small id="tm-${key}-help">${help}</small>${state.errors[key]?`<p class="tm-field-error" id="tm-${key}-error">${safe(state.errors[key])}</p>`:''}</div>`;
  }
  function renderForm() {
    const d = state.draft;
    const canSeeRate = permission().rateRead || permission().rateWrite;
    const canSeeSalary = permission().salaryRead || permission().salaryWrite;
    const ownBody = canSeeRate || canSeeSalary
      ? `<div class="tm-form-grid">${canSeeRate ? `<div class="tm-field"><span>提成基数</span><div class="tm-static">利润 <small>固定</small></div></div>${field('commission','销售员自身提成比例 *','必填，0% 须显式输入 0，不预填或自动补零。','inputmode="decimal" placeholder="请填写 0～100" required')}` : ''}${canSeeSalary ? field('baseSalary','基本工资（固定 CNY）','非负金额，最多两位小数；允许显式填写 0，留空表示未配置（不自动补零）。修改仅影响尚未生成的工资单，不覆盖历史工资或订单快照。','inputmode="decimal" placeholder="留空表示未配置，0 请显式填写" autocomplete="off"',canSeeRate ? 'tm-field-wide' : '') : ''}</div>`
      : `<p class="tm-inline-note">当前无提成比例与基本工资的查询及维护权限。${state.id ? '保存其他资料时保留已保存配置，不会覆盖。' : '新增销售员须由具备提成配置维护权限的人员明确填写自身提成比例，不会默认补 0%。'}</p>`;
    const own = isSales() ? panel('销售员自身提成', canSeeSalary ? '与代理分配比例分别维护；同区维护固定人民币基本工资。' : '与代理分配比例分别维护。', ownBody) : '';
    const allocations = isSales() ? panel('所属代理与分配设置','一位销售员最多归属一位代理；两个比例的来源不同，不合并计算。',`${selector('agent','所属代理',agentText(d.agent),'仅可新关联启用代理；已有停用代理可保留。')}${state.origin?.agent && state.origin.agent !== d.agent ? `<div class="tm-change-note"><strong>${d.agent ? '更换代理' : '解除代理'} · 保存后生效</strong><p>原代理：${agentText(state.origin.agent)}${permission().rateRead ? `；原销售员提成分配 ${pct(state.origin.share)} / 公司利润分配 ${pct(state.origin.profit)}` : ''}</p><p>${d.agent ? '新代理：'+agentText(d.agent)+'。请重新填写以下两项比例。' : '解除时同时清空两项代理分配比例。'}</p></div>` : ''}${permission().rateRead || permission().rateWrite ? `<div class="tm-form-grid tm-allocation-fields">${d.agent ? field('share','销售员提成分配比例 *','代理从本销售员提成中取得的比例，0% 须显式输入 0。','inputmode="decimal" placeholder="请填写 0～100" required')+field('profit','公司利润分配比例 *','代理从本销售员对应公司利润中取得的比例，0% 须显式输入 0。','inputmode="decimal" placeholder="请填写 0～100" required') : ['销售员提成分配比例','公司利润分配比例'].map(title => `<div class="tm-field"><span>${title}</span><input aria-label="${title}" disabled placeholder="未关联代理"><small>未关联代理，不适用。</small></div>`).join('')}</div>` : '<p class="tm-inline-note">当前权限不可查看比例，也不可改绑或解除代理。</p>'}`) : '';
    return `<form id="tm-edit-form" novalidate>${state.feedback ? `<div class="tm-feedback tm-error" role="alert">${state.feedback}</div>` : ''}<fieldset ${state.busy?'disabled':''}><div class="tm-editor">${panel('基本资料','档案状态由独立启停操作维护。',`<div class="tm-form-grid">${field('name',(isSales()?'姓名':'名称')+' *','首尾空白自动移除，最多 128 个字符。','required maxlength="128" autocomplete="name"')}${field('phone','联系电话','选填，保留区号与分隔符。','type="tel" maxlength="64" autocomplete="tel"')}</div>${field('note','备注','选填，最多 1000 个字符，按纯文本保存。')}`)}${own}${allocations}${panel('账号关联','业务档案可以独立存在，不要求具有登录账号。',selector('account','关联账号',accountText(d.account),'同一账号可各绑定一份销售员和代理档案；停用档案仍占用同类绑定。'))}</div><footer class="tm-savebar"><span role="status">${state.busy ? '正在保存，请勿重复提交…' : dirty() ? '有尚未保存的修改' : '资料与关系在保存后统一生效'}</span><div class="tm-actions">${button('取消','back')}<button type="submit" class="tm-button tm-primary">${state.busy?'保存中…':'保存档案'}</button></div></footer></fieldset></form>`;
  }
  function openModal(title, body, confirmText, action, opts = {}) {
    modalReturn = document.activeElement;
    modalAction = action;
    if (confirmText) {
      const isDiscard = /放弃/.test(title);
      const isEnable = /^启用/.test(title);
      const tone = opts.tone || (isEnable ? 'info' : 'warning');
      const danger = opts.danger ?? isDiscard;
      const cancelText = opts.cancelText || (isDiscard ? '继续编辑' : '取消');
      const confirmClass = danger ? 'erp-alert-btn is-danger' : 'erp-alert-btn is-primary';
      window.ERPAlertDialog.prepare(dialog, { tone, bodyId: 'tm-dialog-body' });
      dialog.innerHTML = window.ERPAlertDialog.render({
        titleId: 'tm-dialog-title',
        bodyId: 'tm-dialog-body',
        title,
        bodyHtml: body,
        tone,
        actionsHtml: `<button type="button" class="erp-alert-btn" data-action="modal-close">${safe(cancelText)}</button><button type="button" class="${confirmClass}" data-action="modal-confirm">${safe(confirmText)}</button>`
      });
      dialog.showModal();
      window.ERPAlertDialog.focusInitial(dialog, { safeSelector: '[data-action="modal-close"]', confirmSelector: '[data-action="modal-confirm"]', preferSafe: tone !== 'info' || danger });
      return;
    }
    window.ERPAlertDialog?.reset(dialog);
    dialog.innerHTML = `<div class="tm-modal-head"><h2 id="tm-dialog-title">${title}</h2>${button('×','modal-close','tm-close','aria-label="关闭对话框"')}</div><div class="tm-modal-body">${body}</div><footer class="tm-modal-footer">${button('取消','modal-close')}</footer>`;
    dialog.showModal();
    (dialog.querySelector('[autofocus]') || dialog.querySelector('[data-action="modal-close"]')).focus();
  }
  function closeModal() { dialog.close(); window.ERPAlertDialog?.reset(dialog); picker = null; modalAction = null; if (modalReturn?.isConnected) modalReturn.focus(); else focusHeading(); }
  dialog.addEventListener('cancel', event => {event.preventDefault(); closeModal();});
  function leave(next) {
    if (state.busy) return;
    if (!dirty()) {state.draft = null; next(); return;}
    openModal('放弃尚未保存的修改？','<p>当前填写内容尚未保存。放弃后将保留最近一次保存的档案与关系。</p>','放弃修改',() => {state.draft=null; next();});
  }
  function goList() { state.mode='list'; state.id=''; state.draft=null; state.returnTo=null; state.feedback=''; render(); syncSection(); focusHeading(); }
  function showDetail(id, kind=state.kind) { state.kind=kind; state.id=id; state.mode='detail'; state.draft=null; state.feedback=''; render(); syncSection(); focusHeading(); }
  function edit(id='') {
    if (!canWrite()) return;
    state.id=id;
    state.origin=current() ? M.copy(current()) : null;
    state.draft=state.origin ? M.copy(state.origin) : M.prepare(state.kind,null, {name:'',phone:'',note:'',account:'',commission:'',baseSalary:'',agent:'',share:null,profit:null}, permission());
    if (isSales() && state.draft.baseSalary === undefined) state.draft.baseSalary = '';
    state.baseline=M.copy(state.draft);
    state.mode='edit'; state.errors={}; state.feedback=''; render(); focusHeading();
  }
  function back() { leave(() => state.id ? showDetail(state.id) : goList()); }
  function updateFilter() {
    const form = view.querySelector('[data-filter]');
    const values=Object.fromEntries(new FormData(form));
    Object.assign(activeFilter(),values,{page:1});
    render();
  }
  function openPicker(key) {
    if (!M.editable(state.kind,permission()).includes(key) || (key === 'agent' && !permission().agentRead)) return;
    picker={key,query:''};
    openModal(key === 'agent' ? '选择所属代理' : '选择关联账号',`<label class="tm-field">${key === 'agent' ? '按名称、电话或档案 ID 查找' : '按姓名、账号或用户 ID 查找'}<input data-picker-search type="search" placeholder="输入关键字" autofocus></label><div class="tm-picker-list"></div>`,'',null);
    picker={key,query:''};
    renderPicker();
  }
  function renderPicker() {
    const key=picker.key;
    const candidates=(key === 'agent' ? store.agents : store.accounts).filter(item => (key !== 'agent' || item.status === 'ENABLED') && matches(`${item.name} ${item.phone||item.login} ${item.id}`, picker.query));
    dialog.querySelector('.tm-picker-list').innerHTML=candidates.length ? candidates.map(item => {
      const occupied=key === 'account' ? store[state.kind].find(record=>record.account === item.id && record.id !== state.id) : null;
      const disabled=occupied || (item.status !== 'ENABLED' && item.id !== state.draft.account);
      return `<button type="button" class="tm-picker-item" data-action="pick-value" data-value="${item.id}" ${disabled?'disabled':''}><span><strong>${safe(item.name)}</strong><small>${safe(item.phone||item.login)} · ${item.id}</small>${occupied?`<small>已关联 ${safe(occupied.name)} · ${occupied.id}（含停用档案）</small>`:''}</span><span>${disabled?occupied?'已占用':'已停用':state.draft[key]===item.id?'已选择':'选择'}</span></button>`;
    }).join('') : '<p class="tm-picker-empty">没有符合条件的可选对象。</p>';
  }
  function applySelection(key,value) {
    if (key==='agent') M.setAgent(state.draft,value,state.origin?.agent);
    else state.draft.account=value;
    state.errors={}; state.feedback=''; render(); view.querySelector('#tm-pick-'+key)?.focus();
  }
  function recordChange(item, previous, action) {
    const changes=[...M.fields,'status'].filter(key => (item[key] !== previous?.[key] || (previous && item.agent !== previous.agent && (key === 'share' || key === 'profit'))) && item[key] !== undefined && (previous || (item[key] !== '' && item[key] !== null))).map(key=>({key,before:previous?.[key],after:item[key]}));
    item.logs.unshift({time:now(),actor:'设计演示员',action,changes});
  }
  function toggleStatus(id) {
    if (!canStatus()) return;
    const item=store[state.kind].find(item=>item.id===id);
    const disabling=item.status==='ENABLED';
    openModal(`${disabling?'停用':'启用'}${isSales()?'销售员':'代理'}档案？`,`<p><strong>${safe(item.name)} · ${item.id}</strong></p><p>${!isSales() ? `当前关联 ${related(item.id).length} 位销售员（包含停用档案）。` : ''}${disabling ? (isSales() ? '停用后保留全部关系、账号绑定与配置。' : '停用后保留全部关系、账号绑定与配置；停用期间新订单正常创建但不挂该代理且无佣金，旧订单快照不变。') : '启用后恢复该业务档案。'}不会改变${isSales()?'所属代理或登录账号':'关联销售员或登录账号'}的状态。</p>`,disabling?'确认停用':'确认启用',() => {
      const previous=M.copy(item); item.status=disabling?'DISABLED':'ENABLED'; item.updated=now(); item.version++; recordChange(item,previous,disabling?'停用档案':'启用档案'); render(); announce(`${item.name}已${disabling?'停用':'启用'}（演示）`);
    });
  }
  async function save() {
    if (state.busy || !canWrite()) return;
    const next=M.prepare(state.kind,state.origin,state.draft,permission());
    state.errors=M.validate(state.kind,next,state.origin,store);
    if (Object.keys(state.errors).length) {state.feedback='请检查标记的字段，填写内容已保留。'; render(); view.querySelector('[aria-invalid="true"]')?.focus(); return;}
    state.busy=true; render();
    await new Promise(resolve=>requestAnimationFrame(resolve));
    state.busy=false;
    const outcome=state.outcome; state.outcome='success';
    if (outcome==='error') {state.feedback='保存失败，填写内容已保留。请检查连接后重试。'; render(); view.querySelector('.tm-feedback').scrollIntoView({block:'nearest'}); return;}
    if (outcome==='candidate') {
      if (isSales() && next.agent && next.agent !== state.origin?.agent) agent(next.agent).status='DISABLED';
      else if (next.account && next.account !== state.origin?.account && account(next.account)) account(next.account).status='DISABLED';
      state.errors=M.validate(state.kind,next,state.origin,store);
      state.feedback=Object.keys(state.errors).length ? '候选对象状态已变化，本次未保存。请重新选择代理或账号；已有关系可保留。' : '此情境需先选择新的启用代理或账号，再模拟保存时对象失效。当前草稿未保存。'; render(); view.querySelector('[aria-invalid="true"]')?.focus(); return;
    }
    if (outcome==='conflict' && current()) {current().phone='02-2788-6600'; current().version++; current().updated=now();}
    if (state.origin && current().version !== state.origin.version) {
      const latest=current();
      const changed=['name','phone','note',...(permission().rateRead ? ['commission','agent','share','profit'] : []),...(permission().salaryRead ? ['baseSalary'] : []),'account','status'].filter(key=>state.origin[key]!==latest[key]);
      state.feedback=`<strong>档案已被他人修改，本次未保存。</strong><p>${changed.map(key=>`${labels[key]}：${safe(logValue(key,state.origin[key]))} → ${safe(logValue(key,latest[key]))}`).join('；')||'版本已更新，请重新读取确认。'}</p>${button('重新读取最新档案','reload','', '')}<p>重新读取会放弃当前草稿，读取前会再次确认。</p>`;
      render(); return;
    }
    if (outcome==='unknown') {
      state.feedback=`<strong>保存结果待确认。</strong><p>本次演示模拟请求超时且未写入。确认结果前暂停再次提交，填写内容已保留。</p>${button('查询保存结果','check-result')}`;
      state.busy=true; render();
      // shortcut: 超时查询使用内存演示结果，接入正式保存时使用现有请求标识查询真实结果。
      return;
    }
    const original=current() ? M.copy(current()) : null;
    next.id=state.id || `${isSales()?'SP':'AG'}-${String(++serial).padStart(3,'0')}`;
    next.created=original?.created||now(); next.updated=now(); next.version=(original?.version||0)+1; next.logs=original?.logs||[];
    recordChange(next,original,original?'编辑档案':'新增档案');
    if (original) store[state.kind][store[state.kind].findIndex(item=>item.id===next.id)]=next; else store[state.kind].unshift(next);
    state.scene='normal'; showDetail(next.id); announce('档案已保存，资料与关系已统一更新（演示）');
  }
  root.addEventListener('input', event => {
    if (event.target.matches('[data-picker-search]')) {picker.query=event.target.value; renderPicker(); return;}
    if (event.target.closest('#tm-edit-form') && event.target.name && M.editable(state.kind,permission()).includes(event.target.name)) {
      state.draft[event.target.name]=event.target.value;
      const status=view.querySelector('.tm-savebar [role="status"]');
      if(status) status.textContent=dirty()?'有尚未保存的修改':'资料与关系在保存后统一生效';
    }
  });
  root.addEventListener('submit', event => {event.preventDefault(); if(event.target.matches('[data-filter]')) updateFilter(); else if(event.target.id==='tm-edit-form') save();});
  root.addEventListener('change', event => {
    const key=event.target.dataset.demo;
    if (!key) return;
    const value=event.target.value;
    event.target.value=state[key];
    if (state.busy) return;
    if (key==='outcome') {state.outcome=value;event.target.value=value;return;}
    const own = isOwn();
    leave(() => {state[key]=value; if(key!=='outcome') {state.mode=own?'own':'list';state.id='';state.returnTo=null;} if(key==='userId') state.filters.own={q:'',status:'',page:1}; render();});
  });
  root.addEventListener('click', event => {
    const target=event.target.closest('[data-action]');
    if(!target || target.disabled) return;
    const action=target.dataset.action;
    const id=target.dataset.id||state.id;
    if(action==='modal-close') {closeModal(); return;}
    if(action==='modal-confirm') {const next=modalAction;closeModal();next?.();return;}
    if(action==='pick-value') {const key=picker.key;closeModal();applySelection(key,target.dataset.value);return;}
    if(action==='check-result') {state.busy=false;state.feedback='已查询：本次保存未成功，当前档案未改变。可以检查后重新保存。';render();return;}
    if(state.busy) return;
    if(isOwn() && !['reset','prev','next','retry'].includes(action)) return;
    if(action==='list') leave(goList);
    else if(action==='new') edit();
    else if(action==='edit') edit(id);
    else if(action==='view' || action==='relations') {showDetail(id); if(action==='relations') view.querySelector('.tm-tablewrap')?.scrollIntoView({block:'nearest'});}
    else if(action==='back') back();
    else if(action==='agents') {state.kind='agents';goList();}
    else if(action==='related-view' || action==='related-edit') {state.returnTo=state.id;state.kind='salespeople';state.id=id; action==='related-edit'?edit(id):showDetail(id);syncSection();}
    else if(action==='return-agent') {const returnId=state.returnTo;state.returnTo=null;showDetail(returnId,'agents');}
    else if(action==='status') toggleStatus(id);
    else if(action==='reset') {Object.assign(activeFilter(),{q:'',status:'',agent:'',account:'',page:1});render();}
    else if(action==='prev' || action==='next') {activeFilter().page+=action==='prev'?-1:1;render();}
    else if(action==='retry') {state.scene='normal';render();}
    else if(action.startsWith('pick-')) openPicker(action.slice(5));
    else if(action.startsWith('clear-')) {
      const key=action.slice(6);
      if(M.editable(state.kind,permission()).includes(key)) applySelection(key,'');
    }
    else if(action==='reload') openModal('读取最新档案？','<p>当前草稿将被替换为最近保存的档案。请先核对页面中的变化。</p>','重新读取',()=>edit(state.id));
  });
  window.ERPModules ||= {};
  window.ERPModules.team={navigate(page) {
    state.kind=page==='my-salespeople'?'salespeople':page;
    state.mode=page==='my-salespeople'?'own':'list';
    state.id='';state.draft=null;state.returnTo=null;state.feedback='';
    if (page==='salespeople' && queuedSalesId) {
      const targetId=queuedSalesId; queuedSalesId='';
      if (store.salespeople.some(s=>s.id===targetId)) {
        if (canWrite()) { edit(targetId); return; }
        if (canRead()) { showDetail(targetId); return; }
      }
    }
    queuedSalesId='';
    render();
  },leave,isDirty:dirty,queueSalesperson:id=>{queuedSalesId=id||'';},orderIdentity:(login,time)=>M.orderIdentity(store,login,time),resolveSales:login=>M.resolveSales(store,login),resolveAgent:login=>M.resolveAgent(store,login),accounts:()=>store.accounts.map(a=>({id:a.id,login:a.login,name:a.name,status:a.status})),demoBindSales:(accountId,salesId,stamp)=>M.demoBindSales(store,accountId,salesId,stamp),demoUnbindSales:(accountId,stamp)=>M.demoUnbindSales(store,accountId,stamp),demoToggleSales:(salesId,stamp)=>M.demoToggleSales(store,salesId,stamp),demoSetBaseSalary:(salesId,value,stamp)=>{const target=M.demoSetBaseSalary(store,salesId,value,stamp);if(!root.hidden&&!dirty())render();return target;},rateTable:()=>M.rateTable(store),payrollProfiles:()=>M.payrollProfiles(store),payrollPeople:()=>store.salespeople.filter(s=>s.status==='ENABLED').map(s=>({id:s.id,name:s.name,baseSalary:String(s.baseSalary??'').trim()}))};
})();
