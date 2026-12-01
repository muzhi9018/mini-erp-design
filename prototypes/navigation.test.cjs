const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {test} = require('node:test');

const source = readFileSync(`${__dirname}/app.js`, 'utf8');
const routeIds = {
  welcome:'welcome-page', 'product/catalog':'erp-product-demo',
  'product/categories':'erp-product-demo', 'product/units':'erp-product-demo',
  'quotation/list':'erp-quote-prototype', 'quotation/templates':'erp-quote-prototype',
  'team/salespeople':'erp-team-prototype', 'team/agents':'erp-team-prototype',
  'team/my-salespeople':'erp-team-prototype',
  resources:'resources-page'
};

function workspace(hash = '', dark = false) {
  const events = {};
  function node(id) {
    const attributes = {};
    const handlers = {};
    return {
      id, hidden:false, dataset:{}, handlers, attributes, style:{}, children:[], offsetHeight:120,
      setAttribute(key, value) { attributes[key] = value; },
      removeAttribute(key) { delete attributes[key]; },
      addEventListener(type, handler) { handlers[type] = handler; },
      querySelector() { return this.children[0] || this; },
      querySelectorAll() { return []; },
      closest(selector) { return selector === 'a[data-route]' || selector === '.app-menu' ? this : null; },
      focus() { document.activeElement = this; }, getClientRects() { return [1]; },
      matches() { return Boolean(this.popoverOpen); },
      showPopover() { this.popoverOpen = true; }, hidePopover() { this.popoverOpen = false; },
      replaceChildren(...children) { this.children = children; },
      cloneNode() { return Object.assign(node(this.id), {dataset:{...this.dataset}, attributes:{...this.attributes}}); },
      getBoundingClientRect() { return {right:64, top:120}; }
    };
  }
  const nodes = Object.fromEntries([...new Set([...Object.values(routeIds), 'main-content', 'theme-toggle', 'theme-label', 'menu-toggle', 'mobile-menu-toggle', 'app-sidebar', 'app-menu-popover'])].map(id => [id, node(id)]));
  const links = Object.keys(routeIds).map(route => Object.assign(node(route), {dataset:{route}}));
  const groups = ['product', 'quotation', 'team'].map(name => {
    const summary = Object.assign(node(name), {textContent:name});
    const children = links.filter(link => link.dataset.route.startsWith(`${name}/`));
    const group = {open:true, summary, querySelector:selector => selector === 'summary' ? summary : selector === '.app-submenu' ? {children} : children.find(link => link.attributes['aria-current'])};
    summary.closest = selector => selector === '#app-sidebar summary' ? summary : selector === 'details' ? group : null;
    return group;
  });
  nodes['app-sidebar'].querySelectorAll = selector => selector === 'details' ? groups : [...groups.map(group => group.summary), ...links];
  const classes = new Set();
  const selectors = Object.fromEntries(['.app-brand', '.app-backdrop', '.skip-link'].map(key => [key, node(key)]));
  const document = {
    documentElement:{dataset:{}},
    body:{classList:{
      contains: key => classes.has(key), remove: key => classes.delete(key),
      toggle(key, force = !classes.has(key)) { if (force) classes.add(key); else classes.delete(key); }
    }},
    getElementById: id => nodes[id],
    querySelector: selector => selectors[selector],
    querySelectorAll: () => links,
    addEventListener: (type, handler) => { events[type] = handler; }
  };
  let pending;
  const modules = Object.fromEntries(['product', 'quotation', 'team'].map(name => [name, {
    dirty:false, page:null,
    navigate(page) { this.page = page; },
    isDirty() { return this.dirty; },
    leave(next) { if (this.dirty) pending = next; else next(); }
  }]));
  const location = {hash};
  const history = Object.fromEntries(['pushState', 'replaceState'].map(key => [key, (_state, _title, hash) => { location.hash = hash; }]));
  const mobile = {matches:false, addEventListener(type, handler) { this.change = handler; }};
  const systemTheme = {matches:dark, addEventListener(type, handler) { this.change = handler; }};
  runInNewContext(source, {
    document, location, history, matchMedia:query => query.includes('prefers-color-scheme') ? systemTheme : mobile,
    window:{ERPModules:modules, innerHeight:1080, addEventListener:(type, handler) => { events[type] = handler; }}
  });
  return {
    location, nodes, modules, events, mobile, systemTheme, classes, groups, document,
    click(route, options = {}) { events.click({target:links.find(link => link.dataset.route === route), button:0, preventDefault() {}, ...options}); },
    hash(route) { location.hash = `#${route}`; events.hashchange(); },
    confirm() { Object.values(modules).forEach(module => { module.dirty = false; }); const next = pending; pending = null; next(); }
  };
}

