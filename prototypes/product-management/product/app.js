(() => {
  const root = document.getElementById('erp-product-demo');
  const head = root.querySelector('#pd-header');
  const work = root.querySelector('#pd-work');
  const dialog = root.querySelector('dialog');
  const toast = root.querySelector('#pd-toast');
  const copy = data => JSON.parse(JSON.stringify(data));
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const now = () => new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}).slice(0,16);
  let counter = 100;
  const id = () => 'demo'+(++counter);
  const symbols = {boxes:'▣',package:'□','package-open':'□',search:'⌕',plus:'+',check:'✓','circle-check':'✓',x:'×',
    'chevron-down':'⌄','chevron-up':'⌃','chevron-left':'‹','chevron-right':'›','arrow-left':'←','arrow-right':'→',
    'rotate-ccw':'↻','external-link':'↗',pencil:'✎',pause:'Ⅱ',play:'▷','image-plus':'+','trash-2':'−',folder:'▱','lock-keyhole':'◈',history:'◷'};
  const icon = name => '<i data-lucide="'+name+'" aria-hidden="true">'+(symbols[name]||'')+'</i>';
  const icons = () => window.lucide?.createIcons({attrs:{width:16,height:16}});
  const action = (label, name, {kind='', glyph='', attrs=''}={}) => `<button type="button" class="pd-action ${kind}" data-action="${name}" ${attrs}>${glyph?icon(glyph):''}${label}</button>`;
  const data = (key,value) => 'data-'+key+'="'+safe(value)+'"';
  const badge = (status) => `<span class="pd-badge ${status==='ENABLED'?'pd-on':'pd-off'}">${status==='ENABLED'?'启用':'停用'}</span>`;
  const note = content => `<div class="pd-note">${content}</div>`;
  const options = (items,selected) => items.map(([k,v])=>`<option value="${safe(k)}" ${String(k)===String(selected)?'selected':''}>${safe(v)}</option>`).join('');
  const statuses = [['ENABLED','启用'],['DISABLED','停用']];
  const quantityScaleOptions = Array.from({length:7},(_,i)=>[i,i===0?'0 位（仅整数）':i+' 位小数']);
  const quantityHint = scale => Number(scale)===0?'仅允许整数':'最多 '+scale+' 位小数';
  const quantityInputMode = scale => Number(scale)===0?'inputmode="numeric"':'inputmode="decimal"';
  const label = (name,control,help='',required=false) => `<label class="pd-label"><span>${name}${required?'<span class="pd-required" aria-hidden="true">*</span>':''}</span>${control}${help?`<small class="pd-muted">${help}</small>`:''}</label>`;
  const field = (name,value='',attrs='') => `<input name="${name}" value="${safe(value)}" ${attrs}>`;
  const select = (name,items,value,attrs='') => `<select name="${name}" ${attrs}>${options(items,value)}</select>`;
  const table = (columns,rows) => `<div class="pd-tablewrap"><table><thead><tr>${columns.map(column => {const [title,cls] = Array.isArray(column)?column:[column,''];return `<th scope="col" class="${cls}">${title}</th>`;}).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const blank = (title,description='',button='') => `<div class="pd-empty">${icon('package-open')}<h3>${title}</h3>${description?`<p>${description}</p>`:''}${button}</div>`;
  const timestamp = value => `<time class="pd-time" datetime="${safe(value.replace(' ','T'))}+08:00">${safe(value)}</time>`;
  const meta = fields => `<dl class="pd-metadata">${fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const currencies = [
    {code:'CNY', name:'人民币', symbol:'¥'},
    {code:'TWD', name:'新台币', symbol:'NT$'}
  ];
  const currencyOptions = [['','请选择币种'],...currencies.map(c=>[c.code,c.name+' · '+c.code])];
  const moneyFormats = new Map(currencies.map(currency=>[currency.code,{
    symbol:currency.symbol,
    format:new Intl.NumberFormat('en-US',{style:'currency',currency:currency.code,currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:6})
  }]));
  function formatMoney(value,currency) {
    if(value==='' || value==null) return '—';
    const money=moneyFormats.get(currency);
    if(!money)return '—';
    return money.format.formatToParts(value).map(part=>part.type==='currency'?money.symbol:part.type==='literal'?' ':part.value).join('');
  }
  const moneyText = (value,currency) => `<span class="pd-money">${safe(formatMoney(value,currency))}</span>`;
  const photo = (n,cover=false) => ({id:'ph'+n, tile:n, cover});
  const cover = images => images.find(img=>img.cover) || images[0];
  const skuCover = (p,s) => cover(s.images) || cover(p.images);
  const thumb = (img,cls='') => {
    if(img?.src) return `<img class="pd-thumb ${cls}" src="${safe(img.src)}" alt="商品图片">`;
    if(img?.tile!=null) return `<span class="pd-thumb pd-photo ${cls}" style="--pos:${img.zoom?[7,50,93][img.tile%3]:img.tile%3*50}% ${img.zoom?[12,88][Math.floor(img.tile/3)]:Math.floor(img.tile/3)*100}%;${img.zoom?'--zoom:430% 286.67%':''}" role="img" aria-label="商品样例图"></span>`;
    return `<span class="pd-thumb ${cls}" title="暂无图片">${icon('package')}</span>`;
  };
  const category = (id) => categories.find(c=>c.id===id);
  const unit = (id) => units.find(u=>u.id===id);
  function ancestors(catId) {
    const chain = [];
    let entry = category(catId);
    while(entry) { chain.unshift(entry); entry = category(entry.parent); }
    return chain;
  }
  const catPath = catId => ancestors(catId).map(c=>c.name).join(' / ') || '—';
  const under = (catId, parent) => !parent || ancestors(catId).some(c=>c.id===parent);
  const ordered = entries => entries.slice().sort((a,b)=>Number(a.sort||0)-Number(b.sort||0));
  function catOrder(parent='') {
    return ordered(categories.filter(c=>c.parent===parent)).flatMap(c=>[c,...catOrder(c.id)]);
  }
  const catOptions = (placeholder='请选择分类') => [['',placeholder], ...catOrder().map(c=>[c.id,catPath(c.id)])];
  const unitOptions = (placeholder='请选择单位') => [['',placeholder], ...ordered(units).map(u=>[u.id,u.name+' · '+u.code])];
  const cat = (id,parent,code,name,sort,description='') => ({id,parent,code,name,sort,description});
  let categories = [
    cat('materials','','MAT','装潢材料',10,'用于室内墙面、收边及装饰施工的材料。'),
    cat('wall','materials','WALL','墙面材料',10),
    cat('pvc','wall','PVC','PVC 板材',10),
    cat('trim','materials','TRIM','收边辅材',20),
    cat('cabinet','','CAB','金属衣柜',20),
    cat('locker','cabinet','LOCKER','更衣柜',10),
    cat('other','','OTHER','其他商品',30)
  ];
  let units = [
    {id:'set',code:'SET',name:'套',sort:10},
    {id:'sheet',code:'SHEET',name:'张',sort:20},
    {id:'pc',code:'PCS',name:'件',sort:30},
    {id:'m',code:'M',name:'米',sort:40},
    {id:'mm',code:'MM',name:'毫米',sort:50}
  ];
  const dim = (id,name,type,unitId,values) => ({id,name,type,unitId,sort:0,values:values.map((value,i)=>({id:id+'v'+i,value,sort:i}))});
  const sku = (id,code,model,unitId,stock,prices,picks={},status='ENABLED',version=0,images=[]) => ({id,code,model,unitId,stock,...prices,picks,status,version,sort:0,images,quantityScale:0});
  const prices = (purchase,purchaseCurrency,sale,saleCurrency) => ({purchase,purchaseCurrency,sale,saleCurrency});
  const product = (id,code,name,catId,brand,description,images,dimensions,skus,status,version,updated,sort) => ({id,code,name,catId,brand,description,images,dimensions,skus,status,version,updated,sort});
  let products = [
    product('cab','CAB-001','两门金属衣柜','locker','筑绿','冷轧钢板柜体，双开门结构。适用于更衣室、员工宿舍及储物间。',[photo(0,true),{...photo(0),id:'cab-close',zoom:true}],[
      dim('color','颜色','TEXT','',['灰色','白色']),dim('wide','宽度','NUMBER','mm',['900','1200']),dim('depth','深度','NUMBER','mm',['450']),dim('height','高度','NUMBER','mm',['1800'])
    ],[
      sku('cab-g','CAB-001-GR90','ZG-9045','set','24',prices('100','CNY','500','TWD'),{color:'colorv0',wide:'widev0',depth:'depthv0',height:'heightv0'},'ENABLED',2),
      sku('cab-w','CAB-001-WH90','ZG-9045','set','8',prices('80','CNY','100','TWD'),{color:'colorv1',wide:'widev0',depth:'depthv0',height:'heightv0'},'ENABLED',0,[{...photo(0,true),id:'cab-close',zoom:true}]),
      sku('cab-x','CAB-001-WH12','ZG-1245','set','0',prices('0','TWD','620','CNY'),{color:'colorv1',wide:'widev1',depth:'depthv0',height:'heightv0'},'DISABLED')
    ],'ENABLED',4,'2026-11-20 10:24',10),
    product('board','MAT-001','PVC 装饰板','pvc','筑绿','室内墙面用 PVC 装饰板，颜色和厚度按 SKU 维护。',[photo(1,true),{...photo(1),id:'board-close',zoom:true}],[
      dim('tone','颜色','TEXT','',['白色','浅灰']),dim('thick','厚度','NUMBER','mm',['5','8'])
    ],[
      sku('board-a','MAT-001-WH05','PVC-05','sheet','120',prices('34','CNY','58','CNY'),{tone:'tonev0',thick:'thickv0'}),
      sku('board-b','MAT-001-WH08','PVC-08','sheet','36',prices('40','TWD','68','TWD'),{tone:'tonev0',thick:'thickv1'}),
      sku('board-c','MAT-001-GR08','PVC-08','sheet','0',prices('40','CNY','68','TWD'),{tone:'tonev1',thick:'thickv1'})
    ],'ENABLED',2,'2026-11-20 09:46',20),
    product('trim','MAT-014','铝合金收边条','trim','锐线','银色铝合金型材，按米计量。',[photo(2,true)],[],[{...sku('trim-a','MAT-014-SL','LX-12','m','128.500',prices('8.4','CNY','15','CNY')),quantityScale:3}],'ENABLED',1,'2026-11-19 16:32',30),
    product('hanger','CAB-015','吊衣杆','cabinet','筑绿','衣柜用金属吊衣杆，按整米计量。',[photo(2,true)],[],
      [sku('hanger-a','CAB-015-STD','DG-01','m','12',prices('20.25','CNY','180','TWD'))],'ENABLED',0,'2026-11-20 10:00',34),
    product('paper','MAT-016','法理纸','materials','筑绿','按米裁切的装饰材料。',[],[],
      [{...sku('paper-a','MAT-016-STD','FL-01','m','1.5',prices('12.75','CNY','90','TWD')),quantityScale:2}],'ENABLED',2,'2026-11-20 10:10',36),
    product('locker','CAB-008','四门钢制储物柜','cabinet','筑绿','四格独立储物，门板带通风孔。',[photo(3,true)],[],[sku('locker-a','CAB-008-GR','ZG-4D','set','0',prices('610','CNY','890','CNY'))],'DISABLED',3,'2026-11-19 15:10',40),
    product('oak','MAT-022','浅橡木格栅板','wall','森构','浅橡木纹格栅板。',[photo(4,true)],[],[sku('oak-a','MAT-022-OAK','SG-21','sheet','42',prices('42','TWD','75','TWD'))],'ENABLED',0,'2026-11-18 14:38',50),
    product('edge','MAT-030','柔性封边条','trim','锐线','深灰色封边材料。',[photo(5,true)],[],[sku('edge-a','MAT-030-GR','LX-E08','m','0',prices('','','3.8','CNY'))],'DISABLED',1,'2026-11-17 11:08',60),
    product('clip','MAT-034','墙板固定卡扣','materials','','适配常规拼接墙板。',[],[],[sku('clip-a','MAT-034-STD','CK-01','pc','85',prices('','','2.5','TWD'))],'ENABLED',0,'2026-11-16 09:15',70)
  ];
  const state = {
    page:'catalog', current:'', query:'', category:'', status:'', pageNum:1, pageSize:6,
    catId:'materials', collapsed:new Set(), unitQuery:'', draft:null, step:0,
    quote:null, expandedProducts:new Set()
  };
  const usedCodes = {product:new Set(products.map(p=>p.code)),sku:new Set(products.flatMap(p=>p.skus.map(s=>s.code))),category:new Set(categories.map(c=>c.code)),unit:new Set(units.map(u=>u.code))};
  let modal = null;
  let toastTimer;
  let dragged = null;
  let focusReturn = null;
  const current = () => products.find(p=>p.id===state.current);
  const getProduct = pid => products.find(p=>p.id===pid);
  const getSku = (p,sid) => p?.skus.find(s=>s.id===sid);
  const version = p => `<span class="pd-badge pd-mono">V${p.version}</span>`;
  const showStock = s => `${safe(normalizeQuantity(s.stock))} <span class="pd-muted">${safe(unit(s.unitId)?.name||'')}</span>`;
  const stockWithScale = s => `${showStock(s)}<small class="pd-muted pd-quantity-scale">${s.quantityScale} 位小数</small>`;
  const usedValue = (p,d,v) => p.skus.some(s=>s.picks[d.id]===v.id);
  const specRows = (p,s) => ordered(p.dimensions).map(d=>({name:d.name, value:d.values.find(v=>v.id===s.picks[d.id])?.value ?? '—', unit:unit(d.unitId)?.name || ''}));
  const specText = (p,s) => specRows(p,s).map(r=>r.name+' '+r.value+(r.unit?' '+r.unit:'')).join(' · ') || '默认规格';
  const bump = (p,s) => {p.version++;p.updated=now();if(s)s.version++;};
  const matches = (value,q) => String(value||'').toLowerCase().includes(q.trim().toLowerCase());
  const formatSpecs = (p,s) => `<span class="pd-specsummary">${safe(specText(p,s))}</span>`;
  const normalCover = imgs => { if(imgs.length && !imgs.some(img=>img.cover)) imgs[0].cover=true; return imgs; };
  function snapshotFor(p,s, key) {
    return {id:key,pid:p.id,sid:s.id,version:p.version,name:p.name,code:p.code,brand:p.brand,model:s.model,
      sku:s.code,category:catPath(p.catId),unit:unit(s.unitId)?.name,quantityScale:s.quantityScale,
      specs:copy(specRows(p,s)),productImages:copy(p.images),skuImages:copy(s.images),description:p.description};
  }
  const snapshotBook = new Map();
  const historical = snapshotFor(products[0],products[0].skus[0],'SP-1001');
  historical.version=2;
  historical.name='两门钢制衣柜';
  historical.productImages=[{...photo(0,true),id:'cab-close',zoom:true},photo(0)];
  historical.specs[0].value='浅灰色';
  snapshotBook.set('cab-g/2',historical);
  const paper = getProduct('paper');
  const historicalPaper = snapshotFor(paper,paper.skus[0],'SP-1002');
  historicalPaper.version=1;
  snapshotBook.set('paper-a/1',historicalPaper);
  const quoteCurrency = 'TWD';
  const demoLines = [
    {key:'SP-1001',price:'500',currency:quoteCurrency,quantity:'2'},
    {key:'SP-1002',price:'90',currency:quoteCurrency,quantity:'1.5'}
  ];
  const businessUsed = (p,s) => [...snapshotBook.values()].some(sn=>sn.pid===p.id && (!s||sn.sid===s.id));
  const navigation = [['catalog','商品档案'],['categories','商品分类'],['units','计量单位']];
  function renderHeader() {
    let title = '商品档案';
    let subtitle = '维护经营商品、规格组合和 SKU 库存。';
    let tools = action('新增商品','new',{kind:'pd-primary',glyph:'plus'});
    let trail = window.ERPBreadcrumb([{label:'商品管理'}, {label:navigation.find(([key])=>key===state.page)?.[1]||'商品档案'}]);
    let tabs = '';
    if(state.page==='categories') {
      title='商品分类'; subtitle='按三级以内的分类树组织商品。';
      tools=action('新增顶级分类','category-new',{kind:'pd-primary',glyph:'plus'});
    }
    if(state.page==='units') {
      title='计量单位'; subtitle='维护 SKU 和数值规格使用的单位。';
      tools=action('新增单位','unit-new',{kind:'pd-primary',glyph:'plus'});
    }
    if(['detail','new','quote'].includes(state.page)) {
      trail = window.ERPBreadcrumb([{label:'商品管理'}, {label:'商品档案',control:action('商品档案','nav',{kind:'pd-quiet',attrs:data('key','catalog')+' aria-label="返回商品档案"'})}, {label:({detail:'商品详情',new:'新增商品',quote:'单据选品演示'})[state.page]}]);
    }
    if(state.page==='detail') {
      head.innerHTML=`<div class="pd-detail-head">${trail}</div>`;
      return;
    }
    if(state.page==='new') {
      title='新增商品'; subtitle='填写资料并建立至少一条 SKU，最后一次保存。';
      tools=action('取消新增','leave-new',{glyph:'x'});
      const steps=state.draft.mode==='multi'?['基本资料与图片','设置规格','选择组合','填写 SKU']:['基本资料与图片','设置规格','填写 SKU'];
      tabs=`<ol class="pd-steps" aria-label="创建步骤">${steps.map((name,i)=>`<li class="pd-step" ${i===state.step?'aria-current="step"':i<state.step?'data-complete':''}><span>${i<state.step?'✓':i+1}</span><span>${name}</span></li>`).join('')}</ol>`;
    }
    if(state.page==='quote') {
      title='单据选品演示'; subtitle='用示例报价验证当前 SKU 与历史商品资料的展示。';
      tools=action('选择商品','picker',{kind:'pd-primary',glyph:'plus'});
    }
    head.innerHTML=`${trail}
      <div class="pd-headline erp-page-headline"><div><div class="pd-headtitle"><div><div class="pd-row"><h1>${title}</h1></div><p class="pd-subtitle erp-page-description">${subtitle}</p></div></div></div><div class="pd-row">${tools}</div></div>${tabs}`;
  }
  function searchField(name,value,placeholder) {
    return `<label class="pd-search">${icon('search')}<input type="search" class="pd-search-input" name="${name}" value="${safe(value)}" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off"></label>`;
  }
  function productList() {
    const counts = {'':products.length,ENABLED:0,DISABLED:0};
    products.forEach(p=>counts[p.status]++);
    const statusSelect = [['','全部商品'],['ENABLED','已启用'],['DISABLED','已停用']].map(([k,v])=>`<button type="button" role="tab" data-action="filter-status" ${data('key',k)} aria-selected="${state.status===k}">${v}<span class="erp-tab-badge">${counts[k]}</span></button>`).join('');
    work.innerHTML=`<div class="pd-panel" aria-label="商品列表"><div class="erp-tabs-bar"><div class="erp-tabs" role="tablist" aria-label="按商品状态筛选">${statusSelect}</div>${action('单据选品演示','nav',{kind:'pd-quiet pd-previewlink',glyph:'external-link',attrs:data('key','quote')})}</div><form class="erp-filters" data-filter="catalog">
        <label><span>关键词</span><input type="search" name="catalogQuery" value="${safe(state.query)}" placeholder="搜索商品名称、编码、货号或型号" autocomplete="off"></label>
        <label><span>商品分类</span>${select('catalogCategory',catOptions('全部分类'),state.category,'aria-label="筛选商品分类"')}</label>
        <div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-action="reset">重置</button></div>
      </form><div id="pd-results"></div></div>`;
    renderProductResults();
  }
  function renderProductResults() {
    const filtered = ordered(products.filter(p =>
      (!state.status || p.status===state.status) && under(p.catId,state.category) &&
      ([p.name,p.code,...p.skus.flatMap(s=>[s.code,s.model])].some(v=>matches(v,state.query)))
    ));
    const pageCount=Math.max(1,Math.ceil(filtered.length/state.pageSize));
    state.pageNum=Math.min(state.pageNum,pageCount);
    const start=(state.pageNum-1)*state.pageSize;
    const rows=filtered.slice(start,start+state.pageSize).map(p=>{
      const expanded=state.expandedProducts.has(p.id);
      const innerId='pd-child-'+p.id;
      const expand=p.skus.length?action('','expand-skus',{
        kind:'pd-quiet pd-icon pd-sku-toggle',glyph:expanded?'chevron-down':'chevron-right',
        attrs:data('key',p.id)+` aria-expanded="${expanded}" aria-controls="${innerId}" aria-label="${expanded?'收起':'展开'} ${safe(p.name)} 的 ${p.skus.length} 条 SKU"`
      }):'';
      return `<tr class="${expanded?'pd-catalog-open':''}">
      <td class="pd-expand-col">${expand}</td>
      <td><div class="pd-product">${thumb(cover(p.images))}<div><button class="pd-product-name" type="button" data-action="open" ${data('key',p.id)}>${safe(p.name)}</button><div class="pd-mono pd-muted">${safe(p.code)}</div></div></div></td>
      <td class="pd-tertiary-col">${safe(catPath(p.catId))}</td><td class="pd-tabular">${p.skus.length}</td>
      <td>${badge(p.status)}</td><td class="pd-secondary-col">${timestamp(p.updated)}</td>
      <td class="pd-right pd-smallhide"><div class="pd-record-actions">${action('查看详情','open',{kind:'pd-link',attrs:data('key',p.id)+' aria-label="查看详情 '+safe(p.name)+'"'})}</div></td></tr>
      ${p.skus.length?`<tr id="${innerId}" class="pd-sku-child" ${expanded?'':'hidden'}>
        <td class="pd-expand-col"></td><td class="pd-sku-child-content" colspan="6">${expanded?`<section class="pd-sku-child-panel" aria-label="${safe(p.name)}的 SKU 子列表">${skuTable(p)}</section>`:''}</td>
      </tr>`:''}`;
    }).join('');
    const footer=`<div class="pd-pagination pd-row pd-between"><span role="status">共 ${filtered.length} 条${filtered.length?' · '+(start+1)+'–'+Math.min(start+state.pageSize,filtered.length):''}</span><div class="pd-row">
      ${select('pageSize',[[6,'6 条 / 页'],[10,'10 条 / 页'],[20,'20 条 / 页']],state.pageSize,'aria-label="每页数量"')}
      ${action('','pager',{kind:'pd-icon',glyph:'chevron-left',attrs:'aria-label="上一页" '+data('key',-1)+(state.pageNum===1?' disabled':'')})}
      <span class="pd-tabular" aria-label="当前页">${state.pageNum} / ${pageCount}</span>
      ${action('','pager',{kind:'pd-icon',glyph:'chevron-right',attrs:'aria-label="下一页" '+data('key',1)+(state.pageNum===pageCount?' disabled':'')})}</div></div>`;
    work.querySelector('#pd-results').innerHTML=(rows?table([['<span class="pd-sr-only">展开 SKU</span>','pd-expand-col'],'商品 / 编码',['商品分类','pd-tertiary-col'],'SKU 数','状态',['更新时间','pd-secondary-col'],['操作','pd-right pd-smallhide']],rows):blank('没有匹配商品','可尝试更换搜索词或筛选条件。',action('清除筛选','reset',{kind:'pd-link'})))+footer;
    icons();
  }
  function productDetail() {
    const p=current();
    const isEnabled=p.status==='ENABLED';
    work.innerHTML=`<div class="pd-stack">
      <section class="pd-panel pd-pad pd-stack pd-archive" aria-labelledby="pd-archive-title">
        <header class="pd-archive-title">
          <div><div class="pd-row"><span class="pd-muted pd-mono">${safe(p.code)}</span>${badge(p.status)}${version(p)}</div><h1 id="pd-archive-title">${safe(p.name)}</h1></div>
          <div class="pd-record-actions">
            ${action('编辑资料','product-edit',{kind:'pd-link'})}
            ${action(isEnabled?'停用商品':'启用商品','product-status',{kind:'pd-link'})}
            ${action('删除商品','product-delete',{kind:'pd-link pd-link-danger'})}
          </div>
        </header>
        <div class="pd-archive-body">
          ${archivePictures(p.images)}
          <section class="pd-archive-fields" aria-labelledby="pd-archive-info">
            <h2 id="pd-archive-info">档案资料</h2>
            <dl class="pd-archive-meta">
              <div><dt>商品分类</dt><dd>${safe(catPath(p.catId))}</dd></div>
              <div><dt>品牌</dt><dd>${safe(p.brand||'—')}</dd></div>
              <div><dt>更新时间</dt><dd>${timestamp(p.updated)}</dd></div>
              <div><dt>排序</dt><dd>${safe(p.sort)}</dd></div>
            </dl>
            <div><h3>简要说明</h3><p class="pd-archive-description">${safe(p.description||'—')}</p></div>
          </section>
        </div>
      </section>
      <section class="pd-panel pd-detail-skus" aria-labelledby="pd-detail-sku-title">${detailSkus(p)}</section>
      <section class="pd-panel" aria-labelledby="pd-detail-specs-title">${detailSpecs(p)}</section>
    </div>`;
  }
  function archivePictures(images) {
    const main=cover(images);
    const mainIndex=images.indexOf(main);
    const picture=(img,i,label)=>`<button type="button" class="pd-photo-open" data-action="image-preview" ${data('image',i)} aria-label="${label}">${thumb(img)}</button>`;
    const thumbs=images.map((img,i)=>i===mainIndex?'':picture(img,i,'预览第 '+(i+1)+' 张商品图片')).join('');
    const content=main?`<div class="pd-archive-media"><div class="pd-detail-cover">${picture(main,mainIndex,'预览商品主图')}<span class="pd-imagelabel pd-badge pd-cover">主图</span></div>
      ${thumbs?`<div class="pd-archive-thumbs" aria-label="其他商品图片">${thumbs}</div>`:''}</div>`:
      `<div class="pd-archive-empty">${icon('package')}<span>暂无商品图片</span></div>`;
    return `<section aria-labelledby="pd-archive-pictures"><div class="pd-row pd-between"><h2 id="pd-archive-pictures">商品图片${images.length?` <span class="pd-badge pd-count">${images.length}</span>`:''}</h2>
      ${action('管理图片','images-edit',{kind:'pd-link'})}</div>${content}</section>`;
  }
  function skuTable(p) {
    const columns=['图片 / 货号 / 型号','规格','参考价格','当前库存','状态',['操作','pd-right']];
    const rows=ordered(p.skus).map(s=>{
      const args=data('key',s.id)+' '+data('pid',p.id);
      const statusLabel=s.status==='ENABLED'?'停用':'启用';
      const stock=action('库存','stock',{kind:'pd-link',attrs:args+' aria-label="设置库存 '+safe(s.code)+'"'});
      const rowActions=[
        action('编辑','sku-edit',{kind:'pd-link',attrs:args+' aria-label="编辑 SKU '+safe(s.code)+'"'}),
        stock,
        action('图片','sku-images-edit',{kind:'pd-link',attrs:args+' aria-label="管理 SKU 图片 '+safe(s.code)+'"'}),
        action(statusLabel,'sku-status',{kind:'pd-link',attrs:args+' aria-label="'+statusLabel+' SKU '+safe(s.code)+'"'}),
        action('删除','sku-delete',{kind:'pd-link pd-link-danger',attrs:args+' aria-label="删除 SKU '+safe(s.code)+'"'})
      ].join('');
      const spec=specRows(p,s).map(r=>`<span>${safe(r.name)} ${safe(r.value)}${r.unit?' '+safe(r.unit):''}</span>`).join('');
      return `<tr><td class="pd-sku-id"><div class="pd-sku-identity">
        <button type="button" class="pd-photo-open" data-action="sku-images" ${args} aria-label="查看 ${safe(s.code)} 的图片">${thumb(skuCover(p,s))}</button>
        <div><div class="pd-mono pd-sku-code">${safe(s.code)}</div><div class="pd-muted">${safe(s.model||'—')}</div></div>
      </div></td><td class="pd-sku-combination"><div class="pd-sku-specs">${spec||'<span class="pd-muted">默认规格</span>'}</div></td>
      <td class="pd-sku-pricing"><div class="pd-price-line"><span class="pd-muted pd-price-legend">采购</span>${moneyText(s.purchase,s.purchaseCurrency)}</div><div class="pd-price-line"><span class="pd-muted pd-price-legend">售价</span>${moneyText(s.sale,s.saleCurrency)}</div></td>
      <td class="pd-sku-stock pd-nowrap pd-tabular">${stockWithScale(s)}</td><td class="pd-sku-state">${badge(s.status)}</td>
      <td class="pd-sku-work"><div class="pd-record-actions">${rowActions}</div></td></tr>`;
    }).join('');
    return `<div class="pd-sku-table">${table(columns,rows)}</div>`;
  }
  function detailSkus(p) {
    const header=`<div class="pd-sectiontop pd-row pd-between"><h2 id="pd-detail-sku-title" class="pd-row">SKU 列表 <span class="pd-badge pd-count">${p.skus.length}</span></h2>${action('新增 SKU','sku-new',{kind:'pd-link',attrs:!p.dimensions.length&&p.skus.length?'disabled':''})}</div>`;
    return header+(p.status==='DISABLED'?'<div class="pd-warn" style="margin:0 15px 11px">当前商品已停用，所属 SKU 暂不出现在选品结果中。各 SKU 的启停状态继续保留。</div>':'')+(p.skus.length?skuTable(p):blank('暂无 SKU','添加实际经营的规格组合。'));
  }
  function detailSpecs(p) {
    const locked=p.skus.length>0 || businessUsed(p);
    const header=`<div class="pd-row pd-between"><h2 id="pd-detail-specs-title" class="pd-row">结构化规格 <span class="pd-badge pd-count">${p.dimensions.length}</span></h2>${action('新增维度','dimension-new',{kind:'pd-link',attrs:locked?'disabled':''})}</div>`;
    const items=ordered(p.dimensions).map(d=>`<section class="pd-dim"><div class="pd-row pd-between">
      <div class="pd-row"><h3>${safe(d.name)}</h3><span class="pd-badge">${d.type==='TEXT'?'文本':'数值'+(d.unitId?' · '+safe(unit(d.unitId)?.name||''):'')}</span></div>
      <div class="pd-record-actions">${action('编辑维度','dimension-edit',{kind:'pd-link',attrs:data('key',d.id)})}${action('新增候选值','value-new',{kind:'pd-link',attrs:data('key',d.id)})}</div></div>
      <div class="pd-row">${ordered(d.values).map(v=>action(safe(v.value)+(usedValue(p,d,v)?icon('lock-keyhole'):''),'value-edit',{kind:'pd-chip',attrs:data('key',d.id)+' '+data('val',v.id)+' aria-label="编辑候选值 '+safe(d.name+' '+v.value)+'"'})).join('')||'<span class="pd-muted">暂无候选值</span>'}</div></section>`).join('');
    return `<div class="pd-pad pd-stack">${header}${locked?note('已有 SKU 或业务引用。维度结构已锁定，可修正名称、排序和新增候选值。'):''}${items?'<div>'+items+'</div>':blank('暂无结构化规格',p.skus.length?'该商品使用一条默认 SKU。':'可新增维度后再建立 SKU。')}</div>`;
  }
  function gallery(images,mutable=false,source='') {
    if(!images.length) return blank('暂无图片');
    return `<div class="pd-gallery">${images.map((item,i)=>`<div class="pd-imagecard" ${mutable?'draggable="true" '+data('image',i):''}>
      ${mutable?thumb(item):`<button type="button" class="pd-photo-open" data-action="image-preview" ${data('source',source)} ${data('image',i)} aria-label="预览第 ${i+1} 张图片">${thumb(item)}</button>`}${item.cover?'<span class="pd-imagelabel pd-badge pd-cover">主图</span>':''}
      <div class="pd-imagebuttons"><span class="pd-muted">第 ${i+1} 张</span>${mutable?
        action('','image-move',{kind:'pd-link',glyph:'arrow-left',attrs:data('image',i)+' '+data('delta',-1)+` aria-label="图片 ${i+1} 左移" ${i===0?'disabled':''}`})+
        action('','image-move',{kind:'pd-link',glyph:'arrow-right',attrs:data('image',i)+' '+data('delta',1)+` aria-label="图片 ${i+1} 右移" ${i===images.length-1?'disabled':''}`})+
        (item.cover?'':action('设为主图','image-cover',{kind:'pd-link',attrs:data('image',i)+` aria-label="图片 ${i+1} 设为主图"`}))+
        action('','image-remove',{kind:'pd-link pd-link-danger',glyph:'trash-2',attrs:data('image',i)+` aria-label="移除图片 ${i+1}"`}):''}
      </div></div>`).join('')}</div>`;
  }
  const catCount = c => products.filter(p=>under(p.catId,c.id)).length;
  function tree(parent='',depth=0) {
    return ordered(categories.filter(c=>c.parent===parent)).map(c=>{
      const children=categories.some(child=>child.parent===c.id);
      const closed=state.collapsed.has(c.id);
      return `<div class="pd-tree-line" style="--depth:${depth}" ${state.catId===c.id?'aria-current="true"':''}>
        ${children?action('','category-fold',{kind:'pd-quiet pd-icon',glyph:closed?'chevron-right':'chevron-down',attrs:data('key',c.id)+` aria-expanded="${!closed}" aria-label="${closed?'展开':'折叠'} ${safe(c.name)}"`}):'<span class="pd-tree-gap"></span>'}
        ${action(icon('folder')+' '+safe(c.name)+' <span class="pd-muted">'+catCount(c)+'</span>','category-select',{kind:'pd-quiet pd-tree-item',attrs:data('key',c.id)})}</div>${children&&!closed?tree(c.id,depth+1):''}`;
    }).join('');
  }
  function categoryView() {
    const c=category(state.catId) || ordered(categories)[0];
    if(c) state.catId=c.id;
    const depth=c?ancestors(c.id).length:0;
    work.innerHTML=`<div class="pd-category-layout"><section class="pd-panel"><div class="pd-sectiontop"><h2>分类树</h2></div><div class="pd-tree">${tree()||'<div class="pd-muted">暂无分类</div>'}</div></section>
      <section class="pd-panel pd-pad pd-stack">${c?`<div class="pd-row pd-between"><div><h2>${safe(c.name)}</h2><p class="pd-muted">${safe(catPath(c.id))}</p></div>
      <div class="pd-record-actions">${action('新增子分类','category-new',{kind:'pd-link',attrs:data('key',c.id)+(depth>=3?' disabled':'')})}${action('编辑','category-edit',{kind:'pd-link',attrs:data('key',c.id)})}</div></div>
      ${meta([['分类编码',safe(c.code)],['层级',depth+' 级'],['排序',safe(c.sort)],['下级分类',categories.filter(child=>child.parent===c.id).length+' 个'],['关联商品',catCount(c)+' 款（含下级）']])}
      ${depth>=3?note('已达到第三级，可将商品直接归入此分类。'):''}
      <div><h3>备注</h3><p class="pd-muted">${safe(c.description||'暂无备注')}</p></div>
      <div class="pd-record-actions pd-record-actions-start">${action('查看分类商品','category-products',{kind:'pd-link',attrs:data('key',c.id)})}${action('删除分类','category-del',{kind:'pd-link pd-link-danger',attrs:data('key',c.id)})}</div>`:blank('选择分类','创建顶级分类后即可维护下级分类。')}</section></div>`;
  }
  function unitView() {
    work.innerHTML=`<div class="pd-panel"><form class="erp-filters" data-filter="units"><label><span>单位名称 / 编码</span><input type="search" name="unitQuery" value="${safe(state.unitQuery)}" placeholder="搜索单位名称或编码" autocomplete="off"></label><div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-action="reset-units">重置</button></div></form><div id="pd-unit-results"></div></div>`;
    renderUnits();
  }
  function unitReferences(u) {
    return products.reduce((res,p)=>{
      res.sku+=p.skus.filter(s=>s.unitId===u.id).length;
      res.spec+=p.dimensions.filter(d=>d.unitId===u.id).length;
      return res;
    },{sku:0,spec:0});
  }
  function renderUnits() {
    const filtered=ordered(units.filter(u=>matches(u.name,state.unitQuery)||matches(u.code,state.unitQuery)));
    const rows=filtered.map(u=>{
      const count=unitReferences(u);
      return `<tr><td><strong>${safe(u.name)}</strong></td><td class="pd-mono">${safe(u.code)}</td><td class="pd-tabular">${u.sort}</td><td class="pd-secondary-col">${count.sku} 条 SKU · ${count.spec} 个规格</td>
      <td><div class="pd-record-actions">${action('编辑','unit-edit',{kind:'pd-link',attrs:data('key',u.id)+' aria-label="编辑单位 '+safe(u.name)+'"'})}${action('删除','unit-del',{kind:'pd-link pd-link-danger',attrs:data('key',u.id)+' aria-label="删除单位 '+safe(u.name)+'"'})}</div></td></tr>`;
    }).join('');
    work.querySelector('#pd-unit-results').innerHTML=(rows?table(['单位名称','编码','排序',['使用情况','pd-secondary-col'],['操作','pd-right']],rows):blank('没有匹配单位'))+`<div class="pd-pagination" role="status">共 ${filtered.length} 个单位</div>`;
    icons();
  }
  function productFields(p,editing=false) {
    return `<div class="pd-grid">
      ${label('商品名称',field('name',p.name,'required maxlength="256" placeholder="例如 两门金属衣柜"'),'',true)}
      ${label('商品编码',field('code',p.code,'required maxlength="64" '+(editing?'disabled':'placeholder="例如 CAB-002"')),editing?'创建后固定。':'',true)}
      ${label('商品分类',select('catId',catOptions(),p.catId,'required'),'可归入任意有效层级。',true)}
      ${label('品牌',field('brand',p.brand,'maxlength="128" placeholder="选填"'))}
      ${editing?'':label('商品状态',select('status',statuses,p.status))}
      ${label('排序',field('sort',p.sort,'type="number" min="0" step="1" required'))}
      <div class="pd-all">${label('简要说明',`<textarea name="description" maxlength="2048" rows="3" placeholder="选填">${safe(p.description)}</textarea>`)}</div>
    </div>`;
  }
  function imageEditor(imgs,owner='商品') {
    return `<div class="pd-stack pd-image-editor">
      <div class="pd-editable-gallery">${gallery(imgs,true)}</div>
      <label class="pd-file"><span>添加${owner}图片</span><input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp"><small class="pd-muted">可选择多张，拖动或使用箭头排序。</small></label>
      <div class="pd-row pd-between"><small class="pd-muted">移除主图后，按新顺序由第一张补位。</small>
      ${action('清空图片','image-clear',{kind:'pd-link',attrs:imgs.length?'':'hidden'})}</div>
    </div>`;
  }
  function priceFields(s,attrs='') {
    const group=(key,title,caption)=>{
      const hasPrice=s[key]!=='' || s[key+'Currency']!=='';
      return `<fieldset class="pd-price-group"><legend>${title}</legend><div class="pd-price-pair">
        ${label(caption+'金额',field(key,s[key],attrs+' inputmode="decimal" placeholder="选填"'))}
        ${label(caption+'币种',select(key+'Currency',currencyOptions,s[key+'Currency'],attrs))}
      </div>${action(key==='purchase'?'清除采购价':'清除售价','clear-price',{kind:'pd-link',attrs:data('key',key)+(hasPrice?'':' disabled')})}</fieldset>`;
    };
    return `<div class="pd-price-fields pd-all">${group('purchase','参考采购价','采购')}${group('sale','参考售价','售价')}</div>`;
  }
  function validatePrices(values,prefix='') {
    const pair=(key,caption)=>{
      const amount=numeric(values[key],6,prefix+caption,true);
      const currency=values[key+'Currency']||'';
      if(amount===''&&currency) throw Error(prefix+caption+'：请填写金额，或同时清除币种。');
      if(amount!==''&&!moneyFormats.has(currency)) throw Error(prefix+caption+'：请选择人民币或新台币。');
      return [amount,currency];
    };
    return prices(...pair('purchase','参考采购价'),...pair('sale','参考售价'));
  }
  function renderWizard() {
    const d=state.draft;
    const multi=d.mode==='multi';
    const choosing=multi&&state.step===2;
    const editing=state.step===(multi?3:2);
    const sections=[
      () => `<div class="pd-editor-grid"><section class="pd-panel pd-pad pd-stack"><h2>基本资料</h2>${productFields(d)}</section><section class="pd-panel pd-pad pd-stack"><h2>商品图片</h2>${imageEditor(d.images)}</section></div>`,
      () => `<section class="pd-panel pd-pad pd-stack"><div><h2>设置规格</h2><p class="pd-muted">有多种颜色或尺寸时，用结构化规格定义 SKU。</p></div>
        <div class="pd-grid">${[['single','无规格','创建一条默认 SKU'],['multi','多规格','按候选值预览可经营的组合']].map(([value,title,desc])=>`<label class="pd-mode"><input name="specMode" type="radio" value="${value}" ${d.mode===value?'checked':''}><span><strong>${title}</strong><br><small class="pd-muted">${desc}</small></span></label>`).join('')}</div>
        ${d.mode==='multi'?`<div class="pd-row pd-between"><h3>规格维度</h3>${action('新增维度','draft-dim-add',{kind:'pd-link'})}</div>
        <div>${ordered(d.dimensions).map(draftDimension).join('')||blank('还没有规格维度','可添加颜色、宽度等维度。',action('填入示例规格','preset-specs',{kind:'pd-link'}))}</div>
        ${note('生成组合后，先勾选需要建立 SKU 的组合。')}`:note('系统会为这个商品建立一条默认 SKU。')}
      </section>`,
      () => choosing?chooseCombinationsStep(d):`<section class="pd-panel pd-pad pd-stack"><h2>默认 SKU</h2>
        <div>${d.skus.map(s=>draftSkuRow(d,s,false)).join('')}</div></section>`,
      () => multiDraftContent(d)
    ];
    const nextLabel=editing?'保存商品':choosing?'下一步 · 填写 SKU':state.step===1&&multi?'生成规格组合':'下一步';
    const disabled=(choosing||editing)&&!selectedDrafts(d).length;
    work.innerHTML=`<form id="pd-wizard" novalidate class="pd-stack">${sections[state.step]()}<div id="pd-wizard-error" class="pd-error" role="alert" hidden></div>
      <div class="pd-row pd-editorfooter"><div>${state.step?action('上一步','wizard-prev',{glyph:'arrow-left'}):''}</div><button type="button" data-action="commit" class="pd-action pd-primary" ${disabled?'disabled':''}>${nextLabel}${icon(editing?'check':'arrow-right')}</button></div></form>`;
  }
  function draftDimension(d) {
    const attrs=data('dim',d.id);
    return `<section class="pd-dim">${`<div class="pd-grid">
      ${label('维度名称',field('name',d.name,attrs+' maxlength="64" placeholder="例如 颜色"'),'',true)}
      ${label('值类型',select('type',[['TEXT','文本'],['NUMBER','数值']],d.type,attrs))}
      ${d.type==='NUMBER'?label('数值单位',select('unitId',unitOptions('无单位'),d.unitId,attrs)):''}
      ${label('排序',field('sort',d.sort,attrs+' type="number" min="0" step="1"'))}</div>`}
      ${label('候选值',field('tokens',d.tokens,attrs+' placeholder="'+(d.type==='NUMBER'?'例如 900、1200':'例如 灰色、白色')+'"'),'多个候选值用逗号或顿号分隔。',true)}
      <div>${action('移除维度','draft-dim-remove',{kind:'pd-link pd-link-danger',attrs:data('key',d.id)})}</div></section>`;
  }
  const draftSku = picks => ({id:id(),picks,code:'',model:'',unitId:'',...prices('','','',''),images:[],stock:'',quantityScale:0,status:'ENABLED',sort:0,selected:false,version:0});
  const comboKey = picks => JSON.stringify(Object.entries(picks).sort(([a],[b])=>a.localeCompare(b)));
  function combinations(dimensions,chosen) {
    let results=[{}];
    for(const d of ordered(dimensions)) {
      const values=ordered(d.values).filter(v=>!chosen||chosen[d.id]?.includes(v.id));
      if(!values.length) throw Error('请为「'+d.name+'」至少选择一个候选值。');
      if(results.length*values.length>1000) throw Error('一次最多预览 1000 个组合，请减少候选值。');
      results=results.flatMap(r=>values.map(v=>({...r,[d.id]:v.id})));
    }
    return results;
  }
  function draftSkuRow(p,s,selectable) {
    const attrs=data('draft-sku',s.id);
    const check=selectable?`<label class="pd-row"><input type="checkbox" name="selected" ${attrs} ${s.selected?'checked':''}><strong>${formatSpecs(p,s)}</strong></label>`:`<strong>${formatSpecs(p,s)}</strong>`;
    return `<section class="pd-variantrow"><div class="pd-skuheader">${check}</div><div class="pd-stack" data-sku-fields="${s.id}" ${s.selected?'':'hidden'}>
      ${draftSkuFields(s,attrs)}
      ${draftSkuImages(s)}
    </div></section>`;
  }

  const draftPageSize = 12;
  const fillPageSize = 10;
  function draftPagination(page,total,command,labelText,size=draftPageSize) {
    const last = Math.max(1,Math.ceil(total/size));
    if(last===1) return '';
    const control=(text,delta,disabled)=>action(text,command,{kind:'pd-quiet',attrs:data('key',delta)+
      ' aria-label="'+safe(labelText+text)+'"'+(disabled?' disabled':'')});
    return `<div class="pd-row pd-draft-pagination" aria-label="${labelText}分页">
      ${control('上一页',-1,page===1)}<span class="pd-tabular">${page} / ${last}</span>${control('下一页',1,page===last)}</div>`;
  }

  const selectedDrafts = d => d.skus.filter(s=>s.selected);
  function combinationPicker(d,turn,page,checked) {
    const dimensions=ordered(d.dimensions);
    const start=(page-1)*draftPageSize;
    const names=new Map(dimensions.map(dim=>[dim.id,new Map(dim.values.map(v=>[v.id,v.value]))]));
    const rows=d.skus.slice(start,start+draftPageSize).map(s=>{
      const specs=specText(d,s);
      const cells=dimensions.map(dim=>`<span>${safe(names.get(dim.id).get(s.picks[dim.id])||'—')}${dim.unitId?' <small class="pd-muted">'+safe(unit(dim.unitId)?.name||'')+'</small>':''}</span>`).join('');
      return `<label class="pd-combo-line" ${data('combo-row',s.id)}><input type="checkbox" name="comboChoice" value="${s.id}" aria-label="选择组合 ${safe(specs)}" ${checked(s)?'checked':''}>
        ${cells}</label>`;
    }).join('');
    return `<div class="pd-combo-table" style="--pd-combo-cols:${dimensions.length}"><div class="pd-combo-head" aria-hidden="true"><span>选择</span>${dimensions.map(dim=>`<span>${safe(dim.name)}</span>`).join('')}</div>${rows}</div>
      <div class="pd-pagination pd-row pd-between"><span>第 ${start+1}–${Math.min(d.skus.length,start+draftPageSize)} 条 · 共 ${d.skus.length} 个组合</span>
        ${draftPagination(page,d.skus.length,turn,'规格组合')}</div>`;
  }
  function chooseCombinationsStep(d) {
    return `<section class="pd-panel pd-draft-panel" aria-labelledby="pd-combo-title">
      <div class="pd-pad pd-row pd-between"><div><h2 id="pd-combo-title">选择规格组合</h2>
        <p class="pd-muted">勾选要建立 SKU 的组合。</p></div><span id="pd-combo-count" class="pd-badge pd-combo-count" role="status">已选 ${selectedDrafts(d).length} / ${d.skus.length}</span></div>
      <div id="pd-combo-results">${combinationPicker(d,'wizard-combo-page',d.comboPage,s=>s.selected)}</div></section>`;
  }
  function adjustCombinationsModal() {
    const d=state.draft;
    const m=modal;
    return modalContents('调整规格组合',`<div class="pd-row pd-between"><p class="pd-muted">确认后，填写页会按勾选结果更新。</p>
      <span id="pd-combo-count" class="pd-badge pd-combo-count" role="status">已选 ${m.selected.size} / ${d.skus.length}</span></div>
      <div id="pd-combo-results">${combinationPicker(d,'modal-combo-page',m.page,s=>m.selected.has(s.id))}</div>`,
      {wide:true,submit:'确认组合'});
  }
  function changeCombination(el) {
    const d=state.draft;
    if(modal?.type==='draft-combos') {
      if(el.checked) modal.selected.add(el.value);
      else modal.selected.delete(el.value);
      dialog.querySelector('#pd-combo-count').textContent='已选 '+modal.selected.size+' / '+d.skus.length;
      return;
    }
    const sku=d.skus.find(s=>s.id===el.value);
    sku.selected=el.checked;
    if(!el.checked) d.expandedSkus.delete(sku.id);
    d.dirty=true;
    const count=selectedDrafts(d).length;
    work.querySelector('#pd-combo-count').textContent='已选 '+count+' / '+d.skus.length;
    work.querySelector('.pd-editorfooter [data-action="commit"]').disabled=count===0;
  }
  function applyCombinationSelection() {
    const d=state.draft;
    for(const s of d.skus) {
      s.selected=modal.selected.has(s.id);
      if(!s.selected) d.expandedSkus.delete(s.id);
    }
    d.skuPage=1;
    finishDraftChange('已更新为 '+selectedDrafts(d).length+' 条 SKU。',()=>work.querySelector('[data-action="draft-combos"]')?.focus({preventScroll:true}));
  }
  function shiftComboPage(command,delta) {
    const d=state.draft;
    const inModal=command==='modal-combo-page';
    const host=inModal?dialog:work;
    const page=inModal?(modal.page+=delta):(d.comboPage+=delta);
    host.querySelector('#pd-combo-results').innerHTML=combinationPicker(d,command,page,s=>inModal?modal.selected.has(s.id):s.selected);
    host.querySelector('.pd-draft-pagination button:not(:disabled)')?.focus({preventScroll:true});
    icons();
  }
  function multiDraftContent(d) {
    const selected=selectedDrafts(d).length;
    return `<section class="pd-panel pd-draft-panel" aria-labelledby="pd-draft-heading">
      <div class="pd-pad pd-row pd-between"><div><h2 id="pd-draft-heading">填写 SKU</h2>
        <p class="pd-muted">已添加 <strong>${selected}</strong> 条 SKU · 点击一行展开填写</p></div>
        <div class="pd-record-actions">
          ${action('调整规格组合','draft-combos',{kind:'pd-link'})}
          ${action('批量填充数据','draft-fill',{kind:'pd-link',attrs:selected?'':'disabled'})}
        </div></div>
      <div id="pd-draft-grid">${draftGrid(d)}</div></section>`;
  }
  function draftSummary(s) {
    return `<span class="pd-inline-identity"><span class="pd-mono">${safe(s.code||'待填写')}</span>${s.model?`<small class="pd-muted">${safe(s.model)}</small>`:''}</span>
      <span class="pd-inline-units">${safe(unit(s.unitId)?.name||'—')} <small class="pd-muted">${safe(s.quantityScale)} 位小数</small></span>
      <span class="pd-inline-price"><span class="pd-muted">采购</span> ${moneyText(s.purchase,s.purchaseCurrency)}<br><span class="pd-muted">售价</span> ${moneyText(s.sale,s.saleCurrency)}</span>
      <span class="pd-inline-stock pd-tabular">${safe(normalizeQuantity(s.stock)||'0')}</span>
      <span class="pd-inline-state">${badge(s.status)}</span>`;
  }
  function draftSkuImages(s) {
    return `<section class="pd-stack pd-draft-images" ${data('sku-gallery',s.id)}>
      <h3>SKU 图片<span class="pd-draft-image-count">${s.images.length?' · '+s.images.length+' 张':''}</span></h3>
      ${imageEditor(s.images,'SKU ')}</section>`;
  }
  function draftGrid(d) {
    const active=selectedDrafts(d);
    if(!active.length) return blank('还没有 SKU','请通过「调整规格组合」添加需要的组合。');
    const start=(d.skuPage-1)*draftPageSize;
    const rows=active.slice(start,start+draftPageSize).map(s=>`<details class="pd-inline-draft" ${data('inline-sku',s.id)} ${d.expandedSkus.has(s.id)?'open':''}>
      <summary class="pd-inline-line" aria-label="编辑 SKU ${safe(specText(d,s))}">
        <span class="pd-inline-caret" aria-hidden="true">${icon('chevron-right')}</span>
        <span class="pd-inline-spec">${formatSpecs(d,s)}</span>
        <span class="pd-inline-values" data-draft-summary>${draftSummary(s)}</span>
      </summary>
      <div class="pd-inline-editor">
        <div class="pd-error" role="alert" data-inline-sku-error hidden></div>
        <div class="pd-inline-fields">${draftSkuFields(s,data('draft-sku',s.id))}${draftSkuImages(s)}</div>
      </div></details>`).join('');
    return `<div class="pd-inline-head pd-inline-line" aria-hidden="true"><span></span><span>规格组合</span><span>SKU 货号 / 型号</span>
      <span>单位 / 精度</span><span>参考价格</span><span>初始库存</span><span>状态</span></div>${rows}
      <div class="pd-pagination pd-row pd-between"><span>第 ${start+1}–${Math.min(active.length,start+draftPageSize)} 条 · 共 ${active.length} 条 SKU</span>
      ${draftPagination(d.skuPage,active.length,'draft-page','SKU 草稿')}</div>`;
  }
  function setDraftPage(page) {
    const d=state.draft;
    d.skuPage=page;
    work.querySelector('#pd-draft-grid').innerHTML=draftGrid(d);
    icons();
  }


  function draftSkuFields(s,attrs='') {
    return `<div class="pd-grid pd-sku-grid">${label('SKU 货号',field('code',s.code,attrs+' maxlength="64" placeholder="必填"'),'',true)}
      ${label('计量单位',select('unitId',unitOptions(),s.unitId,attrs),'',true)}
      ${label('数量小数位',select('quantityScale',quantityScaleOptions,s.quantityScale,attrs))}
      ${label('初始库存',field('stock',s.stock,attrs+' '+quantityInputMode(s.quantityScale)+' placeholder="默认 0"'),`<span data-quantity-hint>${quantityHint(s.quantityScale)}</span>`)}
      ${label('型号',field('model',s.model,attrs+' maxlength="128" placeholder="选填"'))}
      ${label('SKU 状态',select('status',statuses,s.status,attrs))}
      ${label('排序',field('sort',s.sort,attrs+' inputmode="numeric" placeholder="默认 0"'))}
      ${priceFields(s,attrs)}</div>`;
  }
  const fillTitles={
    codePrefix:'SKU 编码',modelPrefix:'型号',unitId:'计量单位',quantityScale:'数量小数位',
    stock:'初始库存',purchase:'参考采购价和币种',sale:'参考售价和币种',status:'状态',sort:'排序',images:'SKU 图片'
  };
  function fillTemplatePanel() {
    const d=state.draft;
    const emptyPrice=prices('','','','');
    const dimensions=ordered(d.dimensions).map((dim,index)=>label(safe(dim.name),
      select('group'+index,[['','全部'],...ordered(dim.values).map(v=>[v.id,v.value+(dim.unitId?' '+(unit(dim.unitId)?.name||''):'')])],
        '',data('fill-dim',dim.id)))).join('');
    const keep=[['','保留原值']];
    return modalContents('批量填充 SKU 数据',`<div class="pd-fill-layout">
      <div class="pd-fill-form">
        <section class="pd-stack" aria-labelledby="pd-fill-range-title">
          <div><h3 id="pd-fill-range-title">匹配规格</h3><p class="pd-muted">只匹配已添加的 SKU。留空的维度匹配所有候选值。</p></div>
          <div class="pd-fill-dimensions">${dimensions}</div>
        </section>
        <section class="pd-stack pd-fill-section" aria-labelledby="pd-fill-fields-title">
          <div><h3 id="pd-fill-fields-title">填充字段</h3><p class="pd-muted">留空保留各行原值，填 0 会覆盖。编码与型号各自加上同一行序号。</p></div>
          <div class="pd-fill-two">
            ${label('SKU 编码前缀',field('codePrefix','','placeholder="例如 SKU-B"'))}
            ${label('型号前缀',field('modelPrefix','','placeholder="例如 M-B"'))}
          </div>
          <div class="pd-fill-dimensions">
            ${label('计量单位',select('unitId',unitOptions('保留原值'),''))}
            ${label('数量小数位',select('quantityScale',[...keep,...quantityScaleOptions],''))}
            ${label('初始库存',field('stock','','inputmode="decimal" placeholder="保留原值"'))}
            ${label('SKU 状态',select('status',[...keep,...statuses],''))}
            ${label('排序',field('sort','','inputmode="numeric" placeholder="保留原值"'))}
          </div>
          ${priceFields(emptyPrice)}
        </section>
        <section class="pd-stack pd-fill-section pd-fill-image-editor" aria-labelledby="pd-fill-images-title">
          <div><h3 id="pd-fill-images-title">SKU 图片</h3><p class="pd-muted">添加图片时整组替换，可设置主图。留空保留各行原图。</p></div>
          ${imageEditor(modal.images,'SKU ')}
        </section>
      </div>
      <section class="pd-fill-preview" aria-labelledby="pd-fill-preview-title">
        <div class="pd-row pd-between"><h3 id="pd-fill-preview-title">填充预览</h3>
          <span class="pd-badge pd-fill-count" id="pd-fill-count" role="status"></span></div>
        <div class="pd-stack" id="pd-fill-summary"></div>
        <div id="pd-fill-results"></div>
      </section></div>`,{fill:true,submit:'应用到草稿'});
  }
  function numbered(prefix,index) {
    return prefix+'-'+String(index+1).padStart(2,'0');
  }
  function fillPatch(form,images) {
    const values=valueForm(form);
    const patch={};
    const fields=[];
    for(const key of Object.keys(fillTitles)) {
      if(key==='images') {
        if(!images.length) continue;
        patch.images=images;
      } else if(key==='purchase'||key==='sale') {
        const amount=values[key].trim();
        const currency=values[key+'Currency'];
        if(!amount&&!currency) continue;
        patch[key]=amount;
        patch[key+'Currency']=currency;
      } else {
        const value=values[key].trim();
        if(!value) continue;
        patch[key]=value;
      }
      fields.push(key);
    }
    return {patch,fields};
  }
  function checkDraftLengths(s) {
    if(String(s.code).trim().length>64) throw Error('SKU 编码最长 64 字。');
    if(String(s.model).trim().length>128) throw Error('型号最长 128 字。');
  }
  function checkDraftValues(s) {
    checkDraftLengths(s);
    const quantityScale=readQuantityScale(s.quantityScale);
    parseQuantity(s.stock,quantityScale,'初始库存');
    validatePrices(s);
    if(s.unitId&&!unit(s.unitId)) throw Error('请选择有效的计量单位。');
    order(s.sort);
  }
  function codeOwners(rows) {
    const entries=new Map();
    for(const row of rows) {
      const code=String(row.code).trim();
      if(!code) continue;
      if(!entries.has(code)) entries.set(code,[]);
      entries.get(code).push(row);
    }
    return entries;
  }
  function duplicateDraftCode(d, row, owners) {
    const other=owners.get(row.code.trim())?.find(s=>s.id!==row.id);
    return other?'SKU 编码「'+row.code.trim()+'」与「'+specText(d,other)+'」重复。':'';
  }
  function fillProposal(d,filters,patch,fields) {
    const {codePrefix,modelPrefix,...shared}=patch;
    const rows=[];
    const merged=selectedDrafts(d).map((s,index)=>{
      if(!filters.every(([dimId,valueId])=>s.picks[dimId]===valueId)) return s;
      const after={...s,...shared};
      if(codePrefix) after.code=numbered(codePrefix,rows.length);
      if(modelPrefix) after.model=numbered(modelPrefix,rows.length);
      rows.push({before:s,after,index,error:''});
      return after;
    });
    const owners=codeOwners(merged);
    let errorCount=0;
    let overwrite=0;
    for(const row of rows) {
      try {
        checkDraftValues(row.after);
        const duplicate=duplicateDraftCode(d,row.after,owners);
        if(duplicate) throw Error(duplicate);
      } catch(error) {
        row.error=error.message;
        errorCount++;
      }
      if(fields.some(key=>willOverwrite(row,key))) overwrite++;
    }
    return {rows,errorCount,overwrite};
  }
  function willOverwrite({before,after},key) {
    if(key==='codePrefix') key='code';
    if(key==='modelPrefix') key='model';
    if(key==='images') return before.images.length>0;
    if(key==='purchase'||key==='sale') {
      const currency=key+'Currency';
      return (before[key]!==''||before[currency]!=='')&&(before[key]!==after[key]||before[currency]!==after[currency]);
    }
    return before[key]!==''&&String(before[key])!==String(after[key]);
  }
  function fillModel(form) {
    const d=state.draft;
    const chosen=[...form.querySelectorAll('[data-fill-dim]')].filter(el=>el.value);
    const filters=chosen.map(el=>[el.dataset.fillDim,el.value]);
    const range=chosen.map(el=>d.dimensions.find(dim=>dim.id===el.dataset.fillDim).name+' '+el.selectedOptions[0].textContent).join(' · ');
    const {patch,fields}=fillPatch(form,modal.images);
    return {range,fields,...fillProposal(d,filters,patch,fields)};
  }
  function renderFillPreview(page=1) {
    const form=dialog.querySelector('#pd-modal-form');
    if(!form) return;
    const {range,fields,rows,errorCount,overwrite}=fillModel(form);
    modal.previewPage=Math.max(1,Math.min(page,Math.ceil(rows.length/fillPageSize)));
    const total=rows.length;
    dialog.querySelector('#pd-fill-count').textContent='命中 '+total+' 条';
    const warning=errorCount&&fields.length?`<div class="pd-warn" role="alert">${errorCount} 条命中行存在错误。请修改模板后应用。</div>`:'';
    dialog.querySelector('#pd-fill-summary').innerHTML=`<p class="pd-fill-range">${safe(range||'全部已添加 SKU')}</p>
      <div><p class="pd-muted">将填充的字段</p>
      ${fields.length?`<div class="pd-row pd-fill-tags">${fields.map(key=>`<span class="pd-badge">${fillTitles[key]}</span>`).join('')}</div>`:
        '<p>填写任一字段以预览变更。</p>'}</div>
      ${overwrite?`<div class="pd-warn">${overwrite} 条命中行将覆盖已有值。</div>`:''}${warning}`;
    const start=(modal.previewPage-1)*fillPageSize;
    const current=rows.slice(start,start+fillPageSize);
    const valueCell=(row,key)=>`<div class="pd-mono">${safe(row.after[key]||'—')}</div>${row.before[key]&&row.before[key]!==row.after[key]?
      `<div class="pd-muted pd-fill-previous">原值 ${safe(row.before[key])}</div>`:''}`;
    const lines=current.map((row,i)=>`<tr><td class="pd-tabular">${start+i+1}</td><td>${formatSpecs(state.draft,row.after)}
      ${row.error&&fields.length?`<div class="pd-fill-row-error">${safe(row.error)}</div>`:''}</td>
      <td>${valueCell(row,'code')}</td><td>${valueCell(row,'model')}</td></tr>`).join('');
    dialog.querySelector('#pd-fill-results').innerHTML=total?table(['序号','规格组合','SKU 编码','型号'],lines)+
      draftPagination(modal.previewPage,total,'fill-page','预览',fillPageSize):'<div class="pd-fill-empty">已添加的 SKU 中没有匹配的组合。</div>';
    dialog.querySelector('[data-action="commit"]').disabled=!total||!fields.length||!!errorCount;
  }
  function finishDraftChange(message,after) {
    closeModal(false);
    state.draft.dirty=true;
    render();
    after?.();
    if(message) notify(message);
  }
  function applyFill(form) {
    const {rows,fields,errorCount}=fillModel(form);
    if(!rows.length||!fields.length||errorCount) throw Error('请检查匹配范围、填充字段和预览错误。');
    const d=state.draft;
    for(const {before,after} of rows) {
      Object.assign(before,after);
      if(fields.includes('images')) before.images=copy(normalCover(after.images));
    }
    d.skuPage=Math.floor(rows[0].index/draftPageSize)+1;
    finishDraftChange('已填充 '+rows.length+' 条 SKU 草稿。',()=>work.querySelector('[data-action="draft-fill"]')?.focus({preventScroll:true}));
  }
  function numeric(value,scale,caption,optional=false,signed=false) {
    const text=String(value??'').trim();
    if(!text && optional) return '';
    const val=text||'0';
    const pattern=signed?/^-?\d{1,14}(\.\d+)?$/:/^\d{1,14}(\.\d+)?$/;
    if(!pattern.test(val)) throw Error(caption+(signed?'须为数字，最多 14 位整数。':'须为非负数，最多 14 位整数。'));
    const [whole,part='']=val.split('.');
    if(part.length>scale) throw Error(caption+'最多允许 '+scale+' 位小数。');
    const trimmed=whole.replace(/^(-?)0+(?=\d)/,'$1');
    return trimmed+(part?'.'+part:'');
  }
  const numericKey = v => String(v).replace(/(\.\d*?[1-9])0+$/,'$1').replace(/\.0+$/,'').replace(/^-0$/,'0');
  function normalizeQuantity(value) {
    const text=String(value??'').trim();
    return /^\d+(?:\.\d+)?$/.test(text)?numericKey(text):text;
  }
  function readQuantityScale(value,fallback=0) {
    if(value===undefined||value==='') return fallback;
    if(!/^[0-6]$/.test(String(value))) throw Error('数量小数位须为 0～6。');
    return Number(value);
  }
  function parseQuantity(value,scale,caption) {
    return numeric(normalizeQuantity(value),scale,caption);
  }
  const order = v => {
    const n=String(v??'').trim()||'0';
    if(!/^\d+$/.test(n)||Number(n)>2147483647) throw Error('排序必须是 0 至 2147483647 之间的整数。');
    return Number(n);
  };
  const requiredText=(v,label)=>{const t=String(v??'').trim(); if(!t)throw Error('请填写'+label+'。'); return t;};
  const newCode=(v,type,labelText,seen=usedCodes[type])=>{
    const code=requiredText(v,labelText);
    if(seen.has(code)) throw Error(labelText+'「'+code+'」已使用。');
    return code;
  };
  function validateBasics(obj,creating) {
    const name=requiredText(obj.name,'商品名称');
    if([...name].length>256) throw Error('商品名称最多 256 个字符。');
    const code=creating?newCode(obj.code,'product','商品编码'):obj.code;
    if(creating&&[...code].length>64) throw Error('商品编码最多 64 个字符。');
    const brand=String(obj.brand||'').trim();
    if([...brand].length>128) throw Error('品牌最多 128 个字符。');
    const description=String(obj.description||'').trim();
    if([...description].length>2048) throw Error('简要说明最多 2048 个字符。');
    return {name,code,
      catId:category(obj.catId)?obj.catId:(()=>{throw Error('请选择商品分类。');})(),brand,
      description,status:obj.status,sort:order(obj.sort)};
  }
  function validateDimensions(dims) {
    const names=new Set();
    return dims.map(d=>{
      const name=requiredText(d.name,'维度名称');
      if(names.has(name)) throw Error('规格维度「'+name+'」重复。');
      names.add(name);
      const unique=new Set();
      const tokens=String(d.tokens||'').split(/[,，、\n]/).map(v=>v.trim()).filter(Boolean);
      if(!tokens.length) throw Error('请为「'+name+'」添加候选值。');
      const values=tokens.map((token,i)=>{
        const value=d.type==='NUMBER'?numericKey(numeric(token,6,'「'+name+'」的候选值',false,true)):token;
        if(unique.has(value)) throw Error('「'+name+'」中的候选值「'+value+'」重复。');
        unique.add(value);
        return {id:d.id+'-'+value,value,sort:i};
      });
      return {...d,name,sort:order(d.sort),unitId:d.type==='NUMBER'?d.unitId:'',values};
    });
  }
  function validateSkuList(p,drafts,existing=[]) {
    const selected=drafts.filter(s=>s.selected);
    if(!selected.length) throw Error('请至少选择一条 SKU。');
    const codes=new Set(usedCodes.sku);
    const combos=new Set(existing.map(s=>comboKey(s.picks)));
    return selected.map(s=>{
      try {
        const caption=specText(p,s);
        checkDraftLengths(s);
        const code=newCode(s.code,'sku','SKU 货号',codes);
        codes.add(code);
        const u=unit(s.unitId);
        if(!u) throw Error('请为「'+code+'」选择计量单位。');
        const key=comboKey(s.picks);
        if(combos.has(key)) throw Error('规格组合「'+caption+'」已存在。');
        combos.add(key);
        const priceValues=validatePrices(s,'「'+code+'」的');
        const quantityScale=readQuantityScale(s.quantityScale);
        const stock=parseQuantity(s.stock,quantityScale,'「'+code+'」的库存');
        const saved=sku(s.id,code,String(s.model||'').trim(),u.id,stock,priceValues,s.picks,s.status,0,copy(normalCover(s.images)));
        return {...saved,quantityScale,sort:order(s.sort)};
      } catch(error) {
        error.skuId=s.id;
        throw error;
      }
    });
  }
  function wizardSubmit() {
    const d=state.draft;
    if(state.step===0) {
      Object.assign(d,validateBasics(d,true));
      state.step++;
      render();
      showPageStart();
      return;
    }
    if(state.step===1) {
      if(d.mode==='multi'&&!d.dimensions.length) throw Error('请添加至少一个规格维度，或选择无规格。');
      if(d.mode==='multi') d.dimensions=validateDimensions(d.dimensions);
      const choices=combinations(d.mode==='multi'?d.dimensions:[]);
      const drafted=new Map(d.skus.map(s=>[comboKey(s.picks),s]));
      d.skus=choices.map(choice=>drafted.get(comboKey(choice))||{...draftSku(choice),selected:d.mode==='single'});
      d.comboPage=1;
      d.skuPage=1;
      state.step++;
      render();
      showPageStart();
      return;
    }
    if(d.mode==='multi'&&state.step===2) {
      if(!selectedDrafts(d).length) throw Error('请至少勾选一个规格组合。');
      d.skuPage=1;
      state.step++;
      render();
      showPageStart();
      return;
    }
    const basics=validateBasics(d,true);
    const finalDims=d.mode==='multi'?d.dimensions:[];
    const finalSkus=validateSkuList({dimensions:finalDims},d.skus);
    const p=product(id(),basics.code,basics.name,basics.catId,basics.brand,basics.description,copy(normalCover(d.images)),copy(finalDims),finalSkus,basics.status,0,now(),basics.sort);
    products.push(p);
    usedCodes.product.add(p.code);
    finalSkus.forEach(s=>usedCodes.sku.add(s.code));
    state.draft=null;
    detail(p.id);
    notify('已创建商品及 '+finalSkus.length+' 条 SKU。');
  }
  function createDraft() {
    state.draft={name:'',code:'',catId:state.category,brand:'',description:'',status:'ENABLED',sort:0,mode:'single',images:[],dimensions:[],skus:[],skuPage:1,comboPage:1,expandedSkus:new Set(),dirty:false};
    state.step=0;
    go('new');
  }
  function notify(message) {
    clearTimeout(toastTimer);
    toast.hidden=false;
    toast.innerHTML=`<span>${icon('circle-check')} ${safe(message)}</span>${action('','hide-toast',{kind:'pd-quiet pd-icon',glyph:'x',attrs:'aria-label="关闭提示"'})}`;
    icons();
    toastTimer=setTimeout(()=>{toast.hidden=true;},6000);
  }
  function openModal(type,details={}) {
    modal={type,...details,error:''};
    if(!dialog.open) {
      focusReturn=document.activeElement;
      const triggerTop=focusReturn?.getBoundingClientRect().top||0;
      const dialogSpace=Math.min(640,window.innerHeight*.84);
      const offset=Math.max(12,Math.min(triggerTop-150,window.innerHeight-dialogSpace-12,160));
      dialog.style.setProperty('--pd-dialog-top',offset+'px');
    }
    drawModal();
    if(!dialog.open) dialog.showModal();
  }
  function closeModal(restore=true) {
    modal=null;
    if(dialog.open) dialog.close();
    window.ERPAlertDialog?.reset(dialog);
    const previous=focusReturn;
    focusReturn=null;
    if(restore&&previous?.isConnected) previous.focus();
  }
  function modalContents(title, body, {submit='保存', danger=false,wide=false,fill=false,footer='',cancel='取消'}={}) {
    window.ERPAlertDialog?.reset(dialog);
    dialog.classList.toggle('pd-wide',wide);
    dialog.classList.toggle('pd-fill-dialog',fill);
    dialog.innerHTML=`<div class="pd-dialoghead pd-row pd-between"><h2 id="pd-dialog-title">${title}</h2>${action('','close',{kind:'pd-quiet pd-icon',glyph:'x',attrs:'aria-label="关闭弹窗"'})}</div>
      <div class="pd-dialogbody"><form id="pd-modal-form" novalidate>${body}<div id="pd-modal-error" class="pd-error" role="alert" ${modal.error?'':'hidden'}>${safe(modal.error)}</div></form></div>
      <div class="pd-dialogfooter pd-row">${footer}${action(cancel,'close')}${submit?`<button type="button" data-action="commit" class="pd-action ${danger?'pd-danger':'pd-primary'}">${submit}</button>`:''}</div>`;
    icons();
  }
  function confirmAlertModal(f) {
    dialog.classList.remove('pd-wide','pd-fill-dialog');
    const isDelete=/删除/.test(f.title);
    const isDiscard=/放弃/.test(f.title);
    const isEnable=/^启用/.test(f.title);
    const tone=isDelete?'danger':isEnable?'info':'warning';
    const danger=Boolean(f.danger || isDiscard);
    const cancelText=f.submit?(isDiscard?'继续填写':'取消'):'知道了';
    const confirmClass=danger?'erp-alert-btn is-danger':'erp-alert-btn is-primary';
    const bodyHtml=f.body.trim().startsWith('<')?f.body:`<p>${safe(f.body)}</p>`;
    window.ERPAlertDialog.prepare(dialog,{tone,bodyId:'pd-dialog-body'});
    dialog.innerHTML=window.ERPAlertDialog.render({
      titleId:'pd-dialog-title',
      bodyId:'pd-dialog-body',
      title:f.title,
      bodyHtml:`<form id="pd-modal-form" novalidate>${bodyHtml}<div id="pd-modal-error" class="pd-error" role="alert" ${modal.error?'':'hidden'}>${safe(modal.error)}</div></form>`,
      tone,
      actionsHtml:`<button type="button" class="erp-alert-btn" data-action="close">${safe(cancelText)}</button>${f.submit?`<button type="button" class="${confirmClass}" data-action="commit">${safe(f.submit)}</button>`:''}`
    });
    if(!dialog.open) dialog.showModal();
    window.ERPAlertDialog.focusInitial(dialog,{safeSelector:'[data-action="close"]',confirmSelector:'[data-action="commit"]',preferSafe:tone!=='info' || danger || !f.submit});
  }
  function ask(title,body,apply,{submit='确认',danger=false}={}) {
    openModal('confirm',{title,body,apply,submit,danger});
  }
  function block(title,body) {
    openModal('confirm',{title,body,submit:'',danger:false});
  }
  function catModal() {
    const c=modal.c;
    const editing=modal.type==='category-edit';
    return modalContents(editing?'编辑分类':'新增分类',`<div class="pd-grid">
      ${label('上级分类',field('parent',c.parent?catPath(c.parent):'顶级分类','disabled'))}
      ${label('分类编码',field('code',c.code,'maxlength="64" '+(editing?'disabled':'required')),editing?'创建后固定。':'',true)}
      ${label('分类名称',field('name',c.name,'maxlength="128" required'),'',true)}
      ${label('排序',field('sort',c.sort,'type="number" min="0" step="1"'))}
      <div class="pd-all">${label('备注',`<textarea name="description" rows="3" maxlength="1000">${safe(c.description)}</textarea>`)}</div></div>`);
  }
  function unitModal() {
    const u=modal.u;
    const editing=modal.type==='unit-edit';
    return modalContents(editing?'编辑计量单位':'新增计量单位',`<div class="pd-grid">
      ${label('单位名称',field('name',u.name,'maxlength="32" required'),'',true)}
      ${label('单位编码',field('code',u.code,'maxlength="32" '+(editing?'disabled':'required')),'',true)}
      ${label('排序',field('sort',u.sort,'type="number" min="0" step="1"'))}</div>`);
  }
  function dimensionModal() {
    const p=modal.p;
    const d=modal.d;
    const editing=modal.type==='dimension-edit';
    const linked=p.skus.length>0||businessUsed(p);
    return modalContents(editing?'编辑规格维度':'新增规格维度',`<div class="pd-grid">
      ${label('维度名称',field('name',d.name,'maxlength="64" required'),'',true)}
      ${label('值类型',select('type',[['TEXT','文本'],['NUMBER','数值']],d.type,editing?'disabled':''))}
      ${d.type==='NUMBER'?label('数值单位',select('unitId',unitOptions('无单位'),d.unitId,editing?'disabled':'')):''}
      ${label('排序',field('sort',d.sort,'type="number" min="0" step="1"'))}</div>
      ${editing?note('维度名称和排序可修正，值类型和单位在创建时确定。'):label('候选值',field('tokens',d.tokens||'','placeholder="用逗号或顿号分隔"'),'',true)}`,
      {footer:editing&&!linked?action('删除维度','dimension-delete',{kind:'pd-link pd-link-danger'}):''});
  }
  function valueModal() {
    const d=modal.d;
    const v=modal.v;
    const editing=modal.type==='value-edit';
    const linked=editing && usedValue(modal.p,d,v);
    return modalContents(editing?'编辑候选值':'新增候选值',`<p class="pd-muted">${safe(d.name)} · ${d.type==='TEXT'?'文本':('数值'+(d.unitId?' / '+safe(unit(d.unitId)?.name||''):''))}</p>
      ${label('候选值',field('value',v.value,linked?'disabled':d.type==='NUMBER'?'inputmode="decimal" required':'maxlength="128" required'),linked?'已有 SKU 选用，仅可调整排序。':'',true)}
      ${label('排序',field('sort',v.sort,'type="number" min="0" step="1"'))}`,
      {footer:editing&&!linked?action('删除候选值','value-delete',{kind:'pd-link pd-link-danger'}):''});
  }
  function skuImages() {
    const {p,s}=modal;
    const fallback=cover(p.images);
    const content=s.images.length?gallery(s.images,false,'sku'):fallback?
      `<p class="pd-muted">暂无 SKU 图片，当前展示商品主图。</p><div class="pd-image-fallback">${gallery([fallback],false,'fallback')}</div>`:
      blank('暂无可用图片','添加 SKU 图片后可在此查看。');
    return modalContents('SKU 图片',`<div><strong>${safe(s.code)}</strong><p class="pd-muted">${safe(specText(p,s))}</p></div>${content}`,{
      wide:s.images.length>1,submit:'',cancel:'关闭',
      footer:action('管理 SKU 图片','sku-images-edit',{kind:'pd-link',attrs:data('key',s.id)+' '+data('pid',p.id)})
    });
  }
  function skuEdit() {
    const {p,s}=modal;
    const editUnit=Number(s.stock)===0&&!businessUsed(p,s);
    return modalContents('编辑 SKU',`<p class="pd-muted">${safe(specText(p,s))}</p><div class="pd-grid">
      ${label('SKU 货号',field('code',s.code,'disabled'))}
      ${label('型号',field('model',s.model,'maxlength="128"'))}
      ${label('计量单位',select('unitId',unitOptions(),s.unitId,editUnit?'required':'disabled'),editUnit?'':'有库存或已有业务使用，单位固定。',true)}
      ${label('数量小数位',select('quantityScale',quantityScaleOptions,s.quantityScale),'当前库存 '+safe(normalizeQuantity(s.stock))+' '+safe(unit(s.unitId).name)+'。减少小数位前需符合目标精度。')}
      ${label('排序',field('sort',s.sort,'type="number" min="0" step="1"'))}
      ${priceFields(s)}</div>`,{wide:true});
  }
  function batchBuilder() {
    const {p,chosen,drafts}=modal;
    const pending=drafts===null;
    const all=p.skus.length;
    const dims=ordered(p.dimensions).map(d=>`<section class="pd-dim"><strong>${safe(d.name)}${d.unitId?' · '+safe(unit(d.unitId)?.name||''):''}</strong>
      <div class="pd-row">${ordered(d.values).map(v=>`<label class="pd-chip"><input type="checkbox" name="buildValue" ${data('dim',d.id)} value="${safe(v.id)}" ${chosen[d.id]?.includes(v.id)?'checked':''}>${safe(v.value)}</label>`).join('')||'<span class="pd-muted">没有可用候选值</span>'}</div></section>`).join('');
    return modalContents('新增 SKU',pending?`<div><p class="pd-muted">${p.dimensions.length?'选择候选值，预览尚未建档的组合。停用 SKU 仍占用原规格组合。':'创建一条默认 SKU。'}</p>${dims}</div>`
      :`<div class="pd-row pd-between"><span class="pd-muted">可新增 ${drafts.length} 个组合 · 已选 <strong id="pd-batch-count">${drafts.filter(s=>s.selected).length}</strong></span>${action('返回选择候选值','batch-back',{kind:'pd-quiet'})}</div>
      ${drafts.length?drafts.map(s=>draftSkuRow(p,s,p.dimensions.length!==0)).join(''):blank('没有可新增的组合',all?'所选组合均已有 SKU。可改选或先新增候选值。':'请选择候选值后重新预览。')}`,
      {submit:pending?'预览组合':drafts.length?'保存所选 SKU':'',wide:true});
  }
  function stockDialog() {
    const {s,base,quantityScale,expected,target,conflict,reloaded}=modal;
    const u=unit(s.unitId);
    return modalContents('设置当前库存',`<div><strong>${safe(s.code)}</strong><p class="pd-muted">${safe(specText(modal.p,s))}</p></div>
      <div class="pd-stock"><div class="pd-panel pd-pad"><div class="pd-muted">当前库存 · SKU V${expected}</div><div class="pd-stockvalue pd-tabular">${safe(normalizeQuantity(base))} <span class="pd-muted">${safe(u.name)}</span></div></div>
      ${label('目标库存',field('target',target,quantityInputMode(quantityScale)+' required placeholder="输入设置后的数量"'),safe(u.name)+' · '+quantityHint(quantityScale)+'。',true)}</div>
      ${conflict?`<div class="pd-warn" role="alert"><strong>库存版本已变化</strong><div>已保留输入。请读取最新库存，再确认目标数量。</div>${action('重新读取库存','stock-refresh',{kind:'pd-link'})}</div>`:reloaded?note('已读取最新库存，请重新核对目标数量后保存。'):note('保存后直接将库存设置为目标数量。')}
      <div>${action('模拟他人更新库存','stock-conflict',{kind:'pd-link',attrs:modal.simulated?'disabled':''})}</div>`,
      {submit:conflict?'':'保存库存'});
  }
  function quotePage() {
    const activeLine=state.quote;
    const rows=[...demoLines,activeLine].filter(Boolean).map(line=>{
      const sn=[...snapshotBook.values()].find(x=>x.id===line.key);
      return `<tr><td><strong>${safe(sn.name)}</strong><div class="pd-muted pd-mono">${safe(sn.sku)}</div></td><td>${safe(sn.id)} <span class="pd-badge">V${sn.version}</span></td><td class="pd-nowrap">${safe(line.quantity)} ${safe(sn.unit)}</td><td>${moneyText(line.price,line.currency)}</td>
        <td class="pd-right">${action('查看历史资料','snapshot',{kind:'pd-link',attrs:data('key',sn.id)+' aria-label="查看历史资料 '+safe(sn.id)+'"'})}</td></tr>`;
    }).join('');
    work.innerHTML=`<div class="pd-panel"><div class="pd-sectiontop"><div class="pd-row pd-between"><h2>示例报价明细</h2><span class="pd-badge">交易币种 · 新台币 TWD</span></div></div>
      ${table(['商品','快照','数量','成交单价',['操作','pd-right']],rows)}</div>`;
  }
  function selectPickerFilters(picker) {
    const p=getProduct(picker.pid);
    return `<div class="pd-stack">
      <div class="pd-row">${searchField('pickerQuery',picker.query,'搜索商品名称、货号或型号')}
      ${select('pickerCategory',catOptions('全部分类'),picker.category,'aria-label="选品分类"')}
      ${select('pickerProduct',[['','全部商品'],...ordered(products.filter(p=>under(p.catId,picker.category))).map(p=>[p.id,p.name])],picker.pid,'aria-label="限定一个商品"')}</div>
      ${p?.dimensions.length?`<div class="pd-grid">${ordered(p.dimensions).map(d=>{
        const criteria=picker.criteria[d.id]||{};
        const attrs=data('filter-dim',d.id);
        return d.type==='TEXT'?label(safe(d.name),select('specValue',[['','不限'],...ordered(d.values).map(v=>[v.id,v.value])],criteria.specValue||'',attrs)):
          `<div class="pd-grid">${label(safe(d.name)+'最小值',field('minimum',criteria.minimum||'',attrs+' inputmode="decimal" placeholder="不限"'))}${label(safe(d.name)+'最大值',field('maximum',criteria.maximum||'',attrs+' inputmode="decimal" placeholder="不限"'))}</div>`;
      }).join('')}</div>`:''}
      <div id="pd-picker-results" role="region" aria-label="可选 SKU"></div></div>`;
  }
  function pickerResults() {
    const f=modal.picker;
    let error='';
    const p=getProduct(f.pid);
    try {
      for(const d of p?.dimensions||[]) {
        const c=f.criteria[d.id];
        if(d.type==='NUMBER'&&c) {
          if(c.minimum?.trim()) numeric(c.minimum,6,d.name+'最小值',false,true);
          if(c.maximum?.trim()) numeric(c.maximum,6,d.name+'最大值',false,true);
          if(c.minimum?.trim()&&c.maximum?.trim()&&Number(c.minimum)>Number(c.maximum)) throw Error(d.name+'最小值不能大于最大值。');
        }
      }
    } catch(e){error=e.message;}
    const results=error?[]:ordered(products).flatMap(p=>
      !under(p.catId,f.category)||p.status!=='ENABLED'||(f.pid&&p.id!==f.pid)?[]:
      ordered(p.skus).filter(s=>{
        if(s.status!=='ENABLED'||![p.name,p.code,s.code,s.model].some(v=>matches(v,f.query))) return false;
        return p.dimensions.every(d=>{
          const c=f.criteria[d.id];
          if(!c)return true;
          if(d.type==='TEXT')return !c.specValue||s.picks[d.id]===c.specValue;
          const value=Number(d.values.find(v=>v.id===s.picks[d.id])?.value);
          return !(c.minimum?.trim()&&value<Number(c.minimum))&&!(c.maximum?.trim()&&value>Number(c.maximum));
        });
      }).map(s=>[p,s])
    );
    const rows=results.map(([p,s])=>`<tr><td><div class="pd-product">${thumb(skuCover(p,s))}<div><strong>${safe(p.name)}</strong><div class="pd-muted pd-mono">${safe(s.code)}</div></div></div></td>
      <td><span class="pd-muted">${safe(s.model||'—')}</span><br>${formatSpecs(p,s)}</td><td class="pd-nowrap">${stockWithScale(s)}</td><td>${moneyText(s.sale,s.saleCurrency)}</td>
      <td class="pd-right">${action('选用','pick',{kind:'pd-link',attrs:data('key',s.id)+' '+data('pid',p.id)+' aria-label="选用 '+safe(s.code)+'"'})}</td></tr>`).join('');
    dialog.querySelector('#pd-picker-results').innerHTML=error?`<div class="pd-error" role="alert">${safe(error)}</div>`:rows?
      `<p class="pd-muted" role="status">共 ${results.length} 条可选 SKU</p>`+table(['商品 / 货号','型号 / 规格','库存','参考售价',['操作','pd-right']],rows):
      blank('没有符合条件的 SKU','请调整筛选条件。');
    icons();
  }
  function drawModal() {
    const f=modal;
    switch(f.type) {
      case 'confirm': return confirmAlertModal(f);
      case 'category-new': case 'category-edit': return catModal();
      case 'unit-new': case 'unit-edit': return unitModal();
      case 'product-edit': return modalContents('编辑商品资料',productFields(f.p,true),{wide:true});
      case 'images-edit': return modalContents('管理商品图片',imageEditor(f.images),{submit:'保存图片',wide:true});
      case 'sku-images': return skuImages();
      case 'sku-images-edit': return modalContents('管理 SKU 图片',`<div><strong>${safe(f.s.code)}</strong> <span class="pd-badge pd-mono">SKU V${f.expected}</span>
        <p class="pd-muted">无自定义图片时显示商品主图。</p></div>${imageEditor(f.images,'SKU ')}`,{submit:'保存 SKU 图片',wide:true});
      case 'dimension-new': case 'dimension-edit': return dimensionModal();
      case 'value-new': case 'value-edit': return valueModal();
      case 'sku-edit': return skuEdit();
      case 'draft-fill':
        fillTemplatePanel();
        return renderFillPreview();
      case 'draft-combos': return adjustCombinationsModal();
      case 'sku-new': return batchBuilder();
      case 'stock': return stockDialog();
      case 'picker':
        modalContents('选择商品 SKU',selectPickerFilters(f.picker),{submit:'',wide:true,cancel:'关闭'});
        return pickerResults();
      case 'pick-confirm': return modalContents('确认演示明细',f.body,{submit:'保存演示明细',footer:action('返回选品','picker-back',{kind:'pd-quiet'})});
      case 'image-preview': {
        const item=f.images[f.index];
        const move=(delta,glyph,label)=>action(label,'image-preview-step',{glyph,attrs:data('key',delta)+((f.index+delta<0||f.index+delta>=f.images.length)?' disabled':'')});
        return modalContents('商品图片预览',`${thumb(item,'pd-expanded-photo')}<div class="pd-row pd-between">${move(-1,'chevron-left','上一张')}<span class="pd-muted">${f.index+1} / ${f.images.length}${item.cover?' · 主图':''}</span>${move(1,'chevron-right','下一张')}</div>`,
          {submit:'',footer:f.back?action(f.back.label,'image-preview-back',{kind:'pd-quiet'}):'',cancel:'关闭'});
      }
      case 'snapshot': {
        const sn=f.sn;
        const rows=sn.specs.map(r=>`<tr><td>${safe(r.name)}</td><td>${safe(r.value)} ${safe(r.unit)}</td></tr>`).join('');
        return modalContents('单据商品资料',`<div class="pd-row">${thumb(cover(sn.skuImages)||cover(sn.productImages),'pd-hero')}<div><h3>${safe(sn.name)}</h3><p class="pd-mono pd-muted">${safe(sn.sku)}</p><span class="pd-badge pd-cover">${safe(sn.id)} · V${sn.version}</span></div></div>
          ${meta([['分类',safe(sn.category)],['品牌',safe(sn.brand||'—')],['商品编码',safe(sn.code)],['型号',safe(sn.model||'—')],['单位',safe(sn.unit)],['数量小数位',sn.quantityScale+' 位（保存到快照的精度）']])}
          <p>${safe(sn.description||'')}</p><h3>规格</h3>${rows?table(['规格维度','取值'],rows):'<p class="pd-muted">默认规格</p>'}
          <div class="pd-sku-image-groups"><section><h3>快照 SKU 图片</h3>${sn.skuImages.length?gallery(sn.skuImages,false,'sku'):sn.productImages.length?'<p class="pd-muted">当时未设置 SKU 图片，使用下方保存的商品主图。</p>':'<p class="pd-muted">当时未保存图片。</p>'}</section>
          <section><h3>快照商品图片</h3>${gallery(sn.productImages,false,'product')}</section></div>`,{submit:'',wide:true,cancel:'关闭'});
      }
    }
  }
  function render() {
    renderHeader();
    ({catalog:productList, detail:productDetail, categories:categoryView, units:unitView,new:renderWizard,quote:quotePage})[state.page]();
    icons();
    root.dispatchEvent(new CustomEvent('erp:section', {bubbles:true, detail:{module:'product', page:['categories','units'].includes(state.page)?state.page:'catalog'}}));
  }
  function showPageStart() {
    root.scrollIntoView({block:'start'});
  }
  function go(page) {
    if(state.page==='new'&&page!=='new'&&state.draft?.dirty) {
      ask('放弃新增商品？','当前填写的资料尚未保存。',()=>{
        state.draft=null;
        go(page);
      },{submit:'放弃草稿',danger:true});
      return;
    }
    if(state.page==='new'&&page!=='new') state.draft=null;
    state.page=page;
    closeModal(false);
    render();
    showPageStart();
  }
  function detail(pid) {
    state.current=pid;
    go('detail');
  }
  function finish(message) {
    closeModal();
    render();
    notify(message);
  }
  function errorMessage(el,message) {
    if(!el) return;
    el.textContent=message;
    el.hidden=!message;
  }
  function valueForm(form) {
    return Object.fromEntries(new FormData(form));
  }
  function productVersion(p,v) {
    if(p.version!==v) throw Error('商品资料已更新。请关闭窗口，重新读取后再保存。');
  }
  function applyCatalogEdits(form) {
    const f=modal;
    const formData=valueForm(form);
    switch(f.type) {
      case 'draft-fill': return applyFill(form);
      case 'draft-combos': return applyCombinationSelection();
      case 'confirm':
        if(f.submit) f.apply?.();
        return;
      case 'category-new': case 'category-edit': {
        const edited=f.type==='category-edit';
        const c=f.c;
        const name=requiredText(formData.name,'分类名称');
        if(categories.some(s=>s.parent===c.parent&&s.name===name&&s.id!==c.id)) throw Error('同级分类已使用此名称。');
        const code=edited?c.code:newCode(formData.code,'category','分类编码');
        const next=cat(c.id,c.parent,code,name,order(formData.sort),String(formData.description||'').trim());
        if(edited) {
          if(c.name!==name) products.filter(p=>under(p.catId,c.id)).forEach(p=>bump(p));
          categories=categories.map(s=>s.id===c.id?next:s);
        } else {
          usedCodes.category.add(code);
          categories.push(next);
        }
        state.catId=c.id;
        state.collapsed.delete(c.parent);
        finish(edited?'已保存分类。':'已新增分类。');
        return;
      }
      case 'unit-new': case 'unit-edit': {
        const u=f.u;
        const edited=f.type==='unit-edit';
        const name=requiredText(formData.name,'单位名称');
        if([...name].length>32) throw Error('单位名称最多 32 个字符。');
        if(units.some(s=>s.name===name&&s.id!==u.id)) throw Error('单位名称「'+name+'」已使用。');
        const code=edited?u.code:newCode(formData.code,'unit','单位编码');
        if(!edited&&[...code].length>32) throw Error('单位编码最多 32 个字符。');
        const next={id:u.id, name, code, sort:order(formData.sort)};
        if(edited) {
          if(u.name!==name) products.filter(p=>p.skus.some(s=>s.unitId===u.id)||p.dimensions.some(d=>d.unitId===u.id)).forEach(p=>bump(p));
          units=units.map(s=>s.id===u.id?next:s);
        } else {
          usedCodes.unit.add(code);
          units.push(next);
        }
        finish(edited?'已保存计量单位。':'已新增计量单位。');
        return;
      }
      case 'product-edit': {
        const p=f.p;
        productVersion(p,f.expected);
        const result=validateBasics({...p,...formData},false);
        Object.assign(p,result);
        bump(p);
        finish('商品资料已保存 · V'+p.version);
        return;
      }
      case 'images-edit': {
        productVersion(f.p,f.expected);
        f.p.images=copy(normalCover(f.images));
        bump(f.p);
        finish('图片已保存 · V'+f.p.version);
        return;
      }
      case 'sku-images-edit': {
        const {p,s,expected,images}=f;
        if(s.version!==expected) throw Error('SKU 版本已变化。请重新打开图片编辑窗口。');
        s.images=copy(normalCover(images));
        bump(p,s);
        finish('SKU 图片已保存 · SKU V'+s.version+' · 商品 V'+p.version);
        return;
      }
      case 'dimension-new': case 'dimension-edit': {
        productVersion(f.p,f.expected);
        const name=requiredText(formData.name,'维度名称');
        if(f.p.dimensions.some(d=>d.id!==f.d.id&&d.name===name)) throw Error('此商品已使用该维度名称。');
        if(f.type==='dimension-edit') {
          const sort=order(formData.sort);
          Object.assign(f.d,{name,sort});
        } else {
          if(f.p.skus.length||businessUsed(f.p)) throw Error('此商品的维度结构已锁定。');
          const [next]=validateDimensions([{...f.d,...formData,name}]);
          f.p.dimensions.push(next);
        }
        bump(f.p);
        finish('规格维度已保存 · V'+f.p.version);
        return;
      }
      case 'value-new': case 'value-edit': {
        productVersion(f.p,f.expected);
        if(f.type==='value-edit'&&!Object.hasOwn(formData,'value')) {
          f.v.sort=order(formData.sort);
        } else {
          const raw=requiredText(formData.value,'候选值');
          const value=f.d.type==='NUMBER'?numericKey(numeric(raw,6,'候选值',false,true)):raw;
          if(f.d.values.some(v=>v.id!==f.v.id&&v.value===value)) throw Error('「'+f.d.name+'」已存在候选值「'+value+'」。');
          const next={id:f.v.id,value,sort:order(formData.sort)};
          if(f.type==='value-edit') Object.assign(f.v,next);
          else f.d.values.push(next);
        }
        bump(f.p);
        finish('候选值已保存 · V'+f.p.version);
        return;
      }
      case 'sku-edit': {
        const {p,s,expected}=f;
        if(s.version!==expected) throw Error('SKU 版本已变化。请重新打开编辑窗口。');
        const unitId=formData.unitId??s.unitId;
        if(!unit(unitId)) throw Error('请选择计量单位。');
        const quantityScale=readQuantityScale(formData.quantityScale,s.quantityScale);
        const stock=normalizeQuantity(s.stock);
        const fractionLength=(stock.split('.')[1]||'').length;
        if(fractionLength>quantityScale) {
          throw Error('当前库存 '+stock+' '+unit(s.unitId).name+' 超过所选 '+quantityScale+' 位小数。请先通过「库存」调整当前数量，再修改小数位。');
        }
        const sort=order(formData.sort);
        const priceValues=validatePrices(formData);
        checkDraftLengths({code:s.code,model:formData.model});
        Object.assign(s,{model:formData.model.trim(),unitId,quantityScale,sort,...priceValues});
        bump(p,s);
        finish('SKU 资料已保存 · 商品 V'+p.version);
        return;
      }
      case 'sku-new': {
        if(!f.drafts) {
          const combos=new Set(f.p.skus.map(s=>comboKey(s.picks)));
          const previous=new Map((f.previous||[]).map(s=>[comboKey(s.picks),s]));
          f.error='';
          f.drafts=combinations(f.p.dimensions,f.chosen).filter(c=>!combos.has(comboKey(c))).map(c=>previous.get(comboKey(c))||draftSku(c));
          if(f.drafts.length===1) f.drafts[0].selected=true;
          drawModal();
          return;
        }
        productVersion(f.p,f.expected);
        const added=validateSkuList(f.p,f.drafts,f.p.skus);
        added.forEach(s=>usedCodes.sku.add(s.code));
        f.p.skus.push(...added);
        bump(f.p);
        finish('已新增 '+added.length+' 条 SKU · 商品 V'+f.p.version);
        return;
      }
      case 'stock': {
        const {p,s,expected}=f;
        if(s.version!==expected) {
          f.conflict=true;
          drawModal();
          return;
        }
        if(f.conflict)return;
        const target=requiredText(f.target,'目标库存');
        s.stock=parseQuantity(target,s.quantityScale,'目标库存');
        bump(p,s);
        finish('库存已设置为 '+s.stock+' '+unit(s.unitId).name+' · SKU V'+s.version);
        return;
      }
      case 'pick-confirm': {
        const {p,s,expected,expectedSku}=f;
        if(p.version!==expected||s.version!==expectedSku||p.status!=='ENABLED'||s.status!=='ENABLED') throw Error('商品或 SKU 已更新，请返回重新选品。');
        const identity=s.id+'/'+p.version;
        let sn=snapshotBook.get(identity);
        const quantityScale=sn?.quantityScale??s.quantityScale;
        const q=parseQuantity(requiredText(formData.quantity,'数量'),quantityScale,'数量');
        if(Number(q)===0) throw Error('数量须大于 0。');
        const price=numeric(requiredText(formData.price,'成交单价'),6,'成交单价');
        const reused=!!sn;
        if(!sn) {
          sn=snapshotFor(p,s,'SP-'+(1001+snapshotBook.size));
          snapshotBook.set(identity,sn);
        }
        state.quote={key:sn.id,quantity:q,price,currency:quoteCurrency};
        finish((reused?'已复用':'已生成')+'商品快照 '+sn.id+' · V'+sn.version);
        return;
      }
    }
  }
  function pickConfirm(p,s,picker) {
    const suggestion=s.saleCurrency===quoteCurrency?s.sale:'';
    const reference=s.sale!==''?`参考售价 ${moneyText(s.sale,s.saleCurrency)}`:'暂无参考售价';
    const body=`<div class="pd-row">${thumb(skuCover(p,s))}<div><strong>${safe(p.name)}</strong> ${version(p)}<p class="pd-mono pd-muted">${safe(s.code)}</p></div></div>
      <div class="pd-muted">${safe(specText(p,s))}</div><div class="pd-grid">
      ${label('数量',field('quantity','1',quantityInputMode(s.quantityScale)+' required'),safe(unit(s.unitId)?.name||'')+' · '+quantityHint(s.quantityScale),true)}
      ${label('成交单价 · 新台币 TWD',field('price',suggestion,'inputmode="decimal" required'),reference,true)}</div>
      ${s.sale!==''&&s.saleCurrency!==quoteCurrency?note('参考售价与样单币种不同，请填写新台币成交单价。'):''}`;
    openModal('pick-confirm',{p,s,picker,expected:p.version,expectedSku:s.version,body});
  }
  function imageContext(element) {
    const editor=element.closest('.pd-image-editor');
    if(!editor)return null;
    const draft=editor.closest('[data-sku-gallery]');
    if(draft) {
      const drafts=modal?.type==='sku-new'?modal.drafts:state.draft?.skus;
      const s=drafts?.find(s=>s.id===draft.dataset.skuGallery);
      return s?{editor,draft,images:s.images}:null;
    }
    if(['images-edit','sku-images-edit','draft-fill'].includes(modal?.type)) return {editor,images:modal.images};
    if(state.page==='new'&&state.step===0) return {editor,images:state.draft.images};
    return null;
  }
  function refreshImageEditor({editor,draft,images}) {
    if(!modal) state.draft.dirty=true;
    editor.querySelector('.pd-editable-gallery').innerHTML=gallery(images,true);
    editor.querySelector('[data-action="image-clear"]').hidden=images.length===0;
    if(draft) draft.querySelector('.pd-draft-image-count').textContent=images.length?' · '+images.length+' 张':'';
    if(modal?.type==='draft-fill') renderFillPreview(modal.previewPage);
    icons();
  }
  function moveImage(context,from,to) {
    const {images}=context;
    if(from<0||to<0||from>=images.length||to>=images.length||from===to) return;
    const [selected]=images.splice(from,1);
    images.splice(to,0,selected);
    refreshImageEditor(context);
  }
  function uploadFiles(input) {
    const context=imageContext(input);
    if(!context)return;
    const {images}=context;
    let invalid=false;
    for(const file of input.files) {
      if(!/^(image\/(jpeg|png|webp|gif|avif|bmp|x-ms-bmp))$/i.test(file.type)) {invalid=true;continue;}
      const key=[file.name,file.size,file.lastModified].join(':');
      if(images.some(img=>img.key===key))continue;
      images.push({id:id(),src:URL.createObjectURL(file),key,cover:false});
    }
    input.value='';
    normalCover(images);
    refreshImageEditor(context);
    if(invalid) {
      const el=root.querySelector(modal?'#pd-modal-error':'#pd-wizard-error');
      errorMessage(el,'其他文件已跳过。请选择 JPEG、PNG、WebP、GIF、AVIF 或 BMP 图片。');
    }
  }
  function removableProduct(p) {
    const withStock=p.skus.filter(s=>Number(s.stock)>0);
    if(withStock.length) {
      block('暂时无法删除商品',`<div class="pd-warn">还有 ${withStock.length} 条 SKU 的库存大于 0。请先逐条核对并设置为 0。</div><div class="pd-row">${withStock.map(s=>`<span class="pd-chip">${safe(s.code)} · ${showStock(s)}</span>`).join('')}</div>`,);
      return;
    }
    ask('删除商品？',`<p>将删除「${safe(p.name)}」及其 SKU、规格和图片关联。已保存的单据资料继续保留。</p>`,()=>{
      products=products.filter(x=>x.id!==p.id);
      go('catalog');
      notify('已删除商品。');
    },{submit:'确认删除商品',danger:true});
  }
  function categoryDelete(c) {
    if(categories.some(x=>x.parent===c.id)||products.some(p=>p.catId===c.id)) {
      block('此分类仍在使用',`<div class="pd-warn">「${safe(c.name)}」下仍有子分类或商品，请先处理关联记录。</div>`);
      return;
    }
    ask('删除分类？',`<p>确认删除空分类「${safe(c.name)}」？</p>`,()=>{
      categories=categories.filter(s=>s.id!==c.id);
      state.catId=c.parent;
      finish('已删除分类。');
    },{submit:'确认删除',danger:true});
  }
  function unitDelete(u) {
    const refs=unitReferences(u);
    if(refs.sku||refs.spec) {
      block('此单位仍在使用',`<div class="pd-warn">「${safe(u.name)}」被 ${refs.sku} 条 SKU 和 ${refs.spec} 个规格引用。</div>`);
      return;
    }
    ask('删除计量单位？',`<p>确认删除「${safe(u.name)}」？</p>`,()=>{
      units=units.filter(s=>s.id!==u.id);
      finish('已删除计量单位。');
    },{submit:'确认删除',danger:true});
  }
  function skuDelete(p,s) {
    if(Number(s.stock)>0) {
      block('暂时无法删除 SKU',`<div class="pd-warn">${safe(s.code)} 的当前库存为 ${showStock(s)}。请先将库存设置为 0。</div>${action('去设置库存','stock',{kind:'pd-link',attrs:data('key',s.id)+' '+data('pid',p.id)})}`);
      return;
    }
    ask('删除 SKU？',`<p>确认删除「${safe(s.code)}」？历史单据中的商品资料继续保留。</p>`,()=>{
      p.skus=p.skus.filter(x=>x!==s);
      bump(p);
      finish('已删除 SKU · 商品 V'+p.version);
    },{submit:'确认删除 SKU',danger:true});
  }
  function commit() {
    const wizard=!modal&&state.page==='new';
    const form=root.querySelector(wizard?'#pd-wizard':'#pd-modal-form');
    if(!form)return;
    try {
      if(wizard) wizardSubmit();
      else applyCatalogEdits(form);
    } catch(e) {
      if(wizard&&state.draft.mode==='multi'&&e.skuId) {
        const d=state.draft;
        const index=selectedDrafts(d).findIndex(s=>s.id===e.skuId);
        d.expandedSkus.add(e.skuId);
        setDraftPage(Math.floor(index/draftPageSize)+1);
        const row=work.querySelector('[data-inline-sku="'+e.skuId+'"]');
        errorMessage(row.querySelector('[data-inline-sku-error]'),e.message);
        row.querySelector('summary').focus();
        return;
      }
      if(!wizard&&modal) modal.error=e.message;
      errorMessage(root.querySelector(wizard?'#pd-wizard-error':'#pd-modal-error'),e.message);
    }
  }
  root.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||event.target.tagName!=='INPUT')return;
    if(!event.target.form||['file','checkbox','radio','search'].includes(event.target.type))return;
    const save=(modal?dialog:work).querySelector('[data-action="commit"]');
    if(save) {event.preventDefault();if(!save.disabled&&!event.target.closest('[data-inline-sku]'))commit();}
  });
  function syncDraftInput(el,drafts) {
    const item=drafts?.find(s=>s.id===el.dataset.draftSku);
    if(!item)return;
    item[el.name]=el.type==='checkbox'?el.checked:el.value;
    if(el.name==='quantityScale') updateDraftQuantityHint(el);
    if(!modal) {
      state.draft.dirty=true;
      const section=el.closest('[data-inline-sku]');
      if(section) {
        section.querySelector('[data-draft-summary]').innerHTML=draftSummary(item);
        errorMessage(section.querySelector('[data-inline-sku-error]'),'');
      }
    }
    if(el.name==='selected') {
      const fields=root.querySelector('[data-sku-fields="'+item.id+'"]');
      if(fields) fields.hidden=!item.selected;
      const count=dialog.querySelector('#pd-batch-count');
      if(count) count.textContent=drafts.filter(s=>s.selected).length;
    }
  }
  function updateDraftQuantityHint(el) {
    const fields=el.closest('.pd-sku-grid');
    fields.querySelector('[data-quantity-hint]').textContent=quantityHint(el.value);
    fields.querySelector('[name="stock"]').inputMode=Number(el.value)===0?'numeric':'decimal';
  }
  function input(event) {
    const el=event.target;
    const priceGroup=el.closest('.pd-price-group');
    if(priceGroup) {
      priceGroup.querySelector('[data-action="clear-price"]').disabled=![...priceGroup.querySelectorAll('input,select')].some(input=>input.value!=='');
    }
    if(modal?.type==='draft-fill'&&dialog.contains(el)&&el.name!=='images') {
      return renderFillPreview();
    }
    if(el.name==='comboChoice') return changeCombination(el);
    const drafts=modal?.type==='sku-new'?modal.drafts:state.page==='new'?state.draft.skus:null;
    if(el.dataset.draftSku) return syncDraftInput(el,drafts);
    if(modal?.type==='stock'&&el.name==='target') {modal.target=el.value;return;}
    if(modal?.type==='picker') {
      const f=modal.picker;
      if(el.name==='pickerQuery'){f.query=el.value;pickerResults();}
      if(el.dataset.filterDim){
        const d=el.dataset.filterDim;
        f.criteria[d]??={};
        f.criteria[d][el.name]=el.value;
        pickerResults();
      }
      return;
    }
    if(!modal&&state.page==='new'&&el.name) {
      const d=state.draft;
      if(el.dataset.dim) {
        const entry=d.dimensions.find(x=>x.id===el.dataset.dim);
        if(entry && el.name!=='type') entry[el.name]=el.value;
      } else if(state.step===0&&Object.hasOwn(d,el.name)&&el.type!=='file') d[el.name]=el.value;
      if(el.type!=='file') d.dirty=true;
    }
  }
  root.addEventListener('input',input);
  root.addEventListener('submit',event=>{
    const form=event.target.closest('form[data-filter]');
    if(!form) return;
    event.preventDefault();
    const values=Object.fromEntries(new FormData(form));
    if(form.dataset.filter==='catalog') {
      state.query=values.catalogQuery||'';
      state.category=values.catalogCategory||'';
      state.pageNum=1;
      renderProductResults();
    } else if(form.dataset.filter==='units') {
      state.unitQuery=values.unitQuery||'';
      renderUnits();
    }
  });
  root.addEventListener('change',event=>{
    const el=event.target;
    if(el.name==='images') return uploadFiles(el);
    if(el.name==='pageSize') {state.pageSize=Number(el.value);state.pageNum=1;renderProductResults();return;}
    if(modal?.type==='picker'&&['pickerProduct','pickerCategory'].includes(el.name)) {
      const f=modal.picker;
      if(el.name==='pickerCategory') {f.category=el.value;f.pid='';}
      else f.pid=el.value;
      f.criteria={};
      drawModal();
      const select=dialog.querySelector('select[name="'+el.name+'"]');
      select?.focus();
      return;
    }
    if(modal?.type==='sku-new'&&el.name==='buildValue') {
      const d=el.dataset.dim;
      const list=new Set(modal.chosen[d]);
      if(el.checked)list.add(el.value);
      else list.delete(el.value);
      modal.chosen[d]=[...list];
      return;
    }
    if(modal?.type==='dimension-new'&&el.name==='type') {
      const values=valueForm(el.form);
      Object.assign(modal.d,values,{unitId:''});
      drawModal();
      return;
    }
    if(!modal&&state.page==='new') {
      if(el.name==='specMode') {state.draft.mode=el.value;state.draft.dirty=true;render();}
      if(el.name==='type'&&el.dataset.dim) {
        const d=state.draft.dimensions.find(x=>x.id===el.dataset.dim);
        d.type=el.value;
        d.unitId='';
        render();
      }
    }
  });
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    const simulated=modal?.type==='stock'&&modal.simulated;
    closeModal();
    if(simulated)render();
  });
  root.addEventListener('dragstart',event=>{
    const card=event.target.closest('.pd-imagecard[draggable]');
    const context=card&&imageContext(card);
    if(!context)return;
    dragged={editor:context.editor,index:Number(card.dataset.image)};
    event.dataTransfer.setData('text/plain',card.dataset.image);
    event.dataTransfer.effectAllowed='move';
  });
  root.addEventListener('dragover',event=>{
    if(dragged&&event.target.closest('.pd-imagecard[draggable]')?.closest('.pd-image-editor')===dragged.editor)event.preventDefault();
  });
  root.addEventListener('drop',event=>{
    const card=event.target.closest('.pd-imagecard[draggable]');
    const context=card&&imageContext(card);
    if(!dragged||!context||context.editor!==dragged.editor)return;
    event.preventDefault();
    moveImage(context,dragged.index,Number(card.dataset.image));
    dragged=null;
  });
  root.addEventListener('dragend',()=>{dragged=null;});
  root.addEventListener('toggle',event=>{
    const row=event.target;
    const skuId=row.dataset.inlineSku;
    if(!skuId||!row.isConnected||!state.draft) return;
    if(row.open) state.draft.expandedSkus.add(skuId);
    else state.draft.expandedSkus.delete(skuId);
  },true);
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||!root.contains(button))return;
    const {action:cmd,key,val,pid}=button.dataset;
    const p=pid?getProduct(pid):modal?.p||current();
    const s=getSku(p,key);
    switch(cmd) {
      case 'commit': return commit();
      case 'nav': return go(key);
      case 'new': return createDraft();
      case 'leave-new': return go('catalog');
      case 'open': return detail(key);
      case 'expand-skus': {
        const expanded=state.expandedProducts;
        if(expanded.has(key)) expanded.delete(key);
        else expanded.add(key);
        renderProductResults();
        work.querySelector(`[data-action="expand-skus"][data-key="${key}"]`)?.focus({preventScroll:true});
        return;
      }
      case 'clear-price': {
        for(const input of button.closest('fieldset').querySelectorAll('input,select')) {
          input.value='';
          input.dispatchEvent(new Event('input',{bubbles:true}));
        }
        button.disabled=true;
        return;
      }
      case 'hide-toast': toast.hidden=true;return;
      case 'filter-status': state.status=key;state.pageNum=1;render();return;
      case 'reset': state.query='';state.category='';state.status='';state.pageNum=1;render();return;
      case 'reset-units': state.unitQuery='';render();return;
      case 'pager': state.pageNum+=Number(key);renderProductResults();return;
      case 'category-select': state.catId=key;render();return;
      case 'category-fold':
        if(state.collapsed.has(key)) state.collapsed.delete(key);
        else state.collapsed.add(key);
        categoryView();
        icons();
        return;
      case 'category-products': state.category=key;state.query='';state.status='';state.pageNum=1;go('catalog');return;
      case 'category-edit': return openModal(cmd,{c:category(key)});
      case 'category-new': return openModal(cmd,{c:cat(id(),key||'','','',0)});
      case 'category-del': return categoryDelete(category(key));
      case 'unit-new': return openModal(cmd,{u:{id:id(),code:'',name:'',sort:0}});
      case 'unit-edit': return openModal(cmd,{u:unit(key)});
      case 'unit-del': return unitDelete(unit(key));
      case 'close': {
        const simulated=modal?.type==='stock'&&modal.simulated;
        closeModal();
        if(simulated)render();
        return;
      }
      case 'product-edit': return openModal(cmd,{p,expected:p.version});
      case 'images-edit': return openModal(cmd,{p,images:copy(p.images),expected:p.version});
      case 'product-status': {
        const enabled=p.status==='ENABLED';
        const next=enabled?'停用':'启用';
        return ask(next+'商品？',`<p>「${safe(p.name)}」${enabled?'及旗下 SKU 将从选品结果移除。再次启用后会沿用各 SKU 原有状态。':'启用后，状态为启用的 SKU 会重新出现在选品结果。'}</p>`,()=>{
          p.status=enabled?'DISABLED':'ENABLED';
          bump(p);
          finish('商品已'+next+' · V'+p.version);
        },{submit:'确认'+next});
      }
      case 'product-delete': return removableProduct(p);
      case 'dimension-new': return openModal(cmd,{p,d:{id:id(),name:'',type:'TEXT',unitId:'',sort:0,tokens:''},expected:p.version});
      case 'dimension-edit': return openModal(cmd,{p,d:p.dimensions.find(d=>d.id===key),expected:p.version});
      case 'dimension-delete': {
        const {d}=modal;
        return ask('删除规格维度？',`<p>确认删除「${safe(d.name)}」及其未被引用的候选值？</p>`,()=>{
          p.dimensions=p.dimensions.filter(x=>x!==d);bump(p);finish('已删除规格维度 · V'+p.version);
        },{submit:'确认删除',danger:true});
      }
      case 'value-new': return openModal(cmd,{p,d:p.dimensions.find(d=>d.id===key),v:{id:id(),value:'',sort:0},expected:p.version});
      case 'value-edit': {
        const d=p.dimensions.find(d=>d.id===key);
        return openModal(cmd,{p,d,v:d.values.find(v=>v.id===val),expected:p.version});
      }
      case 'value-delete': {
        const {d,v}=modal;
        return ask('删除候选值？',`<p>确认删除「${safe(d.name)} · ${safe(v.value)}」？</p>`,()=>{
          d.values=d.values.filter(x=>x!==v);bump(p);finish('已删除候选值 · V'+p.version);
        },{submit:'确认删除',danger:true});
      }
      case 'sku-images': return openModal(cmd,{p,s});
      case 'sku-edit': return openModal(cmd,{p,s,expected:s.version});
      case 'sku-images-edit': return openModal(cmd,{p,s,images:copy(s.images),expected:s.version});
      case 'sku-new': {
        const chosen=Object.fromEntries(p.dimensions.map(d=>[d.id,d.values.map(v=>v.id)]));
        return openModal(cmd,{p,chosen,drafts:null,expected:p.version});
      }
      case 'batch-back': modal.previous=modal.drafts;modal.drafts=null;modal.error='';drawModal();return;
      case 'sku-status': {
        const enabled=s.status==='ENABLED';
        const next=enabled?'停用':'启用';
        return ask(next+' SKU？',`<p><span class="pd-mono">${safe(s.code)}</span> ${enabled?'停用后将从可选商品中移除，规格组合仍保留。':'启用后，所属商品也处于启用时才可选用。'}</p>`,()=>{
          s.status=enabled?'DISABLED':'ENABLED';bump(p,s);finish('SKU 已'+next+' · 商品 V'+p.version);
        },{submit:'确认'+next});
      }
      case 'sku-delete': return skuDelete(p,s);
      case 'stock': return openModal(cmd,{p,s,base:s.stock,quantityScale:s.quantityScale,expected:s.version,target:'',conflict:false,reloaded:false,simulated:false});
      case 'stock-conflict':
        modal.s.stock=Number(modal.s.stock)===0?'1':'0';
        bump(modal.p,modal.s);
        modal.simulated=true;
        modal.error='';
        modal.conflict=true;
        drawModal();
        return;
      case 'stock-refresh':
        modal.expected=modal.s.version;
        modal.base=modal.s.stock;
        modal.quantityScale=modal.s.quantityScale;
        modal.reloaded=true;
        modal.conflict=false;
        modal.error='';
        drawModal();
        return;
      case 'wizard-prev': state.step--;render();showPageStart();return;
      case 'draft-fill': return openModal(cmd,{images:[]});
      case 'fill-page':
        renderFillPreview(modal.previewPage+Number(key));
        dialog.querySelector('.pd-draft-pagination button:not(:disabled)')?.focus({preventScroll:true});
        return;
      case 'draft-page':
        setDraftPage(state.draft.skuPage+Number(key));
        work.querySelector('.pd-draft-pagination button:not(:disabled)')?.focus({preventScroll:true});
        return;
      case 'draft-combos': return openModal(cmd,{page:1,selected:new Set(selectedDrafts(state.draft).map(s=>s.id))});
      case 'wizard-combo-page': case 'modal-combo-page': return shiftComboPage(cmd,Number(key));
      case 'draft-dim-add':
        state.draft.dimensions.push({id:id(),name:'',type:'TEXT',unitId:'',tokens:'',sort:state.draft.dimensions.length});
        state.draft.dirty=true;
        render();
        return;
      case 'preset-specs':
        state.draft.dimensions=[
          {id:id(),name:'宽度',type:'NUMBER',unitId:'mm',tokens:'100、200、300',sort:0},
          {id:id(),name:'高度',type:'NUMBER',unitId:'mm',tokens:'600、900',sort:1},
          {id:id(),name:'颜色',type:'TEXT',unitId:'',tokens:'红色、橙色、黄色、绿色、青色、蓝色、紫色、白色、灰色、黑色',sort:2}
        ];
        state.draft.dirty=true;
        render();
        return;
      case 'draft-dim-remove': state.draft.dimensions=state.draft.dimensions.filter(d=>d.id!==key);render();return;
      case 'image-preview': {
        const source=button.dataset.source;
        let images=p?.images;
        let back=null;
        if(modal?.type==='snapshot') {
          const {sn}=modal;
          images=source==='sku'?sn.skuImages:sn.productImages;
          back={type:'snapshot',details:{sn},label:'返回历史资料'};
        } else if(modal?.type==='sku-images') {
          const {p,s}=modal;
          images=source==='sku'?s.images:[cover(p.images)];
          back={type:'sku-images',details:{p,s},label:'返回 SKU 图片'};
        }
        return openModal(cmd,{images,index:Number(button.dataset.image),back});
      }
      case 'image-preview-step':
        modal.index+=Number(key);
        drawModal();
        return;
      case 'image-preview-back': return openModal(modal.back.type,modal.back.details);
      case 'image-move': {
        const index=Number(button.dataset.image);
        return moveImage(imageContext(button),index,index+Number(button.dataset.delta));
      }
      case 'image-cover': case 'image-remove': case 'image-clear': {
        const context=imageContext(button);
        if(!context)return;
        const {images}=context;
        const index=Number(button.dataset.image);
        if(cmd==='image-cover') images.forEach((img,i)=>{img.cover=i===index;});
        if(cmd==='image-remove') images.splice(index,1);
        if(cmd==='image-clear') images.length=0;
        normalCover(images);
        return refreshImageEditor(context);
      }
      case 'picker': return openModal(cmd,{picker:{query:'',category:'',pid:'',criteria:{}}});
      case 'picker-back': return openModal('picker',{picker:modal.picker});
      case 'pick': {
        const selected=getProduct(pid);
        return pickConfirm(selected,getSku(selected,key),modal.picker);
      }
      case 'snapshot': return openModal(cmd,{sn:[...snapshotBook.values()].find(sn=>sn.id===key)});
    }
  });
  window.ERPModules ??= {};
  window.ERPModules.product = {
    navigate: go,
    isDirty: () => Boolean(state.draft?.dirty),
    leave(next) {
      const proceed = () => {
        state.draft = null;
        state.page = 'catalog';
        closeModal(false);
        next();
      };
      if (state.draft?.dirty) ask('放弃新增商品？','当前填写的资料尚未保存。',proceed,{submit:'放弃草稿',danger:true});
      else proceed();
    }
  };
  render();
})();
