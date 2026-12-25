(() => {
    'use strict';

    const root = document.getElementById('erp-quote-prototype');
    const screen = root.querySelector('.qt-screen');
    const dialog = root.querySelector('.qt-dialog');
    const toast = root.querySelector('.qt-toast');
    const icons = () => globalThis.lucide?.createIcons({attrs: {width: 16, height: 16}});
    const iconText = {search:'⌕', 'chevron-right':'›', 'chevron-left':'‹', x:'×', plus:'+', 'arrow-left':'←', files:'▤', bookmark:'◇', layers:'≡', 'repeat-2':'⇄', 'trash-2':'×', info:'ⓘ', 'circle-alert':'!', scan:'⛶', 'minimize-2':'⤡'};
    const icon = name => `<i data-lucide="${name}" aria-hidden="true">${iconText[name] || ''}</i>`;
    const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
    const clone = value => JSON.parse(JSON.stringify(value));
    const selection = window.ERPProductSelection;
    const emptyCustomer = () => ({name:'', contact:'', phone:'', address:''});
    const issuer = {name:'森屿商业设备', phone:'02-5550-0188', email:'sales@senyu.example'};
    const customerFields = {name:'客户名称', contact:'联系人', phone:'联系电话', address:'收货地址'};
    const customerLengths = {name:256, contact:64, phone:32, address:512};
    const scopeName = {personal:'个人模板', public:'公共模板'};
    const modes = {none:'无优惠', rate:'优惠折扣', amount:'优惠后金额'};
    const neutral = () => ({mode:'none', value:''});
    const rate = value => ({mode:'rate', value:String(value)});
    const fixed = value => ({mode:'amount', value:String(value)});
    const grouped = number => number.toLocaleString('en-US');
    const symbols = {CNY:'¥', TWD:'NT$'};
    const symbol = ccy => symbols[ccy] || '';
    const withCurrency = (amount, ccy) => symbol(ccy) ? `${symbol(ccy)} ${amount}` : amount;
    const money = (cents, ccy) => cents == null ? '—' : withCurrency(`${grouped(cents / 100n)}.${String(cents % 100n).padStart(2,'0')}`,ccy);
    const priceText = (value, ccy) => {
        if (value == null) return '—';
        const [whole, fraction = ''] = value.split('.');
        return withCurrency(`${grouped(BigInt(whole))}.${fraction.replace(/0+$/, '').padEnd(2, '0')}`,ccy);
    };
    const totalSymbol = (cents, ccy) => cents != null && symbol(ccy) ? `<small>${symbol(ccy)}</small> ` : '';
    const dated = value => value ? value.replace('T',' ').slice(0,16) : '—';
    const seedTime = (day, time) => `2026-11-${day}T${time}`;
    const today = () => {
        const formatter = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Taipei', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
        return formatter.format(new Date()).replace(' ','T');
    };
    const productPictures = {
        'CAB-2D-GY':[{id:'cab-main',tile:0,cover:true}],
        'PAP-LI-60':[{id:'paper-main',src:'../assets/images/demo-paper.svg',cover:true}],
        'SHE-4L-WH':[{id:'shelf-main',src:'../assets/images/demo-shelf.svg',cover:true}],
        'CAB-3D-SD':[{id:'cabinet-main',src:'../assets/images/demo-cabinet.svg',cover:true}],
        'TRK-AL-24':[{id:'rail-main',tile:2,cover:true}],
        'LGT-WM-35':[{id:'light-main',src:'../assets/images/demo-light.svg',cover:true}],
        'PAN-BO-80':[{id:'panel-main',tile:4,cover:true}]
    };
    const skuPictures = {
        'CAB-2D-WH':[{id:'cab-white-detail',tile:0,zoom:true,cover:true}],
        'TRK-AL-24':[{id:'rail-detail',tile:2,zoom:true,cover:true}],
        'PAP-LI-90':[{id:'paper-unavailable',src:'data:image/png;base64,AA==',cover:true}]
    };
    const catalog = [
        {id:'CAB-2D-GY', name:'两门金属衣柜', model:'LM-02', spec:'石墨灰 · 宽 900 mm', category:'储物设备', color:'灰色', unit:'件', scale:0, price:'129.345', currency:'CNY'},
        {id:'PAP-LI-60', name:'法理纸', model:'FR-600', spec:'米白 · 宽 600 mm', category:'装潢材料', color:'白色', unit:'米', scale:2, price:'80.00', currency:'CNY'},
        {id:'SHE-4L-WH', name:'四层展示架', model:'DS-400', spec:'暖白 · 四层', category:'展示道具', color:'白色', unit:'组', scale:0, price:'120.00', currency:'CNY'},
        {id:'SIG-AC-A5', name:'亚克力台卡', model:'AC-A5', spec:'透明 · A5 竖版', category:'展示道具', color:'透明', unit:'个', scale:0, price:'0', currency:'CNY'},
        {id:'CAB-3D-SD', name:'三門金屬置物櫃', model:'LM-03', spec:'砂岩白 · 寬 1,200 mm', category:'储物设备', color:'白色', unit:'座', scale:0, price:'4850.00', currency:'TWD'},
        {id:'TRK-AL-24', name:'鋁合金展示導軌', model:'AL-240', spec:'霧銀 · 24 mm', category:'装潢材料', color:'灰色', unit:'公尺', scale:3, price:'420.00', currency:'TWD'},
        {id:'LGT-WM-35', name:'展櫃照明燈條', model:'LT-350', spec:'暖白 · 3,500 K', category:'展示道具', color:'白色', unit:'支', scale:0, price:'780.00', currency:'TWD'},
        {id:'PAN-BO-80', name:'桦木饰面板', model:'BO-800', spec:'原木 · 宽 800 mm', category:'装潢材料', color:'原木', unit:'张', scale:0, price:null, currency:null},
        {id:'RCK-FL-09', name:'落地海报架', model:'FL-090', spec:'炭黑 · 宽 900 mm', category:'展示道具', color:'黑色', unit:'组', scale:0, price:'98.00', currency:'CNY', disabled:true},
        {id:'CAB-2D-WH', productId:'CAB-2D-GY', name:'两门金属衣柜', model:'LM-02', spec:'暖白 · 宽 900 mm', category:'储物设备', color:'白色', unit:'件', scale:0, price:'139.00', currency:'CNY', stock:0},
        {id:'CAB-2D-TW', productId:'CAB-2D-GY', name:'两门金属衣柜', model:'LM-02', spec:'雾银 · 宽 900 mm', category:'储物设备', color:'灰色', unit:'件', scale:0, price:'630.00', currency:'TWD'},
        {id:'CAB-2D-RAW', productId:'CAB-2D-GY', name:'两门金属衣柜', model:'LM-02', spec:'原色 · 宽 900 mm', category:'储物设备', color:'灰色', unit:'件', scale:0, price:null, currency:null},
        {id:'PAP-LI-90', productId:'PAP-LI-60', name:'法理纸', model:'FR-900', spec:'米白 · 宽 900 mm', category:'装潢材料', color:'白色', unit:'米', scale:0, price:'100.00', currency:'CNY'},
        {id:'CAB-3D-GY', productId:'CAB-3D-SD', name:'三門金屬置物櫃', model:'LM-03', spec:'石墨灰 · 寬 1,200 mm', category:'储物设备', color:'灰色', unit:'座', scale:0, price:'4750.00', currency:'TWD'}
    ].map(product => ({productVersion:1, skuVersion:1, stock:18, productId:product.id,
        productImages:clone(productPictures[product.productId || product.id] || []),skuImages:clone(skuPictures[product.id] || []),...product}));
    catalog.find(item => item.price === '0').stock = 0;
    const sku = id => catalog.find(item => item.id === id);
    const available = product => Boolean(product && !product.disabled && product.price != null && product.currency);
    let serial = 100;
    function line(product, qty = '1', discount = neutral(), note = '', source = false) {
        return {rid:++serial, product:clone(product), qty, discount, note, source};
    }
    function sourceLine(id, qty, discount = neutral(), note = '') {
        return line(sku(id), qty, discount, note, true);
    }
    function seeded(id, number, title, date, customer, rows, discount = neutral(), note = '', generated = false) {
        const currency = rows[0].product.currency;
        return {id, number, title, date, customer:{...emptyCustomer(), ...customer}, rows, discount, note, generated, version:0, issuer:clone(issuer), lockCurrency:currency, locale:currency === 'TWD' ? 'zh-TW' : 'zh-CN'};
    }

    const longParts = [
        '第一批交付請安排於平日上午。現場收貨區位於卸貨平台內側，車輛到場後請先聯繫窗口確認樓層及指定動線。',
        '依照各展示區的配置分箱，外箱請標示樓層、區域、品項名稱及數量。隨箱提供安裝說明與安裝配件清單。',
        '若現場位置需調整，請於出貨前三個工作日完成確認。照明色溫與展示架規格依本單列示內容交付。'
    ];
    const longRows = Array.from({length:14}, (_,index) => sourceLine(
        ['CAB-3D-SD','TRK-AL-24','LGT-WM-35'][index % 3],
        index % 3 === 1 ? '2.125' : String(index % 4 + 1),
        index % 4 === 0 ? rate(9) : neutral(),
        longParts[index % 3]
    ));
    longRows.push(line({...sku('LGT-WM-35'), price:'0'},'1',neutral(),'隨主單附送，收貨時請與安裝配件一同點收。',true));
    const quotes = [
        seeded('q1','QT-20261122-006','展厅储物设备报价',seedTime('22','15:40'),{name:'禾木设计事务所',contact:'林青',phone:'021-5550-0136',address:'上海市长宁区澄川路 28 号 A 栋 4 楼样品室'},[
            sourceLine('CAB-2D-GY','2',rate(9),'按客户要求贴分区标签。'), sourceLine('PAP-LI-60','1.50',fixed('100.00'),'按 600 mm 宽幅裁切。')
        ],rate(9.5),'交期另行确认。送货前请联系收货人。'),
        seeded('q2','QT-1151122-005','展櫃與導軌配置報價',seedTime('22','14:30'),{name:'向野展示設計',contact:'陳怡君',phone:'02-5550-0128',address:'新北市板橋區文景路二段 128 號 6 樓，展示設備收貨窗口。貨車請經北側卸貨入口上坡至 B1，抵達後先至管理室登記，再依管理員指示前往指定卸貨月台。'},longRows,rate(9.8),'交付批次請由雙方共同確認。尺寸以確認圖為準，施工現場需保留完整動線。',true),
        seeded('q3','QT-20261121-004','陈列台与配件补货报价',seedTime('21','16:08'),{name:'照见零售空间'},[sourceLine('SHE-4L-WH','6',rate(8.5)),sourceLine('SIG-AC-A5','6')],neutral(),'含首批台卡样品。'),
        seeded('q4','QT-1151121-003','門市燈條增補報價',seedTime('21','11:26'),{name:'日和生活選物'},[sourceLine('LGT-WM-35','12')],fixed('9000'),'依指定時段送貨。'),
        seeded('q5','QT-20261120-003','滨江店样品物料报价',seedTime('20','17:05'),{name:'松岸商业设计'},[sourceLine('PAP-LI-60','12.50'),sourceLine('SHE-4L-WH','5')],rate(9),'',true),
        seeded('q6','QT-1151120-002','辦公區置物櫃報價',seedTime('20','10:20'),{name:'序物工作室'},[sourceLine('CAB-3D-SD','4')]),
        seeded('q7','QT-20261119-002','样品室标识物料报价',seedTime('19','15:48'),{name:'向光品牌顾问'},[sourceLine('SIG-AC-A5','3')]),
        seeded('q8','QT-20261119-001','前台展示架报价',seedTime('19','09:15'),{},[sourceLine('SHE-4L-WH','8')],rate(9),'预留样品确认。',true)
    ];
    function templateRow(id, discount = '') {
        return {rid:++serial, id, discount};
    }
    const templates = [
        {id:'t1', scope:'personal', name:'门店陈列 · 常用组合', title:'门店陈列设备报价', discount:'9.5', note:'标准展陈组合，交付周期 7 个工作日。送货前请确认门店收货窗口。', updated:seedTime('22','14:20'), version:0, rows:[templateRow('SHE-4L-WH','9'), templateRow('SHE-4L-WH','8')]},
        {id:'t2', scope:'personal', name:'软装材料 · 标准配置', title:'装潢材料报价单', discount:'', note:'', updated:seedTime('21','10:00'), version:0, rows:[templateRow('PAP-LI-60'), templateRow('SIG-AC-A5')]},
        {id:'t3', scope:'personal', name:'开业物料 · 待修复', title:'开业物料报价', discount:'9.2', note:'开业前一周统一配送，含安装配件清单。', updated:seedTime('20','10:00'), version:0, rows:[templateRow('SHE-4L-WH'), templateRow('RCK-FL-09','9'), templateRow('CAB-3D-SD'), templateRow('DEL-040')]},
        {id:'t4', scope:'public', name:'台灣門市 · 展櫃與導軌', title:'門市展示設備報價', discount:'9.9', note:'交付批次請由雙方共同確認，尺寸以確認圖為準。', updated:seedTime('22','11:40'), version:0, rows:[templateRow('CAB-3D-SD'), templateRow('TRK-AL-24','9'), templateRow('LGT-WM-35')]},
        {id:'t5', scope:'public', name:'展厅项目 · 物料篮', title:'展厅基础物料报价', discount:'', note:'展厅基础配置，不含现场安装。', updated:seedTime('20','11:20'), version:0, rows:[templateRow('CAB-2D-GY'), templateRow('PAP-LI-60'), templateRow('SIG-AC-A5')]},
        {id:'t6', scope:'public', name:'装潢备选 · 待维护售价', title:'饰面材料报价', discount:'', note:'', updated:seedTime('19','12:00'), version:0, rows:[templateRow('PAN-BO-80')]}
    ];
    const state = {
        view:'list', scope:'personal', quote:null, template:null, draft:null, templateDraft:null,
        quoteFilters:{number:'', title:'', customer:'', start:'', end:'', status:'', page:1, size:10},
        templateFilters:{personal:{query:'', page:1, size:10}, public:{query:'', page:1, size:10}},
        paper:null, picker:null, modal:null
    };
    const quoteBy = id => quotes.find(quote => quote.id === id && !quote.deleted);
    const templateBy = id => templates.find(template => template.id === id);
    const currencyOf = draft => draft.lockCurrency || draft.rows[0]?.product.currency || '';

    function decimal(value, scale, maxWhole = 14, allowTrailing = false) {
        const match = /^(\d+)(?:\.(\d+))?$/.exec(String(value).trim());
        if (!match) return null;
        const whole = match[1].replace(/^0+(?=\d)/,'');
        const fraction = allowTrailing ? (match[2] || '').replace(/0+$/,'') : (match[2] || '');
        if (whole.length > maxWhole || fraction.length > scale) return null;
        return BigInt(whole + fraction.padEnd(scale,'0'));
    }
    const round = (amount, divisor) => (amount + divisor / 2n) / divisor;
    const foldError = '折扣须为 0～10 折，最多三位小数。';
    function foldValue(input) {
        const scaled = decimal(input,3,2);
        return scaled != null && scaled <= 10000n ? scaled : null;
    }
    function foldNumber(input) {
        const scaled = foldValue(input);
        if (scaled == null) return '';
        const fraction = String(scaled % 1000n).padStart(3,'0').replace(/0+$/,'');
        return `${scaled / 1000n}${fraction ? `.${fraction}` : ''}`;
    }
    function foldText(input) {
        const fold = foldNumber(input);
        return fold ? `${fold} 折` : '—';
    }
    const savedDiscount = discount => discount.mode === 'rate' ? rate(foldNumber(discount.value)) : clone(discount);
    function discountTotal(amount, discount, ccy) {
        if (amount == null) return {value:null, error:''};
        if (!discount?.value.trim() || discount.mode === 'none') return {value:amount, error:''};
        if (discount.mode === 'rate') {
            const fold = foldValue(discount.value);
            return fold == null ? {value:null,error:foldError} : {value:round(amount * fold,10000n),error:''};
        }
        const input = decimal(discount.value,2);
        if (input == null || input > amount) return {value:null, error:`金额须为 ${money(0n,ccy)}～${money(amount,ccy)}，最多两位小数。`};
        return {value:input,error:''};
    }
    function calculate(draft) {
        const maxCents = 9999999999999999n;
        const lines = draft.rows.map(row => {
            const quantity = decimal(row.qty,row.product.scale,14,true);
            if (quantity == null || quantity <= 0n) {
                const quantityError = `请输入大于 0 的数量，最多 14 位整数${row.product.scale ? `、${row.product.scale} 位小数` : '，此 SKU 只支持整数'}。`;
                return {rid:row.rid, original:null, value:null, error:'', quantityError};
            }
            const raw = decimal(row.qty,6,14,true) * decimal(row.product.price,6);
            const original = round(raw,10000000000n);
            if (original > maxCents) return {rid:row.rid, original:null, value:null, error:'', quantityError:'行原价超出金额范围，请减少数量。'};
            return {rid:row.rid, original, quantityError:'', ...discountTotal(original,row.discount,row.product.currency)};
        });
        const sum = key => lines.some(row => row[key] == null) ? null : lines.reduce((total,row) => total + row[key],0n);
        const original = sum('original');
        const subtotal = sum('value');
        const final = original > maxCents || subtotal > maxCents ? {value:null,error:'汇总金额超出限额，请减少数量或拆分报价。'} : discountTotal(subtotal,draft.discount,currencyOf(draft));
        return {lines, original, subtotal, final:final.value, finalError:final.error};
    }

    function button(label, action, options = {}) {
        const {glyph, look = '', id, disabled, aria, extra = ''} = options;
        const cls = look === 'link' || look === 'link-danger' ? `qt-link ${look === 'link-danger' ? 'qt-danger' : ''}` : `qt-btn ${look ? `qt-${look}` : ''}`;
        return `<button type="button" class="${cls}" data-act="${action}" ${id != null ? `data-id="${escape(id)}"` : ''} ${aria ? `aria-label="${escape(aria)}"` : ''} ${aria && !label ? `data-tooltip="${escape(aria)}"` : ''} ${disabled ? 'disabled' : ''} ${extra}>${glyph ? icon(glyph) : ''}${escape(label)}</button>`;
    }
    const status = (label, kind = '') => `<span class="qt-status ${kind ? `qt-${kind}` : ''}">${escape(label)}</span>`;
    const linkedOrder = quote => quote.orderId ? window.ERPModules?.order?.orderInfo?.(quote.orderId) : null;
    const quoteStatus = quote => {
        const linked = linkedOrder(quote);
        if (quote.generated && linked?.cancelled) return `${status('已生成订单','green')} ${status('关联订单已取消','amber')}`;
        return status(quote.generated ? '已生成订单' : '未生成订单',quote.generated ? 'green' : '');
    };
    const link = (label,action,id) => button(label,action,{id,look:'link'});
    const banner = (text, kind = '') => `<div class="qt-banner ${kind ? `qt-${kind}` : ''}" ${kind === 'error' ? 'role="alert"' : ''}>${icon(kind ? 'circle-alert' : 'info')}<span>${escape(text)}</span></div>`;
    function field(label, attrs, value, options = {}) {
        const {required, multiline, hint, errorKey} = options;
        const errorId = errorKey ? `qt-err-${errorKey}` : '';
        const control = multiline ? `<textarea ${attrs}>
${escape(value)}</textarea>` : `<input ${attrs} value="${escape(value)}" ${errorId ? `aria-describedby="${errorId}"` : ''}>`;
        return `<label class="qt-field"><span>${escape(label)}${required ? ' <span class="qt-required" aria-hidden="true">*</span>' : ''}${hint ? ` <span class="qt-muted">${escape(hint)}</span>` : ''}</span>${control}${errorId ? `<span class="qt-inline-error" id="${errorId}"></span>` : ''}</label>`;
    }
    const option = (value,label,current) => `<option value="${escape(value)}"${value === current ? ' selected' : ''}>${escape(label)}</option>`;
    const options = (items,current) => items.map(([key,label]) => option(key,label,current)).join('');
    const search = (label,key,value,cls = '',maxlength = 256) => `<label class="qt-search${cls ? ` ${cls}` : ''}">${icon('search')}<input type="search" aria-label="${escape(label)}" data-bind="${key}" placeholder="${escape(label)}" maxlength="${maxlength}" value="${escape(value)}"></label>`;
    const empty = (heading, copy, action = '') => `<div class="qt-empty"><span class="qt-empty-icon">${icon('file-search')}</span><h3>${escape(heading)}</h3>${copy ? `<p>${escape(copy)}</p>` : ''}${action}</div>`;
    const panel = content => `<section class="qt-panel qt-pad">${content}</section>`;
    const sectionHeading = (title, actions = '') => `<div class="qt-section"><h2>${escape(title)}</h2>${actions}</div>`;
    function heading(title, subtitle, actions, options = {}) {
        const {crumb = '', badge = ''} = options;
        const templateView = ['templates','template-detail','template-editor'].includes(state.view);
        const parent = templateView ? '报价模板' : '报价单列表';
        const scope = state.view === 'template-editor' ? state.templateDraft.scope : state.view === 'template-detail' ? templateBy(state.template).scope : state.scope;
        const current = crumb || parent;
        const items = [{label:'销售管理'}];
        if (current !== parent) items.push({label:parent,control:button(parent,templateView ? 'template-scope' : 'list',{look:'link',...(templateView ? {id:scope} : {})})});
        items.push({label:current});
        return `<header class="qt-header qt-gutter erp-page-header">${window.ERPBreadcrumb(items)}<div class="qt-headline erp-page-headline"><div><div class="qt-head-title"><h1>${escape(title)}</h1>${badge}</div>${subtitle ? `<p class="erp-page-description">${escape(subtitle)}</p>` : ''}</div><div class="qt-row">${actions}</div></div></header>`;
    }
    const work = body => `<div class="qt-work qt-gutter qt-stack">${body}</div>`;
    const table = (header,rows,cls = '') => `<div class="qt-tablewrap"><table class="qt-table ${cls}"><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table></div>`;
    const ths = labels => labels.map(label => Array.isArray(label) ? `<th scope="col" class="${label[1]}">${label[0]}</th>` : `<th scope="col">${label}</th>`).join('');
    function pager(count, filters, key) {
        const pages = Math.max(1,Math.ceil(count / filters.size));
        filters.page = Math.min(pages,filters.page);
        return `<div class="qt-pager qt-row qt-between"><span class="qt-muted">共 ${count} 条记录</span><div class="qt-row"><select aria-label="每页条数" data-bind="${key}-size">${options([[10,'10 条 / 页'],[5,'5 条 / 页'],[20,'20 条 / 页']],filters.size)}</select>${button('',`${key}-page`,{id:-1,glyph:'chevron-left',aria:'上一页',look:'icon-btn',disabled:filters.page === 1})}<span class="qt-muted qt-number">${filters.page} / ${pages}</span>${button('',`${key}-page`,{id:1,glyph:'chevron-right',aria:'下一页',look:'icon-btn',disabled:filters.page === pages})}</div></div>`;
    }
    const slicePage = (rows,filters) => rows.slice((filters.page - 1)*filters.size,filters.page*filters.size);
    let toastTimer;
    function inform(text) {
        clearTimeout(toastTimer);
        toast.textContent = text;
        toast.hidden = false;
        toastTimer = setTimeout(() => { toast.hidden = true; },3800);
    }
    function go(view) {
        state.view = view;
        render();
        root.scrollIntoView({block:'start'});
    }
    function quoteActions(quote) {
        const disabledAction = (label, action, look, tip) => `<span class="qt-action-tip" data-tooltip="${tip}">${button(label,action,{id:quote.id,look,disabled:true,aria:`${label}（${tip}）`})}</span>`;
        const edit = quote.generated ? disabledAction('修改','edit','link','已生成订单，不可修改') : link('修改','edit',quote.id);
        const order = button(quote.generated ? '查看订单' : '转为订单','to-order',{id:quote.id,look:'link'});
        const remove = quote.generated ? disabledAction('删除','delete','link-danger','已生成订单，不可删除') : button('删除','delete',{id:quote.id,look:'link-danger'});
        return `<div class="qt-line-actions qt-actions-start">${link('详情','detail',quote.id)}${edit}${link('生成新报价','copy',quote.id)}${order}${remove}</div>`;
    }
    function quoteResults() {
        const f = state.quoteFilters;
        const number = f.number.trim().toLowerCase();
        const title = f.title.trim().toLowerCase();
        const customer = f.customer.trim().toLowerCase();
        const records = quotes.filter(quote => !quote.deleted && (!number || quote.number.toLowerCase().includes(number)) && (!title || quote.title.toLowerCase().includes(title)) && (!customer || quote.customer.name.toLowerCase().includes(customer)) && (!f.status || (f.status === 'generated') === quote.generated) && (!f.start || quote.date.slice(0,10) >= f.start) && (!f.end || quote.date.slice(0,10) <= f.end));
        records.sort((a,b) => b.date.localeCompare(a.date));
        const pages = pager(records.length,f,'quote');
        const rows = slicePage(records,f).map(quote => {
            const ccy = currencyOf(quote);
            const total = calculate(quote).final;
            return `<tr><td class="qt-mono qt-nowrap">${escape(quote.number)}</td><td><button class="qt-title-button" type="button" data-act="detail" data-id="${quote.id}">${escape(quote.title)}</button></td><td>${escape(quote.customer.name) || '<span class="qt-muted">—</span>'}</td><td class="qt-number">${dated(quote.date)}</td><td>${quoteStatus(quote)}</td><td class="qt-end qt-number qt-nowrap"><strong>${money(total,ccy)}</strong></td><td>${quoteActions(quote)}</td></tr>`;
        }).join('');
        const headers = ths(['单号','报价标题','客户名称','报价时间','转单状态',['报价总额','qt-end'],'操作']);
        return (rows ? table(headers,rows,'qt-list') : empty('没有符合条件的报价单','试试其他关键词或报价日期。')) + pages;
    }
    function renderList() {
        const filters = state.quoteFilters;
        return heading('报价单列表','仅显示由你创建的报价单。',button('新建报价单','new',{look:'primary',glyph:'plus'})) + work(`<section class="qt-panel"><form class="erp-filters" data-filter="quotes"><label><span>单号</span><input type="search" name="number" value="${escape(filters.number)}" placeholder="输入报价单号" maxlength="16" autocomplete="off"></label><label><span>报价标题</span><input type="search" name="title" value="${escape(filters.title)}" placeholder="输入报价标题" maxlength="256" autocomplete="off"></label><label><span>客户名称</span><input type="search" name="customer" value="${escape(filters.customer)}" placeholder="输入客户名称" maxlength="256" autocomplete="off"></label><label><span>转单状态</span><select name="status">${options([['','全部转单状态'],['open','未生成订单'],['generated','已生成订单']],filters.status)}</select></label>${window.ERPDateRange.render('报价日期',filters.start,filters.end)}<div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-act="reset-quotes">重置</button></div></form><div id="qt-quote-results" aria-live="polite">${quoteResults()}</div></section>`);
    }

    function makeDraft() {
        return {mode:'new', title:'报价单', date:today(), customer:emptyCustomer(), issuer:clone(issuer), rows:[], note:'', discount:neutral(), lockCurrency:'', dirty:false, titleTouched:false, conflicts:[]};
    }
    function makeFromQuote(quote, mode, clearCustomer = false) {
        const draft = {...clone(quote), mode, origin:quote.id, expectedVersion:quote.version, dirty:false, titleTouched:false, conflicts:[]};
        if (mode === 'copy') {
            if (clearCustomer) draft.customer = emptyCustomer();
            draft.lockCurrency = '';
            draft.number = '';
        }
        return draft;
    }
    function discountControl(discount, key, ccy, label) {
        const isFold = discount.mode === 'rate';
        const unit = isFold ? '折' : ccy;
        const affix = isFold ? '折' : symbol(ccy);
        return `<div class="qt-discount"><select aria-label="${escape(label)}方式" data-bind="${key}-mode">${options(Object.entries(modes),discount.mode)}</select><label${discount.mode === 'none' ? ' hidden' : ''}${!isFold && affix ? ' class="qt-money-input"' : ''}><input type="text" inputmode="decimal" maxlength="${isFold ? 6 : 17}" aria-label="${escape(label)}${modes[discount.mode]}${unit ? `（${unit}）` : ''}" aria-describedby="qt-err-${key}" data-bind="${key}-value" value="${escape(discount.value)}" ${isFold ? 'placeholder="如 9.5"' : ''}>${affix ? `<span aria-hidden="true">${affix}</span>` : ''}</label></div><span id="qt-err-${key}" class="qt-inline-error"></span>`;
    }
    function productLabel(product, historical = false, showSpec = true) {
        return `<div class="qt-sku"><strong>${escape(product.name)}</strong><span class="qt-mono qt-muted">${escape(product.id)} · ${escape(product.model)}</span>${showSpec ? `<span class="qt-muted">${escape(product.spec)}${historical ? ' · 原报价快照' : ''}</span>` : ''}</div>`;
    }
    function displayTotals(result, ccy) {
        const row = (label, cents) => `<div><dt>${label}</dt><dd class="qt-number">${money(cents,ccy)}</dd></div>`;
        const deducted = (before, after) => before == null || after == null ? null : before - after;
        const final = money(result.final);
        return `<dl class="qt-totals">${row('商品原价合计',result.original)}${row('商品优惠',deducted(result.original,result.subtotal))}${row('整单优惠前',result.subtotal)}${row('整单优惠',deducted(result.subtotal,result.final))}<div class="qt-total"><dt>报价总额</dt><dd class="qt-number${final.length > 13 ? ' qt-long-money' : ''}">${totalSymbol(result.final,ccy)}${final}</dd></div></dl>`;
    }
    function quoteLineTable(rows) {
        const columns = [['序号','qt-line-index-col'],['商品/SKU','qt-line-product-col'],['单价','qt-line-price-col qt-end'],['数量','qt-line-quantity-col'],['优惠','qt-line-discount-col'],['金额','qt-line-amount-col qt-end'],'备注'];
        return table(ths(columns),rows,'qt-quote-line-table');
    }
    function linePriceCell(product) {
        return `<td class="qt-end qt-number qt-line-price">${priceText(product.price,product.currency)}</td>`;
    }
    function lineOriginalText(result, ccy) {
        return result?.original != null && result.value !== result.original ? `原价 ${money(result.original,ccy)}` : '';
    }
    function lineAmountCell(ccy, result, rid) {
        return `<td class="qt-end qt-number qt-line-amount"><strong${rid == null ? '' : ` data-number-row="${rid}"`}>${money(result?.value,ccy)}</strong><span class="qt-cell-sub qt-muted"${rid == null ? '' : ` data-original-row="${rid}"`}>${lineOriginalText(result,ccy)}</span></td>`;
    }
    function variantControl(row,index) {
        const current=row.product;
        const choices=[current,...selection.variants(catalog,current).filter(p=>p.id!==current.id)];
        const ccy=currencyOf(state.draft);
        const hint=choices.length===1 ? '此商品暂无其他规格' : '切换读取新 SKU 单价，保留数量、优惠与备注。';
        return `<label class="qt-variant-control qt-inline-field"><span>规格/SKU</span><select aria-label="第 ${index+1} 行规格 / SKU" aria-describedby="qt-variant-help-${row.rid}" title="${hint}" data-bind="variant-${row.rid}" ${choices.length===1 ? 'disabled' : ''}>${choices.map(p=>{
            const reason=!available(p) ? '不可报价' : p.currency!==ccy ? '币种不一致' : '';
            return `<option value="${escape(p.id)}" ${p.id===current.id ? 'selected' : ''} ${p.id!==current.id && reason ? 'disabled' : ''}>${escape(p.spec)} · ${escape(p.id)}${p.id!==current.id && reason ? `（${reason}）` : ''}</option>`;
        }).join('')}</select><span id="qt-variant-help-${row.rid}" class="qt-sr-only">${hint}</span></label>`;
    }
    function replaceQuoteSKU(row,product) {
        if(!available(product) || product.currency!==currencyOf(state.draft))return false;
        row.product=clone(product);row.source=false;
        state.draft.conflicts=state.draft.conflicts.filter(id=>id!==row.rid);
        state.draft.dirty=true;
        return true;
    }
    function rowView(row, index) {
        const {rid, product} = row;
        return `<article class="qt-edit-line" data-row="${rid}" aria-label="第 ${index+1} 项商品">
            <span class="qt-edit-index qt-mono qt-muted">${String(index+1).padStart(2,'0')}</span>
            <div class="qt-edit-info">
                <div class="qt-edit-image">${selection.thumbnail(product)}</div>
                <div class="qt-field qt-edit-product">${productLabel(product,row.source,false)}${row.source ? '<span class="qt-muted">原报价快照</span>' : ''}</div>
                ${variantControl(row,index)}
            </div>
            <div class="qt-field qt-edit-price"><span class="qt-edit-label">单价</span><div class="qt-number">${priceText(product.price,product.currency)}</div></div>
            <label class="qt-field qt-edit-quantity"><span class="qt-edit-label">数量</span><span class="qt-quantity-control"><input class="qt-qty" aria-label="第 ${index+1} 行数量" aria-describedby="qt-qty-help-${rid} qt-err-qty-${rid}" title="${product.scale ? `最多 ${product.scale} 位小数` : '只支持整数'}" type="text" inputmode="decimal" maxlength="26" data-bind="qty-${rid}" value="${escape(row.qty)}"><span class="qt-quantity-unit" aria-hidden="true">${escape(product.unit)}</span></span><span id="qt-qty-help-${rid}" class="qt-sr-only">单位：${escape(product.unit)}；${product.scale ? `最多 ${product.scale} 位小数` : '只支持整数'}。</span><span id="qt-err-qty-${rid}" class="qt-inline-error"></span></label>
            <div class="qt-field qt-edit-discount"><span class="qt-edit-label">优惠</span><div>${discountControl(row.discount,`line-${rid}`,product.currency,`第 ${index+1} 行`)}</div></div>
            <div class="qt-field qt-edit-amount"><span class="qt-edit-label">金额</span><div class="qt-number qt-line-amount"><strong data-number-row="${rid}">${money(null,product.currency)}</strong><span class="qt-cell-sub qt-muted" data-original-row="${rid}"></span></div></div>
            <div class="qt-edit-actions">${button('','replace-line',{id:rid,glyph:'repeat-2',look:'icon-btn',aria:`替换第 ${index+1} 行商品`})}${button('','remove-line',{id:rid,glyph:'trash-2',look:'icon-btn',aria:`移除第 ${index+1} 行`})}</div>
            <label class="qt-inline-field qt-edit-line-note"><span>行备注</span><textarea class="qt-edit-note" data-bind="note-${rid}" aria-label="第 ${index+1} 项备注" aria-describedby="qt-note-visibility" placeholder="添加行备注（客户版可见）" maxlength="1024">${escape(row.note)}</textarea></label>
            <div class="qt-row qt-edit-conflict" data-conflict-row="${rid}" hidden><span class="qt-inline-error">商品资料已变化</span>${link('刷新此行','refresh-line',rid)}</div>
        </article>`;
    }
    function editor() {
        const draft = state.draft;
        const ccy = currencyOf(draft);
        const edit = draft.mode === 'edit';
        const copy = draft.mode === 'copy';
        const title = edit ? '修改报价单' : '新建报价单';
        const reference = edit ? `单号 ${draft.number}` : copy ? `复制自 ${quoteBy(draft.origin)?.number || '原报价'} · 未编号` : '未编号 · 保存后生成正式单号';
        const actions = button('取消','leave-editor') + button('预览客户版','preview',{glyph:'eye'}) + button('保存报价单','save-quote',{glyph:'save',look:'primary'});
        const customers = Object.entries(customerFields).map(([key,label]) => field(label,`type="${key === 'phone' ? 'tel' : 'text'}" data-bind="customer-${key}" maxlength="${customerLengths[key]}"`,draft.customer[key])).join('');
        const fields = panel(`${sectionHeading('报价信息')}<div class="qt-fields">${field('报价标题','type="text" data-bind="draft-title" required maxlength="256"',draft.title,{required:true,errorKey:'title'})}${field('报价时间','type="datetime-local" data-bind="draft-date" required',draft.date,{required:true,errorKey:'date'})}</div>`) + panel(`${sectionHeading('客户资料','<span class="qt-muted">选填 · 客户版可见</span>')}<div class="qt-fields qt-customer-grid">${customers}</div>`);
        const rowData = draft.rows.map(rowView).join('');
        const lineTable = rowData ? `<div class="qt-edit-lines"><div class="qt-edit-head" aria-hidden="true"><span>#</span><span>商品信息</span><span>单价 (${escape(ccy)})</span><span>数量</span><span>优惠</span><span>金额</span><span>操作</span></div>${rowData}</div>` : empty('还没有商品明细','添加同币种 SKU，或套用已有报价模板。');
        const lineTools = `${ccy ? status(`${ccy} ${edit ? '原单币种' : '报价币种'}`,'blue') : '<span class="qt-muted">首条商品确定币种</span>'}<span class="qt-muted">${draft.rows.length} 行</span>${draft.rows.length ? '<span class="qt-muted" id="qt-note-visibility">备注在客户版可见</span>' : ''}`;
        const lines = `<section class="qt-panel"><div class="qt-row qt-between qt-sectionbar"><div class="qt-row"><h2>商品明细</h2>${lineTools}</div><div class="qt-row">${edit ? '' : button('套用模板','choose-template',{glyph:'layers'})}${button('添加商品','products',{glyph:'plus'})}</div></div>${lineTable}</section>`;
        const saveAs = edit ? '' : `<div class="qt-row" style="margin-top:16px">${button('另存为模板','save-template-dialog',{glyph:'bookmark'})}</div>`;
        const summary = panel(`<h2>报价汇总</h2><div class="qt-summary-discount"><strong>整单优惠</strong>${discountControl(draft.discount,'order',ccy,'整单')}</div><div id="qt-editor-totals" aria-live="polite"></div>${saveAs}`);
        const notes = panel(`${sectionHeading('整单备注')}${field('','data-bind="draft-note" aria-label="整单备注" maxlength="1024" placeholder="交付安排、补充说明等"',draft.note,{multiline:true,hint:'客户版可见 · 最多 1024 字'})}`);
        const demo = draft.rows.some(row => !row.source && available(sku(row.product.id))) ? `<details class="qt-muted"><summary>原型演示 · 商品变动</summary><div class="qt-row" style="margin-top:8px">${button('模拟首条当前 SKU 改价','demo-update',{glyph:'flask-conical'})}<span>改价后，可用预览或保存查看版本冲突。</span></div></details>` : '';
        return heading(title,reference,actions,{crumb:title}) + work(`${copy ? banner('已带入原报价的商品快照、单价和交易条件。替换商品时将读取当前资料。') : ''}<div id="qt-editor-message" aria-live="polite"></div><div class="qt-editor"><div class="qt-stack">${fields}${lines}${demo}</div><aside class="qt-stack qt-summary" aria-label="报价汇总与备注">${summary}${notes}</aside></div>`);
    }
    function setError(id, message, target = '') {
        const node = root.querySelector(`#qt-err-${id}`);
        if (node) node.textContent = message || '';
        if (target) {
            const input = root.querySelector(`[data-bind="${target}"]`);
            if (input) message ? input.setAttribute('aria-invalid','true') : input.removeAttribute('aria-invalid');
        }
    }
    function syncEditor(validate = false) {
        const draft = state.draft;
        const results = calculate(draft);
        root.querySelector('#qt-editor-totals').innerHTML = displayTotals(results,currencyOf(draft));
        draft.rows.forEach((row,index) => {
            const result = results.lines[index];
            setError(`qty-${row.rid}`,result.quantityError,`qty-${row.rid}`);
            setError(`line-${row.rid}`,result.error,`line-${row.rid}-value`);
            const value = root.querySelector(`[data-number-row="${row.rid}"]`);
            const original = root.querySelector(`[data-original-row="${row.rid}"]`);
            const ccy = row.product.currency;
            value.textContent = money(result.value,ccy);
            original.textContent = lineOriginalText(result,ccy);
            root.querySelector(`[data-conflict-row="${row.rid}"]`).hidden = !draft.conflicts.includes(row.rid);
        });
        setError('order',results.finalError,'order-value');
        if (validate) {
            setError('title',draft.title.trim() ? '' : '请输入报价标题。','draft-title');
            setError('date',draft.date ? '' : '请选择报价时间。','draft-date');
        }
        return results;
    }
    function validateQuote() {
        const draft = state.draft;
        const result = calculate(draft);
        const ccy = currencyOf(draft);
        const origin = draft.origin && quoteBy(draft.origin);
        if (draft.origin && (!origin || origin.version !== draft.expectedVersion || (draft.mode === 'edit' && origin.generated))) {
            return '来源报价已更新或状态已变化。请返回详情重新读取后再继续。';
        }
        draft.conflicts = draft.rows.filter(row => {
            if (row.source) return false;
            const live = sku(row.product.id);
            return !available(live) || live.productVersion !== row.product.productVersion || live.skuVersion !== row.product.skuVersion;
        }).map(row => row.rid);
        if (!draft.title.trim() || !draft.date) return '请检查报价信息中标红的字段。';
        if (!draft.rows.length) return '请至少添加一行可报价商品。';
        if (draft.rows.some(row => row.product.currency !== ccy)) return '全单须使用同一售价币种，请检查商品明细。';
        if (draft.conflicts.length) return '选品后部分商品资料发生变化。请刷新对应行，确认最新数据后再继续。';
        if (result.final == null) return '请检查商品数量、商品优惠或整单优惠。';
        return '';
    }
    function attemptQuote(save) {
        const error = validateQuote();
        if (error) {
            if (state.view !== 'editor') go('editor');
            root.querySelector('#qt-editor-message').innerHTML = banner(error,'error');
            syncEditor(true);
            icons();
            return;
        }
        const draft = state.draft;
        if (!save) {
            state.paper = {from:'editor', quote:clone(draft), shot:false};
            go('paper');
            return;
        }
        const editing = draft.mode === 'edit';
        const ccy = currencyOf(draft);
        const numberDay = today().slice(0,10);
        const [year,month,day] = numberDay.split('-');
        const suffix = `${month}${day}`;
        const stems = [`QT-${year}${suffix}-`,`QT-${Number(year)-1911}${suffix}-`];
        const current = quotes.reduce((maximum,quote) => stems.some(stem => quote.number.startsWith(stem)) ? Math.max(maximum,Number(quote.number.slice(-3))) : maximum,0);
        if (!editing && current === 999) {
            if (state.view !== 'editor') go('editor');
            root.querySelector('#qt-editor-message').innerHTML = banner('今日正式报价单号已用完。','error');
            return;
        }
        const quote = {
            id:editing ? draft.origin : `q${++serial}`,
            number:editing ? draft.number : `${stems[ccy === 'TWD' ? 1 : 0]}${String(current + 1).padStart(3,'0')}`,
            title:draft.title.trim(), date:draft.date, customer:clone(draft.customer), issuer:clone(draft.issuer), note:draft.note,
            rows:draft.rows.map(row => ({...clone(row),discount:savedDiscount(row.discount),source:true})), discount:savedDiscount(draft.discount), lockCurrency:ccy,
            generated:false, version:editing ? draft.expectedVersion + 1 : 0, locale:draft.locale || 'zh-CN'
        };
        if (editing) quotes.splice(quotes.findIndex(item => item.id === quote.id),1,quote);
        else quotes.unshift(quote);
        state.quote = quote.id;
        state.draft = null;
        state.paper = null;
        go('detail');
        inform(editing ? '报价单已更新。' : `报价单已保存 · ${quote.number}`);
    }
    function quoteDetail() {
        const quote = quoteBy(state.quote);
        const ccy = currencyOf(quote);
        const computed = calculate(quote);
        const linked = linkedOrder(quote);
        const actions = `${button(quote.generated ? (linked?.cancelled ? '查看已取消订单' : '查看关联订单') : '转为订单','to-order',{id:quote.id,disabled:quote.generated && !quote.orderId})}${quote.generated ? '' : button('删除','delete',{id:quote.id,glyph:'trash-2',look:'danger'}) + button('修改报价','edit',{id:quote.id,glyph:'pencil'})}${button('生成新报价','copy',{id:quote.id,glyph:'copy'})}${button('查看客户版','view-paper',{id:quote.id,glyph:'eye',look:'primary'})}`;
        const customers = Object.entries(customerFields).map(([key,label]) => `<div><dt>${label}</dt><dd>${escape(quote.customer[key]) || '—'}</dd></div>`).join('');
        const rows = quote.rows.map((row,index) => `<tr class="qt-line">
            <td class="qt-muted qt-number">${String(index + 1).padStart(2,'0')}</td>
            <td><div class="qt-detail-product">${selection.thumbnail(row.product)}${productLabel(row.product)}</div></td>
            ${linePriceCell(row.product)}
            <td class="qt-number qt-line-quantity">${escape(row.qty)} ${escape(row.product.unit)}</td>
            <td>${discountText(row.discount,ccy)}</td>
            ${lineAmountCell(ccy,computed.lines[index])}
            <td>${row.note ? `<p class="qt-prose">${escape(row.note)}</p>` : '<span class="qt-muted">—</span>'}</td>
        </tr>`).join('');
        const left = `<div class="qt-stack">${panel(`${sectionHeading('客户资料')}<dl class="qt-facts qt-customer-grid">${customers}</dl>`)}<section class="qt-panel"><div class="qt-row qt-sectionbar"><h2>商品明细</h2><span class="qt-muted">${quote.rows.length} 行 · ${ccy}</span></div>${quoteLineTable(rows)}</section>${quote.note ? panel(sectionHeading('报价备注') + `<p class="qt-prose">${escape(quote.note)}</p>`) : ''}</div>`;
        const summary = `<aside class="qt-panel qt-pad qt-summary"><h2>报价汇总</h2><div class="qt-summary-discount"><span class="qt-muted">整单优惠方式</span><strong>${discountText(quote.discount,ccy)}</strong></div>${displayTotals(computed,ccy)}</aside>`;
        const lockBanner = quote.generated
            ? linked?.cancelled
                ? banner(`此报价关联订单 ${linked.number} 已取消；原报价继续保持锁定，不可修改、删除或再次转单。如需重新交易，请点击「生成新报价」建立独立新报价后再转单。`,'error')
                : banner('此报价已生成订单，可查看客户版或生成新报价。')
            : '';
        return heading(quote.title,`${quote.number} · ${dated(quote.date)}`,actions,{crumb:'报价详情',badge:quoteStatus(quote)}) + work(`${lockBanner}<div class="qt-editor">${left}${summary}</div>`);
    }
    const discountText = (discount,ccy) => {
        if (!discount?.value.trim() || discount.mode === 'none') return '—';
        if (discount.mode === 'rate') return foldText(discount.value);
        return money(decimal(discount.value,2),ccy);
    };
    let dialogReturnFocus;
    function dialogContent(title,body,footer,width = 520) {
        if (!dialog.open) dialogReturnFocus = document.activeElement;
        window.ERPAlertDialog?.reset(dialog);
        delete dialog.dataset.kind;
        dialog.style.setProperty('--dialog-width',`${width}px`);
        dialog.innerHTML = `<header class="qt-row qt-between qt-dialog-head"><h2 id="qt-dialog-title">${escape(title)}</h2>${button('','close',{glyph:'x',look:'icon-btn',aria:'关闭弹窗'})}</header><div class="qt-dialog-body">${body}</div><footer class="qt-row qt-between qt-dialog-foot">${footer}</footer>`;
        if (!dialog.open) dialog.showModal();
        icons();
    }
    const dialogButtons = (primary, cancel = '取消') => `<span></span><div class="qt-row">${button(cancel,'close')}${primary}</div>`;
    function closeDialog() {
        const wasOpen=dialog.open;
        if (wasOpen) dialog.close();
        window.ERPAlertDialog?.reset(dialog);
        state.modal = null;
        if (wasOpen && dialogReturnFocus?.isConnected) dialogReturnFocus.focus();
    }
    function ask(title,text,label,handler,look = 'primary',opts = {}) {
        if (!dialog.open) dialogReturnFocus = document.activeElement;
        state.modal = {action:handler};
        delete dialog.dataset.kind;
        const isDelete = /删除/.test(title);
        const tone = opts.tone || (isDelete ? 'danger' : 'warning');
        const danger = look === 'danger';
        const cancelText = opts.cancelText || (/放弃/.test(title) ? '继续编辑' : '取消');
        const closeBtn = opts.showClose ? '<button type="button" class="erp-alert-close" data-act="close" aria-label="关闭弹窗">×</button>' : '';
        const confirmClass = danger ? 'erp-alert-btn is-danger' : 'erp-alert-btn is-primary';
        window.ERPAlertDialog.prepare(dialog,{tone,bodyId:'qt-dialog-body'});
        dialog.innerHTML = window.ERPAlertDialog.render({
            titleId:'qt-dialog-title',
            bodyId:'qt-dialog-body',
            title,
            bodyHtml:`<p>${escape(text)}</p>`,
            tone,
            closeButtonHtml:closeBtn,
            actionsHtml:`<button type="button" class="erp-alert-btn" data-act="close">${escape(cancelText)}</button><button type="button" class="${confirmClass}" data-act="confirm">${escape(label)}</button>`
        });
        if (!dialog.open) dialog.showModal();
        window.ERPAlertDialog.focusInitial(dialog,{safeSelector:'[data-act="close"]',confirmSelector:'[data-act="confirm"]',preferSafe:tone !== 'info' || danger});
    }
    function copyDialog(quote) {
        state.modal = {copy:quote.id,clear:false};
        const choice = (value,title,text,checked) => `<label class="qt-choice"><input type="radio" name="qt-copy-mode" data-bind="copy-mode" value="${value}" ${checked ? 'checked' : ''}><div><strong>${title}</strong><p class="qt-muted">${text}</p></div></label>`;
        dialogContent('生成新报价',`<div class="qt-stack"><p class="qt-muted">来源 · ${escape(quote.number)}　${escape(quote.title)}</p><div class="qt-choices">${choice('keep','保留客户资料','带入原报价的客户资料和交易条件。',true)}${choice('clear','清空客户资料','清空客户名称、联系人、联系电话和收货地址，保留原报价其他内容。',false)}</div></div>`,dialogButtons(button('生成草稿','confirm-copy',{look:'primary'})));
    }
    function refreshDialog(row) {
        const live = sku(row.product.id);
        if (!available(live) || live.currency !== currencyOf(state.draft)) {
            dialogContent('刷新商品资料',banner(!available(live) ? '该 SKU 当前不可用。请替换商品或移除此行。' : `当前售价币种已改为 ${live.currency}。请替换同币种商品，或在新建时移除旧币种行后重新选品。`,'warning'),dialogButtons(button('替换商品','replace-line',{id:row.rid,look:'primary'}),'返回'));
            return;
        }
        const changes = [
            ['参考售价',priceText(row.product.price,row.product.currency),priceText(live.price,live.currency)],
            ['售价币种',row.product.currency,live.currency],
            ['型号规格',`${row.product.model} · ${row.product.spec}`,`${live.model} · ${live.spec}`],
            ['单位 / 数量精度',`${row.product.unit} / ${row.product.scale}`,`${live.unit} / ${live.scale}`]
        ].map(([name,before,after]) => `<tr><td>${name}</td><td>${escape(before)}</td><td><strong>${escape(after)}</strong></td></tr>`).join('');
        state.modal = {action:() => { row.product = clone(live); state.draft.dirty = true; state.draft.conflicts = state.draft.conflicts.filter(id => id !== row.rid); render(); inform('已使用当前商品资料，请检查重算金额。'); }};
        dialogContent('确认使用最新商品资料',`<div class="qt-stack">${productLabel(live)}${table(ths(['变更项','当前草稿','最新商品资料']),changes)}</div>`,dialogButtons(button('确认刷新','confirm',{look:'primary'})));
    }
    function pickerOpen(kind,replace = 0) {
        closeDialog();
        const quoteMode = kind === 'quote';
        state.picker = {kind,replace:Number(replace), name:'', sku:'', category:'', currency:quoteMode ? currencyOf(state.draft) : '', selected:new Map()};
        const picker = state.picker;
        const categories = [...new Set(catalog.filter(available).map(product => product.category).filter(Boolean))];
        const currencyHint = picker.currency ? `本单使用 ${picker.currency}，只显示同币种的可报价 SKU。` : '首个 SKU 确定本次选择币种，不同币种不能混选。';
        dialogContent(replace ? '替换商品 SKU' : '选取商品 SKU',`<div class="qt-stack qt-picker-content">${banner(`按分类查找，或分别填写商品名称和 SKU。${replace ? '选择一项替换当前商品。' : '勾选后统一添加，切换筛选条件会保留已选商品。'}${currencyHint}`)}<div class="qt-picker-filters"><label class="qt-field"><span>商品分类</span><select data-bind="picker-category">${options([['','全部分类'],...categories.map(value => [value,value])],'')}</select></label>${field('商品名称','type="search" data-bind="picker-name" placeholder="输入商品名称"','')}${field('SKU','type="search" data-bind="picker-sku" placeholder="输入 SKU 编码"','')}${button('重置','reset-picker-filters')}</div><div id="qt-picker-results" aria-live="polite"></div><div id="qt-picker-error" role="alert"></div></div>`,`<span id="qt-picker-count" class="qt-muted" role="status" aria-live="polite"></span><div class="qt-row">${button('取消','close')}${button(replace ? '确认替换' : '添加所选','confirm-picker',{look:'primary',disabled:true})}</div>`,1200);
        dialog.dataset.kind = 'picker';
        pickerResults();
        dialog.querySelector('[data-bind="picker-name"]').focus();
    }
    function pickerResults() {
        const p = state.picker;
        const selectedCurrency = p.selected.values().next().value?.currency;
        const result = selection.filterSKUs(catalog,p).filter(product => available(product) && (!p.currency || product.currency === p.currency));
        const rows = result.map(product => `<tr><td><label class="qt-sku-choice"><input type="${p.replace ? 'radio' : 'checkbox'}" name="qt-skus" data-bind="select-sku" value="${product.id}" aria-label="选择 ${product.id} ${escape(product.name)}" ${p.selected.has(product.id) ? 'checked' : ''} ${!p.replace && selectedCurrency && product.currency !== selectedCurrency ? 'disabled' : ''}></label></td><td>${selection.thumbnail(product)}</td><td><strong title="${escape(product.name)}">${escape(product.name)}</strong></td><td>${escape(product.id)}</td><td>${escape(product.category)}</td><td>${escape(product.spec)}</td><td class="qt-number">${priceText(product.price,product.currency)} · ${product.currency}<small class="erp-sku-meta">库存 ${product.stock} · 数量精度 ${product.scale} · ${escape(product.unit)}</small></td></tr>`).join('');
        const target = root.querySelector('#qt-picker-results');
        target.innerHTML = rows ? table(ths(['选择','商品图片','商品名称','SKU','商品分类','规格','参考价 / 库存']),rows,'qt-picker-table erp-sku-table') : empty('没有符合条件的商品','请调整商品分类、商品名称或 SKU；已有勾选会保留。仅显示已启用且维护售价和币种的可报价 SKU。',button('重置筛选','reset-picker-filters',{look:'link'}));
        root.querySelector('#qt-picker-count').textContent = `已选 ${p.selected.size} 项${selectedCurrency ? ` · ${selectedCurrency}` : ''}`;
        dialog.querySelector('[data-act="confirm-picker"]').disabled = !p.selected.size;
        icons();
    }
    function resetPickerFilters() {
        const p = state.picker;
        for (const key of ['category','name','sku']) {
            p[key] = '';
            dialog.querySelector(`[data-bind="picker-${key}"]`).value = '';
        }
        pickerResults();
        dialog.querySelector('[data-bind="picker-name"]').focus();
    }
    function pickerApply() {
        const p = state.picker;
        const selected = [...p.selected.values()];
        if (!selected.length) return;
        if (selected.some(product => !available(sku(product.id)) || sku(product.id).currency !== (p.currency || selected[0].currency))) {
            dialog.querySelector('#qt-picker-error').innerHTML = banner('所选 SKU 当前不可报价或币种不一致，请重新选择。','error');
            return;
        }
        if (p.kind === 'quote') {
            const draft = state.draft;
            if (p.replace) {
                const row = draft.rows.find(row => row.rid === p.replace);
                if (!replaceQuoteSKU(row,selected[0])) { inform('该 SKU 当前不可报价或币种不一致，请重新选择。'); return; }
            } else {
                draft.rows.push(...selected.map(product => line(product)));
            }
            draft.dirty = true;
        } else {
            const template = state.templateDraft;
            if (p.replace) template.rows.find(row => row.rid === p.replace).id = selected[0].id;
            else template.rows.push(...selected.map(product => templateRow(product.id)));
            template.dirty = true;
        }
        closeDialog();
        render();
        if (p.kind === 'quote') {
            const rid=p.replace || state.draft.rows.at(-1).rid, control=root.querySelector(`[data-bind="variant-${rid}"]`);
            (control && !control.disabled ? control : root.querySelector(`[data-bind="qty-${rid}"]`))?.focus();
        }
        inform(p.replace ? '已替换商品。' : `已添加 ${selected.length} 行商品。`);
    }
    function templateHealth(template) {
        const currencies = new Set(template.rows.map(row => sku(row.id)).filter(available).map(product => product.currency));
        const rows = template.rows.map(row => {
            const product = sku(row.id);
            const reason = !product ? 'SKU 已删除或不存在' : product.disabled ? 'SKU 已停用' : !available(product) ? '缺少参考售价或售价币种' : currencies.size > 1 ? `当前售价为 ${product.currency}，模板币种不一致` : '';
            return {row,product,reason};
        });
        return {rows,issues:rows.filter(row => row.reason).length,ccy:currencies.size === 1 ? [...currencies][0] : ''};
    }
    function templateStatus(template) {
        const health = templateHealth(template);
        return health.issues ? status(`${health.issues} 行异常`,'amber') : status('可套用','green');
    }
    function templateResults() {
        const f = state.templateFilters[state.scope];
        const query = f.query.toLowerCase().trim();
        const records = templates.filter(template => template.scope === state.scope && [template.name,template.title].some(text => text.toLowerCase().includes(query)));
        records.sort((a,b) => b.updated.localeCompare(a.updated));
        const pages = pager(records.length,f,'template');
        const rows = slicePage(records,f).map(template => `<tr><td><button class="qt-title-button" type="button" data-act="template-detail" data-id="${template.id}">${escape(template.name)}</button></td><td>${escape(template.title)}</td><td class="qt-number">${template.rows.length} 行</td><td>${templateStatus(template)}</td><td class="qt-number">${dated(template.updated)}</td><td><div class="qt-line-actions">${link('详情','template-detail',template.id)}${link(templateHealth(template).issues ? '修复' : '修改','template-edit',template.id)}${button('套用','apply-template',{id:template.id,look:'link',disabled:!!templateHealth(template).issues})}</div></td></tr>`).join('');
        return (rows ? table(ths(['模板名称','报价标题','商品明细','当前可用性','更新时间',['操作','qt-end']]),rows,'qt-list') : empty('没有符合条件的模板','试试其他模板名称或报价标题。')) + pages;
    }
    function templateList() {
        const f = state.templateFilters[state.scope];
        const subtitle = state.scope === 'personal' ? '维护自己常用的报价标题、商品组合和折扣。' : '查看或维护 ERP 登录用户可套用的报价模板。';
        const tabs = Object.entries(scopeName).map(([scope,label]) => `<button type="button" role="tab" id="qt-template-tab-${scope}" aria-controls="qt-template-panel" aria-selected="${state.scope === scope}" data-act="template-scope" data-id="${scope}">${label}</button>`).join('');
        return heading('报价模板',subtitle,button('新建模板','template-new',{look:'primary',glyph:'plus'}),{crumb:'报价模板'}) + work(`<section class="qt-panel"><div class="qt-template-tabs erp-tabs erp-tabs-inset" role="tablist" aria-label="模板范围">${tabs}</div><div id="qt-template-panel" role="tabpanel" aria-labelledby="qt-template-tab-${state.scope}"><form class="erp-filters" data-filter="templates"><label><span>模板名称 / 报价标题</span><input type="search" name="query" value="${escape(f.query)}" placeholder="搜索模板名称或报价标题" autocomplete="off"></label><div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-act="reset-templates">重置</button></div></form><div id="qt-template-results" aria-live="polite">${templateResults()}</div></div></section>`);
    }
    const templateRateError = value => value.trim() && foldValue(value) == null ? foldError : '';
    function templateFoldInput(key,value,label) {
        return `<div class="qt-discount qt-template-rate"><label><input type="text" inputmode="decimal" maxlength="6" data-bind="${key}" aria-label="${label}（折）" aria-describedby="qt-err-${key}" value="${escape(value)}" placeholder="如 9.5"><span>折</span></label></div><span class="qt-inline-error" id="qt-err-${key}"></span>`;
    }
    function templateRowsView(template,editing) {
        const health = templateHealth(template);
        return health.rows.map(({row,product,reason},index) => {
            const info = product ? productLabel(product) : `<div class="qt-sku"><strong>${escape(row.id)}</strong><span class="qt-cell-sub qt-muted">原明细位置 ${index + 1}</span></div>`;
            const name = `<div class="qt-detail-product">${selection.thumbnail(product || {name:row.id})}${info}</div>`;
            const discount = editing ? templateFoldInput(`template-rate-${row.rid}`,row.discount,`第 ${index+1} 行折扣`) : foldText(row.discount);
            const actions = editing ? `<td><div class="qt-line-actions">${link('替换','template-replace',row.rid)}${button('移除','template-remove',{id:row.rid,look:'link-danger',aria:`移除第 ${index+1} 行`})}</div></td>` : '';
            return `<tr class="qt-line"><td class="qt-muted qt-number">${String(index+1).padStart(2,'0')}</td><td>${name}</td><td class="qt-number">${product?.currency || '—'}</td><td>${discount}</td><td>${reason ? `<span class="qt-inline-error">${escape(reason)}</span>` : status('可用','green')}</td>${actions}</tr>`;
        }).join('');
    }
    function templateDetail() {
        const template = templateBy(state.template);
        const health = templateHealth(template);
        const actions = `${button('返回模板列表','template-scope',{id:template.scope})}${button(health.issues ? '修复模板' : '修改模板','template-edit',{id:template.id,glyph:'pencil'})}${button('套用模板','apply-template',{id:template.id,look:'primary',glyph:'layers',disabled:!!health.issues})}`;
        const facts = panel(`${sectionHeading('模板资料')}<dl class="qt-facts"><div><dt>报价标题</dt><dd>${escape(template.title)}</dd></div><div><dt>整单折扣</dt><dd>${foldText(template.discount)}</dd></div><div><dt>当前售价币种</dt><dd>${health.ccy || '—'}</dd></div></dl>`);
        const lines = `<section class="qt-panel"><div class="qt-row qt-sectionbar"><h2>商品组合</h2><span class="qt-muted">${template.rows.length} 行</span></div>${table(ths(['序号','商品 / SKU','当前售价币种','行折扣','当前可用性']),templateRowsView(template,false),'qt-list')}</section>`;
        const note = panel(sectionHeading('整单备注') + (template.note ? `<p class="qt-prose">${escape(template.note)}</p>` : '<span class="qt-muted">—</span>'));
        return heading(template.name,`${scopeName[template.scope]} · 更新于 ${dated(template.updated)}`,actions,{crumb:'模板详情',badge:templateStatus(template)}) + work(`${health.issues ? banner('模板暂不可套用。请修复商品行，并保留至少一行同币种的可用 SKU。','warning') : ''}${facts}${lines}${note}`);
    }
    function templateEditor() {
        const t = state.templateDraft;
        const editing = Boolean(t.id);
        const title = editing ? '修改模板' : '新建模板';
        const controls = button('取消','leave-template') + button('保存模板','save-template',{glyph:'save',look:'primary'});
        const fields = panel(`${sectionHeading('模板资料')}<div class="qt-fields qt-three">${field('模板名称','type="text" data-bind="template-name" required maxlength="128"',t.name,{required:true,errorKey:'template-name'})}${field('报价标题','type="text" data-bind="template-title" required maxlength="256"',t.title,{required:true,errorKey:'template-title'})}<div class="qt-field"><span>整单折扣</span>${templateFoldInput('template-order-rate',t.discount,'整单折扣')}</div></div>`);
        const lines = `<section class="qt-panel"><div class="qt-row qt-between qt-sectionbar"><div class="qt-row"><h2>商品组合</h2><span class="qt-muted">${t.rows.length} 行 · 套用时读取当前售价</span></div>${button('添加商品','template-products',{glyph:'plus'})}</div>${t.rows.length ? table(ths(['序号','商品 / SKU','当前售价币种','行折扣',['当前可用性',''],['操作','qt-end']]),templateRowsView(t,true),'qt-list') : empty('还没有模板商品','添加至少一条可用 SKU，可逐行设置折扣。')}</section>`;
        return heading(title,scopeName[t.scope],controls,{crumb:title}) + work(`<div id="qt-template-message" aria-live="polite"></div>${fields}${lines}`);
    }
    function syncTemplate(validate = false) {
        const t = state.templateDraft;
        if (validate) {
            setError('template-name',t.name.trim() ? '' : '请输入模板名称。','template-name');
            setError('template-title',t.title.trim() ? '' : '请输入报价标题。','template-title');
        }
        setError('template-order-rate',templateRateError(t.discount),'template-order-rate');
        t.rows.forEach(row => setError(`template-rate-${row.rid}`,templateRateError(row.discount),`template-rate-${row.rid}`));
    }
    function validTemplate(template) {
        if (!template.name.trim() || !template.title.trim()) return '请输入模板名称和报价标题。';
        if (!template.rows.length) return '请至少添加一行可用 SKU。';
        if (templateHealth(template).issues) return '请移除或替换异常商品，确保所有 SKU 可用且售价币种一致。';
        if (templateRateError(template.discount) || template.rows.some(row => templateRateError(row.discount))) return '请检查标红的折扣字段。';
        const old = template.id && templateBy(template.id);
        if (old && old.version !== template.version) return '模板已更新。请返回详情重新读取后再保存。';
        return '';
    }
    function commitTemplate(template) {
        const stored = {id:template.id || `t${++serial}`, name:template.name.trim(), title:template.title.trim(), scope:template.scope,
            discount:foldNumber(template.discount), note:template.note || '', rows:template.rows.map(row => ({...row,discount:foldNumber(row.discount)})), version:template.id ? template.version + 1 : 0, updated:today()};
        if (template.id) templates.splice(templates.findIndex(item => item.id === template.id),1,stored);
        else templates.unshift(stored);
        return stored;
    }
    function saveTemplate() {
        const t = state.templateDraft;
        const error = validTemplate(t);
        if (error) {
            root.querySelector('#qt-template-message').innerHTML = banner(error,'error');
            syncTemplate(true);
            icons();
            return;
        }
        state.template = commitTemplate(t).id;
        state.templateDraft = null;
        go('template-detail');
        inform('模板已保存。');
    }
    function chooseTemplate(scope = state.modal?.scope || 'personal') {
        state.modal = {scope};
        const tabs = `<div class="erp-tabs" role="tablist" aria-label="模板范围"><button type="button" role="tab" data-act="choose-scope" data-id="personal" aria-selected="${scope === 'personal'}">个人模板</button><button type="button" role="tab" data-act="choose-scope" data-id="public" aria-selected="${scope === 'public'}">公共模板</button></div>`;
        const records = templates.filter(t => t.scope === scope);
        const rows = records.map(t => `<tr><td><strong>${escape(t.name)}</strong><span class="qt-cell-sub qt-muted">${escape(t.title)} · ${t.rows.length} 行</span></td><td>${templateStatus(t)}</td><td class="qt-end">${button('套用','apply-template',{id:t.id,look:'link',disabled:!!templateHealth(t).issues})}</td></tr>`).join('');
        dialogContent('套用报价模板',`<div class="qt-stack">${tabs}${rows ? table(ths(['模板名称 / 报价标题','当前可用性',['操作','qt-end']]),rows) : empty('该范围暂无模板','')}</div>`,dialogButtons('','关闭'),850);
    }
    function applyTemplate(id) {
        const t = templateBy(id);
        if (templateHealth(t).issues) return;
        const fromEditor = state.view === 'editor';
        const replacing = fromEditor && (state.draft.rows.length || state.draft.titleTouched);
        const apply = () => {
            if (templateHealth(t).issues) { inform('模板当前不可套用，请检查商品。'); return; }
            const d = fromEditor ? state.draft : {...makeDraft(), back:state.view};
            d.title = t.title;
            d.rows = t.rows.map(row => line(sku(row.id),'1',row.discount.trim() ? rate(row.discount) : neutral()));
            d.discount = t.discount.trim() ? rate(t.discount) : neutral();
            if (!replacing) d.note = t.note || '';
            d.conflicts = [];
            d.dirty = true;
            state.draft = d;
            closeDialog();
            go('editor');
            inform('已套用模板，数量按 1 初始化。');
        };
        if (replacing) {
            ask('替换报价内容','套用后将替换报价标题、商品行及两级优惠。报价时间、客户资料和整单备注会保留。','确认套用',apply,'primary',{showClose:true});
        } else apply();
    }
    function openSaveAs() {
        const draft = state.draft;
        const excluded = draft.discount.mode === 'amount' || draft.rows.some(row => row.discount.mode === 'amount');
        state.modal = {name:'',scope:'personal'};
        const choice = `<div class="qt-row">${Object.entries(scopeName).map(([key,label]) => `<label class="qt-choice"><input type="radio" name="qt-save-scope" data-bind="save-scope" value="${key}" ${key === 'personal' ? 'checked' : ''}>${label}</label>`).join('')}</div>`;
        dialogContent('另存为模板',`<div class="qt-stack">${field('模板名称','type="text" data-bind="save-template-name" maxlength="128" required','',{required:true})}<div><div class="qt-muted">模板范围</div>${choice}</div><div class="qt-muted">报价标题 · ${escape(draft.title || '—')}　${draft.rows.length} 行</div>${excluded ? banner('模板只保存折扣比例。本单的固定优惠后金额不会写入模板。') : ''}<div id="qt-save-template-error" aria-live="polite"></div></div>`,dialogButtons(button('保存模板','confirm-save-as',{look:'primary'})));
    }
    function commitSaveAs() {
        const draft = state.draft;
        const t = {name:state.modal.name, scope:state.modal.scope, title:draft.title, discount:draft.discount.mode === 'rate' ? draft.discount.value : '', note:draft.note || '',
            rows:draft.rows.map(row => templateRow(row.product.id,row.discount.mode === 'rate' ? row.discount.value : ''))};
        const error = validTemplate(t);
        if (error) {
            dialog.querySelector('#qt-save-template-error').innerHTML = banner(error,'error');
            icons();
            return;
        }
        commitTemplate(t);
        closeDialog();
        inform(`已保存到${scopeName[t.scope]}，可继续编辑报价。`);
    }
    const traditional = {
        报价单号:'報價單號', 报价时间:'報價時間', 未编号:'未編號', 客户信息:'客戶資訊',
        客户名称:'客戶名稱', 联系人:'聯絡人', 联系电话:'聯絡電話', 收货地址:'收貨地址',
        商品明细:'商品明細', 序号:'序號', 商品:'商品', 单价:'單價', 数量:'數量', 优惠:'優惠',
        金额:'金額', 备注:'備註', 原价:'原價', 型号:'型號', 展开:'展開', 收起:'收起',
        报价备注:'報價備註', 商品原价合计:'商品原價合計', 商品优惠:'商品優惠', 商品小计:'商品小計',
        整单优惠:'整單優惠', 报价总额:'報價總額', 报价金额汇总:'報價金額彙總'
    };
    const paperLabel = (quote,text) => quote?.locale === 'zh-TW' ? traditional[text] || text : text;
    function paperSpecs(quote, product) {
        const t = text => paperLabel(quote,text);
        const parts = String(product.spec || '').split(/\s*·\s*/).map(part => part.trim()).filter(Boolean);
        const model = String(product.model || '').trim();
        const items = [];
        if (model && !parts.some(part => part.includes(model))) items.push(`${t('型号')} ${model}`);
        items.push(...parts);
        return items.length ? `<ul class="qt-doc-specs" role="list">${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : '';
    }
    function paperView() {
        const {from,shot,quote} = state.paper;
        const t = text => paperLabel(quote,text);
        const preview = from === 'editor';
        const canSaveTemplate = preview && state.draft?.mode !== 'edit';
        const ccy = currencyOf(quote);
        const result = calculate(quote);
        const org = quote.issuer || issuer;
        const contactLine = [org.phone, org.email].filter(Boolean).join(' · ');
        const numberText = quote.number || t('未编号');
        const controls = `<div class="qt-paper-tools"><div class="qt-paper-tools-inner qt-row qt-between"><div class="qt-row">${button(preview ? '返回编辑' : '返回详情','paper-back',{glyph:'arrow-left'})}<strong>${preview ? '客户版预览' : '客户版报价单'}</strong><span class="qt-muted qt-mono">${escape(quote.number || '未编号')}</span><span class="qt-muted">· ${quote.rows.length} 项商品</span></div><div class="qt-row">${canSaveTemplate ? button('另存为模板','save-template-dialog',{glyph:'bookmark'}) : ''}${button('进入截图视图','paper-shot',{glyph:'scan'})}${preview ? button('保存报价单','save-quote',{glyph:'save',look:'primary'}) : ''}</div></div></div>`;
        const customerEntries = [
            ['name', t('客户名称'), ''],
            ['contact', t('联系人'), ''],
            ['phone', t('联系电话'), ''],
            ['address', t('收货地址'), 'qt-doc-address']
        ].map(([key,label,cls]) => [label, String(quote.customer?.[key] || '').trim(), cls]).filter(([,value]) => value);
        const customerSection = customerEntries.length ? `<section class="qt-doc-section qt-doc-customer" aria-labelledby="qt-doc-customer-title"><h2 id="qt-doc-customer-title">${t('客户信息')}</h2><dl class="qt-doc-customer-fields${customerEntries.length === 4 ? ' qt-doc-customer-full' : ''}">${customerEntries.map(([label,value,cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl></section>` : '';
        const rowsHtml = quote.rows.map((row,index) => {
            const product = row.product;
            const lineResult = result.lines[index];
            const thumb = selection?.picture?.(product) ? selection.thumbnail(product) : '';
            const origLine = lineResult?.original != null && lineResult.value !== lineResult.original
                ? `<span class="qt-doc-secondary">${t('原价')} ${money(lineResult.original,product.currency)}</span>` : '';
            const noteText = row.note?.trim() ? row.note : '';
            const noteId = `qt-doc-remark-${index + 1}`;
            const noteHtml = !noteText
                ? '—'
                : shot
                    ? `<div class="qt-doc-remark-row"><p class="qt-doc-remark">${escape(noteText)}</p></div>`
                    : `<div class="qt-doc-remark-row"><p class="qt-doc-remark" id="${noteId}">${escape(noteText)}</p><button type="button" class="qt-doc-note-toggle" data-act="paper-note-toggle" data-id="${index + 1}" aria-controls="${noteId}" aria-expanded="false" hidden>${t('展开')}</button></div>`;
            return `<tr role="row">
                <td role="cell" class="qt-doc-index">${String(index + 1).padStart(2,'0')}</td>
                <td role="cell" class="qt-doc-product"><div class="qt-doc-product-info">${thumb}<div><strong>${escape(product.name)}</strong><span class="qt-doc-sku">${escape(product.id)}</span>${paperSpecs(quote,product)}</div></div></td>
                <td role="cell" class="qt-doc-numeric"><span class="qt-doc-cell-label" aria-hidden="true">${t('单价')}</span>${priceText(product.price,product.currency)}<span class="qt-doc-secondary">${escape(product.currency)}</span></td>
                <td role="cell" class="qt-doc-numeric"><span class="qt-doc-cell-label" aria-hidden="true">${t('数量')}</span>${escape(row.qty)} ${escape(product.unit)}</td>
                <td role="cell" class="qt-doc-numeric"><span class="qt-doc-cell-label" aria-hidden="true">${t('优惠')}</span>${discountText(row.discount,product.currency)}</td>
                <td role="cell" class="qt-doc-numeric"><span class="qt-doc-cell-label" aria-hidden="true">${t('金额')}</span><strong>${money(lineResult?.value,product.currency)}</strong>${origLine}</td>
                <td role="cell" class="qt-doc-line-note"><span class="qt-doc-cell-label" aria-hidden="true">${t('备注')}</span>${noteHtml}</td>
            </tr>`;
        }).join('');
        const discountRow = (name,value,detail = '') => value > 0n || detail ? `<div><dt>${name}${detail ? ` · ${detail}` : ''}</dt><dd>${value > 0n ? '−' : ''}${money(value,ccy)}</dd></div>` : '';
        const orderFold = quote.discount.mode === 'rate' && quote.discount.value.trim() ? foldText(quote.discount.value) : '';
        const final = money(result.final);
        const noteBlock = quote.note?.trim() ? `<section aria-labelledby="qt-doc-note-title"><h2 id="qt-doc-note-title">${t('报价备注')}</h2><p class="qt-doc-note-body">${escape(quote.note)}</p></section>` : '<div></div>';
        const totalsBlock = `<dl class="qt-doc-totals" aria-label="${t('报价金额汇总')}"><div><dt>${t('商品原价合计')}</dt><dd>${money(result.original,ccy)}</dd></div>${discountRow(t('商品优惠'),result.original - result.subtotal)}<div><dt>${t('商品小计')}</dt><dd>${money(result.subtotal,ccy)}</dd></div>${discountRow(t('整单优惠'),result.subtotal - result.final,orderFold)}<div class="qt-doc-total"><dt>${t('报价总额')}</dt><dd${final.length > 13 ? ' class="qt-doc-long-money"' : ''}>${totalSymbol(result.final,ccy)}${final}</dd></div></dl>`;
        const docHtml = `<div class="qt-doc-shell"><article class="qt-doc" lang="${quote.locale === 'zh-TW' ? 'zh-TW' : 'zh-CN'}" aria-labelledby="qt-doc-title">
            <header class="qt-doc-heading">
                <div>
                    <div class="qt-doc-issuer"><span class="qt-doc-mark" aria-hidden="true">${escape((org.name || '築').slice(0,1))}</span><span>${escape(org.name)}</span></div>
                    <h1 id="qt-doc-title">${escape(quote.title)}</h1>
                    ${contactLine ? `<p class="qt-doc-issuer-contact">${escape(contactLine)}</p>` : ''}
                </div>
                <dl class="qt-doc-meta">
                    <div><dt>${t('报价单号')}</dt><dd class="qt-mono">${escape(numberText)}</dd></div>
                    <div><dt>${t('报价时间')}</dt><dd><time datetime="${escape(quote.date)}">${dated(quote.date)}</time></dd></div>
                </dl>
            </header>
            ${customerSection}
            <section class="qt-doc-section qt-doc-items" aria-labelledby="qt-doc-items-title">
                <h2 id="qt-doc-items-title">${t('商品明细')}</h2>
                <table role="table" aria-labelledby="qt-doc-items-title">
                    <colgroup><col style="width:6%"><col style="width:30%"><col style="width:11%"><col style="width:9%"><col style="width:10%"><col style="width:14%"><col style="width:20%"></colgroup>
                    <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col" class="qt-doc-index">${t('序号')}</th><th role="columnheader" scope="col">${t('商品')}</th><th role="columnheader" scope="col" class="qt-doc-numeric">${t('单价')}</th><th role="columnheader" scope="col" class="qt-doc-numeric">${t('数量')}</th><th role="columnheader" scope="col" class="qt-doc-numeric">${t('优惠')}</th><th role="columnheader" scope="col" class="qt-doc-numeric">${t('金额')}</th><th role="columnheader" scope="col">${t('备注')}</th></tr></thead>
                    <tbody role="rowgroup">${rowsHtml}</tbody>
                </table>
            </section>
            <div class="qt-doc-section qt-doc-closing">${noteBlock}${totalsBlock}</div>
        </article></div>`;
        return `<div class="qt-paper-page${shot ? ' qt-screenshot' : ''}">${shot ? `<div class="qt-shotbar">${button('退出截图视图','paper-shot',{glyph:'minimize-2'})}</div>` : controls}<div class="qt-docs" aria-label="${escape(quote.title)} 客户版">${docHtml}</div></div>`;
    }
    let paperRemarkObserver = null;
    function mountPaperRemarks() {
        paperRemarkObserver?.disconnect?.();
        paperRemarkObserver = null;
        if (state.view !== 'paper' || !state.paper || state.paper.shot) return;
        const quote = state.paper.quote;
        const rows = [...root.querySelectorAll('.qt-doc-remark-row')];
        if (!rows.length) return;
        const expandText = paperLabel(quote,'展开');
        const collapseText = paperLabel(quote,'收起');
        const updateRow = row => {
            const remark = row.querySelector('.qt-doc-remark');
            const toggle = row.querySelector('.qt-doc-note-toggle');
            if (!remark || !toggle) return;
            const lineHeight = parseFloat(globalThis.getComputedStyle?.(remark).lineHeight) || 20;
            const collapsedHeight = Math.ceil(2 * lineHeight);
            const expanded = toggle.getAttribute('aria-expanded') === 'true';
            remark.classList.remove('qt-doc-remark-collapsed');
            // 按备注可用的整列宽度判断溢出，避免按钮自己挤出第三行。
            toggle.style.position = 'absolute';
            const overflows = remark.scrollHeight > collapsedHeight + 1;
            toggle.style.removeProperty('position');
            toggle.hidden = !overflows;
            if (!overflows) {
                toggle.setAttribute('aria-expanded','false');
                toggle.textContent = expandText;
                remark.classList.remove('qt-doc-remark-collapsed');
            } else {
                remark.classList.toggle('qt-doc-remark-collapsed',!expanded);
                toggle.textContent = expanded ? collapseText : expandText;
            }
        };
        if (typeof ResizeObserver === 'function') {
            paperRemarkObserver = new ResizeObserver(entries => entries.forEach(entry => updateRow(entry.target)));
            rows.forEach(row => { paperRemarkObserver.observe(row); updateRow(row); });
        } else {
            rows.forEach(updateRow);
        }
    }

    const renderers = {list:renderList, editor, detail:quoteDetail, paper:paperView, templates:templateList, 'template-detail':templateDetail, 'template-editor':templateEditor};
    function render() {
        paperRemarkObserver?.disconnect?.();
        paperRemarkObserver = null;
        const content = renderers[state.view]();
        screen.innerHTML = content;
        if (state.view === 'editor') syncEditor();
        if (state.view === 'template-editor') syncTemplate();
        if (state.view === 'paper') mountPaperRemarks();
        icons();
        const view = state.view === 'paper' ? state.paper.from : state.view;
        root.dispatchEvent(new CustomEvent('erp:section', {bubbles:true, detail:{module:'quotation', page:view.startsWith('template')?'templates':'list', paper:state.view==='paper'}}));
    }
    function refreshResults(id, view) {
        root.querySelector(id).innerHTML = view();
        icons();
    }
    function leaveQuote(next, scope = state.scope) {
        const draft = state.draft;
        const leave = () => { state.scope = scope; state.draft = null; state.paper = null; go(next); };
        if (draft?.dirty) ask('放弃本次编辑？','本次修改尚未保存。离开后将丢弃当前草稿。','放弃编辑',leave,'danger');
        else leave();
    }
    function leaveTemplate(next, scope = state.templateDraft.scope) {
        const leave = () => { state.scope = scope; state.templateDraft = null; go(next); };
        if (state.templateDraft.dirty) ask('放弃模板修改？','本次修改尚未保存。','放弃编辑',leave,'danger');
        else leave();
    }
    function navigateSection(view, scope = state.scope) {
        if (state.view === 'editor') { leaveQuote(view,scope); return; }
        if (state.view === 'template-editor') { leaveTemplate(view,scope); return; }
        state.scope = scope;
        go(view);
    }
    function makeTemplateDraft(id) {
        const template = id && templateBy(id);
        state.templateDraft = template ? {note:'',...clone(template),dirty:false} : {scope:state.scope,name:'',title:'',discount:'',note:'',rows:[],dirty:false};
        if (template) state.template = id;
        go('template-editor');
    }
    function clearMessage(id) {
        const node = root.querySelector(id);
        if (node?.childElementCount) node.replaceChildren();
    }
    function bindInput(input) {
        const [group, name, part] = input.dataset.bind.split('-');
        const {value} = input;
        const draft = state.draft;
        if (group === 'quote') {
            const f = state.quoteFilters;
            f[name] = name === 'size' ? Number(value) : value;
            f.page = 1;
            refreshResults('#qt-quote-results',quoteResults);
            if (name === 'size') root.querySelector('[data-bind="quote-size"]').focus();
            return;
        }
        if (group === 'picker') {
            const p = state.picker;
            p[name] = value;
            pickerResults();
            return;
        }
        if (input.dataset.bind === 'select-sku') {
            const p = state.picker;
            const product = sku(value);
            if (p.replace) p.selected.clear();
            if (input.checked) p.selected.set(value,product);
            else p.selected.delete(value);
            pickerResults();
            dialog.querySelector(`[data-bind="select-sku"][value="${value}"]`)?.focus();
            return;
        }
        if (group === 'copy') { state.modal.clear = value === 'clear'; return; }
        if (group === 'save') { state.modal[name === 'scope' ? 'scope' : 'name'] = value; return; }
        if (group === 'variant') {
            const row=draft?.rows.find(r=>r.rid===Number(name)),product=sku(value);
            if(!row || row.product.id===value)return;
            if(!selection.variants(catalog,row.product).some(p=>p.id===value) || !replaceQuoteSKU(row,product)) {
                render();inform('该规格不可报价或币种不一致，请重新选择。');return;
            }
            render();root.querySelector(`[data-bind="variant-${row.rid}"]`)?.focus();
            inform('已切换规格并更新单价；数量、优惠与备注已保留，请核对金额与数量精度。');
            return;
        }
        if (group === 'template') {
            if (name === 'query' || name === 'size') {
                const f = state.templateFilters[state.scope];
                f[name] = name === 'size' ? Number(value) : value;
                f.page = 1;
                refreshResults('#qt-template-results',templateResults);
                if (name === 'size') root.querySelector('[data-bind="template-size"]').focus();
                return;
            }
            const t = state.templateDraft;
            if (name === 'order') t.discount = value;
            else if (name === 'rate') t.rows.find(row => row.rid === Number(part)).discount = value;
            else t[name] = value;
            t.dirty = true;
            clearMessage('#qt-template-message');
            syncTemplate(true);
            return;
        }
        if (!draft) return;
        draft.dirty = true;
        if (group === 'note') {
            draft.rows.find(row => row.rid === Number(name)).note = value;
            return;
        }
        if (group === 'draft' && name === 'note') { draft.note = value; return; }
        clearMessage('#qt-editor-message');
        if (group === 'customer') draft.customer[name] = value;
        if (group === 'draft') {
            draft[name] = value;
            if (name === 'title') draft.titleTouched = true;
        }
        if (group === 'qty') draft.rows.find(row => row.rid === Number(name)).qty = value;
        if (group === 'order' || group === 'line') {
            const discount = group === 'order' ? draft.discount : draft.rows.find(row => row.rid === Number(name)).discount;
            const attribute = group === 'order' ? name : part;
            discount[attribute] = value;
            if (attribute === 'mode') {
                discount.value = '';
                const bind = input.dataset.bind;
                render();
                root.querySelector(`[data-bind="${bind}"]`)?.focus();
                return;
            }
        }
        syncEditor(input.getAttribute('aria-invalid') === 'true');
    }
    root.addEventListener('input',event => {
        const el = event.target;
        if (el.dataset.bind && el.tagName !== 'SELECT' && ['checkbox','radio'].indexOf(el.type) < 0) bindInput(el);
    });
    root.addEventListener('change',event => {
        const el = event.target;
        if (el.dataset.bind && (el.tagName === 'SELECT' || ['checkbox','radio'].includes(el.type))) bindInput(el);
    });
    root.addEventListener('submit',event => {
        const form = event.target.closest('form[data-filter]');
        if (!form) return;
        event.preventDefault();
        if (form.dataset.filter === 'quotes') {
            if (!window.ERPDateRange.validate(form,true)) return;
            const values = Object.fromEntries(new FormData(form));
            Object.assign(state.quoteFilters,{number:values.number || '', title:values.title || '', customer:values.customer || '', status:values.status || '', start:values.start || '', end:values.end || '', page:1});
            refreshResults('#qt-quote-results',quoteResults);
        } else if (form.dataset.filter === 'templates') {
            const values = Object.fromEntries(new FormData(form));
            Object.assign(state.templateFilters[state.scope],{query:values.query || '', page:1});
            refreshResults('#qt-template-results',templateResults);
        }
    });
    root.addEventListener('keydown',event => {
        if (!event.target.matches('.qt-template-tabs [role="tab"]')) return;
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const other = event.target.dataset.id === 'personal' ? 'public' : 'personal';
        const scope = event.key === 'Home' ? 'personal' : event.key === 'End' ? 'public' : other;
        root.querySelector(`#qt-template-tab-${scope}`).click();
    });
    dialog.addEventListener('cancel',event => { event.preventDefault(); closeDialog(); });
    dialog.addEventListener('keydown',event => {
        if (event.key === 'Escape') { event.preventDefault(); closeDialog(); return; }
        if (event.key === 'Tab') {
            const controls=[...dialog.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(el=>!el.disabled && el.tabIndex>=0 && el.getClientRects().length);
            const index=controls.indexOf(document.activeElement);
            if (event.shiftKey && index<=0) { event.preventDefault(); controls.at(-1)?.focus(); }
            else if (!event.shiftKey && (index<0 || index===controls.length-1)) { event.preventDefault(); controls[0]?.focus(); }
        }
        if (event.key !== 'Enter' || event.target.tagName !== 'INPUT' || !['text','search'].includes(event.target.type)) return;
        if (event.target.dataset.bind === 'save-template-name') {
            event.preventDefault();
            commitSaveAs();
        }
    });

    const actions = {
        'to-order':id => root.dispatchEvent(new CustomEvent('erp:order',{bubbles:true,detail:{id}})),
        list:() => navigateSection('list'),
        templates:() => navigateSection('templates','personal'),
        'template-scope':scope => {
            const switching = state.view === 'templates';
            navigateSection('templates',scope);
            if (switching) root.querySelector(`#qt-template-tab-${scope}`).focus({preventScroll:true});
        },
        'reset-quotes':() => { state.quoteFilters = {number:'', title:'', customer:'', start:'', end:'', status:'', page:1, size:state.quoteFilters.size}; render(); },
        'reset-templates':() => { const f = state.templateFilters[state.scope]; f.query = ''; f.page = 1; render(); },
        'quote-page':id => { state.quoteFilters.page += Number(id); refreshResults('#qt-quote-results',quoteResults); },
        'template-page':id => { state.templateFilters[state.scope].page += Number(id); refreshResults('#qt-template-results',templateResults); },
        'reset-picker-filters':resetPickerFilters,
        new:() => { state.draft = makeDraft(); go('editor'); },
        detail:id => { state.quote = id; go('detail'); },
        edit:id => {
            const quote = quoteBy(id);
            if (!quote || quote.generated) return;
            state.quote = id;
            state.draft = makeFromQuote(quote,'edit');
            go('editor');
        },
        copy:id => copyDialog(quoteBy(id)),
        'confirm-copy':() => {
            const {copy,clear} = state.modal;
            state.quote = copy;
            state.draft = makeFromQuote(quoteBy(copy),'copy',clear);
            state.draft.back = state.view;
            closeDialog();
            go('editor');
        },
        delete:id => {
            const quote = quoteBy(id);
            if (!quote || quote.generated) return;
            const version = quote.version;
            ask('删除报价单？',`将删除「${quote.title}」 ${quote.number}，原单号会保留。`,'确认删除',() => {
                if (quoteBy(id)?.version !== version || quoteBy(id)?.generated) { inform('报价状态已变化，请重新读取后再操作。'); return; }
                quote.deleted = true;
                quote.version++;
                go('list');
                inform('已删除报价单。');
            },'danger');
        },
        'leave-editor':() => leaveQuote(state.draft.back || (state.draft.mode === 'edit' ? 'detail' : 'list')),
        products:() => pickerOpen('quote'),
        'replace-line':id => pickerOpen('quote',id),
        'refresh-line':id => refreshDialog(state.draft.rows.find(row => row.rid === Number(id))),
        'remove-line':id => {
            state.draft.rows = state.draft.rows.filter(row => row.rid !== Number(id));
            state.draft.conflicts = state.draft.conflicts.filter(rid => rid !== Number(id));
            state.draft.dirty = true;
            render();
        },
        'confirm-picker':pickerApply,
        preview:() => attemptQuote(false),
        'save-quote':() => attemptQuote(true),
        'demo-update':() => {
            const row = state.draft.rows.find(row => !row.source && available(sku(row.product.id)));
            const product = sku(row.product.id);
            const [whole,fraction = '00'] = product.price.split('.');
            product.price = `${BigInt(whole) + 10n}.${fraction}`;
            product.skuVersion++;
            product.productVersion++;
            inform(`${product.id} 的参考售价已变为 ${priceText(product.price,product.currency)}。`);
        },
        'view-paper':id => { state.paper = {from:'detail',quote:clone(quoteBy(id)),shot:false}; go('paper'); },
        'paper-back':() => { const view = state.paper.from; state.paper = null; go(view); },
        'paper-shot':() => { state.paper.shot = !state.paper.shot; toast.hidden = true; go('paper'); },
        'paper-note-toggle':id => {
            const remark = root.querySelector(`#qt-doc-remark-${id}`);
            const toggle = root.querySelector(`[data-act="paper-note-toggle"][data-id="${id}"]`);
            if (!remark || !toggle) return;
            const expanded = toggle.getAttribute('aria-expanded') !== 'true';
            remark.classList.toggle('qt-doc-remark-collapsed',!expanded);
            toggle.setAttribute('aria-expanded',String(expanded));
            toggle.textContent = paperLabel(state.paper?.quote,expanded ? '收起' : '展开');
        },
        'template-new':() => makeTemplateDraft(),
        'template-detail':id => { state.template = id; go('template-detail'); },
        'template-edit':id => makeTemplateDraft(id),
        'leave-template':() => leaveTemplate(state.templateDraft.id ? 'template-detail' : 'templates'),
        'template-products':() => pickerOpen('template'),
        'template-replace':id => pickerOpen('template',id),
        'template-remove':id => {
            state.templateDraft.rows = state.templateDraft.rows.filter(row => row.rid !== Number(id));
            state.templateDraft.dirty = true;
            render();
        },
        'save-template':saveTemplate,
        'choose-template':() => chooseTemplate(),
        'choose-scope':chooseTemplate,
        'apply-template':applyTemplate,
        'save-template-dialog':openSaveAs,
        'confirm-save-as':commitSaveAs,
        close:closeDialog,
        confirm:() => { const action = state.modal.action; closeDialog(); action(); }
    };
    root.addEventListener('click',event => {
        const control = event.target.closest('button[data-act]');
        if (!control || control.disabled) return;
        actions[control.dataset.act]?.(control.dataset.id);
    });
    window.ERPModules ??= {};
    window.ERPModules.quotation = {
        orderCatalog: () => clone(catalog),
        forOrder() {
            const discountLabel = value => value.mode === 'none' ? '无优惠' : value.mode === 'rate' ? `${value.value} 折` : `优惠后金额 ${value.value}`;
            return quotes.filter(q => !q.deleted).map(q => {
                const c = calculate(q);
                if (c.final == null) return null;
                return {id:q.id,number:q.number,version:q.version,generated:q.generated,orderId:q.orderId,currency:currencyOf(q),customer:clone(q.customer),note:q.note,total:String(c.final),original:String(c.original),subtotal:String(c.subtotal),discount:clone(q.discount),discountText:discountLabel(q.discount),rows:q.rows.map((r,i) => ({source:'sku',sku:r.product.id,name:r.product.name,spec:r.product.spec,unit:r.product.unit,scale:r.product.scale,version:r.product.productVersion,skuVersion:r.product.skuVersion,snapshot:clone(r.product),qty:r.qty,price:r.product.price,note:r.note,confirmed:true,discount:clone(r.discount),discountText:discountLabel(r.discount),dealAmount:String(c.lines[i].value)}))};
            }).filter(Boolean);
        },
        commitOrder(id, version, orderId) {
            const q = quoteBy(id);
            if (!q || q.generated || q.version !== version) return false;
            q.generated = true;
            q.orderId = orderId;
            q.version++;
            return true;
        },
        navigate(page) { navigateSection(page, page === 'templates' ? 'personal' : state.scope); },
        isDirty: () => Boolean(state.draft?.dirty || state.templateDraft?.dirty),
        leave(next) {
            const proceed = () => {
                state.draft = null;
                state.templateDraft = null;
                state.paper = null;
                state.view = 'list';
                closeDialog();
                next();
            };
            if (state.draft?.dirty || state.templateDraft?.dirty) ask('放弃本次编辑？','本次修改尚未保存。离开后将丢弃当前草稿。','放弃编辑',proceed,'danger');
            else proceed();
        }
    };
    render();
})();