test('深链接、菜单切换与未知路由回退', () => {
  const app = workspace('#product/units');
  assert.equal(app.modules.product.page, 'units');
  assert.equal(app.nodes['erp-product-demo'].hidden, false);
  app.click('quotation/templates');
  assert.equal(app.location.hash, '#quotation/templates');
  assert.equal(app.modules.quotation.page, 'templates');
  assert.equal(app.nodes['erp-product-demo'].hidden, true);
  app.hash('__proto__');
  assert.equal(app.location.hash, '#welcome');
  assert.equal(app.nodes['welcome-page'].hidden, false);
});

test('桌面收起保留业务菜单与当前页面，图标子菜单仍经过草稿保护', () => {
  const app = workspace('#product/catalog');
  app.nodes['menu-toggle'].handlers.click();
  assert.equal(app.classes.has('app-sidebar-collapsed'), true);
  assert.equal(app.nodes['menu-toggle'].attributes['aria-expanded'], 'false');
  assert.equal(app.location.hash, '#product/catalog');
  app.modules.product.dirty = true;
  app.events.click({target:app.groups[1].summary, preventDefault() {}});
  const popup = app.nodes['app-menu-popover'];
  assert.equal(popup.popoverOpen, true);
  assert.deepEqual(popup.children.map(link => link.dataset.route), ['quotation/list', 'quotation/templates']);
  app.events.click({target:popup.children[0], button:0, preventDefault() {}});
  assert.equal(popup.popoverOpen, false);
  assert.equal(app.location.hash, '#product/catalog');
  app.confirm();
  assert.equal(app.location.hash, '#quotation/list');
  assert.equal(app.classes.has('app-sidebar-collapsed'), true);
  app.nodes['menu-toggle'].handlers.click();
  assert.equal(app.classes.has('app-sidebar-collapsed'), false);
  popup.handlers.toggle();
  assert.equal(app.groups[1].summary.attributes['aria-expanded'], undefined);
});

test('移动端用顶部按钮打开菜单，Esc 恢复焦点及背景交互', () => {
  const app = workspace('#product/catalog');
  app.nodes['menu-toggle'].handlers.click();
  app.mobile.matches = true;
  app.mobile.change();
  assert.equal(app.nodes['main-content'].inert, false);
  app.nodes['mobile-menu-toggle'].handlers.click();
  assert.equal(app.classes.has('app-mobile-menu'), true);
  assert.equal(app.nodes['mobile-menu-toggle'].attributes['aria-expanded'], 'true');
  assert.equal(app.nodes['main-content'].inert, true);
  app.events.keydown({key:'Escape'});
  assert.equal(app.classes.has('app-mobile-menu'), false);
  assert.equal(app.nodes['main-content'].inert, false);
  assert.equal(app.document.activeElement, app.nodes['mobile-menu-toggle']);
  assert.equal(app.classes.has('app-sidebar-collapsed'), true);
});

test('折叠模块菜单可通过 Esc 关闭并将焦点还给图标', () => {
  const app = workspace('#product/catalog');
  app.nodes['menu-toggle'].handlers.click();
  app.events.click({target:app.groups[0].summary, preventDefault() {}});
  const popup = app.nodes['app-menu-popover'];
  popup.handlers.keydown({key:'Escape', preventDefault() {}});
  assert.equal(popup.popoverOpen, false);
  assert.equal(app.document.activeElement, app.groups[0].summary);
});

test('离开确认前保留页面、地址和草稿；确认后提交目标', () => {
  const app = workspace('#product/catalog');
  app.modules.product.dirty = true;
  app.click('quotation/list');
  assert.equal(app.location.hash, '#product/catalog');
  assert.equal(app.nodes['erp-product-demo'].hidden, false);
  assert.equal(app.modules.product.dirty, true);
  app.confirm();
  assert.equal(app.location.hash, '#quotation/list');
  assert.equal(app.modules.quotation.page, 'list');
});

test('浏览器历史切换同样等待草稿确认，取消时地址保持原页面', () => {
  const app = workspace('#quotation/templates');
  app.modules.quotation.dirty = true;
  app.hash('product/categories');
  assert.equal(app.location.hash, '#quotation/templates');
  assert.equal(app.nodes['erp-quote-prototype'].hidden, false);
  app.confirm();
  assert.equal(app.location.hash, '#product/categories');
});

test('内部导航同步菜单；隐藏模块事件不改变当前路由', () => {
  const app = workspace('#product/catalog');
  app.events['erp:section']({target:app.nodes['erp-product-demo'], detail:{module:'product', page:'categories'}});
  assert.equal(app.location.hash, '#product/categories');
  app.events['erp:section']({target:app.nodes['erp-quote-prototype'], detail:{module:'quotation', page:'templates'}});
  assert.equal(app.location.hash, '#product/categories');
});

