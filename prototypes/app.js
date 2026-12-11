(() => {
  'use strict';
  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  function isDark() {
    return document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : systemTheme.matches;
  }
  function syncThemeButton() {
    const next = isDark() ? '浅色' : '深色';
    themeLabel.textContent = `${next}模式`;
    themeToggle.setAttribute('aria-label', `切换到${next}模式`);
    themeToggle.setAttribute('title', `切换到${next}模式`);
  }
  themeToggle.addEventListener('click', () => {
    document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
    syncThemeButton();
  });
  systemTheme.addEventListener('change', syncThemeButton);
  syncThemeButton();
  const routes = {
    welcome: {id:'welcome-page', title:'欢迎'},
    'product/catalog': {id:'erp-product-demo', title:'商品档案', module:'product', page:'catalog'},
    'product/categories': {id:'erp-product-demo', title:'商品分类', module:'product', page:'categories'},
    'product/units': {id:'erp-product-demo', title:'计量单位', module:'product', page:'units'},
    'quotation/list': {id:'erp-quote-prototype', title:'报价单列表', module:'quotation', page:'list'},
    'quotation/templates': {id:'erp-quote-prototype', title:'报价模板', module:'quotation', page:'templates'},
    'order/list': {id:'erp-order-prototype', title:'订单列表', module:'order', page:'list'},
    'order/problem-orders': {id:'erp-order-prototype', title:'问题订单', module:'order', page:'problem-orders'},
    'finance/reviews': {id:'erp-order-prototype', title:'收款审核', module:'finance', page:'reviews'},
    'finance/accounts': {id:'erp-order-prototype', title:'收款账户', module:'finance', page:'accounts'},
    'finance/cost-items': {id:'erp-order-prototype', title:'成本项配置', module:'finance', page:'cost-items'},
    'finance/company-accounts': {id:'erp-order-prototype', title:'公司账户', module:'finance', page:'company-accounts'},
    'finance/reimbursements': {id:'erp-order-prototype', title:'报销单', module:'finance', page:'reimbursements'},
    'finance/payments': {id:'erp-order-prototype', title:'付款管理', module:'finance', page:'payments'},
    'finance/ledger': {id:'erp-order-prototype', title:'资金流水', module:'finance', page:'ledger'},
    'finance/sales-commissions': {id:'erp-order-prototype', title:'销售提成', module:'finance', page:'sales-commissions'},
    'finance/agent-commissions': {id:'erp-order-prototype', title:'代理佣金', module:'finance', page:'agent-commissions'},
    'finance/payroll': {id:'erp-order-prototype', title:'销售薪资', module:'finance', page:'payroll'},
    'finance/agent-payouts': {id:'erp-order-prototype', title:'代理发放', module:'finance', page:'agent-payouts'},
    'purchasing/purchases': {id:'erp-order-prototype', title:'采购单', module:'purchasing', page:'purchases'},
    'purchasing/suppliers': {id:'erp-order-prototype', title:'供应商', module:'purchasing', page:'suppliers'},
    'team/salespeople': {id:'erp-team-prototype', title:'销售档案', module:'team', page:'salespeople'},
    'team/agents': {id:'erp-team-prototype', title:'代理档案', module:'team', page:'agents'},
    'team/my-salespeople': {id:'erp-team-prototype', title:'我的销售', module:'team', page:'my-salespeople'},
    resources: {id:'resources-page', title:'设计资料'}
  };
  const workspace = document.getElementById('main-content');
  const toggle = document.getElementById('menu-toggle');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const sidebar = document.getElementById('app-sidebar');
  const brand = document.querySelector('.app-brand');
  const popup = document.getElementById('app-menu-popover');
  const mobile = matchMedia('(max-width: 800px)');
  const links = [...document.querySelectorAll('[data-route]')];
  const pages = [...new Set(Object.values(routes).map(route => document.getElementById(route.id)))];
  let current = 'welcome';
  let switching = false;
  let popupTrigger;
  const isCollapsed = () => !mobile.matches && document.body.classList.contains('app-sidebar-collapsed');

  function syncMenu() {
    const expanded = mobile.matches ? document.body.classList.contains('app-mobile-menu') : !document.body.classList.contains('app-sidebar-collapsed');
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? '收起菜单' : '展开菜单');
    mobileToggle.setAttribute('aria-expanded', String(mobile.matches && expanded));
    mobileToggle.setAttribute('aria-label', mobile.matches && expanded ? '收起菜单' : '展开菜单');
    workspace.inert = brand.inert = themeToggle.inert = mobile.matches && expanded;
    sidebar.querySelectorAll('details').forEach(group => {
      group.querySelector('summary').removeAttribute('aria-expanded');
      if (isCollapsed()) group.open = false;
      else if (group.querySelector('[aria-current="page"]')) group.open = true;
    });
  }
  function closePopup() {
    if (popup.matches(':popover-open')) popup.hidePopover();
    popupTrigger?.setAttribute('aria-expanded', 'false');
  }
  function closeMenu(restoreFocus = false) {
    closePopup();
    document.body.classList.remove('app-mobile-menu');
    syncMenu();
    if (restoreFocus) (mobile.matches ? mobileToggle : toggle).focus();
  }
  function highlight(route) {
    document.title = `${routes[route].title} · 築綠 MINI ERP`;
    links.forEach(link => {
      if (link.dataset.route === route && link.closest('.app-menu')) {
        link.setAttribute('aria-current', 'page');
        const group = link.closest('details');
        if (group && !isCollapsed()) group.open = true;
      } else link.removeAttribute('aria-current');
    });
  }
  function writeHash(route, replace) {
    if (location.hash !== `#${route}`) history[replace ? 'replaceState' : 'pushState'](null, '', `#${route}`);
  }
  function show(route, replace = false, focus = true) {
    const target = routes[route];
    current = route;
    switching = true;
    pages.forEach(page => { page.hidden = page.id !== target.id; });
    document.body.classList.remove('app-paper');
    if (target.module) window.ERPModules[target.module].navigate(target.page);
    switching = false;
    writeHash(route, replace);
    highlight(route);
    closeMenu();
    workspace.scrollTop = 0;
    if (focus) {
      const heading = document.getElementById(target.id).querySelector('h1') || workspace;
      heading.setAttribute('tabindex', '-1');
      heading.focus({preventScroll:true});
    }
  }
  const aliases = {'finance/settlements':'order/list', 'finance/commissions':'finance/sales-commissions'};
  const resolveRoute = route => aliases[route] || route;
  function navigate(route, replace = false) {
    route = resolveRoute(route);
    if (!Object.hasOwn(routes, route)) route = 'welcome';
    const module = routes[current].module;
    closeMenu();
    if (module) window.ERPModules[module].leave(() => show(route, replace));
    else show(route, replace);
  }
  document.addEventListener('click', event => {
    const summary = event.target.closest('#app-sidebar summary');
    if (summary && isCollapsed()) {
      event.preventDefault();
      const wasOpen = popup.matches(':popover-open') && popupTrigger === summary;
      closePopup();
      if (wasOpen) return;
      popupTrigger = summary;
      popup.replaceChildren(...[...summary.closest('details').querySelector('.app-submenu').children].map(link => link.cloneNode(true)));
      popup.setAttribute('aria-label', summary.textContent.trim());
      popup.showPopover();
      const rect = summary.getBoundingClientRect();
      popup.style.left = `${sidebar.getBoundingClientRect().right + 8}px`;
      popup.style.top = `${Math.max(16, Math.min(rect.top, window.innerHeight - popup.offsetHeight - 16))}px`;
      summary.setAttribute('aria-expanded', 'true');
      popup.querySelector('a').focus();
      return;
    }
    const link = event.target.closest('a[data-route]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.dataset.route);
  });
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    closeMenu();
    workspace.focus();
  });
  document.addEventListener('erp:section', event => {
    if (switching || event.target.hidden || routes[current].id !== event.target.id) return;
    const route = `${event.detail.module}/${event.detail.page}`;
    if (!Object.hasOwn(routes, route)) return;
    current = route;
    writeHash(route, true);
    highlight(route);
    document.body.classList.toggle('app-paper', Boolean(event.detail.paper));
  });
  document.addEventListener('erp:order', event => {
    if (routes[current].module !== 'quotation') return;
    window.ERPModules.quotation.leave(() => {
      show('order/list');
      window.ERPModules.order.fromQuotation(event.detail.id);
    });
  });
  window.addEventListener('hashchange', () => {
    const route = location.hash.slice(1);
    // 等确认通过后再提交地址，取消时保留当前页面与草稿。
    history.replaceState(null, '', `#${current}`);
    navigate(route, true);
  });
  window.addEventListener('beforeunload', event => {
    if (Object.values(window.ERPModules).some(module => module.isDirty())) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  toggle.addEventListener('click', () => {
    closePopup();
    document.body.classList.toggle('app-sidebar-collapsed');
    syncMenu();
  });
  mobileToggle.addEventListener('click', () => {
    document.body.classList.toggle('app-mobile-menu');
    syncMenu();
    if (document.body.classList.contains('app-mobile-menu')) sidebar.querySelector('[aria-current="page"]')?.focus();
  });
  popup.addEventListener('toggle', () => {
    if (isCollapsed()) popupTrigger?.setAttribute('aria-expanded', String(popup.matches(':popover-open')));
    else popupTrigger?.removeAttribute('aria-expanded');
  });
  popup.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closePopup();
    popupTrigger?.focus();
  });
  document.querySelector('.app-backdrop').addEventListener('click', () => closeMenu(true));
  document.addEventListener('keydown', event => {
    if (!document.body.classList.contains('app-mobile-menu')) return;
    if (event.key === 'Escape') { closeMenu(true); return; }
    if (event.key !== 'Tab') return;
    const controls = [mobileToggle, ...sidebar.querySelectorAll('summary, a')].filter(node => node.getClientRects().length);
    const index = controls.indexOf(document.activeElement);
    if (event.shiftKey && index <= 0) { event.preventDefault(); controls.at(-1).focus(); }
    else if (!event.shiftKey && (index < 0 || index === controls.length - 1)) { event.preventDefault(); mobileToggle.focus(); }
  });
  mobile.addEventListener('change', () => closeMenu());
  window.addEventListener('resize', closePopup);
  const initial = resolveRoute(location.hash.slice(1));
  show(Object.hasOwn(routes, initial) ? initial : 'welcome', true, false);
})();
