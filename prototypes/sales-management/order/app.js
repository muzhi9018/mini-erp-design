(() => {
  'use strict';
  const root = document.getElementById('erp-order-prototype');
  const view = root.querySelector('.od-view'), dialog = root.querySelector('.od-dialog'), guard = root.querySelector('.od-guard');
  const selection = window.ERPProductSelection;
  const M = window.OrderModel, store = structuredClone(window.OrderDemoData);
  const safe = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (value, currency = 'CNY') => {
    if (value == null) return '—';
    const n = BigInt(value), a = n < 0n ? -n : n;
    return `${currency} ${n < 0n ? '−' : ''}${(a / 100n).toLocaleString('en-US')}.${String(a % 100n).padStart(2,'0')}`;
  };
  const rawMoney = value => `${BigInt(value) / 100n}.${String(BigInt(value) % 100n).padStart(2,'0')}`;
  const time = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  const state = {page:'list',mode:'list',id:null,tab:'goods',draft:null,dirty:false,errors:{},role:'finance',scene:'normal',outcome:'success',supplierAccess:'auto',salesLogin:'sales.lin',salesBindingAction:'keep',payrollDemoMonth:'2026-12',payrollDemoScenario:'normal',financeBalance:false,financeLedger:false,financeRates:false,currentSalesId:null,currentSalesName:'',salesScopeState:'unbound',salesScopeReason:'',busy:false,modal:null,modalDirty:false,filters:{list:{number:'',customer:'',status:'',booking:'',currency:'',sales:'',agent:'',payment:'',start:'',end:'',page:1},reviews:{number:'',customer:'',actor:'',status:'pending',page:1},accounts:{title:'',number:'',holder:'',status:'',page:1},'cost-items':{q:'',status:'',page:1}}};
  let uid = 100, toastTimer, guardNext, guardTrigger, trigger;
  const titles = {list:'订单列表',reviews:'收款审核',accounts:'收款账户','cost-items':'成本项配置'};
  const isFinanceRole = () => ['finance','admin'].includes(state.role);
  const currentAgentId = () => state.role === 'agent' ? 'A-001' : state.role === 'agent-ag002' ? 'AG-002' : null;
  const isAgentRole = () => Boolean(currentAgentId());
  const roleName = () => ({finance:'财务',admin:'管理员',sales:'销售',agent:'代理','agent-ag002':'代理',buyer:'采购员工','finance-read':'财务只读',cost:'成本维护',none:'未授权'})[state.role] || '';
  const teamAPI = () => window.ERPModules.team;
  const salesScope = () => { try { return teamAPI().resolveSales(state.salesLogin) || {state:'unbound',reason:'当前账号未绑定销售档案。'}; } catch(error) { return {state:'error',reason:error.message}; } };
  const currentSalesId = () => { const scope=salesScope(); return scope.state==='ready'?scope.salesperson.id:null; };
  const currentSalesName = () => { const scope=salesScope(); return scope.state==='ready'?scope.salesperson.name:''; };
  const canCreateOrder = () => state.role==='sales' && salesScope().state==='ready';
  const actorName = () => {
    if(state.role==='sales'){const scope=salesScope();return scope.state==='ready'?`${scope.salesperson.name} · ${state.salesLogin}`:`销售未绑定 · ${state.salesLogin}`;}
    return ({finance:'陈会计 · finance.chen',admin:'管理员 · admin',agent:'青禾代理 · A-001','agent-ag002':'王美玲 · AG-002',buyer:'王采购 · buyer.wang','finance-read':'财务只读 · finance.read',cost:'成本维护员 · cost'})[state.role] || '经办人';
  };
  const access = () => ({read:state.role !== 'none',agent:isAgentRole(),agentId:currentAgentId(),create:state.role === 'sales',finance:isFinanceRole(),purchasing:['finance','admin','sales','buyer'].includes(state.role),cost:['finance','admin','sales','finance-read','cost','agent','agent-ag002'].includes(state.role),costEdit:['finance','admin','cost'].includes(state.role),profit:['finance','admin','sales','finance-read','agent','agent-ag002'].includes(state.role),ownPayroll:state.role === 'sales',financePages:['finance','admin','finance-read'].includes(state.role),balanceQuery:['finance','admin','finance-read'].includes(state.role)||(state.role==='sales'&&state.financeBalance),ledgerQuery:['finance','admin','finance-read'].includes(state.role)||(state.role==='sales'&&state.financeLedger),rateQuery:['finance','admin','finance-read'].includes(state.role)||(state.role==='sales'&&state.financeRates),attachments:['finance','admin','sales','agent','agent-ag002'].includes(state.role),config:isFinanceRole()});
  const orders = () => state.scene === 'empty' ? [] : store.orders.filter(o => M.isOrderVisible(o, state.role, {salesId:currentSalesId(),agentId:currentAgentId()}));
  const current = () => orders().find(o => o.id === state.id);
  const resolveOrder = id => (id ? orders().find(o => o.id === id) : null) || current();
  const quoteAPI = () => window.ERPModules.quotation;
  const enabledAccounts = () => state.scene === 'no-config' ? [] : store.accounts.filter(a => a.enabled);
  const enabledCosts = () => state.scene === 'no-config' ? [] : store.costItems.filter(c => c.enabled && !c.system);
  const btn = (text, action, id = '', cls = '', disabled = false) => `<button type="button" class="od-btn ${cls}" data-od="${action}" data-id="${safe(id)}" ${disabled ? 'disabled' : ''}>${safe(text)}</button>`;
  const options = (items, value) => items.map(([id,label]) => `<option value="${safe(id)}" ${String(id) === String(value) ? 'selected' : ''}>${safe(label)}</option>`).join('');
  const field = (label,name,value = '',extra = '',hint = '') => `<label class="od-field"><span>${safe(label)}</span><input aria-label="${safe(label)}" name="${safe(name)}" value="${safe(value)}" ${extra} aria-invalid="${Boolean(state.errors[name])}" ${state.errors[name] ? `aria-describedby="od-error-${safe(name)}"` : ''}>${hint ? `<small>${safe(hint)}</small>` : ''}${state.errors[name] ? `<span class="od-error" id="od-error-${safe(name)}">${safe(state.errors[name])}</span>` : ''}</label>`;
  const select = (label,name,items,value,extra = '') => `<label class="od-field"><span>${safe(label)}</span><select aria-label="${safe(label)}" name="${safe(name)}" ${extra}>${options(items,value)}</select></label>`;
  const notice = text => `<div class="od-notice">${text}</div>`;
  const empty = (title,text,action = '') => `<div class="od-empty"><h2>${safe(title)}</h2><p>${safe(text)}</p>${action}</div>`;
  const panel = (title,body,action = '',description = '') => `<section class="od-panel"><header class="od-panel-head"><div><h2>${safe(title)}</h2>${description ? `<small>${safe(description)}</small>` : ''}</div><div class="od-actions">${action}</div></header>${body}</section>`;
  const table = (headers,rows,label,cls='') => `<div class="od-tablewrap" role="region" aria-label="${safe(label)}" tabindex="0"><table class="${safe(cls)}"><thead><tr>${headers.map(h => `<th scope="col" class="${Array.isArray(h) ? 'od-number' : ''}">${safe(Array.isArray(h) ? h[0] : h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const badge = (text) => `<span class="od-badge ${['已生效','已完结','已入账','启用','已完成'].includes(text) ? 'od-success' : ['待审核','待完结','收款中','待入账'].includes(text) ? 'od-warning' : ['已驳回','已取消','已作废（订单取消）','入账失败待重试'].includes(text) ? 'od-rejected' : ''}">${safe(text)}</span>`;
  const receiptLabel = {pending:'待审核',effective:'已生效',rejected:'已驳回',voided:'已作废（订单取消）'};
  const metadata = pairs => `<dl class="od-metadata">${pairs.map(([label,value]) => `<div><dt>${safe(label)}</dt><dd>${safe(value || '—')}</dd></div>`).join('')}</dl>`;
  const stat = (label,value,note = '') => `<div class="od-stat"><span>${safe(label)}</span><strong>${safe(value)}</strong><small>${safe(note)}</small></div>`;
  function heading(title,description,actions = '') {
    const module = ['list','problem-orders'].includes(state.page) ? '销售管理' : ['purchases','suppliers'].includes(state.page) ? '采购管理' : '财务管理';
    const crumbs = [{label:module},{label:titles[state.page]}];
    if (state.mode !== 'list') { crumbs[1].control = btn(titles[state.page],'back','','od-link'); crumbs.push({label:state.mode === 'new' ? '新建订单' : '订单详情'}); }
    return `<header class="erp-page-header">${window.ERPBreadcrumb(crumbs)}<div class="erp-page-headline"><div><h1>${safe(title)}</h1><p class="erp-page-description">${safe(description)}</p></div><div class="od-actions">${actions}</div></div></header>`;
  }
  function toast(text) {
    const el = root.querySelector('.od-toast'); clearTimeout(toastTimer); el.textContent = text; el.hidden = false;
    toastTimer = setTimeout(() => { el.hidden = true; },4500);
  }
  function demo() {
    const accounts=(window.ERPModules?.team?.accounts?.()||[]);
    const showPayrollDemo = state.page === 'payroll' && access().finance;
    const pMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(state.payrollDemoMonth || '') ? state.payrollDemoMonth : '2026-12';
    let compMonth = '2026-11';
    try { compMonth = window.FinanceModel.moveMonth(pMonth, -1); } catch {}
    const payrollDemoBox = showPayrollDemo
      ? `<div class="fn-payroll-demo"><div class="fn-payroll-demo-head"><strong>月度工资任务模拟（仅原型演示 · 非正式业务操作）</strong><small>用于模拟定时任务执行及各类异常场景；读取团队管理中当前已保存的基本工资（未保存草稿不参与）。对应完结月份：${safe(compMonth)} · 计划发放日：${safe(pMonth)}-15</small></div><div class="od-filters">${field('演示发放月份','demo-payroll-month',pMonth,'type="month"')}${select('模拟任务场景','demo-payroll-scenario',[['normal','月度工资正常生成（按团队已保存基本工资）'],['task-failure','月度任务执行失败（待手动补生成）'],['partial-failure','部分人员生成成功、部分人员生成失败'],['missing-base','存在基本工资未配置人员（不自动补零）'],['unbooked-orders','上月订单尚未全部入账（阻断生成）'],['repeat-run','重复执行同一月份任务（验证幂等）']],state.payrollDemoScenario||'normal')}<button type="button" class="od-btn" data-fn="demo-run-payroll">执行月度工资任务演示</button></div></div>`
      : '';
    return `<details class="od-demo"><summary>原型演示设置 · 权限与异常状态</summary><div class="od-filters">${select('当前切换角色','demo-role',[['finance','财务 · 审核／采购审批／核对／完结／入账／付款'],['admin','管理员 · 全套财务与采购职责（建单请切销售）'],['sales','销售 · 按绑定销售档案查看本人订单'],['agent','代理青禾（A-001）· 冻结归属订单只读'],['agent-ag002','代理王美玲（AG-002）· 冻结归属订单只读'],['buyer','员工王采购 · 本人发起采购与本人报销'],['finance-read','财务只读 · 不可审核、完结或付款'],['cost','成本维护 · 无利润／附件权限'],['none','未授权 · 无订单权限']],state.role)}${select('销售登录账号','demo-sales-account',accounts.length?accounts.map(a=>[a.login,`${a.name} · ${a.login}${a.status==='ENABLED'?'':'（账号停用）'}`]):[['sales.lin','sales.lin']],state.salesLogin)}${select('销售账号绑定演示','demo-sales-binding',[['keep','保持当前绑定'],['unbind','解绑当前登录账号'],['bind-S-001','绑定林青 · S-001'],['bind-SP-001','绑定陈雅婷 · SP-001'],['bind-SP-002','绑定黄柏翰 · SP-002'],['bind-SP-005','绑定林志明 · SP-005'],['toggle-S-001','启用／停用林青档案']],state.salesBindingAction)}${select('页面场景','demo-scene',[['normal','正常数据'],['empty','空数据'],['loading','加载中'],['error','加载失败'],['no-config','无启用账户／成本项']],state.scene)}${select('供应商操作权限','demo-supplier-access',[['auto','自动 · 随当前角色（财务／管理员默认全套）'],['all','全套 · 新增＋修改＋启停'],['create','仅新增'],['edit','仅修改'],['toggle','仅启停'],['none','无供应商权限']],state.supplierAccess)}${select('下一次操作结果','demo-outcome',[['success','成功'],['failure','提交／上传失败'],['conflict','版本／状态冲突'],['proof-error','凭证加载失败'],['unknown','付款结果待核对']],state.outcome)}<label class="od-check"><input type="checkbox" name="demo-finance-balance" ${state.financeBalance?'checked':''}> 查询公司账户余额</label><label class="od-check"><input type="checkbox" name="demo-finance-ledger" ${state.financeLedger?'checked':''}> 查询资金流水</label><label class="od-check"><input type="checkbox" name="demo-finance-rates" ${state.financeRates?'checked':''}> 查询他人提成比例</label></div>${payrollDemoBox}<small>销售身份按当前演示登录账号绑定的销售档案确定；换绑、解绑或停用后重新读取范围，历史订单归属与比例快照不变。三项财务查询权限分别授权，不授予审核、完结或付款能力。</small></details>`;
  }
  function pagination(total,filter) {
    const pages = Math.max(1,Math.ceil(total/6)); filter.page = Math.min(filter.page,pages);
    return `<footer class="od-pagination"><span>共 ${total} 条 · 每页 6 条</span><div class="od-actions">${btn('上一页','prev','','',filter.page === 1)}<span>${filter.page} / ${pages}</span>${btn('下一页','next','','',filter.page >= pages)}</div></footer>`;
  }
  function filtered(list, filter) { return list.filter(item => JSON.stringify(item).toLowerCase().includes(filter.q.trim().toLowerCase())); }
  const chevronSvg = '<svg class="od-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const rowActionMap = new Map();
  let rowMenuEl = null, rowMenuTrigger = null, rowMenuOrderId = null;
  function orderRowActions(o) {
    const st = M.status(o), pendingReceipts = o.receipts.filter(r => r.status === 'pending');
    const canAddReceipt = Boolean(M.receiptSource(o, access(), currentSalesId()));
    const canAuditPending = !o.closed && !o.cancelled && access().finance && pendingReceipts.length > 0;
    const canClose = !o.cancelled && !o.closed && access().finance && st === '待完结';
    const canBook = Boolean(o.closed?.bookingStatus === 'pending' && access().finance);
    const canCost = !o.closed && !o.cancelled && access().costEdit;
    const canPurchase = !o.closed && !o.cancelled && ['finance','admin','buyer','sales'].includes(state.role);
    const canNotes = M.canMaintainNotes(o, access(), currentSalesId());
    const canCancel = M.canCancelOrder(o, access(), currentSalesId());
    const items = [{ label: '详情', attr: 'data-od', act: 'detail', id: o.id }];
    if (st === '收款中') {
      if (canAuditPending) items.push({ label: pendingReceipts.length > 1 ? `审核收款 (${pendingReceipts.length})` : '审核收款', attr: 'data-od', act: 'order-review', id: o.id });
      if (canAddReceipt) items.push({ label: '录入收款', attr: 'data-od', act: 'receipt-new', id: o.id });
    } else if (st === '待完结') {
      if (canClose) items.push({ label: '完结订单', attr: 'data-od', act: 'close-order', id: o.id });
      if (canAuditPending) items.push({ label: pendingReceipts.length > 1 ? `审核收款 (${pendingReceipts.length})` : '审核收款', attr: 'data-od', act: 'order-review', id: o.id });
      if (canAddReceipt) items.push({ label: '录入收款', attr: 'data-od', act: 'receipt-new', id: o.id });
    } else if (canBook) {
      items.push({ label: o.closed.lastBookingFailed ? '重试入账' : '手动入账', attr: 'data-od', act: 'manual-book', id: o.id });
      items.push({ label: '修订入账前', attr: 'data-fn', act: 'revise-booking', id: o.id });
    }
    if (canCost) items.push({ label: '录入成本', attr: 'data-od', act: 'add-cost', id: o.id });
    if (canPurchase) items.push({ label: '新建采购', attr: 'data-pr', act: 'new-for-order', id: o.id });
    if (canNotes) items.push({ label: '维护备注', attr: 'data-od', act: 'edit-notes', id: o.id });
    if (canCancel) items.push({ label: '取消订单', attr: 'data-od', act: 'cancel-order', id: o.id, danger: true });
    return items;
  }
  function renderRowActionGroup(key, ariaContext, items) {
    const direct = items.length <= 3 ? items : items.slice(0, 2);
    const overflow = items.length <= 3 ? [] : items.slice(2);
    if (overflow.length) rowActionMap.set(key, { label: ariaContext, items: overflow });
    const inlineHtml = direct.map((item, idx) => `<button type="button" class="od-btn od-link${idx === 1 ? ' od-row-primary' : ''}${item.danger ? ' od-danger' : ''}" ${item.attr}="${safe(item.act)}" data-id="${safe(item.id)}"${item.disabled ? ' disabled' : ''}${item.title ? ` title="${safe(item.title)}"` : ''}>${safe(item.label)}</button>`).join('');
    const moreHtml = overflow.length
      ? `<button type="button" class="od-btn od-link od-row-more" data-od-menu="${safe(key)}" aria-haspopup="menu" aria-expanded="false" aria-label="更多操作 · ${safe(ariaContext)}">更多${chevronSvg}</button>`
      : '';
    return `<div class="od-row-actions">${inlineHtml}${moreHtml}</div>`;
  }
  function renderRowActions(o) {
    return renderRowActionGroup(`order:${o.id}`, o.number, orderRowActions(o));
  }
  function closeRowMenu(restoreFocus = false) {
    if (!rowMenuEl || rowMenuEl.hidden) return;
    const prevTrigger = rowMenuTrigger;
    rowMenuEl.hidden = true;
    if (prevTrigger) prevTrigger.setAttribute('aria-expanded', 'false');
    rowMenuTrigger = null;
    rowMenuOrderId = null;
    if (restoreFocus && prevTrigger?.isConnected) prevTrigger.focus();
  }
  function openRowMenu(btnEl, orderId) {
    const entry = rowActionMap.get(orderId);
    if (!entry?.items?.length) return;
    if (rowMenuOrderId === orderId && rowMenuEl && !rowMenuEl.hidden) { closeRowMenu(true); return; }
    closeRowMenu(false);
    if (!rowMenuEl) {
      rowMenuEl = document.createElement('div');
      rowMenuEl.className = 'od-row-menu';
      rowMenuEl.setAttribute('role', 'menu');
      rowMenuEl.hidden = true;
      root.append(rowMenuEl);
      rowMenuEl.addEventListener('click', event => {
        const item = event.target.closest('[role="menuitem"]');
        if (!item || item.disabled) return;
        closeRowMenu(true);
      });
      rowMenuEl.addEventListener('keydown', event => {
        const items = [...rowMenuEl.querySelectorAll('[role="menuitem"]:not(:disabled)')];
        if (!items.length) return;
        const idx = items.indexOf(document.activeElement);
        if (event.key === 'Escape') { event.preventDefault(); closeRowMenu(true); }
        else if (event.key === 'ArrowDown') { event.preventDefault(); items[(idx + 1) % items.length].focus(); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); items[(idx - 1 + items.length) % items.length].focus(); }
        else if (event.key === 'Home') { event.preventDefault(); items[0].focus(); }
        else if (event.key === 'End') { event.preventDefault(); items.at(-1).focus(); }
        else if (event.key === 'Tab') { closeRowMenu(false); }
      });
    }
    const normal = entry.items.filter(i => !i.danger), dangerous = entry.items.filter(i => i.danger);
    const renderItem = item => `<button type="button" role="menuitem" class="od-row-menu-item${item.danger ? ' od-danger' : ''}" ${item.attr}="${safe(item.act)}" data-id="${safe(item.id)}"${item.disabled ? ' disabled' : ''}${item.title ? ` title="${safe(item.title)}"` : ''}>${safe(item.label)}</button>`;
    rowMenuEl.setAttribute('aria-label', `${entry.label} 更多操作`);
    rowMenuEl.innerHTML = normal.map(renderItem).join('') + (normal.length && dangerous.length ? '<div class="od-row-menu-sep" role="separator"></div>' : '') + dangerous.map(renderItem).join('');
    rowMenuEl.hidden = false;
    rowMenuTrigger = btnEl;
    rowMenuOrderId = orderId;
    btnEl.setAttribute('aria-expanded', 'true');
    const rect = btnEl.getBoundingClientRect();
    const menuRect = rowMenuEl.getBoundingClientRect();
    const gap = 6, margin = 12;
    let left = rect.right - menuRect.width;
    left = Math.max(margin, Math.min(left, window.innerWidth - menuRect.width - margin));
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const top = spaceBelow >= menuRect.height + gap || rect.top < menuRect.height + gap
      ? Math.min(rect.bottom + gap, window.innerHeight - menuRect.height - margin)
      : Math.max(margin, rect.top - menuRect.height - gap);
    rowMenuEl.style.left = `${Math.round(left)}px`;
    rowMenuEl.style.top = `${Math.round(top)}px`;
    rowMenuEl.querySelector('[role="menuitem"]:not(:disabled)')?.focus();
  }
  function listPage() {
    const f = state.filters.list, all = orders();
    const result = M.filterOrders(all,f);
    const pages = pagination(result.length,f);
    const filters = `<form class="erp-filters" data-filter>${field('订单号','number',f.number,'type="search" placeholder="输入订单号"')}${field('客户名称','customer',f.customer,'type="search" placeholder="输入客户名称"')}${select('订单状态','status',[['','全部状态'],...['收款中','待完结','已完结','已取消'].map(x=>[x,x])],f.status)}${select('入账状态','booking',[['','全部入账状态'],['pending','待入账'],['failed','入账失败待重试'],['booked','已入账']],f.booking||'')}${select('币种','currency',[['','全部币种'],['TWD','TWD'],['CNY','CNY']],f.currency)}${select('销售员','sales',[['','全部销售员'],...[...new Map(all.map(o=>[o.salesId,o.salesperson]))]],f.sales,state.role === 'sales' ? 'disabled' : '')}${select('所属代理','agent',[['','全部归属'],['yes','已关联代理'],['none','无代理']],f.agent,access().agent ? 'disabled' : '')}${select('付款方式','payment',[['','全部方式'],...['订金加尾款','全款','货到付款'].map(x=>[x,x])],f.payment)}${window.ERPDateRange.render('创建时间',f.start,f.end)}<div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-od="reset">重置</button></div></form>`;
    const pendingBookCount = all.filter(o => o.closed?.bookingStatus === 'pending').length;
    const cancelledCount = all.filter(o => o.cancelled).length;
    const stats = `<div class="od-stats">${stat('全部订单',all.length,cancelledCount ? `含已取消 ${cancelledCount} 单 · 按当前身份可见` : '按当前身份可见范围统计')}${stat('收款中 / 待完结',`${all.filter(o=>M.status(o)==='收款中').length} / ${all.filter(o=>M.status(o)==='待完结').length}`,'仅生效收款计入收齐进度')}${stat('已完结 · 待入账',pendingBookCount,'满 10 个自然日自动入账或手动入账')}${stat('已完结 · 已入账',all.filter(o=>o.closed && o.closed.bookingStatus !== 'pending').length,'财务结果、流水与提成已锁定')}</div>`;
    const rows = result.slice((f.page-1)*6,f.page*6).map(o => {
      const received = M.receipts(o), due = BigInt(o.total) + BigInt(o.tax), progress = due ? Number(received * 100n / due) : 100;
      const st = M.status(o), bSt = M.bookingStatus(o);
      const bookSub = !o.closed ? (o.cancelled ? `<small>已作废 ${o.receipts.length} 笔收款</small>` : '')
        : o.closed.bookingStatus === 'pending'
          ? `<small>${badge(bSt)} 计划 ${safe((o.closed.plannedBookAt || '').slice(0,10))}</small>`
          : `<small>${badge('已入账')} ${o.closed.bookSource === 'auto' ? '自动' : '手动'} · ${safe((o.closed.bookedAt || o.closed.booked || '').slice(0,10))}</small>`;
      const receiptCell = o.cancelled
        ? `<span>已取消</span><small>取消前有效 ${money(o.cancelled.effectiveBefore, o.currency)} · 全部作废</small>`
        : `${money(received,o.currency)} / ${money(due,o.currency)}<span class="od-progress"><i style="width:${Math.min(100,progress)}%"></i></span><small>待审核 ${money(M.receipts(o,'pending'),o.currency)}</small>`;
      return `<tr><td>${btn(o.number,'detail',o.id,'od-link od-order')}<small>${o.quote ? '报价转入' : '直接创建'}</small></td><td><strong>${safe(o.customer || '未填写客户')}</strong><small>${safe(o.contact || '未填写联系人')}</small></td><td>${safe(o.salesperson)}<small>${safe(o.agent)}</small></td><td class="od-number">${money(o.total,o.currency)}<small>税金 ${money(o.tax,o.currency)}</small></td><td>${receiptCell}</td><td>${badge(st)}${bookSub}</td><td class="od-muted">${safe(o.created)}</td><td>${renderRowActions(o)}</td></tr>`;
    }).join('');
    const roleBanner = access().agent
      ? notice(`当前以代理本人（${safe(actorName())}）只读查看订单。可见范围严格按订单创建时冻结的代理归属判断；销售员改绑后原代理仍可查看此前归属订单，当前「我的销售」名单不替代历史订单范围。不可修改、取消、录收款、审核、入账或付款。`)
      : state.role==='sales' && state.salesScopeState!=='ready'
        ? notice(`当前演示登录账号 ${safe(state.salesLogin)} 不能作为销售访问订单：${safe(state.salesScopeReason||'未绑定启用的销售档案')}历史订单归属与创建账号不变，财务或管理员仍可查询；请先绑定启用的销售档案。`)
        : !access().create
          ? notice('当前角色没有销售建单能力；兼任销售需切换为销售角色建单，财务／管理员角色可处理收款、采购审批、完结、入账与付款。')
          : '';
    const canCreate=canCreateOrder();
    return heading('订单列表','从成交到收款、成本、完结与独立入账，跟进每一张订单。',`${btn('报价转单','quote-picker','','',!canCreate)}${btn('新建订单','new','','od-primary',!canCreate)}`)+`<div class="od-work">${roleBanner}${stats}<section class="od-panel">${filters}${result.length ? table(['订单号 / 来源','客户','销售员 / 代理',['总售价 / 税金'],'生效收款 / 含税应收','状态 / 入账','创建时间','操作'],rows,'订单列表')+pages : empty(all.length ? '没有符合条件的订单' : '暂无订单',all.length ? '调整筛选条件后重新查询。' : '从报价创建，或选择已有商品、手动填写商品信息。',btn(all.length ? '重置筛选' : canCreate ? '新建订单' : '联系管理员绑定销售档案',all.length ? 'reset' : 'new','','',!all.length&&!canCreate))}</section><p class="od-muted">订单售价与收款按订单币种展示；内部成本、结算与利润统一 CNY。不同币种不合计。</p>${demo()}</div>`;
  }
  const currencySymbol = currency => currency === 'TWD' ? 'NT$' : '¥';
  const symbolMoney = (value, currency = 'CNY') => {
    if (value == null) return '—';
    const n = BigInt(value), a = n < 0n ? -n : n;
    return `${n < 0n ? '− ' : ''}${currencySymbol(currency)} ${(a / 100n).toLocaleString('en-US')}.${String(a % 100n).padStart(2,'0')}`;
  };
  const formatReference = ref => {
    if (!ref) return '';
    return String(ref).replace(/^CNY\s+/, '¥ ').replace(/^TWD\s+/, 'NT$ ');
  };
  const discountModes = [['none','无优惠'],['rate','优惠折扣'],['amount','优惠后金额']];
  const discountControl = (discount, { modeName, valueName, errorKey, currency, label, modeAttrs = '', valueAttrs = '' }) => {
    const currentDiscount = discount || M.neutralDiscount();
    const isFold = currentDiscount.mode === 'rate';
    const isAmount = currentDiscount.mode === 'amount';
    const err = state.errors[errorKey];
    const affix = isFold ? '折' : isAmount ? currencySymbol(currency) : '';
    const valueInput = `<div class="od-discount-input${isAmount ? ' is-money' : ''}"${currentDiscount.mode === 'none' ? ' hidden' : ''}>${isAmount ? `<span class="od-discount-affix" aria-hidden="true">${affix}</span>` : ''}<input type="text" inputmode="decimal" name="${safe(valueName)}" maxlength="${isFold ? 6 : 17}" aria-label="${safe(label)}${isFold ? '优惠折扣（折）' : `优惠后金额（${currency}）`}" value="${safe(currentDiscount.value || '')}" placeholder="${isFold ? '如 9.5' : '请输入金额'}" aria-invalid="${Boolean(err)}"${err ? ` aria-describedby="od-error-${safe(errorKey)}"` : ''} ${valueAttrs}>${isFold ? `<span class="od-discount-affix" aria-hidden="true">${affix}</span>` : ''}</div>`;
    return `<div class="od-discount"><select aria-label="${safe(label)}优惠方式" name="${safe(modeName)}" ${modeAttrs}>${options(discountModes, currentDiscount.mode)}</select>${valueInput}</div><span class="od-error" id="od-error-${safe(errorKey)}"${err ? '' : ' hidden'}>${safe(err || '')}</span>`;
  };
  const summary = (draft, { card = false } = {}) => {
    const calc = M.totals(draft), sale = calc.sale, tax = M.tax(draft);
    const hasDiscount = calc.hasDiscount;
    const rows = [];
    if (hasDiscount) {
      rows.push(`<div><span>商品原价</span><span>${symbolMoney(calc.original,draft.currency)}</span></div>`);
      if (calc.lineDiscount != null && calc.lineDiscount > 0n) {
        rows.push(`<div><span>商品行优惠</span><span class="od-discount-minus">− ${symbolMoney(calc.lineDiscount,draft.currency)}</span></div>`);
      }
      if (calc.orderDiscount != null && calc.orderDiscount > 0n) {
        const orderTag = draft.quote ? draft.quote.discountText : M.discountText(draft.discount, draft.currency);
        rows.push(`<div><span>整单优惠前</span><span>${symbolMoney(calc.subtotal,draft.currency)}</span></div>`);
        rows.push(`<div><span>整单优惠${orderTag && orderTag !== '—' ? ` · ${safe(orderTag)}` : ''}</span><span class="od-discount-minus">− ${symbolMoney(calc.orderDiscount,draft.currency)}</span></div>`);
      }
    }
    const saleLabel = draft.quote ? '总售价 · 原报价优惠后' : hasDiscount ? '总售价 · 优惠后' : '总售价';
    rows.push(`<div><span>${saleLabel}</span><span>${symbolMoney(sale,draft.currency)}</span></div>`);
    rows.push(`<div><span>税金${draft.invoice === 'rate' ? ` · ${safe(draft.taxInput || '—')}%` : ''}</span><span>${symbolMoney(tax,draft.currency)}</span></div>`);
    rows.push(`<div class="od-summary-total"><span>订单应收</span><span>${symbolMoney(sale == null || tax == null ? null : sale + tax,draft.currency)}</span></div>`);
    const head = card ? `<header class="od-summary-head"><strong>金额汇总</strong><span class="od-summary-ccy">${safe(draft.currency)}</span></header>` : '';
    return `<div class="od-summary${card ? ' od-summary-card' : ''}">${head}${rows.join('')}</div>`;
  };
  function skuControl(row,index) {
    const catalog=quoteAPI().orderCatalog();
    const current={...(row.snapshot || catalog.find(p=>p.id===row.sku)),id:row.sku,spec:row.spec};
    const choices=[current,...selection.variants(catalog,current).filter(p=>p.id!==row.sku)];
    const hint=choices.length===1 ? '此商品暂无其他规格' : '切换读取新 SKU 的参考价；数量与备注保留。';
    return `<label class="od-field"><span>规格 / SKU</span><select aria-label="第 ${index+1} 行规格 / SKU" aria-describedby="od-sku-help-${index}" title="${hint}" data-order-sku="${index}" ${choices.length===1 ? 'disabled' : ''}>${choices.map(p=>`<option value="${safe(p.id)}" ${p.id===row.sku ? 'selected' : ''} ${p.disabled && p.id!==row.sku ? 'disabled' : ''}>${safe(p.spec)} · ${safe(p.id)}${p.disabled ? '（停用）' : ''}</option>`).join('')}</select><small class="od-sr-only" id="od-sku-help-${index}">${hint}</small></label>`;
  }
  function changeSKU(index,id) {
    const d=state.draft,previous=d?.rows[index];
    if(!d || d.quote || previous?.source!=='sku' || previous.sku===id)return;
    const catalog=quoteAPI().orderCatalog(),current=previous.snapshot || catalog.find(p=>p.id===previous.sku) || {id:previous.sku};
    const product=selection.variants(catalog,current).find(p=>p.id===id && !p.disabled);
    if(!product){render();toast('此规格不可用，请重新选择。');return;}
    const apply=()=>{
      d.rows[index]=M.skuLine(product,d.currency,previous);state.dirty=true;
      const errors=M.validateDraft(d);
      ['qty','price','confirm','discount'].forEach(key=>{const field=`${key}-${index}`;delete state.errors[field];if(errors[field])state.errors[field]=errors[field];});
      delete state.errors.orderDiscount;if(errors.orderDiscount)state.errors.orderDiscount=errors.orderDiscount;
      render();view.querySelector(`[data-order-sku="${index}"]`)?.focus();
      toast(d.rows[index].price==='' ? '已切换规格，请人工填写本单成交价；不会自动换汇。' : '已切换规格并更新参考价；数量、行优惠与备注已保留。');
    };
    const reference=previous.snapshot?.currency===d.currency ? previous.snapshot.price : '';
    if(previous.price!=='' && previous.price!==reference)ask('更换规格并更新成交价？','当前行有人工填写的成交价。切换将读取新 SKU 的同币种参考价；没有同币种参考价时清空待填。数量、行优惠及备注保持。',apply);
    else apply();
  }
  function orderLine(r,i) {
    const d=state.draft,system=r.source==='sku',readOnly=d.quote ? 'readonly' : '',bind=key=>`data-row="${i}" data-key="${key}"`;
    const priceName=`price-${i}`,priceError=state.errors[priceName];
    const priceField=`<div class="od-field"><span>成交单价 · ${d.currency} *</span><div class="od-price-entry"><span class="od-price-prefix" aria-hidden="true">${currencySymbol(d.currency)}</span><input aria-label="成交单价 · ${d.currency} *" name="${priceName}" value="${safe(r.price)}" ${bind('price')} inputmode="decimal" placeholder="请输入单价" ${readOnly} aria-invalid="${Boolean(priceError)}" ${priceError ? `aria-describedby="od-error-${priceName}"` : ''}>${d.quote ? '' : `<button type="button" class="od-price-clear" data-od="clear-price" data-id="${i}" aria-label="清空第 ${i+1} 行成交单价" ${r.price==='' ? 'hidden' : ''}><span aria-hidden="true">×</span></button>`}</div>${priceError ? `<span class="od-error" id="od-error-${priceName}">${safe(priceError)}</span>` : ''}</div>`;
    const calc = d.quote ? null : M.lineCalc(r, d.currency);
    const dealValue = d.quote ? r.dealAmount : calc.value;
    const origValue = d.quote ? (r.originalAmount ?? M.lineOriginal(r)) : calc.original;
    const hasLineSaved = !d.quote && calc.saved != null && calc.saved > 0n;
    const discountField = d.quote
      ? `<div class="od-field"><span>优惠</span><div class="od-discount-readonly">${safe(r.discountText || '—')}</div></div>`
      : `<div class="od-field"><span>优惠</span>${discountControl(r.discount, { modeName: `discount-mode-${i}`, valueName: `discount-value-${i}`, errorKey: `discount-${i}`, currency: d.currency, label: `第 ${i+1} 行`, modeAttrs: `data-discount-mode-row="${i}"`, valueAttrs: `data-discount-row="${i}"` })}</div>`;
    return `<section class="od-edit-line" aria-label="第 ${i+1} 项订单商品">
      <div class="od-line-photo">${selection.thumbnail(r.snapshot || {name:r.name})}</div>
      <div class="od-line-product"><div class="od-line-name">${field('商品名称 *',`name-${i}`,r.name,`${bind('name')} maxlength="256" ${system ? 'readonly' : 'placeholder="填写商品名称（必填）"'}`)}${badge(system ? '系统商品' : '手动录入')}</div><small>${system ? `${safe(r.sku)} · 快照 V${safe(r.version || 1)} · 精度 ${r.scale} 位` : '仅用于本订单 · 不会加入商品库'}</small>${d.quote ? '<small>原报价成交条件只读</small>' : ''}</div>
      <div class="od-line-sku">${system && !d.quote ? skuControl(r,i) : field('规格说明',`spec-${i}`,r.spec,`${bind('spec')} ${system ? 'readonly' : 'placeholder="填写规格说明"'}`)}</div>
      <div class="od-line-quantity"><div class="od-quantity-entry">${field('数量 *',`qty-${i}`,r.qty,`${bind('qty')} inputmode="decimal" ${readOnly}`)}${field('单位',`unit-${i}`,r.unit,`${bind('unit')} maxlength="64" ${system ? 'readonly' : 'placeholder="单位"'}`)}</div></div>
      <div class="od-line-price">${priceField}${r.reference ? `<small class="od-price-reference" title="成交价可人工填写，不自动换汇。">参考 ${safe(formatReference(r.reference))}</small>` : ''}${!r.confirmed ? `<label class="od-check"><input type="checkbox" name="confirm-${i}" ${bind('confirmed')}>我已核对 ${safe(d.currency)} 成交单价${state.errors[`confirm-${i}`] ? `<span class="od-error">${safe(state.errors[`confirm-${i}`])}</span>` : ''}</label>` : ''}</div>
      <div class="od-line-discount">${discountField}</div>
      <div class="od-line-subtotal"><span class="od-mobile-caption">小计</span><output data-order-line-total="${i}" aria-label="第 ${i+1} 行小计" aria-live="polite">${symbolMoney(dealValue,d.currency)}</output><small class="od-line-orig" data-order-line-orig="${i}"${hasLineSaved ? '' : ' hidden'}>${hasLineSaved ? `原价 ${symbolMoney(origValue,d.currency)}` : ''}</small>${d.quote && r.discountText && r.discountText !== '—' ? `<small>行优惠 ${safe(r.discountText)}</small>` : ''}</div>
      <div class="od-line-remove">${d.quote ? '<span class="od-muted">只读</span>' : btn('移除','remove-line',i,'od-link od-danger')}</div>
      <div class="od-line-note">${field('行备注',`note-${i}`,r.note,`${bind('note')} maxlength="1024" placeholder="添加行备注（选填）" ${readOnly}`)}</div>
    </section>`;
  }
  function newPage() {
    const d = state.draft;
    const customer = `<div class="od-panel-body od-grid">${field('客户名称','customer',d.customer,'maxlength="256"')}${field('客户联系人','contact',d.contact,'maxlength="64"')}${field('客户联系电话','phone',d.phone,'maxlength="64"')}<div class="od-field"><span>快捷填写</span>${btn('收货联系信息同客户','copy-customer')}</div>${field('收货人','recipient',d.recipient,'maxlength="64"')}${field('收货电话','recipientPhone',d.recipientPhone,'maxlength="64"')}<div class="od-wide">${field('收货地址','address',d.address,'maxlength="512"','客户与收货信息均按需填写，不设强制必填。')}</div></div>`;
    const productActions = `<div class="od-product-currency">${select('整单币种','currency',[['CNY','CNY · 人民币'],['TWD','TWD · 新台币']],d.currency,d.quote ? 'disabled' : '')}</div>${d.quote ? '' : `${btn('选取商品','sku-picker')}${btn('手动添加商品','add-manual')}`}`;
    const invoice = `<div class="od-field"><span>开票方式</span><div class="od-invoice-compact">${select('开票方式','invoice',[['none','不开票'],['rate','开票 · 按税金点'],['amount','开票 · 直接税额']],d.invoice)}${d.invoice !== 'none' ? `<div id="od-tax-field" data-unit="${d.invoice === 'rate' ? '%' : safe(d.currency)}">${field(d.invoice === 'rate' ? '税金点（%） *' : `税金（${d.currency}） *`,'taxInput',d.taxInput,`inputmode="decimal" placeholder="${d.invoice === 'rate' ? '如 5（表示 5%）' : '请输入税额'}"`)}</div>` : ''}</div></div>`;
    const orderDiscountField = d.quote
      ? `<div class="od-wide">${notice(`原报价整单优惠：${safe(d.quote.discountText)}；原总价 ${symbolMoney(d.quote.original,d.currency)}，行优惠后 ${symbolMoney(d.quote.subtotal,d.currency)}，最终成交 ${symbolMoney(d.quote.total,d.currency)}。`)}</div>`
      : `<div class="od-field"><span>整单优惠</span>${discountControl(d.discount, { modeName: 'order-discount-mode', valueName: 'order-discount-value', errorKey: 'orderDiscount', currency: d.currency, label: '整单', modeAttrs: 'data-order-discount-mode', valueAttrs: 'data-order-discount-value' })}</div>`;
    const rows = d.rows.map(orderLine).join('');
    const calc = M.totals(d);
    const goodsFooterLabel = d.quote ? '商品合计 · 整单优惠后' : calc.hasDiscount ? '订单商品合计 · 优惠后' : '订单商品合计';
    const goods = rows ? `<div class="od-edit-list"><div class="od-edit-head" aria-hidden="true"><span>商品信息</span><span>规格 / SKU</span><span>数量 *</span><span>成交单价（${safe(d.currency)}）*</span><span>优惠</span><span class="od-number">小计</span><span>操作</span></div>${rows}<footer class="od-goods-footer"><span>共 ${d.rows.length} 项</span><strong><span data-order-goods-label>${goodsFooterLabel}</span> <output data-order-goods-total aria-live="polite">${symbolMoney(calc.sale,d.currency)}</output></strong></footer></div>` : empty('尚未添加商品','从商品库选择，或手动填写本单的商品信息。');
    const settlementBody = `<div class="od-panel-body od-settlement-layout"><div class="od-settlement-fields od-grid${d.quote ? '' : ' is-three-top'}">${select('付款方式','payment',['订金加尾款','全款','货到付款'].map(x=>[x,x]),d.payment)}${invoice}${orderDiscountField}<label class="od-field od-wide"><span>订单备注</span><textarea name="note" maxlength="1024" rows="5" placeholder="补充本单交付、开票或收款说明（选填）">${safe(d.note)}</textarea></label></div><aside class="od-settlement-aside" id="od-draft-summary">${summary(d,{card:true})}</aside></div>`;
    return heading('新建订单',d.quote ? `报价 ${d.quote.number} · 保留原快照、数量、单价及两级优惠。` : '选择已有商品，或手动填写商品信息，也可以搭配使用；支持商品行优惠与整单优惠。',`${btn('取消','back')}${btn(state.busy ? '正在创建…' : '创建订单','save-order','','od-primary',state.busy)}`)+`<div class="od-work"><form class="od-editor" data-order-form novalidate>${notice('草稿尚未编号；订单流水自然扩位。客户与收货信息按需填写；正式创建时冻结当前销售及有效代理快照。')}<div class="od-notice">${metadata([['所属销售员',orderIdentityPreview().sales],['实际创建账号',state.salesLogin],['下单时代理',orderIdentityPreview().agent],['本次提成比例预览',orderIdentityPreview().rates],['订单来源',d.quote ? d.quote.number : '直接创建']])}</div>${panel('客户与收货',customer)}${panel(`订单商品 · ${d.rows.length} 项`,`${goods}${state.errors.rows ? `<p class="od-error od-panel-body">${safe(state.errors.rows)}</p>` : ''}`,productActions,d.quote ? '币种沿用原报价，商品与两级优惠只读。' : '所有商品与收款沿用整单币种，不自动换汇；每行支持优惠折扣或优惠后金额。')}${panel('付款、优惠与开票',settlementBody)}<div class="od-actions">${btn('取消','back')}${btn(state.busy ? '正在创建…' : '创建订单','save-order','','od-primary',state.busy)}</div></form>${demo()}</div>`;
  }
  function goods(order) {
    const canNotes = M.canMaintainNotes(order, access(), currentSalesId());
    const noteLogs = order.noteLogs || [];
    const noteHistory = panel('备注修改记录', noteLogs.length
      ? table(['修改时间','操作人 / 角色','变更内容（修改前 → 修改后）'], noteLogs.slice().reverse().map(log => `<tr><td>${safe(log.time)}</td><td>${safe(log.actor)}<small>${safe(log.role || '—')}</small></td><td class="od-wrap">${log.changes.map(c => `<div><strong>${safe(c.target)}</strong>：${safe(c.before)} → ${safe(c.after)}</div>`).join('')}</td></tr>`).join(''), '备注修改记录')
      : empty('暂无备注修改记录', '正式订单的商品、数量、单价、币种、优惠、税金及状态均已锁定；订单备注与行备注可按权限补充说明并留痕。'), canNotes ? btn('维护订单与行备注','edit-notes',order.id) : '');
    const orderDiscountTag = order.quote ? order.quote.discountText : (order.discountText || M.discountText(order.discount, order.currency));
    const orderDiscountBanner = order.quote
      ? `<div class="od-panel-body">${notice(`报价整单优惠 ${safe(order.quote.discountText)}；总售价沿用原最终报价 ${money(order.total,order.currency)}。`)}</div>`
      : orderDiscountTag && orderDiscountTag !== '—'
        ? `<div class="od-panel-body">${notice(`整单优惠：${safe(orderDiscountTag)}；优惠后订单总售价 ${money(order.total,order.currency)}（已锁定）。`)}</div>`
        : '';
    return panel('商品明细',table(['商品图片','来源 / 商品','规格 / 快照',['单价'],'数量','优惠',['成交金额'],'备注'],order.rows.map(r=>{
      const rowOrig = r.originalAmount != null ? BigInt(r.originalAmount) : M.lineOriginal(r);
      const rowDeal = r.dealAmount != null ? BigInt(r.dealAmount) : M.line(r, order.currency);
      const rowDiscountLabel = r.discountText || M.discountText(r.discount, order.currency);
      const showOrig = rowOrig != null && rowDeal != null && rowOrig > rowDeal;
      return `<tr><td class="od-goods-photo">${selection.thumbnail(r.snapshot || {name:r.name})}</td><td>${badge(r.source === 'sku' ? '系统商品' : '手动录入')}<div>${safe(r.name)}</div><small>${safe(r.sku || '仅用于本订单')}</small></td><td>${safe(r.spec || '—')}<small>${r.source === 'sku' ? `快照 V${safe(r.version || 1)} · 精度 ${r.scale}` : '手动填写'}</small></td><td class="od-number">${safe(r.price)} ${order.currency}</td><td>${safe(r.qty)} ${safe(r.unit)}</td><td>${safe(rowDiscountLabel || '—')}</td><td class="od-number">${money(rowDeal,order.currency)}${showOrig ? `<small>原价 ${money(rowOrig,order.currency)}</small>` : ''}</td><td class="od-wrap">${safe(r.note || '—')}</td></tr>`;
    }).join(''),'订单商品')+summary({...order,quote:order.quote,rows:order.rows,discount:order.discount,taxInput:order.taxInput})+orderDiscountBanner,canNotes ? btn('维护备注','edit-notes',order.id) : '','正式商品、SKU、快照、规格、数量、单价、币种、优惠及金额已锁定；备注维护不影响业务状态或财务结果。')+panel('客户与收货',`<div class="od-panel-body">${metadata([['客户名称',order.customer],['客户联系人',order.contact],['客户电话',order.phone],['收货人',order.recipient],['收货电话',order.recipientPhone],['收货地址',order.address],['付款方式',order.payment],['开票',order.invoice === 'none' ? '不开票' : order.invoice === 'rate' ? `需要开票 · ${order.taxInput}%` : '需要开票 · 直接税额'],['订单备注',order.note]])}</div>`)+noteHistory;
  }
  function receiptPanel(o) {
    const due = BigInt(o.total) + BigInt(o.tax), got = M.receipts(o), pending = M.receipts(o,'pending');
    const summaryNotice = o.cancelled
      ? notice(`本单已取消，全部销售收款已统一作废（共 ${o.receipts.length} 笔；取消前已确认收款 ${money(o.cancelled.effectiveBefore, o.currency)}，取消前待审 ${money(o.cancelled.pendingBefore, o.currency)}）。原金额、取消前状态、凭证及审核历史完整保留，不生成退款、公司资金冲销或提成。`)
      : notice(`含税应收 ${money(due,o.currency)} · 生效 ${money(got,o.currency)} · 待审 ${money(pending,o.currency)} · ${got > due ? '超收 ' + money(got-due,o.currency) : '未收 ' + money(due-got,o.currency)}。待审及驳回金额不计入收齐；待审收款审批前可修改留痕，通过后锁定。`);
    const canAdd = !o.closed && !o.cancelled && (access().finance || (access().create && o.salesId === currentSalesId()));
    const effectiveReceipts = o.cancelled ? [] : o.receipts.filter(r => r.status === 'effective');
    const customerRefunds = o.customerRefunds || [];
    const refundPanelBody = o.cancelled
      ? empty('订单取消审批作废不等于已退款', '已取消订单的全部销售收款均已统一作废并保留取消前历史，不显示为已退款，也不生成公司 CNY 资金流水或余额变动。')
      : notice(`客户侧服务商退款核对固定使用订单原币（${o.currency}），保留原收款历史；不自动生成公司 CNY 资金流水、不自动换汇、不改变公司账户余额。若涉及公司实际 CNY 差额退款，请另在财务管理「资金流水」登记。`)
        + (customerRefunds.length
          ? table(['核对编号','关联原收款',[`原币退款金额（${o.currency}）`],'服务商退款时间','核对结果','核对人 / 说明','操作'], customerRefunds.map(item => `<tr><td>${btn(item.id,'customer-refund-view',item.id,'od-link')}</td><td>${safe(item.receiptId)} · ${safe(item.receiptCategory)}<small>原收款 ${money(item.receiptAmount, item.currency)}</small></td><td class="od-number">${money(item.amount, item.currency)}<small>无公司 CNY 流水</small></td><td>${safe(item.time.replace('T',' '))}</td><td>${badge(item.result)}</td><td class="od-wrap">${safe(item.actor)}<small>${safe(item.reason)}</small></td><td>${btn('查看','customer-refund-view',item.id,'od-link')}</td></tr>`).join(''), '客户侧退款核对记录')
          : empty('暂无服务商客户退款核对记录', effectiveReceipts.length ? '有权财务／管理员可关联已生效原收款登记服务商原币退款核对，仅留核对轨迹，不改变公司 CNY 资金或原收款历史。' : '需存在已生效的客户原收款后，才可关联登记客户侧退款核对。'));
    const refundPanelAction = !o.cancelled && access().finance ? btn('登记客户退款核对','customer-refund-new','','',!effectiveReceipts.length) : '';
    return summaryNotice+panel('逐笔收款',o.receipts.length ? table(['收款分类',['金额'],'收款账户','来源 / 录入人','状态 / 版本','收款时间','操作'],o.receipts.map(r=>{
      const canAudit = r.status === 'pending' && access().finance && !o.closed && !o.cancelled;
      const canEditPending = M.canEditPendingReceipt(o, r, access(), currentSalesId());
      const canFix = r.status === 'rejected' && access().create && o.salesId === currentSalesId() && !o.closed && !o.cancelled;
      const refSum = M.customerRefundSummary(o, r.id);
      const statusMeta = r.status === 'voided'
        ? `<small>取消前：${safe(receiptLabel[r.voidedBeforeStatus] || r.voidedBeforeStatus || '—')}</small>`
        : `<small>V${r.version || 1}${r.editLogs?.length ? ` · 已修改 ${r.editLogs.length} 次` : ''}${refSum.total > 0n ? ` · 客户侧核对退回 ${money(refSum.total, o.currency)}` : ''}</small>`;
      return `<tr><td>${safe(r.category)}</td><td class="od-number">${money(r.amount,o.currency)}</td><td>${safe(r.account.title)}<small>${safe(r.account.number)}</small></td><td>${safe(r.source === 'finance' ? '财务直接录入' : '销售提交')}<small>${safe(r.actor)}</small></td><td>${badge(receiptLabel[r.status])}${statusMeta}</td><td>${safe(r.time.replace('T',' '))}</td><td><div class="od-actions">${btn(canAudit ? '审核' : '查看','receipt-view',r.id,'od-link')}${canEditPending ? btn('修改','receipt-edit',r.id,'od-link') : ''}${canFix ? btn('补正重提','receipt-fix',r.id,'od-link') : ''}</div></td></tr>`;
    }).join(''),'逐笔收款') : empty('暂无收款','每次收款须选择账户并上传至少一份凭证。'),canAdd ? btn('录入收款','receipt-new','','od-primary') : (access().finance || (access().create && o.salesId === currentSalesId())) ? btn('录入收款','receipt-new','','od-primary',true) : '')+panel('客户侧退款核对（服务商原币 · 不入公司 CNY 账）', refundPanelBody, refundPanelAction);
  }
  function costPanel(o) {
    if (!access().cost) return panel('订单成本',empty('无成本查看权限','成本及利润按单独能力授权，请联系管理员。'));
    const c = M.costs(o);
    const profitText = o.cancelled ? '已取消 · 不计提' : o.closed && access().profit ? money(o.closed.profit) : '—';
    const profitNote = o.cancelled ? '取消订单不再新增成本或提成' : !access().profit ? '无利润查看权限' : o.closed?.bookingStatus === 'pending' ? '待入账预览利润（入账前修订可同步调整人工成本）' : o.closed ? '已入账锁定利润' : '财务完结后预览，入账后锁定';
    const costHint = o.closed?.bookingStatus === 'pending' && access().finance ? '已完结待入账期间，如需修订人工成本请前往「完结与入账」分区使用「修订入账前数据」留痕保存。' : '成本不代表公司付款；采购与其他成本分开汇总。';
    return `<div class="od-stats">${stat('采购成本',money(c.purchase),'按已完成采购来源归集')}${stat('其他成本',money(c.other),'人工成本项')}${stat('总成本',money(c.total),'采购成本仅计入一次')}${stat('利润',profitText,profitNote)}</div>`+panel('成本明细',o.costs.length ? table(['成本项',['金额 · CNY'],'来源','发生时间','记录人 / 备注'],o.costs.map(c=>`<tr><td>${safe(c.name)}</td><td class="od-number">${money(c.amount)}</td><td>${safe(c.source || '人工录入')}</td><td>${safe(c.time)}</td><td>${safe(c.actor)}<small>${safe(c.note || '')}</small></td></tr>`).join(''),'订单成本') : empty('暂无成本','从启用的成本项中选择；采购成本由采购完成操作按来源归集。'),access().costEdit ? btn('录入成本','add-cost','','od-primary',!!o.closed||!!o.cancelled) : '',costHint);
  }
  function purchasePanel(o) {
    return finance.orderPurchasesPanel(o);
  }
  function closePanel(o) {
    if (!access().profit) return panel('完结与入账记录',empty('无完结及利润查看权限','财务完结能力与订单查询分别授权。'));
    if (o.cancelled) {
      return panel('完结与入账记录', empty('订单已取消，不可完结或入账', `本单已于 ${o.cancelled.time} 由 ${o.cancelled.actor} 取消，永久不可恢复；不产生完结收入、公司账户入账或提成。`)) + finance.orderProblemPanel(o);
    }
    if (!o.closed) return finance.completionPanel(o)+panel('财务完结',empty('尚未完结',M.status(o) === '待完结' ? '收齐仅代表待完结；核对成本且有效关联采购全部闭环后，填写服务商人民币结算金额完成完结（进入待入账预览）。' : '同币种生效收款达到总售价加税金后，可以进入财务完结。',access().finance ? btn('完结订单','close-order','','od-primary',M.status(o) !== '待完结') : ''));
    return finance.completionPanel(o);
  }
  function detailPage() {
    const o = current();
    if (!o) { state.mode='list'; return listPage(); }
    const due = BigInt(o.total)+BigInt(o.tax), got=M.receipts(o), st=M.status(o), bSt=M.bookingStatus(o);
    const tabs = [['goods','商品与客户'],['receipts','收款记录'],['costs','订单成本'],['purchases','关联采购'],['closing','完结与入账']];
    const headerActions = [
      btn('返回列表','back'),
      M.canMaintainNotes(o, access(), currentSalesId()) ? btn('维护备注','edit-notes',o.id) : '',
      M.canCancelOrder(o, access(), currentSalesId()) ? btn('取消订单','cancel-order',o.id,'od-danger') : '',
      !o.cancelled && !o.closed && access().finance ? btn('完结订单','close-order','','od-primary',st !== '待完结') : '',
      o.closed?.bookingStatus === 'pending' && access().finance ? btn('手动入账','manual-book',o.id,'od-primary') : ''
    ].filter(Boolean).join('');
    const topBanner = o.cancelled
      ? `<div class="od-cancel-banner" role="alert"><strong>订单已取消 · 永久不可恢复</strong><p>取消原因：${safe(o.cancelled.reason)}</p><small>操作人：${safe(o.cancelled.actor)}${o.cancelled.role ? `（${safe(o.cancelled.role)}）` : ''} · 取消时间：${safe(o.cancelled.time)} · 取消前状态：${safe(o.cancelled.previousStatus)} · 取消前已确认收款：${money(o.cancelled.effectiveBefore, o.currency)} · 本单全部销售收款已作废（不生成退款或公司资金冲销），原报价保持锁定，关联采购独立跟进。</small></div>`
      : o.closed?.bookingStatus === 'pending'
        ? notice(`已完结 · ${bSt}（当前 V${o.closed.version}）。完结仅保存结算、成本和利润预览，尚未增加公司余额、生成收入流水或正式提成；计划满 10 个自然日（${safe(o.closed.plannedBookAt)}）自动入账，或由财务手动入账。${o.closed.lastBookingFailed ? ' 上次入账失败：' + safe(o.closed.bookingError) : ''}`)
        : o.closed
          ? notice(`已完结 · 已入账（${o.closed.bookSource === 'auto' ? '满 10 天自动入账' : '财务手动入账'} · ${safe(o.closed.bookedAt || o.closed.booked)} · V${o.closed.bookedVersion || o.closed.version}）。财务结果与正式商品字段均已锁定；可按权限继续补充订单与行备注。`)
          : '';
    const agentNotice = access().agent
      ? notice(`代理本人只读视角（建单冻结归属：${safe(o.commissionSnapshot?.agent || o.agent)}）。可查看订单明细、成本、利润及关联问题依据，不能修改、取消、录收款、审核、入账或付款。`)
      : '';
    const statusText = o.closed ? `${st} · ${bSt}` : st;
    const fourthStat = o.cancelled
      ? stat('取消前已确认收款', money(o.cancelled.effectiveBefore, o.currency), `全部 ${o.receipts.length} 笔收款已作废`)
      : stat(got>due ? '超收金额' : '未收金额',money(got>due ? got-due : due-got,o.currency),statusText);
    return heading(o.number,`${o.customer || '未填写客户'} · ${o.quote ? '报价转入' : '直接创建'} · ${statusText}`,headerActions)+`<div class="od-work">${agentNotice}${topBanner}<div class="od-stats">${stat('总售价',money(o.total,o.currency),'税金 ' + money(o.tax,o.currency))}${stat('含税订单应收',money(due,o.currency),'总售价 + 税金')}${stat(o.cancelled ? '当前有效收款' : '生效收款',money(got,o.currency),o.cancelled ? '订单取消后全部作废' : '待审核 ' + money(M.receipts(o,'pending'),o.currency))}${fourthStat}</div>${panel('订单信息',`<div class="od-panel-body">${metadata([['所属销售员',o.salesperson+' · '+o.salesId],['下单时代理（冻结）',o.agent],['实际创建账号',o.creator],['创建时间',o.created],['来源报价',o.quote ? `${o.quote.number}${o.cancelled ? '（原报价保持锁定）' : ''}` : '无'],['付款方式',o.payment],['订单状态',statusText],['成交与修改边界','商品及成交字段锁定 · 备注可按权限维护']])}</div>`)}<div class="od-tabs erp-tabs" role="tablist" aria-label="订单详情分区">${tabs.map(([id,label])=>`<button type="button" role="tab" data-od="tab" data-id="${id}" aria-selected="${state.tab === id}">${label}${id === 'receipts' ? `<span class="erp-tab-badge">${o.receipts.length}</span>` : ''}</button>`).join('')}</div>${({goods,receipts:receiptPanel,costs:costPanel,purchases:purchasePanel,closing:closePanel})[state.tab](o)}${demo()}</div>`;
  }
  function reviewPage() {
    const f=state.filters.reviews;
    const all = orders().flatMap(o=>o.receipts.filter(r=>r.source==='sales').map(r=>({o,r})));
    const result = M.filterReviews(all,f);
    const pages = pagination(result.length,f);
    return heading('收款审核','向服务商核对客户付款，通过后更新订单收款进度，不增加公司余额或流水。')+`<div class="od-work"><div class="od-stats">${stat('待审核',all.filter(x=>x.r.status==='pending' && !x.o.closed && !x.o.cancelled).length,'未计入收款进度 · 审核须核对最新版本')}${stat('已通过',all.filter(x=>x.r.status==='effective').length,'每笔只生效一次')}${stat('已驳回',all.filter(x=>x.r.status==='rejected').length,'保留原因与补正轨迹')}${stat('已作废（订单取消）',all.filter(x=>x.r.status==='voided').length,'已退出待审核待办，仅保留历史')}</div><section class="od-panel"><form class="erp-filters" data-filter>${field('订单号','number',f.number,'type="search" placeholder="输入订单号"')}${field('客户名称','customer',f.customer,'type="search" placeholder="输入客户名称"')}${field('录入人','actor',f.actor,'type="search" placeholder="输入姓名或账号"')}${select('审核状态','status',[['pending','待审核'],['effective','已生效'],['rejected','已驳回'],['voided','已作废（订单取消）'],['','全部状态']],f.status)}<div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-od="reset">重置</button></div></form>${result.length ? table(['订单 / 客户','收款分类',['金额'],'收款账户','销售录入人','状态 / 版本','操作'],result.slice((f.page-1)*6,f.page*6).map(({o,r})=>{
      const editable = M.canEditPendingReceipt(o, r, access(), currentSalesId());
      const auditable = r.status==='pending' && !o.closed && !o.cancelled;
      const noteSub = r.status === 'voided'
        ? `<small>取消前：${safe(receiptLabel[r.voidedBeforeStatus] || '—')} · 订单已取消</small>`
        : o.closed
          ? '<small>订单已完结 · 只读</small>'
          : `<small>V${r.version || 1}${r.editLogs?.length ? ` · 已修改 ${r.editLogs.length} 次` : ''}</small>`;
      return `<tr><td>${btn(o.number,'review-order',o.id,'od-link')}<small>${safe(o.customer)}</small></td><td>${safe(r.category)}</td><td class="od-number">${money(r.amount,o.currency)}</td><td>${safe(r.account.title)}<small>${safe(r.account.number)}</small></td><td>${safe(r.actor)}</td><td>${badge(receiptLabel[r.status])}${noteSub}</td><td><div class="od-actions">${btn(auditable ? '核对收款' : '查看记录','review',r.id,'od-link')}${editable ? btn('修改待审','receipt-edit',r.id,'od-link') : ''}</div></td></tr>`;
    }).join(''),'收款审核')+pages : empty('没有符合条件的收款','待审核款通过后可在已生效中查询；订单取消作废的收款已自动退出待审核待办。')}</section>${demo()}</div>`;
  }
  function configPage() {
    const isAccount=state.page==='accounts', f=state.filters[state.page];
    const all = state.scene==='empty' ? [] : store[isAccount ? 'accounts' : 'costItems'];
    const result = isAccount ? M.filterAccounts(all,f) : filtered(all,f).filter(a=>!f.status || a.enabled===(f.status==='on'));
    const pages=pagination(result.length,f);
    const rows=result.slice((f.page-1)*6,f.page*6).map(a=>`<tr><td><strong>${safe(isAccount ? a.title : a.name)}</strong>${a.system ? '<small>系统保留 · 不可编辑或停用</small>' : ''}</td>${isAccount ? `<td>${safe(a.number)}<small>${safe(a.holder)}</small></td><td>${safe(a.bank)}<small>${safe(a.branch || '—')} · 银行代码 ${safe(a.code || '—')}</small></td>` : `<td>${safe(a.note || '—')}</td>`}<td>${badge(a.enabled ? '启用' : '停用')}</td><td><div class="od-actions">${btn('编辑','config-edit',a.id,'od-link',!!a.system)}${btn(a.enabled ? '停用' : '启用','config-toggle',a.id,'od-link',!!a.system)}</div></td></tr>`).join('');
    return heading(titles[state.page],isAccount ? '维护服务商提供的客户汇款账户；公司 CNY 资金另在「公司账户」管理。' : '统一管理订单人工成本项；采购成本由系统按来源归集。',btn(isAccount ? '新增账户' : '新增成本项','config-new','','od-primary'))+`<div class="od-work">${notice(isAccount ? '账号与银行代码按文本保存，保留前导零。此页不提供余额、资金流水或自动换汇；收款时仍需核对账户是否支持订单币种。' : '人工成本固定 CNY，仅能选择启用项目。系统「采购成本」禁止人工选择，避免同一来源重复扣减。')}<section class="od-panel"><form class="erp-filters" data-filter>${isAccount ? field('标题','title',f.title,'type="search" placeholder="输入账户标题"')+field('账号','number',f.number,'type="search" placeholder="输入收款账号"')+field('户名','holder',f.holder,'type="search" placeholder="输入账户户名"') : field('成本项名称 / 说明','q',f.q,'type="search" placeholder="输入成本项名称或说明"')}${select('状态','status',[['','全部状态'],['on','启用'],['off','停用']],f.status)}<div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-od="reset">重置</button></div></form>${rows ? table(isAccount ? ['账户标题','账号 / 户名','银行 / 分行','状态','操作'] : ['成本项名称','说明','状态','操作'],rows,titles[state.page])+pages : empty(isAccount ? '暂无可选收款账户' : '暂无成本项','新增并启用配置后，才能在订单中选择。',btn(isAccount ? '新增账户' : '新增成本项','config-new','','od-primary'))}</section>${demo()}</div>`;
  }
  function pageAllowed() {
    if (!access().read) return false;
    if (state.page === 'list' || state.page === 'problem-orders') return true;
    if (state.page === 'reviews') return access().finance;
    if (['accounts','cost-items'].includes(state.page)) return access().config;
    if (state.page === 'purchases') return access().purchasing || access().financePages;
    if (state.page === 'reimbursements') return access().financePages || state.role === 'buyer' || state.role === 'sales';
    if (state.page === 'suppliers') return access().financePages || ['all','create','edit','toggle'].includes(state.supplierAccess);
    if (state.page === 'company-accounts') return access().financePages || (state.role === 'sales' && state.financeBalance);
    if (state.page === 'ledger') return access().financePages || (state.role === 'sales' && state.financeLedger);
    if (['sales-commissions','agent-commissions'].includes(state.page)) return access().financePages || (state.role === 'sales' && state.financeRates);
    if (state.page === 'payroll') return access().financePages || access().ownPayroll;
    if (finance.pages.includes(state.page)) return access().financePages;
    return true;
  }
  function render() {
    closeRowMenu(false);
    rowActionMap.clear();
    const scope=state.role==='sales'?salesScope():null;
    state.salesScopeState=scope?.state||'';
    state.salesScopeReason=scope?.reason||'';
    state.currentSalesId=scope?.state==='ready'?scope.salesperson.id:null;
    state.currentSalesName=scope?.state==='ready'?scope.salesperson.name:'';
    let html;
    if (!pageAllowed()) html=heading(titles[state.page],'按当前切换角色展示权限范围。')+`<div class="od-work">${panel('访问受限',empty('没有此页面的访问权限','可在原型演示设置中切换角色；兼任身份按当前角色判断，销售不扩大到他人订单、全员工资或公司资金流水。'))}${demo()}</div>`;
    else if (['loading','error'].includes(state.scene)) html=heading(titles[state.page],'订单与财务工作区')+`<div class="od-work">${panel(titles[state.page],state.scene==='loading' ? `<div aria-busy="true" role="status">${empty('正在加载…','加载完成后显示记录。',btn('完成加载演示','retry'))}</div>` : empty('加载失败','加载失败不代表没有记录，请重试。',btn('重新加载','retry')))}${demo()}</div>`;
    else if(finance.pages.includes(state.page))html=finance.render()+`<div class="od-work">${demo()}</div>`;
    else html=state.page==='list' ? state.mode==='new' ? newPage() : state.mode==='detail' ? detailPage() : listPage() : state.page==='reviews' ? reviewPage() : configPage();
    view.innerHTML=html;
  }
  function closeGuard(restore=true) {
    if (guard.open) guard.close();
    guardNext=null;
    const prev=guardTrigger;
    guardTrigger=null;
    if (restore && prev?.isConnected) prev.focus();
  }
  function ask(title,text,next,opts={}) {
    if (guard.open) return;
    guardTrigger=document.activeElement;
    guardNext=next;
    const isDiscard=/放弃/.test(title);
    const isEnable=/^启用/.test(title);
    const tone=opts.tone || (isEnable ? 'info' : 'warning');
    const danger=opts.danger ?? isDiscard;
    const cancelText=opts.cancelText || (isDiscard ? '继续填写' : '取消');
    const confirmText=opts.confirmText || (isDiscard ? '放弃并离开' : '确认继续');
    const confirmClass=danger ? 'erp-alert-btn is-danger' : 'erp-alert-btn is-primary';
    window.ERPAlertDialog.prepare(guard,{tone,bodyId:'od-guard-body'});
    guard.innerHTML=window.ERPAlertDialog.render({
      titleId:'od-guard-title',
      bodyId:'od-guard-body',
      title,
      bodyHtml:`<p>${safe(text)}</p>`,
      tone,
      actionsHtml:`<button type="button" class="erp-alert-btn" data-od="guard-cancel">${safe(cancelText)}</button><button type="button" class="${confirmClass}" data-od="guard-confirm">${safe(confirmText)}</button>`
    });
    guard.showModal();
    window.ERPAlertDialog.focusInitial(guard,{safeSelector:'[data-od="guard-cancel"]',confirmSelector:'[data-od="guard-confirm"]',preferSafe:tone!=='info' || danger});
  }
  function clearDraft() { state.draft=null; state.dirty=false; state.errors={}; }
  function leave(next) {
    if (state.busy || state.modal?.files?.some(f=>f.status==='uploading')) { toast('操作处理中，请稍候。'); return; }
    const proceed=()=>{ closeDialog(true); clearDraft(); state.mode='list'; next(); };
    if (state.dirty || state.modalDirty) ask('放弃未保存的内容？','离开后将丢弃当前草稿、上传和本次修改；已保存记录保留。',proceed,{cancelText:'继续填写',confirmText:'放弃并离开',danger:true});
    else proceed();
  }
  function section(page,mode='list') {
    finance.reset();state.page=page; state.mode=mode;
    root.dispatchEvent(new CustomEvent('erp:section',{bubbles:true,detail:{module:['list','problem-orders'].includes(page) ? 'order' : ['purchases','suppliers'].includes(page) ? 'purchasing' : 'finance',page}}));
    render();
  }
  function showDetail(id,tab='goods') { clearDraft(); state.id=id; state.tab=tab; section('list','detail'); }
  function orderIdentityPreview(){try{const i=window.ERPModules.team.orderIdentity(state.salesLogin,time());return {sales:i.salesperson+' · '+i.salesId,agent:i.agent,rates:`销售 ${i.commissionSnapshot.sales}%；代理销售分配 ${i.commissionSnapshot.agent?i.commissionSnapshot.agentSales+'%':'不适用'}；代理公司分配 ${i.commissionSnapshot.agent?i.commissionSnapshot.agentCompany+'%':'不适用'}`};}catch(e){return {sales:'当前绑定不可用',agent:'待核对',rates:e.message};}}
  function startDraft(quote=null) {
    if (quote?.orderId) {
      const linked = orders().find(o => o.id === quote.orderId);
      if (linked) showDetail(quote.orderId);
      else toast('当前角色不在该关联订单的可查看范围内。');
      return;
    }
    if (!access().create) { toast('当前角色没有销售建单权限；兼任销售请在下方原型演示设置切换为销售角色后建单。'); return; }
    if (salesScope().state!=='ready') { toast(salesScope().reason||'当前账号未绑定启用的销售档案，不能建单。'); return; }
    if (quote?.generated) { toast('该历史报价已生成订单，当前样例未包含其关联订单。'); return; }
    state.draft={customer:quote?.customer.name || '',contact:quote?.customer.contact || '',phone:quote?.customer.phone || '',recipient:quote?.customer.contact || '',recipientPhone:quote?.customer.phone || '',address:quote?.customer.address || '',currency:quote?.currency || 'TWD',payment:'订金加尾款',invoice:'none',taxInput:'',note:quote?.note || '',discount:M.neutralDiscount(),rows:quote ? structuredClone(quote.rows) : [],quote:quote ? structuredClone(quote) : null};
    state.dirty=!!quote; state.errors={}; section('list','new');
  }
  function openDialog(kind,title,body,footer='') {
    if(!dialog.open)trigger=document.activeElement; state.modal={kind,...state.modal}; state.modalDirty=false; state.errors={};
    dialog.dataset.kind=kind;
    dialog.innerHTML=`<header class="od-dialog-head"><h2 id="od-dialog-title">${safe(title)}</h2>${btn('关闭','modal-close')}</header><div class="od-dialog-body">${body}</div><p class="od-dialog-error" role="alert" hidden></p><footer class="od-dialog-footer">${btn('取消','modal-close')}${footer}</footer>`;
    if (!dialog.open) dialog.showModal();
  }
  function closeDialog(force=false) {
    if (!force && state.busy) return;
    if (!force && (state.modalDirty || state.modal?.files?.some(f=>f.status==='uploading'))) { ask('放弃本次填写？','收款、凭证或配置尚未保存，关闭后不会计入订单。',()=>closeDialog(true)); return; }
    dialog.close(); dialog.innerHTML=''; state.modal=null; state.modalDirty=false;
    if (trigger?.isConnected) trigger.focus();
    else view.querySelector(`[data-od="${state.page==='list' ? state.mode==='new' ? 'save-order' : 'detail' : 'config-new'}"]`)?.focus();
  }
  function modalError(text,name) {
    const el=dialog.querySelector('.od-dialog-error'); el.textContent=text; el.hidden=false;
    const input=name ? dialog.querySelector(`[name="${name}"]`) : el;
    if (name && input) {
      input.setAttribute('aria-invalid','true');
      input.closest('label')?.querySelector('.od-error')?.remove();
      const error=document.createElement('small'); error.className='od-error'; error.id=`od-modal-error-${name}`; error.textContent=text;
      input.closest('label')?.append(error); input.setAttribute('aria-describedby',error.id);
    } else el.setAttribute('tabindex','-1');
    input?.focus();
  }
  function formValues() { return Object.fromEntries(new FormData(dialog.querySelector('form')).entries()); }
  async function save(action) {
    if (state.busy) return;
    state.busy=true;
    const target=dialog.open ? dialog : view;
    const controls=[...target.querySelectorAll('button,input,select,textarea')].filter(b=>!b.disabled); controls.forEach(b=>{b.disabled=true;});
    target.setAttribute('aria-busy','true');
    const status=document.createElement('p'); status.className='od-notice'; status.setAttribute('role','status'); status.textContent='正在提交，请稍候…';
    (dialog.open ? dialog.querySelector('.od-dialog-body') : view.querySelector('.od-work')).append(status);
    await new Promise(resolve=>setTimeout(resolve,350));
    state.busy=false; target.removeAttribute('aria-busy'); status.remove(); controls.forEach(b=>{if(b.isConnected)b.disabled=false;});
    if (state.outcome==='failure') { state.outcome='success'; if(dialog.open)modalError('模拟提交失败，内容已保留。请重试。'); else {toast('模拟保存失败，草稿已保留；报价仍未转单。'); render();} return; }
    action();
  }
  function quotePicker() {
    if (!access().create) return;
    if (!canCreateOrder()) { toast(salesScope().reason||'当前账号未绑定启用的销售档案，不能建单。'); return; }
    const quotes=quoteAPI().forOrder().filter(q=>!q.generated || q.orderId);
    state.modal=null;
    openDialog('quote','从报价创建订单',notice('原快照与两级优惠完整保留；放弃草稿不锁定报价。正式转单后即使订单取消，原报价仍保持锁定，需从报价页“生成新报价”再转单。')+(quotes.length ? table(['报价 / 客户',['最终报价'],'状态','操作'],quotes.map(q=>{
      const linked = q.orderId ? store.orders.find(o => o.id === q.orderId) : null;
      const stText = linked?.cancelled ? '已转单 · 关联订单已取消' : q.generated ? '已生成订单' : '未生成订单';
      return `<tr><td>${safe(q.number)}<small>${safe(q.customer.name || '客户待补齐')}</small></td><td class="od-number">${money(q.total,q.currency)}</td><td>${badge(linked?.cancelled ? '已取消' : q.generated ? '已生效' : '收款中')}<small>${safe(stText)}</small></td><td>${btn(q.orderId ? (linked?.cancelled ? '查看已取消订单' : '查看订单') : '转入草稿','use-quote',q.id,'od-link')}</td></tr>`;
    }).join(''),'报价选择') : empty('暂无可用报价','请先在报价单列表保存一份本人报价。')));
  }
  function skuPicker() {
    if (!state.draft || state.draft.quote) return;
    const categories=[...new Set(quoteAPI().orderCatalog().filter(p=>!p.disabled).map(p=>p.category).filter(Boolean))];
    state.modal={filters:{category:'',name:'',sku:''},selected:new Set()};
    openDialog('sku','选取商品 SKU',notice('按分类查找，或分别填写商品名称和 SKU。勾选后统一添加，切换筛选条件会保留已选商品。')+`<div class="od-sku-filters">${select('商品分类','sku-category',[['','全部分类'],...categories.map(category=>[category,category])],'','data-order-sku-filter="category"')}${field('商品名称','sku-name','','type="search" placeholder="输入商品名称" data-order-sku-filter="name"')}${field('SKU','sku-code','','type="search" placeholder="输入 SKU 编码" data-order-sku-filter="sku"')}${btn('重置','reset-sku-filters')}</div><div id="od-sku-results" aria-live="polite"></div>`,`<span id="od-sku-count" role="status" aria-live="polite">已选 0 项</span>${btn('添加所选','add-skus','','od-primary',true)}`);
    skuResults();dialog.querySelector('[data-order-sku-filter="name"]').focus();
  }
  function skuResults() {
    const products=selection.filterSKUs(quoteAPI().orderCatalog(),state.modal.filters);
    dialog.querySelector('#od-sku-results').innerHTML=products.length ? table(['选择','商品图片','商品名称','SKU','商品分类','规格','参考价 / 库存'],products.map(p=>`<tr><td><label class="od-sku-choice"><input type="checkbox" data-order-sku-select value="${safe(p.id)}" aria-label="选择 ${safe(p.id)} ${safe(p.name)}" ${state.modal.selected.has(p.id) ? 'checked' : ''}></label></td><td>${selection.thumbnail(p)}</td><td><strong title="${safe(p.name)}">${safe(p.name)}</strong></td><td>${safe(p.id)}</td><td>${safe(p.category || '—')}</td><td>${safe(p.spec)}</td><td>${p.price == null ? '暂无参考售价' : safe(p.currency+' '+p.price)}<small class="erp-sku-meta">库存 ${p.stock} · 数量精度 ${p.scale} · ${safe(p.unit)}</small></td></tr>`).join(''),'SKU 筛选结果','erp-sku-table') : empty('没有符合条件的商品','请调整商品分类、商品名称或 SKU；已有勾选会保留，停用商品不在选品范围内。',btn('重置筛选','reset-sku-filters','','od-link'));
    dialog.querySelector('#od-sku-count').textContent=`已选 ${state.modal.selected.size} 项`;
    dialog.querySelector('[data-od="add-skus"]').disabled=!state.modal.selected.size;
  }
  function resetSKUFilters() {
    state.modal.filters={category:'',name:'',sku:''};
    dialog.querySelectorAll('[data-order-sku-filter]').forEach(el=>{el.value='';});
    skuResults();dialog.querySelector('[data-order-sku-filter="name"]').focus();
  }
  function addSelectedSKUs() {
    const d=state.draft,modal=state.modal;
    if(!d || d.quote || modal?.kind!=='sku' || !modal.selected.size)return;
    const catalog=quoteAPI().orderCatalog(), products=[...modal.selected].map(id=>catalog.find(p=>p.id===id && !p.disabled));
    if(products.some(p=>!p))return modalError('部分已选商品已不可用，请重新选择；本次尚未添加商品。');
    const index=d.rows.length,rows=products.map(p=>M.skuLine(p,d.currency));
    d.rows.push(...rows);state.dirty=true;
    closeDialog(true);render();
    const control=view.querySelector(`[data-order-sku="${index}"]`);
    (control && !control.disabled ? control : view.querySelector(`[name="qty-${index}"]`))?.focus();
    const missing=rows.filter(row=>row.price==='').length;
    toast(`已添加 ${rows.length} 项商品。${missing ? `其中 ${missing} 项需填写本单成交价，不会自动换汇。` : '可在行内继续调整规格和数量。'}`);
  }
  function attemptOrder() {
    if (!access().create || !state.draft) return;
    const d=state.draft; state.errors=M.validateDraft(d);
    if (Object.keys(state.errors).length) { render(); view.querySelector('[aria-invalid=true]')?.focus(); toast('请修正标记的字段。'); return; }
    const commit=()=>save(()=>{
      if (state.outcome==='conflict') {state.outcome='success'; toast('模拟报价版本变化，未创建订单、未锁定报价。请重新核对来源。'); return;}
      const latest=d.quote && quoteAPI().forOrder().find(q=>q.id===d.quote.id);
      if (d.quote && (!latest || latest.version!==d.quote.version || latest.generated)) {toast('来源报价已变化或已转单，请重新选择；当前草稿保留。');return;}
      let number;
      const day=time().slice(0,10), sequence=Math.max(0,...store.orders.filter(o=>o.created.slice(0,10)===day).map(o=>Number(o.number.split('-').at(-1)))) + 1;
      try { number=M.number(d.currency,new Date(),sequence); } catch(error) {toast(error.message);return;}
      const id=`o${++uid}`;
      let identity;try{identity=window.ERPModules.team.orderIdentity(state.salesLogin,time());}catch(error){toast(error.message);return;}
      const calc = M.totals(d);
      const savedRows = d.quote
        ? structuredClone(d.rows)
        : d.rows.map((row, idx) => {
          const normalized = M.normalizeDiscount(row.discount);
          const lineCalc = calc.lines[idx];
          return {
            ...structuredClone(row),
            discount: normalized,
            discountText: M.discountText(normalized, d.currency),
            originalAmount: lineCalc.original.toString(),
            dealAmount: lineCalc.value.toString()
          };
        });
      const savedOrderDiscount = d.quote ? M.neutralDiscount() : M.normalizeDiscount(d.discount);
      const savedOrderDiscountText = d.quote ? d.quote.discountText : M.discountText(savedOrderDiscount, d.currency);
      const o={...structuredClone(d),rows:savedRows,discount:savedOrderDiscount,discountText:savedOrderDiscountText,originalTotal:calc.original.toString(),subtotal:calc.subtotal.toString(),id,number,total:calc.sale.toString(),tax:M.tax(d).toString(),...identity,creator:state.salesLogin,created:time(),noteLogs:[],receipts:[],costs:[],purchases:[],closed:null,cancelled:null,revision:0};
      if (d.quote && !quoteAPI().commitOrder(d.quote.id,d.quote.version,id)) {toast('报价转单冲突，草稿已保留；未创建订单。');return;}
      store.orders.unshift(o); state.scene='normal'; showDetail(id); toast('订单创建成功，已保留成交与归属快照。');
    });
    if (M.sale(d)===0n) ask('核对零价订单','当前订单总售价为 0，零应收将直接进入待完结；确认继续创建？',commit);
    else commit();
  }
  function receiptForm(old=null, orderId=null) {
    const o=resolveOrder(orderId),source=M.receiptSource(o,access(),currentSalesId(),old); if(!source)return;
    const categories=o.payment==='订金加尾款' ? ['订金','尾款'] : [o.payment==='全款' ? '全款收款' : '货到付款收款'];
    const accounts=enabledAccounts();
    state.modal={orderId:o.id,oldId:old?.id,files:old ? structuredClone(old.files) : []};
    openDialog('receipt',old ? '补正并重新提交收款' : '录入收款',notice(`订单 ${safe(o.number)} · 本次固定 ${o.currency}。${source==='finance' ? '财务保存后直接生效。' : '提交后待财务审核，不计入生效收款。'}`)+(old ? notice(`原驳回记录保留：${safe(old.history.at(-1))}`) : '')+(!accounts.length ? notice('暂无启用账户，无法提交。请由财务在「收款账户」中配置；当前填写可保留。') : '')+`<form class="od-grid" novalidate>${select('收款分类','category',categories.map(x=>[x,x]),old?.category || categories[0])}${field(`收款金额（${o.currency}） *`,'amount',old ? rawMoney(old.amount) : '','inputmode="decimal"')}${select('收款账户 *','account',[['','请选择账户'],...accounts.map(a=>[a.id,`${a.title} · ${a.holder} · ${a.number}`])],old?.account.id || '')}${field('收款时间 *','time',old?.time || time().replace(' ','T'),'type="datetime-local"')}<div id="od-account-detail" class="od-wide od-muted"></div><label class="od-field od-wide"><span>收款备注</span><textarea name="note" rows="2" maxlength="1024">${safe(old?.note || '')}</textarea></label></form><div class="od-upload"><strong>收款凭证 *</strong><small>至少一份模拟上传成功的图片或 PDF。文件仅保留在本页内存；正式类型、大小、数量限制待确认。</small><label class="od-field" style="margin-top:12px"><span>选择凭证文件</span><input type="file" name="proof" accept="image/png,image/jpeg,image/webp,application/pdf" multiple></label>${btn('使用演示凭证','demo-proof','','od-link')}<ul class="od-files" aria-live="polite"></ul></div>`,btn('保存收款','save-receipt','','od-primary',!accounts.length));
    renderFiles(); updateAccount(old?.account.id);
  }
  function updateAccount(id) {
    const a=enabledAccounts().find(a=>a.id===id) || store.accounts.find(a=>a.id===id), el=dialog.querySelector('#od-account-detail');
    if(el)el.textContent=a ? `户名：${a.holder} · 银行：${a.bank} ${a.branch} · 代码：${a.code} · 账号：${a.number}${a.enabled ? '' : '（该账户已停用，仅保留原选择）'}。请核对该账户支持本次订单币种。` : '选择账户后展示完整资料。';
  }
  function renderFiles() {
    const el=dialog.querySelector('.od-files');
    if(el)el.innerHTML=(state.modal.files || []).map((f,i)=>`<li><div class="od-actions"><span>${safe(f.name)}${f.fingerprint ? ` <small style="display:inline;margin:0">(#${safe(f.fingerprint)})</small>` : ''}</span>${btn('移除','remove-file',i,'od-link od-danger')}</div><small>${f.status==='success' ? '模拟上传成功 · 仅本页内存' : f.status==='uploading' ? '正在模拟上传…' : '上传失败，请移除后重新上传'}</small></li>`).join('');
  }
  function hashBytes(buffer) {
    const bytes = new Uint8Array(buffer);
    let h = 0x811c9dc5;
    for (let i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  }
  function upload(files) {
    const modal=state.modal; if(!['receipt','receipt-edit'].includes(modal?.kind))return;
    for(const file of files) {
      if(!file.demo && !['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)) {modalError('本原型仅演示 PNG、JPEG、WebP 或 PDF；该限制尚未作为正式附件规范确认。');continue;}
      const attId = `att-${++uid}`;
      const f = file.demo
        ? {id:attId,name:`演示银行回单-${uid}.svg`,demo:true,uploadedAt:time(),status:'uploading'}
        : {id:attId,name:file.name,type:file.type,size:file.size,lastModified:file.lastModified,url:URL.createObjectURL(file),uploadedAt:time(),status:'uploading'};
      modal.files.push(f); state.modalDirty=true;
      const fail=state.outcome==='failure';
      const digestReady = !file.demo && typeof file.arrayBuffer === 'function'
        ? file.arrayBuffer().then(buf => { f.fingerprint = hashBytes(buf); }).catch(() => {})
        : Promise.resolve();
      const delayReady = new Promise(resolve => setTimeout(resolve, 500));
      Promise.all([digestReady, delayReady]).then(() => {
        f.status = fail ? 'failed' : 'success';
        if (state.modal === modal) renderFiles();
      });
    }
    if(state.outcome==='failure')state.outcome='success';
    renderFiles();
  }
  function attemptReceipt() {
    const m=state.modal,o=resolveOrder(m?.orderId); if(m?.kind!=='receipt' || !o || o.closed || o.cancelled)return;
    const data=formValues(), amount=M.decimal(data.amount), account=enabledAccounts().find(a=>a.id===data.account);
    if(amount==null || amount<=0n)return modalError('收款金额须大于 0，最多 14 位整数和两位小数。','amount');
    if(!account)return modalError('请选择启用的收款账户。','account');
    if(!data.time)return modalError('请选择收款时间。','time');
    if(!m.files.length || m.files.some(f=>f.status!=='success'))return modalError('至少一份凭证须上传成功；请等待上传完成，或移除失败的附件。');
    save(()=>{
      if(o.closed || o.cancelled)return modalError('订单已完结或已取消，无法增加或补正收款。');
      const old=o.receipts.find(r=>r.id===m.oldId);
      if(m.oldId && !old)return modalError('原收款记录已不存在，请重新加载。');
      if(old && old.status!=='rejected')return modalError('原收款状态已变化，请重新加载记录。');
      const source=M.receiptSource(o,access(),currentSalesId(),old);
      if(!source)return modalError('当前身份没有本订单的收款录入或补正权限。');
      const nextVersion = old ? (old.version || 1) + 1 : 1;
      const r={id:old?.id || `r${++uid}`,amount:amount.toString(),account:structuredClone(account),category:data.category,time:data.time,note:data.note,files:structuredClone(m.files),source:source,actor:source==='finance' ? actorName() : `${currentSalesName()} · ${state.salesLogin}`,created:time(),status:source==='finance' ? 'effective' : 'pending',version:nextVersion,editLogs:old?.editLogs ? structuredClone(old.editLogs) : [],fileHistory:old?.fileHistory ? structuredClone(old.fileHistory) : [],history:[...(old?.history || []),`${time()} ${old ? '补正重提（V'+nextVersion+'，原金额 '+money(old.amount,o.currency)+'）' : source==='finance' ? '财务／管理员直接录入生效' : '销售提交待审核'}`],submissions:old ? [...(old.submissions || []),structuredClone(old)] : []};
      if(old)o.receipts.splice(o.receipts.indexOf(old),1,r);else o.receipts.push(r);
      o.revision++; closeDialog(true);if(state.mode==='detail')state.tab='receipts';render();toast(source==='finance' ? '收款已生效，订单进度已更新。' : '已提交财务审核，尚未计入生效收款。');
    });
  }
  function pendingReceiptEditForm(id) {
    const found = findReceipt(id);
    if (!found) return;
    const { o, r } = found;
    if (!M.canEditPendingReceipt(o, r, access(), currentSalesId())) return;
    const accounts = [...enabledAccounts()];
    if (r.account && !accounts.some(a => a.id === r.account.id)) {
      accounts.unshift({ ...r.account, title: `${r.account.title}（已停用 · 保留原账户）` });
    }
    state.modal = { orderId: o.id, receiptId: r.id, expectedVersion: r.version || 1, files: structuredClone(r.files || []) };
    openDialog('receipt-edit', `修改待审收款 · ${o.number}（当前 V${r.version || 1}）`,
      notice(`保存后状态仍为「待审核」，保留原录入来源（${r.source === 'finance' ? '财务直接录入' : '销售提交'}）与原录入人（${safe(r.actor)}），不提前计入生效收款；审核须核对最新版本。`)
      + `<form class="od-grid" novalidate>${field('收款分类（只读）','categoryReadonly',r.category,'readonly')}${field(`收款金额（${o.currency}） *`,'amount',rawMoney(r.amount),'inputmode="decimal"')}${select('收款账户 *','account',[['','请选择账户'],...accounts.map(a=>[a.id,`${a.title} · ${a.holder} · ${a.number}`])],r.account.id)}${field('收款时间 *','time',r.time,'type="datetime-local"')}<div id="od-account-detail" class="od-wide od-muted"></div><label class="od-field od-wide"><span>收款备注</span><textarea name="note" rows="2" maxlength="1024">${safe(r.note || '')}</textarea></label></form><div class="od-upload"><strong>收款凭证 *</strong><small>可保留原凭证，或补充／替换新的凭证文件；至少保留一份上传成功的凭证。</small><label class="od-field" style="margin-top:12px"><span>选择凭证文件</span><input type="file" name="proof" accept="image/png,image/jpeg,image/webp,application/pdf" multiple></label>${btn('使用演示凭证','demo-proof','','od-link')}<ul class="od-files" aria-live="polite"></ul></div>`,
      btn('保存待审修改','save-receipt-edit','','od-primary',!accounts.length));
    renderFiles(); updateAccount(r.account.id);
  }
  function attemptPendingReceiptEdit() {
    const m = state.modal;
    if (m?.kind !== 'receipt-edit') return;
    const found = findReceipt(m.receiptId);
    if (!found) return modalError('原收款记录已不存在。');
    const { o, r } = found;
    if (!M.canEditPendingReceipt(o, r, access(), currentSalesId())) return modalError('当前状态或权限不允许修改此待审收款。');
    const data = formValues();
    const account = enabledAccounts().find(a => a.id === data.account) || (r.account?.id === data.account ? r.account : null);
    if (M.decimal(data.amount) == null || M.decimal(data.amount) <= 0n) return modalError('收款金额须大于 0，最多 14 位整数和两位小数。', 'amount');
    if (!account) return modalError('请选择有效的收款账户。', 'account');
    if (!data.time) return modalError('请选择收款时间。', 'time');
    if (!m.files.length || m.files.some(f => f.status !== 'success')) return modalError('至少一份凭证须上传成功；请等待上传完成，或移除失败的附件。');
    save(() => {
      try {
        if (state.outcome === 'conflict') { state.outcome = 'success'; throw new Error('模拟版本冲突：该笔待审收款已有新修改，请关闭后重新核对最新内容。'); }
        const res = M.editPendingReceipt(o, r.id, { amount: data.amount, account, time: data.time, files: m.files, note: data.note }, { actor: actorName(), role: roleName(), time: time(), expectedVersion: m.expectedVersion });
        closeDialog(true);
        if (state.page === 'list') state.tab = 'receipts';
        render();
        toast(`待审收款已保存为 V${res.receipt.version}，状态仍为待审核，原录入人保持不变。`);
      } catch (err) {
        modalError(err.message);
      }
    });
  }
  function findReceipt(id) { for(const o of orders()) {const r=o.receipts.find(r=>r.id===id);if(r)return {o,r};} return null; }
  function proofImage(file,o,r,isHistory = false) {
    const attr = isHistory ? 'data-history-proof' : 'data-proof';
    if(file.demo) {
      const currency = r?.currency || o.currency;
      const amountText = r?.amount != null ? money(r.amount, currency) : '—';
      const accountText = r?.account ? `${r.account.bank || ''} · ${r.account.number || ''}` : '—';
      const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="300"><rect width="720" height="300" fill="#f5f7fb"/><rect x="25" y="25" width="670" height="250" rx="8" fill="white" stroke="#dee6f0"/><text x="50" y="65" font-family="sans-serif" font-size="24" fill="#14243d">银行收款回单 · 演示凭证</text><text x="50" y="115" font-family="sans-serif" font-size="18" fill="#53647b">${safe(o.number)}</text><text x="50" y="155" font-family="sans-serif" font-size="22" fill="#2057c9">${safe(amountText)}</text><text x="50" y="195" font-family="sans-serif" font-size="16" fill="#53647b">${safe(accountText)}</text><text x="50" y="240" font-family="sans-serif" font-size="16" fill="#ac283c">仅用于交互演示，无真实转账或业务效力</text></svg>`;
      return `<img class="od-proof" ${attr} alt="演示银行回单" src="data:image/svg+xml,${encodeURIComponent(svg)}">`;
    }
    return file.type==='application/pdf' ? `<iframe class="od-proof-frame" ${attr} title="${safe(file.name)}" src="${safe(file.url)}"></iframe>` : `<img class="od-proof" ${attr} src="${safe(file.url)}" alt="${safe(file.name)}">`;
  }
  function receiptView(id) {
    const found=findReceipt(id);if(!found)return; const {o,r}=found;
    const canAudit=access().finance && r.status==='pending' && !o.closed && !o.cancelled;
    const canEditPending=M.canEditPendingReceipt(o, r, access(), currentSalesId());
    const canProof=access().attachments;
    const version = r.version || 1;
    state.modal={orderId:o.id,receiptId:r.id,receiptVersion:version,orderRevision:o.revision,proofLoaded:false};
    const error=state.outcome==='proof-error';
    const receivable = BigInt(o.total) + BigInt(o.tax);
    const effectiveAmt = M.receipts(o, 'effective');
    const paidPct = receivable > 0n ? Math.min(100, Math.max(0, Number((effectiveAmt * 100n) / receivable))) : 100;
    const heroTone = r.status === 'effective' ? 'is-effective' : r.status === 'rejected' ? 'is-rejected' : r.status === 'voided' ? 'is-voided' : 'is-pending';
    const subtitle = o.cancelled
      ? '所属订单已取消，本笔收款已作废留痕，仅供只读回查。'
      : o.closed
        ? '所属订单已完结锁定，收款记录仅供只读查看。'
        : canAudit
          ? `向服务商核对客户付款与银行回单（当前核对版本 V${version}），通过后更新订单收款进度，不增加公司 CNY 余额或流水。`
          : r.status === 'effective'
            ? '本笔收款已生效并计入订单收款进度，仅供只读查看。'
            : r.status === 'rejected'
              ? '本笔收款已驳回，保留原提交内容、驳回原因与历史快照。'
              : '当前角色仅可查看收款记录与凭证信息。';
    const voidMeta = r.status === 'voided'
      ? `<div class="od-cancel-banner"><strong>已作废（订单取消）</strong><p>取消前状态：${safe(receiptLabel[r.voidedBeforeStatus] || r.voidedBeforeStatus || '—')} · 原金额 ${money(r.amount, o.currency)} 保留留痕，不生成退款或公司资金冲销。</p><small>作废操作人：${safe(r.voidedBy || o.cancelled?.actor || '—')} · 作废时间：${safe(r.voidedAt || o.cancelled?.time || '—')} · 原因：${safe(r.voidReason || o.cancelled?.reason || '—')}</small></div>`
      : '';
    let orderBoxHtml;
    if (o.cancelled) {
      orderBoxHtml = `<div class="od-rv-order-box"><div class="od-rv-order-row"><span>订单状态</span><strong>已取消</strong></div><div class="od-rv-order-row"><span>原订单应收</span><strong>${money(receivable, o.currency)}</strong></div><div class="od-rv-order-row"><span>取消前已生效</span><strong>${money(effectiveAmt, o.currency)}</strong></div></div>`;
    } else {
      const targetAmt = r.status === 'pending' ? effectiveAmt + BigInt(r.amount) : effectiveAmt;
      const diff = receivable - targetAmt;
      const thirdLabel = r.status === 'pending' ? '本笔通过后' : '当前收款进度';
      const thirdValue = diff <= 0n ? (r.status === 'pending' ? '已收齐 · 可待完结' : '已收齐') : `仍差 ${money(diff, o.currency)}`;
      orderBoxHtml = `<div class="od-rv-order-box"><div class="od-rv-order-row"><span>订单应收</span><strong>${money(receivable, o.currency)}</strong></div><div class="od-rv-order-row"><span>当前已生效</span><strong>${money(effectiveAmt, o.currency)}</strong></div><div class="od-rv-order-row"><span>${thirdLabel}</span><strong class="${diff <= 0n ? 'is-ok' : 'is-warn'}">${thirdValue}</strong></div><span class="od-rv-meter${effectiveAmt >= receivable ? ' is-ok' : ''}" aria-hidden="true"><i style="width:${paidPct}%"></i></span></div>`;
    }
    const heroCard = `<section class="od-rv-card od-rv-hero ${heroTone}" aria-label="收款摘要"><header class="od-rv-hero-head"><div class="od-rv-hero-tags">${badge(receiptLabel[r.status])}<span class="od-rv-pill">${safe(r.category)}</span><span class="od-rv-pill">V${version}${r.editLogs?.length ? ` · 已修改 ${r.editLogs.length} 次` : ''}</span></div><div class="od-rv-chips"><span class="od-rv-chip"><span>订单</span><strong>${safe(o.number)}</strong></span><span class="od-rv-chip"><span>客户</span><strong>${safe(o.customer || '—')}</strong></span></div></header><div class="od-rv-hero-body"><div class="od-rv-amount"><span>本笔收款金额（${safe(o.currency)}）</span><strong>${money(r.amount, o.currency)}</strong><small>服务商原币收款 · 审核通过不增加公司 CNY 账户余额或流水</small></div>${orderBoxHtml}</div></section>`;
    const acct = r.account || {};
    const bankBranch = [acct.bank, acct.branch].filter(Boolean).join(' / ') || '—';
    const sourceLabel = r.source === 'finance' ? '财务直接录入' : '销售提交';
    const infoCard = `<section class="od-rv-card" aria-label="收款账户与录入信息"><header class="od-rv-card-head"><div class="od-rv-card-title"><h3>收款账户与录入信息</h3></div><span class="od-rv-pill">${sourceLabel}</span></header><div class="od-rv-card-body"><div class="od-rv-account-box"><div class="od-rv-account-head"><span>服务商收款账户快照</span><strong>${safe(acct.title || '—')}</strong></div><dl class="od-rv-kv is-account"><div><dt>收款户名</dt><dd>${safe(acct.holder || '—')}</dd></div><div><dt>收款账号</dt><dd class="od-rv-acct-num">${safe(acct.number || '—')}</dd></div><div><dt>开户银行 / 分行</dt><dd>${safe(bankBranch)}</dd></div><div><dt>银行代码</dt><dd class="od-rv-mono">${safe(acct.code || '—')}</dd></div></dl></div><dl class="od-rv-kv"><div><dt>原录入人</dt><dd>${safe(r.actor || '—')}</dd></div><div><dt>客户付款时间</dt><dd class="od-rv-mono">${safe((r.time || '').replace('T', ' ') || '—')}</dd></div><div><dt>系统录入时间</dt><dd class="od-rv-mono">${safe(r.created || '—')}</dd></div><div><dt>订单付款方式</dt><dd>${safe(o.payment || '—')}</dd></div></dl><div class="od-rv-note-box"><span>收款备注</span><p class="${r.note ? '' : 'od-muted'}">${safe(r.note || '无备注')}</p></div></div></section>`;
    const fileIcon = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 1.75h5.5L13 5.25v9H4z"/><path d="M9.5 1.75v3.5H13"/></svg>';
    const proofContent = !canProof
      ? '<div class="od-rv-banner"><span>当前角色无凭证查看权限。</span></div>'
      : error
        ? `<div class="od-rv-banner is-err"><span>凭证加载失败，不能以此当作无凭证或默认审核通过。</span>${btn('重试加载凭证','retry-proof','','od-btn')}</div>`
        : r.files.length
          ? `<div class="od-rv-proof-list">${r.files.map(f => `<div class="od-rv-proof-item"><div class="od-rv-proof-meta"><span class="od-rv-proof-name">${fileIcon}${safe(f.name)}</span>${f.fingerprint ? `<span class="od-rv-pill">内容 #${safe(f.fingerprint)}</span>` : ''}</div><div class="od-rv-proof-stage">${proofImage(f, o, r)}</div></div>`).join('')}</div>`
          : '<div class="od-rv-banner is-warn"><span>缺少凭证附件，不能审核通过。</span></div>';
    const fileHistoryHtml = canProof && r.fileHistory?.length
      ? `<details class="od-rv-fold"><summary>历史版本凭证快照（已保留 ${r.fileHistory.length} 次替换前凭证 · 只读留痕）</summary><div class="od-rv-fold-body">${r.fileHistory.slice().reverse().map(h => `<div class="od-rv-proof-item"><div class="od-rv-proof-meta"><span class="od-rv-proof-name">V${h.version} 原凭证 · 替换于 ${safe(h.time)}（${safe(h.actor)}）</span><span>${h.amount != null ? `原金额 ${safe(money(h.amount, h.currency || o.currency))}` : ''}${h.account ? ` · 原账户 ${safe(h.account.bank)} ${safe(h.account.number)}` : ''}</span></div><div class="od-rv-proof-stage">${(h.files || []).map(f => `<small style="margin:0 0 8px">${safe(f.name)}${f.fingerprint ? ` · 内容 #${safe(f.fingerprint)}` : ''}</small>${proofImage(f, o, h, true)}`).join('')}</div></div>`).join('')}</div></details>`
      : '';
    const proofCard = `<section class="od-rv-card" aria-label="凭证附件"><header class="od-rv-card-head"><div class="od-rv-card-title"><h3>凭证附件</h3><p>审核通过前须确认银行回单金额、账户与本笔录入一致</p></div><span class="od-rv-pill">当前 V${version} · ${r.files.length} 份</span></header><div class="od-rv-card-body"><div id="od-proof-area">${proofContent}</div>${fileHistoryHtml}</div></section>`;
    const editLogsHtml = r.editLogs?.length
      ? `<section class="od-rv-card" aria-label="待审修改记录"><header class="od-rv-card-head"><div class="od-rv-card-title"><h3>待审修改记录</h3><p>保留每次审批前修改的前后值与版本号</p></div><span class="od-rv-pill">${r.editLogs.length} 次修改</span></header><div class="od-rv-table-body">${table(['版本','修改时间','修改人 / 角色','修改前 → 修改后'], r.editLogs.slice().reverse().map(log => `<tr><td class="od-rv-mono">V${log.fromVersion} → V${log.version}</td><td class="od-rv-mono">${safe(log.time)}</td><td>${safe(log.actor)}<small>${safe(log.role || '—')}</small></td><td class="od-wrap">${log.changes.map(c => `<div><strong>${safe(c.label)}</strong>：${safe(c.before)} → ${safe(c.after)}</div>`).join('')}</td></tr>`).join(''), '待审收款修改记录')}</div></section>`
      : '';
    const customerRefundList = M.customerRefundSummary(o, r.id).list;
    const customerRefundsHtml = customerRefundList.length
      ? `<section class="od-rv-card" aria-label="关联客户侧退款核对"><header class="od-rv-card-head"><div class="od-rv-card-title"><h3>关联客户侧退款核对</h3><p>服务商原币退款留痕 · 不入公司 CNY 账</p></div><span class="od-rv-pill">${customerRefundList.length} 笔</span></header><div class="od-rv-table-body">${table(['核对编号',[`原币退款金额（${o.currency}）`],'服务商退款时间','核对结果','说明'], customerRefundList.map(item => `<tr><td class="od-rv-mono">${safe(item.id)}</td><td class="od-number">${money(item.amount, item.currency)}</td><td class="od-rv-mono">${safe(item.time.replace('T',' '))}</td><td>${badge(item.result)}</td><td class="od-wrap">${safe(item.reason)}</td></tr>`).join(''), '关联客户侧退款核对')}</div></section>`
      : '';
    const historyItems = r.history?.length
      ? `<ol class="od-rv-timeline">${r.history.slice().reverse().map((h, i) => `<li class="${i === 0 ? 'is-latest' : ''}"><span class="od-rv-tl-dot" aria-hidden="true"></span><p class="od-rv-tl-text">${safe(h)}</p></li>`).join('')}</ol>`
      : '<div class="od-rv-empty-line">暂无审核记录，当前等待财务核对。</div>';
    const submissionNote = r.submissions?.length
      ? `<div class="od-rv-banner"><span>已保留 ${r.submissions.length} 次补正前完整提交快照（金额、账户和凭证），原记录未被删除。</span></div>`
      : '';
    const historyCard = `<section class="od-rv-card" aria-label="操作与审核轨迹"><header class="od-rv-card-head"><div class="od-rv-card-title"><h3>操作与审核轨迹</h3></div><span class="od-rv-pill">${r.history?.length ? `${r.history.length} 条记录` : '待审核'}</span></header><div class="od-rv-card-body">${historyItems}${submissionNote}</div></section>`;
    const decisionCard = canAudit
      ? `<section class="od-rv-card od-rv-decision" aria-label="审核意见"><header class="od-rv-card-head"><div class="od-rv-card-title"><h3>审核处理</h3><p>确认无误可直接点击右下角「审核通过」；驳回时必须填写原因</p></div></header><div class="od-rv-card-body"><form novalidate><label class="od-field"><span>驳回原因（驳回时必填）</span><textarea name="reason" rows="2" maxlength="512" aria-label="驳回原因（驳回时必填）" placeholder="如金额、收款账户或银行回单与服务商入账不符，请说明具体原因…"></textarea></label></form></div></section>`
      : '';
    openDialog(
      'review',
      canAudit ? '核对并审核收款' : '收款记录',
      `<div class="od-rv-layout">${voidMeta}${heroCard}${infoCard}${proofCard}${editLogsHtml}${customerRefundsHtml}${historyCard}${decisionCard}</div>`,
      `${canEditPending ? btn('修改待审收款','receipt-edit',r.id) : ''}${canAudit ? `${btn('驳回','reject','','od-rv-reject-btn')}${btn('审核通过（核对 V'+version+'）','approve','','od-primary',!canProof || error || !r.files.length)}` : ''}`
    );
    const head = dialog.querySelector('.od-dialog-head'), titleEl = head?.querySelector('h2'), headClose = head?.querySelector('[data-od="modal-close"]');
    if (head && titleEl) {
      const wrap = document.createElement('div'); wrap.className = 'od-rv-head-copy';
      const sub = document.createElement('p'); sub.className = 'od-rv-head-sub'; sub.textContent = subtitle;
      titleEl.replaceWith(wrap); wrap.append(titleEl, sub);
    }
    if (headClose) { headClose.className = 'od-btn od-rv-close-btn'; headClose.setAttribute('aria-label', '关闭弹窗'); headClose.title = '关闭 (Esc)'; headClose.textContent = '×'; }
    const footer = dialog.querySelector('.od-dialog-footer');
    if (footer) {
      const footClose = footer.querySelector('[data-od="modal-close"]');
      if (footClose && !canAudit) footClose.textContent = '关闭';
      const meta = document.createElement('div'); meta.className = 'od-rv-footer-meta';
      meta.innerHTML = `<strong>${money(r.amount, o.currency)}</strong><span>·</span><span>${safe(o.number)}</span><span>·</span><span>${canAudit ? `核对版本 V${version}` : `${safe(receiptLabel[r.status])} · V${version}`}</span>`;
      footer.prepend(meta);
    }
    const proofs=[...dialog.querySelectorAll('[data-proof]')];
    if(canAudit && proofs.length) {
      let loaded=0;
      proofs.forEach(el=>{
        const mark=()=>{loaded++;if(state.modal?.receiptId===r.id && loaded===proofs.length)state.modal.proofLoaded=true;};
        if(el.complete && el.naturalWidth>0)mark();
        else { el.addEventListener('load',mark); el.addEventListener('error',()=>{state.modal.proofLoaded=false;modalError('凭证加载失败，请重试后审核。');}); }
      });
    }
  }
  function customerRefundForm(presetReceiptId = '') {
    const o = current();
    if (!o || o.cancelled || !access().finance) return;
    const effective = o.receipts.filter(r => r.status === 'effective');
    if (!effective.length) { toast('本单尚无已生效原收款，无法关联登记客户侧退款核对。'); return; }
    const defaultId = presetReceiptId && effective.some(r => r.id === presetReceiptId) ? presetReceiptId : effective[0].id;
    state.modal = { orderId: o.id, proof: '' };
    openDialog('customer-refund', `登记服务商客户退款核对 · ${o.number}`,
      notice(`仅记录服务商向客户退回原币（${o.currency}）的核对情况并保留原收款历史；不自动生成公司 CNY 资金流水、不自动换汇、不变更公司账户余额，也不自动改写订单状态或提成。`)
      + `<form class="od-grid" novalidate>${select('关联原收款 *','receiptId',effective.map(r => { const sum = M.customerRefundSummary(o, r.id); return [r.id, `${r.id} · ${r.category} · 原收款 ${money(r.amount, o.currency)}（剩余可核对 ${money(sum.remaining, o.currency)}）`]; }),defaultId)}${field(`服务商退客户金额（${o.currency}） *`,'amount','','inputmode="decimal"',`固定原销售币种 ${o.currency}，不自动换汇`)}${field('服务商退款时间 *','time',time().replace(' ','T'),'type="datetime-local"')}${select('核对结果 *','result',[['已向服务商核对退回客户','已向服务商核对退回客户'],['服务商已受理待客户确认到账','服务商已受理待客户确认到账']],'已向服务商核对退回客户')}<label class="od-field od-wide"><span>退款说明与核对依据 *</span><textarea name="reason" rows="2" maxlength="512" placeholder="例如：服务商已按客户要求原路退回部分 TWD，已核对服务商退款水单"></textarea></label></form>`
      + `<div class="od-upload"><strong>服务商退款回单（演示）</strong><p data-od-cr-proof style="margin:6px 0">尚未添加回单（保存时可使用演示回单）</p>${btn('添加演示回单','customer-refund-proof','','od-link')}<small>仅用于客户侧原币核对留痕，不生成公司 CNY 流水。</small></div>`,
      btn('保存退款核对','save-customer-refund','','od-primary'));
  }
  function attemptCustomerRefund() {
    const m = state.modal;
    if (m?.kind !== 'customer-refund') return;
    const o = orders().find(x => x.id === m.orderId);
    if (!o || !access().finance) return modalError('当前身份没有登记客户侧退款核对的权限。');
    const data = formValues();
    save(() => {
      try {
        const rec = M.recordCustomerRefund(o, { receiptId: data.receiptId, amount: data.amount, time: data.time, result: data.result, reason: data.reason, proof: m.proof }, { actor: actorName(), role: roleName(), time: time() });
        closeDialog(true);
        state.tab = 'receipts';
        render();
        toast(`已保存客户侧退款核对 ${rec.id}（${money(rec.amount, o.currency)}）；未生成公司 CNY 流水或变更账户余额。`);
      } catch (err) {
        modalError(err.message, /金额|超过/.test(err.message) ? 'amount' : /说明/.test(err.message) ? 'reason' : /时间/.test(err.message) ? 'time' : null);
      }
    });
  }
  function customerRefundView(id) {
    const o = current();
    const rec = o?.customerRefunds?.find(item => item.id === id);
    if (!rec) return;
    state.modal = { orderId: o.id, customerRefundId: rec.id };
    openDialog('customer-refund-view', `客户侧退款核对记录 · ${rec.id}`,
      notice('本记录仅反映服务商与客户之间的原币退款核对，保留原收款历史；不自动生成公司 CNY 资金流水、不自动换汇、不改变公司账户余额。')
      + metadata([
        ['核对编号', rec.id],
        ['所属订单', `${o.number} · ${o.customer || '未填写客户'}`],
        ['关联原收款', `${rec.receiptId} · ${rec.receiptCategory}`],
        ['原收款金额', money(rec.receiptAmount, rec.currency)],
        ['原服务商账户', `${rec.account?.title || '—'} · ${rec.account?.bank || ''} ${rec.account?.number || ''}`],
        ['原币退款金额', money(rec.amount, rec.currency)],
        ['服务商退款时间', rec.time.replace('T', ' ')],
        ['核对结果', rec.result],
        ['核对凭证', rec.proof],
        ['登记人 / 时间', `${rec.actor}${rec.role ? `（${rec.role}）` : ''} · ${rec.created}`],
        ['核对说明', rec.reason],
        ['公司资金影响', rec.companyLedgerImpact]
      ]),
      '');
  }
  function audit(approve) {
    const m=state.modal,found=m && findReceipt(m.receiptId);if(!found || !access().finance)return;
    const {o,r}=found;
    if(o.cancelled)return modalError('订单已取消，本单收款已作废，不可审核生效。');
    if(o.closed || r.status!=='pending')return modalError('订单已锁定或该笔收款已处理，请重新查看。');
    const reason=dialog.querySelector('[name=reason]')?.value.trim();
    if(!approve && !reason)return modalError('请填写驳回原因。','reason');
    if(approve && !m.proofLoaded)return modalError('请等待全部凭证成功加载后再审核，加载失败时请重试。');
    save(()=>{
      try {
        if(state.outcome==='conflict') {
          state.outcome='success';
          throw new Error('模拟并发冲突：该笔收款已更新为新版本或订单状态已变化，请重新加载最新记录后再核对。');
        }
        M.auditReceipt(o, r.id, { approve, reason, expectedVersion: m.receiptVersion, actor: actorName(), role: roleName(), time: time() });
        closeDialog(true);render();toast(approve ? `审核通过（已核对 V${r.auditedVersion}），收款已生效；订单状态已更新。` : '已驳回，原内容与原因保留，未计入收款。');
      } catch (err) {
        modalError(err.message);
        const footer = dialog.querySelector('.od-dialog-footer');
        if (footer && !footer.querySelector('[data-od="reload-review"]')) {
          footer.insertAdjacentHTML('beforeend', btn('重新加载最新记录','reload-review',r.id));
        }
      }
    });
  }
  function cancelOrderForm(id) {
    const o = orders().find(x => x.id === id) || current();
    if (!o || !M.canCancelOrder(o, access(), currentSalesId())) return;
    const eff = M.receipts(o, 'effective'), pend = M.receipts(o, 'pending');
    const activePurchases = (o.purchases || []).filter(p => !p.orderUnlinked && p.state !== '已取消').length;
    state.modal = { orderId: o.id, expectedRevision: o.revision };
    openDialog('cancel-order', `取消订单 · ${o.number}`,
      `<div class="od-cancel-banner" style="margin-bottom:16px"><strong>取消后永久不可恢复</strong><p>本单当前状态：${safe(M.status(o))}。取消后将同步作废本单全部 ${o.receipts.length} 笔销售收款（取消前有效 ${money(eff, o.currency)}，待审 ${money(pend, o.currency)}），保留取消前金额、状态、凭证及审核历史，不生成退款、公司资金冲销或提成。</p><small>${o.quote ? `原报价 ${safe(o.quote.number)} 将保持锁定；如需重新交易请在报价页点击「生成新报价」。` : ''}${activePurchases ? ` 本单关联 ${activePurchases} 笔采购单将保持独立继续执行，不自动暂停或作废，后续可在采购详情显式解除关联。` : ''}</small></div>`
      + `<form class="od-grid" novalidate><label class="od-field od-wide"><span>取消原因 *</span><textarea name="reason" rows="3" maxlength="512" placeholder="请说明订单取消的具体业务原因（必填，不能以空白代替）"></textarea></label></form>`,
      btn('确认永久取消订单','confirm-cancel-order','','od-primary od-danger-btn'));
    dialog.querySelector('[name="reason"]')?.focus();
  }
  function attemptCancelOrder() {
    const m = state.modal;
    if (m?.kind !== 'cancel-order') return;
    const o = store.orders.find(x => x.id === m.orderId);
    if (!o) return modalError('订单不存在。');
    if (!M.canCancelOrder(o, access(), currentSalesId()) && !o.cancelled) return modalError('当前状态或权限不允许取消该订单。');
    const data = formValues(), reason = String(data.reason || '').trim();
    if (!reason) return modalError('请填写取消原因，不能以空白代替。', 'reason');
    save(() => {
      try {
        if (state.outcome === 'conflict') {
          state.outcome = 'success';
          throw new Error('模拟状态冲突：订单可能已被完结或更新，本次取消未提交，原因已保留；请刷新核对。');
        }
        const res = M.cancelOrder(o, { reason, actor: actorName(), role: roleName(), time: time(), expectedRevision: m.expectedRevision });
        closeDialog(true);
        render();
        toast(res.alreadyCancelled ? '订单已处于已取消状态，未重复作废。' : '订单已取消，本单全部销售收款已同步作废；原报价保持锁定，关联采购独立跟进。');
      } catch (err) {
        modalError(err.message);
      }
    });
  }
  function notesForm(id) {
    const o = orders().find(x => x.id === id) || current();
    if (!o || !M.canMaintainNotes(o, access(), currentSalesId())) return;
    state.modal = { orderId: o.id };
    const lineInputs = o.rows.map((r, i) => `<div class="od-note-row"><div class="od-note-row-meta"><strong>第 ${i + 1} 行 · ${safe(r.name)}</strong><small>${safe(r.spec || '无规格')} · 数量 ${safe(r.qty)} ${safe(r.unit)} · 成交额 ${money(r.dealAmount ?? M.line(r), o.currency)}（已锁定）</small></div><label class="od-field"><span>第 ${i + 1} 行备注</span><textarea name="rowNote-${i}" rows="2" maxlength="1024" placeholder="补充本行说明（选填）">${safe(r.note || '')}</textarea></label></div>`).join('');
    openDialog('order-notes', `维护订单与行备注 · ${o.number}`,
      notice(`当前订单状态：${safe(M.status(o))}。正式商品、SKU、快照、规格、数量、单价、币种、优惠、金额、付款及税金条件均已锁定；备注修改仅留痕记录前后值，不改变业务状态或财务结果。`)
      + `<form class="od-grid" novalidate><label class="od-field od-wide"><span>订单备注</span><textarea name="orderNote" rows="3" maxlength="1024" placeholder="补充整单说明（选填，最多 1024 字）">${safe(o.note || '')}</textarea></label><div class="od-wide od-note-rows">${lineInputs}</div></form>`,
      btn('保存备注修改','save-notes','','od-primary'));
    dialog.querySelector('[name="orderNote"]')?.focus();
  }
  function attemptNotes() {
    const m = state.modal;
    if (m?.kind !== 'order-notes') return;
    const o = store.orders.find(x => x.id === m.orderId);
    if (!o || !M.canMaintainNotes(o, access(), currentSalesId())) return modalError('当前身份没有备注维护权限。');
    const data = formValues();
    const rowNotes = o.rows.map((_, i) => data[`rowNote-${i}`] ?? '');
    save(() => {
      try {
        M.updateOrderNotes(o, { note: data.orderNote ?? '', rowNotes, actor: actorName(), role: roleName(), time: time() });
        closeDialog(true);
        if (state.mode === 'detail') state.tab = 'goods';
        render();
        toast('订单与行备注已更新，前后值已留痕；商品及财务结果未变更。');
      } catch (err) {
        modalError(err.message);
      }
    });
  }
  function costForm(id) {
    const o=resolveOrder(id);if(!o || o.closed || o.cancelled || !access().costEdit)return;
    const items=enabledCosts();state.modal={orderId:o.id};
    openDialog('cost',`录入订单成本 · ${o.number}`,notice('金额固定 CNY。采购成本由采购来源归集，不可手工重复录入。')+(!items.length ? notice('暂无启用人工成本项，请由财务前往「成本项配置」维护。') : '')+`<form class="od-grid">${select('成本项 *','item',[['','请选择成本项'],...items.map(c=>[c.id,c.name])],'')}${field('成本金额（CNY） *','amount','','inputmode="decimal"')}${field('发生日期 *','time',time().slice(0,10),'type="date"')}${field('成本备注','note','','maxlength="1024"')}</form>`,btn('保存成本','save-cost','','od-primary',!items.length));
  }
  function attemptCost() {
    const m=state.modal,o=resolveOrder(m?.orderId);if(m?.kind!=='cost' || !o || o.closed || o.cancelled || !access().costEdit)return;
    const d=formValues(),item=enabledCosts().find(c=>c.id===d.item),amount=M.decimal(d.amount);
    if(!item)return modalError('请选择启用的人工成本项。','item');
    if(amount==null || amount<=0n)return modalError('成本金额须大于 0，最多两位小数。','amount');
    if(!d.time)return modalError('请选择发生日期。','time');
    save(()=>{if(o.closed || o.cancelled)return modalError('订单已完结或已取消，无法新增成本。');o.costs.push({id:`co${++uid}`,name:item.name,payableConfirmed:true,amount:amount.toString(),source:null,time:d.time,note:d.note,actor:actorName()});o.revision++;closeDialog(true);if(state.mode==='detail')state.tab='costs';render();toast('成本已保存，未生成公司付款。');});
  }
  function closingForm(id) {
    const o=resolveOrder(id);if(!o || !access().finance || M.status(o)!=='待完结')return;
    finance.openCompletion(o.id);
  }
  function orderReview(id) {
    const o=resolveOrder(id);if(!o || o.closed || o.cancelled || !access().finance)return;
    const pending=o.receipts.filter(r=>r.status==='pending');
    if(pending.length===1)receiptView(pending[0].id);
    else if(pending.length>1)showDetail(o.id,'receipts');
  }
  function configForm(id) {
    if(!access().config)return;
    const account=state.page==='accounts', list=store[account?'accounts':'costItems'], item=list.find(a=>a.id===id);
    if(item?.system)return;
    state.modal={configId:id,configPage:state.page};
    const body=account ? `${field('账户标题 *','title',item?.title,'maxlength="128"')}${field('账号 *','number',item?.number,'maxlength="128"','按文本保留前导零。')}${field('户名 *','holder',item?.holder,'maxlength="256"')}${field('银行代码','code',item?.code,'maxlength="64"')}${field('银行 *','bank',item?.bank,'maxlength="128"')}${field('分行','branch',item?.branch,'maxlength="128"')}` : `${field('成本项名称 *','name',item?.name,'maxlength="128"')}${field('说明','note',item?.note,'maxlength="512"')}`;
    openDialog('config',`${item ? '编辑' : '新增'}${account ? '收款账户' : '成本项'}`,notice('本轮表单必填按需求建议演示，不等于待定字段已确认。修改配置不改写已保存的历史记录。')+`<form class="od-grid">${body}${select('状态','enabled',[['on','启用'],['off','停用']],item?.enabled===false ? 'off' : 'on')}</form>`,btn('保存配置','save-config','','od-primary'));
  }
  function attemptConfig() {
    if(!access().config)return;
    const m=state.modal,d=formValues(),account=m.configPage==='accounts',list=store[account?'accounts':'costItems'];
    for(const name of account ? ['title','number','holder','bank'] : ['name'])if(!d[name]?.trim())return modalError('请填写带 * 的必填资料。',name);
    if(!account && (d.name.trim()==='采购成本' || (d.enabled==='on' && list.some(a=>a.id!==m.configId && a.enabled && a.name===d.name.trim()))))return modalError('启用成本项不能重名，也不能使用系统名称「采购成本」。','name');
    save(()=>{const item=list.find(a=>a.id===m.configId),value={...Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.trim()])),enabled:d.enabled==='on'};if(item)Object.assign(item,value);else list.push({id:`cfg${++uid}`,...value});state.scene='normal';closeDialog(true);render();toast('配置已保存；历史快照保持原资料。');});
  }
  const actions = {
    new:()=>startDraft(),back:()=>leave(()=>section('list')),detail:id=>showDetail(id),tab:id=>{state.tab=id;render();view.querySelector(`[data-od=tab][data-id="${id}"]`)?.focus();},
    reset:()=>{const f=state.filters[state.page];Object.keys(f).forEach(k=>{f[k]=k==='page'?1:k==='status' && state.page==='reviews'?'pending':'';});render();},
    prev:()=>{state.filters[state.page].page--;render();},next:()=>{state.filters[state.page].page++;render();},retry:()=>{state.scene='normal';render();},
    'quote-picker':quotePicker,'use-quote':id=>{const q=quoteAPI().forOrder().find(q=>q.id===id);closeDialog(true);if(q)startDraft(q);},
    'reset-sku-filters':resetSKUFilters,'sku-picker':skuPicker,'add-skus':addSelectedSKUs,
    'add-manual':()=>{state.draft.rows.push({source:'manual',name:'',spec:'',unit:'',scale:6,qty:'1',price:'',discount:M.neutralDiscount(),confirmed:true,note:''});state.dirty=true;render();view.querySelector(`[name="name-${state.draft.rows.length-1}"]`)?.focus();},
    'remove-line':i=>{state.draft.rows.splice(Number(i),1);state.dirty=true;render();},
    'clear-price':i=>{const input=view.querySelector(`[name="price-${i}"]`);if(!input || input.readOnly || state.busy)return;input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();},
    'copy-customer':()=>{const d=state.draft;d.recipient=d.contact;d.recipientPhone=d.phone;state.dirty=true;render();},'save-order':attemptOrder,
    'receipt-new':id=>receiptForm(null,id),'receipt-fix':id=>{const old=current()?.receipts.find(r=>r.id===id);if(old)receiptForm(old);},
    'order-review':id=>orderReview(id),
    'receipt-edit':id=>pendingReceiptEditForm(id),'save-receipt-edit':attemptPendingReceiptEdit,
    'demo-proof':()=>upload([{demo:true}]),'remove-file':i=>{state.modal.files.splice(Number(i),1);state.modalDirty=true;renderFiles();},'save-receipt':attemptReceipt,
    'receipt-view':receiptView,review:receiptView,'reload-review':id=>receiptView(id),'review-order':id=>showDetail(id,'receipts'),approve:()=>audit(true),reject:()=>audit(false),
    'customer-refund-new':id=>customerRefundForm(id),'customer-refund-proof':()=>{if(state.modal?.kind!=='customer-refund')return;state.modal.proof='服务商 TWD 退款回单（演示）';state.modalDirty=true;const el=dialog.querySelector('[data-od-cr-proof]');if(el)el.textContent=state.modal.proof;},'save-customer-refund':attemptCustomerRefund,'customer-refund-view':customerRefundView,
    'retry-proof':()=>{state.outcome='success';receiptView(state.modal.receiptId);},
    'cancel-order':id=>cancelOrderForm(id),'confirm-cancel-order':attemptCancelOrder,
    'edit-notes':id=>notesForm(id),'save-notes':attemptNotes,
    'add-cost':id=>costForm(id),'save-cost':attemptCost,'close-order':id=>closingForm(id),'manual-book':id=>finance.openManualBook(id),
    'config-new':()=>configForm(''),'config-edit':configForm,'save-config':attemptConfig,
    'config-toggle':id=>{if(!access().config)return;const list=store[state.page==='accounts'?'accounts':'costItems'],item=list.find(a=>a.id===id);if(!item || item.system)return;if(!item.enabled && state.page==='cost-items' && list.some(a=>a.id!==id && a.enabled && a.name===item.name)){toast('已有同名启用成本项，请先编辑名称。');return;}ask(item.enabled ? '停用这项配置？' : '启用这项配置？','新增记录只可选择启用配置；历史资料继续保留。',()=>{item.enabled=!item.enabled;render();toast('配置状态已更新。');},{tone:item.enabled?'warning':'info',confirmText:item.enabled?'确认停用':'确认启用'});},
    'modal-close':()=>closeDialog(),'guard-cancel':()=>closeGuard(true),'guard-confirm':()=>{const next=guardNext;closeGuard(false);next?.();}
  };
  const finance=window.createFinanceWorkspace({root,view,dialog,store,state,M,safe,money,rawMoney,time,btn,field,select,notice,empty,panel,table,badge,metadata,stat,heading,openDialog,closeDialog,modalError,save,toast,render,section,leave,access,showDetail,ask,actorName,roleName,rowActionMenu:renderRowActionGroup});
  Object.assign(titles,finance.titles);
  root.addEventListener('click',event=>{
    const menuBtn=event.target.closest('[data-od-menu]');
    if(menuBtn){openRowMenu(menuBtn,menuBtn.dataset.odMenu);return;}
    const b=event.target.closest('[data-od]');if(!b || b.disabled)return;actions[b.dataset.od]?.(b.dataset.id);
  });
  document.addEventListener('click',event=>{
    if(!rowMenuEl || rowMenuEl.hidden)return;
    if(event.target.closest('.od-row-menu') || event.target.closest('[data-od-menu]'))return;
    closeRowMenu(false);
  });
  window.addEventListener('resize',()=>closeRowMenu(false));
  document.addEventListener('scroll',()=>closeRowMenu(false),true);
  root.addEventListener('submit',event=>{
    event.preventDefault();if(!event.target.matches('[data-filter]'))return;
    if(!window.ERPDateRange.validate(event.target,true))return;
    const f=state.filters[state.page],values=Object.fromEntries(new FormData(event.target));
    if(state.page==='ledger'){const ranges=[...event.target.querySelectorAll('[data-erp-range]')];for(const [index,prefix]of [[0,''],[1,'book']]){const inputs=ranges[index]?.querySelectorAll('input');if(inputs){values[prefix?'bookStart':'start']=inputs[0].value;values[prefix?'bookEnd':'end']=inputs[1].value;}}}
    Object.assign(f,values,{page:1});render();
  });
  root.addEventListener('input',event=>{
    const el=event.target;
    if(el.dataset.orderSkuFilter) {if(el.tagName!=='SELECT'){state.modal.filters[el.dataset.orderSkuFilter]=el.value;skuResults();}return;}
    if(el.matches('[data-order-sku-select]'))return;
    if(el.closest('.od-dialog')) {
      if(el.type!=='file')state.modalDirty=true;
      if(state.modal?.kind==='review' && el.name==='reason') {
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
        el.closest('label')?.querySelector('.od-error')?.remove();
        const errEl=dialog.querySelector('.od-dialog-error');
        if(errEl)errEl.hidden=true;
      }
      return;
    }
    if(!el.closest('[data-order-form]') || el.tagName==='SELECT')return;
    const d=state.draft;if(!d)return;
    const syncDiscountError = (key, msg, inputEl) => {
      if (msg) state.errors[key] = msg; else delete state.errors[key];
      const errEl = view.querySelector(`#od-error-${key}`);
      if (errEl) { errEl.textContent = msg || ''; errEl.hidden = !msg; }
      if (inputEl) {
        inputEl.setAttribute('aria-invalid', String(Boolean(msg)));
        if (msg) inputEl.setAttribute('aria-describedby', `od-error-${key}`);
        else inputEl.removeAttribute('aria-describedby');
      }
    };
    const updateLineOutput = rowIndex => {
      const row = d.rows[rowIndex];
      if (!row) return;
      const calc = d.quote ? null : M.lineCalc(row, d.currency);
      const total = view.querySelector(`[data-order-line-total="${rowIndex}"]`);
      if (total) total.textContent = symbolMoney(d.quote ? row.dealAmount : calc.value, d.currency);
      const origEl = view.querySelector(`[data-order-line-orig="${rowIndex}"]`);
      if (origEl && !d.quote) {
        const showOrig = calc.saved != null && calc.saved > 0n;
        origEl.textContent = showOrig ? `原价 ${symbolMoney(calc.original, d.currency)}` : '';
        origEl.hidden = !showOrig;
      }
      if (!d.quote) {
        syncDiscountError(`discount-${rowIndex}`, calc.error, view.querySelector(`[data-discount-row="${rowIndex}"]`));
      }
    };
    if(el.dataset.discountRow!=null) {
      const rowIndex = Number(el.dataset.discountRow);
      const row = d.rows[rowIndex];
      row.discount ??= M.neutralDiscount();
      row.discount.value = el.value;
      updateLineOutput(rowIndex);
    } else if(el.hasAttribute('data-order-discount-value')) {
      d.discount ??= M.neutralDiscount();
      d.discount.value = el.value;
    } else if(el.dataset.row!=null) {
      const rowIndex = Number(el.dataset.row);
      const row=d.rows[rowIndex];row[el.dataset.key]=el.type==='checkbox'?el.checked:el.value;
      if(el.dataset.key==='price') {const clear=el.closest('.od-price-entry')?.querySelector('.od-price-clear');if(clear)clear.hidden=!el.value;}
      updateLineOutput(rowIndex);
    }
    else d[el.name]=el.value;
    state.dirty=true;
    if(!d.quote) {
      const totalsResult = M.totals(d);
      syncDiscountError('orderDiscount', totalsResult.orderDiscountError, view.querySelector('[data-order-discount-value]'));
      const goodsLabel = view.querySelector('[data-order-goods-label]');
      if (goodsLabel) goodsLabel.textContent = totalsResult.hasDiscount ? '订单商品合计 · 优惠后' : '订单商品合计';
      const goodsTotal=view.querySelector('[data-order-goods-total]');
      if(goodsTotal)goodsTotal.textContent=symbolMoney(totalsResult.sale,d.currency);
    } else {
      const goodsTotal=view.querySelector('[data-order-goods-total]');
      if(goodsTotal)goodsTotal.textContent=symbolMoney(M.sale(d),d.currency);
    }
    if(state.errors[el.name] && !M.validateDraft(d)[el.name]) {
      delete state.errors[el.name];el.setAttribute('aria-invalid','false');el.removeAttribute('aria-describedby');
      el.closest('.od-field')?.querySelector('.od-error')?.remove();
    }
    const summaryEl=view.querySelector('#od-draft-summary');if(summaryEl)summaryEl.innerHTML=summary(d,{card:true});
  });
  root.addEventListener('change',event=>{
    const el=event.target,name=el.name;
    if(name?.startsWith('demo-finance-')){
      const key=({'demo-finance-balance':'financeBalance','demo-finance-ledger':'financeLedger','demo-finance-rates':'financeRates'})[name];
      state[key]=el.checked;finance.reset();state.id=null;state.mode='list';state.tab='goods';state.filters.list.page=1;render();return;
    }
    if(name==='demo-sales-account'){
      const value=el.value;el.value=state.salesLogin;
      leave(()=>{finance.reset();state.salesLogin=value;state.id=null;state.mode='list';state.tab='goods';state.filters.list.page=1;render();});return;
    }
    if(name==='demo-sales-binding'){
      const action=el.value;el.value=state.salesBindingAction;
      leave(()=>{
        finance.reset();
        const account=teamAPI().accounts().find(a=>a.login===state.salesLogin);
        try{
          if(action==='unbind'){if(!account)throw Error('当前登录账号不可用。');teamAPI().demoUnbindSales(account.id,time());}
          else if(action.startsWith('bind-')){if(!account)throw Error('当前登录账号不可用。');teamAPI().demoBindSales(account.id,action.slice(5),time());}
          else if(action.startsWith('toggle-'))teamAPI().demoToggleSales(action.slice(7),time());
        }catch(error){toast(error.message);}
        state.id=null;state.mode='list';state.tab='goods';state.filters.list.page=1;render();
      });return;
    }
    if(name==='demo-payroll-month'||name==='demo-payroll-scenario'){
      if(name==='demo-payroll-month'){
        state.payrollDemoMonth=el.value||'2026-12';
        const hint=view.querySelector('.fn-payroll-demo-head small');
        if(hint&&/^\d{4}-(0[1-9]|1[0-2])$/.test(state.payrollDemoMonth)){
          try{hint.textContent=`用于模拟定时任务执行及各类异常场景；读取团队管理中当前已保存的基本工资（未保存草稿不参与）。对应完结月份：${window.FinanceModel.moveMonth(state.payrollDemoMonth,-1)} · 计划发放日：${state.payrollDemoMonth}-15`;}catch{}
        }
      }else{
        state.payrollDemoScenario=el.value||'normal';
      }
      return;
    }
    if(name?.startsWith('demo-')) {
      const rawKey=name.slice(5),key=rawKey==='supplier-access'?'supplierAccess':rawKey,value=el.value,old=state[key];el.value=old;
      if(key==='outcome'){state.outcome=value;toast('下一次操作结果已更新。');return;}
      leave(()=>{finance.reset();state[key]=value;state.mode='list';render();});return;
    }
    if(el.dataset.orderSkuFilter) {state.modal.filters[el.dataset.orderSkuFilter]=el.value;skuResults();return;}
    if(el.matches('[data-order-sku-select]')) {
      if(el.checked)state.modal.selected.add(el.value);else state.modal.selected.delete(el.value);
      skuResults();dialog.querySelector(`[data-order-sku-select][value="${el.value}"]`)?.focus();return;
    }
    if(el.closest('.od-dialog')) {if(name==='proof')upload([...el.files]);if(name==='account')updateAccount(el.value);return;}
    if(el.dataset.orderSku!=null) {const index=Number(el.dataset.orderSku),value=el.value;el.value=state.draft.rows[index].sku;changeSKU(index,value);return;}
    if(!state.draft || !el.closest('[data-order-form]') || el.tagName!=='SELECT')return;
    const d=state.draft;
    if(el.dataset.discountModeRow!=null) {
      const rowIndex=Number(el.dataset.discountModeRow), nextMode=el.value;
      d.rows[rowIndex].discount={mode:nextMode,value:''};
      delete state.errors[`discount-${rowIndex}`];
      state.dirty=true;render();
      const target=nextMode==='none' ? view.querySelector(`[data-discount-mode-row="${rowIndex}"]`) : view.querySelector(`[data-discount-row="${rowIndex}"]`);
      target?.focus();return;
    }
    if(el.hasAttribute('data-order-discount-mode')) {
      const nextMode=el.value;
      d.discount={mode:nextMode,value:''};
      delete state.errors.orderDiscount;
      state.dirty=true;render();
      const target=nextMode==='none' ? view.querySelector('[data-order-discount-mode]') : view.querySelector('[data-order-discount-value]');
      target?.focus();return;
    }
    const old=d[name],value=el.value;el.value=old;
    const apply=()=>{d[name]=value;state.dirty=true;if(name==='currency')d.rows.forEach(r=>{r.confirmed=false;});if(name==='invoice')d.taxInput='';render();view.querySelector(`select[name="${name}"]`)?.focus();};
    if(name==='currency' && d.rows.length)ask('变更整单币种？','所有行金额及固定优惠后金额均不会自动换汇。变更后须逐项核对成交单价与优惠，才能提交。',apply);
    else if(name==='invoice' && d.invoice!=='none' && d.taxInput!=='')ask('切换开票方式？','将清除当前税点或直接税额；取消将保留原输入。',apply);
    else apply();
  });
  [dialog,guard].forEach(modal=>modal.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const controls=[...modal.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(el=>!el.disabled && el.tabIndex>=0 && el.getClientRects().length);
    const index=controls.indexOf(document.activeElement);
    if(event.shiftKey && index<=0) {event.preventDefault();controls.at(-1)?.focus();}
    else if(!event.shiftKey && (index<0 || index===controls.length-1)) {event.preventDefault();controls[0]?.focus();}
  }));
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
  guard.addEventListener('cancel',event=>{event.preventDefault();closeGuard(true);});
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeDialog();return;}if(event.key==='Enter' && event.target.tagName==='INPUT' && event.target.type!=='file'){event.preventDefault();const action={receipt:attemptReceipt,'receipt-edit':attemptPendingReceiptEdit,'customer-refund':attemptCustomerRefund,cost:attemptCost,config:attemptConfig};action[state.modal?.kind]?.();}});
  window.ERPModules ??= {};
  const api={navigate(page){closeDialog(true);clearDraft();section(page);},leave,isDirty:()=>Boolean(state.dirty || state.modalDirty || state.busy || state.modal?.files?.some(f=>f.status==='uploading'))};
  window.ERPModules.order={...api,navigate:(page='list')=>api.navigate(page==='problem-orders'?'problem-orders':'list'),orderInfo(id){const o=store.orders.find(x=>x.id===id);return o?{id:o.id,number:o.number,status:M.status(o),cancelled:o.cancelled,closed:Boolean(o.closed),bookingStatus:M.bookingStatus(o)}:null;},fromQuotation(id){const quote=quoteAPI().forOrder().find(q=>q.id===id);if(quote)startDraft(quote);else toast('报价已删除或不在当前可读范围。');}};
  window.ERPModules.finance=api;
  window.ERPModules.purchasing=api;
  render();
})();