test('保留修饰键打开链接的原生行为，刷新前保护草稿', () => {
  const app = workspace('#product/catalog');
  app.click('quotation/list', {metaKey:true});
  assert.equal(app.location.hash, '#product/catalog');
  app.modules.product.dirty = true;
  const event = {preventDefault() { this.prevented = true; }};
  app.events.beforeunload(event);
  assert.equal(event.prevented, true);
  assert.equal(event.returnValue, '');
});


test('团队列表深链接、模块内切换、草稿离开及刷新保护', () => {
  const app = workspace('#team/agents');
  assert.equal(app.modules.team.page, 'agents');
  assert.equal(app.nodes['erp-team-prototype'].hidden, false);
  app.events['erp:section']({target:app.nodes['erp-team-prototype'], detail:{module:'team',page:'salespeople'}});
  assert.equal(app.location.hash, '#team/salespeople');
  app.modules.team.dirty=true;
  app.click('team/agents');
  assert.equal(app.location.hash, '#team/salespeople');
  app.hash('quotation/list');
  assert.equal(app.location.hash, '#team/salespeople');
  const event = {preventDefault() { this.prevented = true; }};
  app.events.beforeunload(event);
  assert.equal(event.prevented, true);
  app.confirm();
  assert.equal(app.location.hash, '#quotation/list');
  app.click('team/agents');
  assert.equal(app.modules.team.page, 'agents');
});

test('团队收起菜单包含三个列表入口，模块切换经过离开确认', () => {
  const app = workspace('#team/salespeople');
  app.nodes['menu-toggle'].handlers.click();
  app.events.click({target:app.groups[2].summary,preventDefault() {}});
  assert.deepEqual(app.nodes['app-menu-popover'].children.map(link=>link.dataset.route), ['team/salespeople','team/agents','team/my-salespeople']);
  app.modules.team.dirty = true;
  app.click('product/catalog');
  assert.equal(app.location.hash, '#team/salespeople');
  app.confirm();
  assert.equal(app.location.hash, '#product/catalog');
});

test('我的销售深链接、菜单选中、历史切换与进入前的草稿保护', () => {
  const app=workspace('#team/my-salespeople');
  assert.equal(app.modules.team.page,'my-salespeople');
  assert.equal(app.nodes['erp-team-prototype'].hidden,false);
  assert.equal(app.document.title,'我的销售 · 築綠 MINI ERP');
  app.click('team/salespeople');
  app.modules.team.dirty=true;
  app.hash('team/my-salespeople');
  assert.equal(app.location.hash,'#team/salespeople');
  app.confirm();
  assert.equal(app.location.hash,'#team/my-salespeople');
  assert.equal(app.modules.team.page,'my-salespeople');
  app.hash('team/agents');
  assert.equal(app.modules.team.page,'agents');
});


test('主题默认跟随系统，系统变化更新按钮，手动选择覆盖系统', () => {
  const app=workspace('#welcome',true);
  assert.equal(app.document.documentElement.dataset.theme,undefined);
  assert.equal(app.nodes['theme-toggle'].attributes['aria-label'],'切换到浅色模式');
  app.systemTheme.matches=false;
  app.systemTheme.change();
  assert.equal(app.nodes['theme-label'].textContent,'深色模式');
  app.nodes['theme-toggle'].handlers.click();
  assert.equal(app.document.documentElement.dataset.theme,'dark');
  app.systemTheme.change();
  assert.equal(app.nodes['theme-label'].textContent,'浅色模式');
  app.nodes['theme-toggle'].handlers.click();
  assert.equal(app.document.documentElement.dataset.theme,'light');
});

test('主题切换保留当前草稿和地址，模块切换沿用主题，移动菜单限制主题按钮交互', () => {
  const app=workspace('#team/salespeople');
  app.modules.team.dirty=true;
  app.nodes['theme-toggle'].handlers.click();
  assert.equal(app.location.hash,'#team/salespeople');
  assert.equal(app.modules.team.dirty,true);
  app.click('product/catalog');
  app.confirm();
  assert.equal(app.document.documentElement.dataset.theme,'dark');
  assert.equal(app.location.hash,'#product/catalog');
  app.mobile.matches=true;
  app.mobile.change();
  app.nodes['mobile-menu-toggle'].handlers.click();
  assert.equal(app.nodes['theme-toggle'].inert,true);
  app.events.keydown({key:'Escape'});
  assert.equal(app.nodes['theme-toggle'].inert,false);
});
