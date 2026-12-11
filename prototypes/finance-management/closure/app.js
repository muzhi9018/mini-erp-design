window.createFinanceWorkspace = function(ctx) {
  'use strict';
  const {root,view,dialog,store,state,M,safe,money,rawMoney,time,btn,field,select,notice,empty,panel,table,badge,metadata,stat,heading,openDialog,closeDialog,modalError,save,toast,render,section,leave,access,showDetail,ask}=ctx;
  const F=window.FinanceModel,f=window.createFinanceDemo(store);
  const completion=id=>store.orders.find(o=>o.closed?.financeComplete&&o.number===id)?.closed;
  const effective=s=>s.adjustments.at(-1)?.result||s;
  const titles={'problem-orders':'问题订单','company-accounts':'公司账户',reimbursements:'报销单',payments:'付款管理',ledger:'资金流水','sales-commissions':'销售提成','agent-commissions':'代理佣金',payroll:'销售薪资','agent-payouts':'代理发放',purchases:'采购单',suppliers:'供应商'};
  const pages=Object.keys(titles);
  const descriptions={'problem-orders':'独立记录订单问题、原因、双币种损失与人民币赔付；默认公司承担，不自动改写原提成或工资。','company-accounts':'管理公司 CNY 资金账户，按已登记收支核对账面余额。',reimbursements:'采购报销的财务核对、凭证补正与实付跟进。',payments:'上游条件满足后生成付款单，统一执行付款与核销。',ledger:'每一笔实际 CNY 收支，都可回查来源单据和凭证。','sales-commissions':'按订单比例快照计提，核对逐单销售净提成及只读工资关联状态。','agent-commissions':'按订单比例快照计提，核对逐单代理转分 A1 与公司分配 A2 并独立月结。',payroll:'查看与核对销售工资单（基本工资＋上月完结订单销售提成），复核通过后整单全额发放。','agent-payouts':'按代理归集销售提成分配与公司利润分配，分别核对来源。',purchases:'采购完成确认成本，实际付款核销应付，两种进度独立。',suppliers:'维护采购往来及收款资料，历史付款保留当时的快照。'};
  for(const page of pages)state.filters[page]={query:'',party:'',status:'',start:'',end:'',bookStart:'',bookEnd:'',page:1};
  let detail=null,uid=0;
  const nextId=prefix=>`${prefix}-${Date.now()}-${++uid}`;
  const readActions=new Set(['back','nav','order','account-detail','completion-record','payment-records','source','payout-detail','ledger-detail','commission-detail','commission-order','commission-problem','payout-payments']);
  const canAct=act=>readActions.has(act)||access().finance;
  const button=(label,act,id='',cls='',disabled=false)=>`<button type="button" class="od-btn ${cls}" data-fn="${act}" data-id="${safe(id)}" ${disabled||!canAct(act)?'disabled':''}>${safe(label)}</button>`;
  const num=value=>`<td class="od-number">${money(value)}</td>`;
  const row=(...cells)=>`<tr>${cells.join('')}</tr>`;
  const cell=value=>`<td>${value}</td>`;
  const link=(label,act,id)=>button(label,act,id,'od-link');
  const tag=text=>`<span class="od-badge ${['已完成','已入账','已付清','已发放','已随工资发放','启用'].includes(text)?'od-success':/待|部分|暂停/.test(text)?'od-warning':text==='已驳回'?'od-rejected':''}">${safe(text)}</span>`;
  const recipientText=r=>r?`${safe(r.holder)}<small>${safe(r.bank)} · ${safe(r.number)}</small>`:'<span class="od-muted">待核对收款资料</span>';
  const date=value=>String(value||'').replace('T',' ');
  const sourcePaid=id=>F.paid(f,id);
  function sources() {
    return [
      ...store.orders.flatMap(o=>[
        ...o.purchases.filter(p=>p.payableConfirmed&&!['草稿','已取消'].includes(p.state)).map(p=>({id:`${o.id}:${p.number}`,amount:p.amount,order:o.number,orderId:o.id,party:f.suppliers.find(s=>s.id===p.supplier)?.name||'历史供应商',recipient:p.recipient,type:'采购付款',description:p.number,purchase:p,record:p,closed:!!o.closed})),
        ...o.costs.filter(c=>!c.source&&c.payableConfirmed).map(c=>({id:`${o.id}:${c.id}`,amount:c.amount,order:o.number,orderId:o.id,party:c.recipient?.holder||'待核对收款对象',recipient:c.recipient,type:'费用付款',description:c.name,cost:c,record:c,closed:!!o.closed}))
      ]),
      ...f.payouts.map(p=>({id:p.id,amount:p.amount,order:p.entries.map(e=>e.order).filter((v,i,a)=>a.indexOf(v)===i).join('、'),party:p.person,recipient:p.recipient,type:p.role==='sales'?'销售工资':'代理佣金',description:p.id,batch:p}))
    ];
  }
  const findSource=id=>sources().find(s=>s.id===id);
  const request=id=>f.requests.find(r=>r.source===id);
  const paymentStatus=s=>sourcePaid(s.id)>=BigInt(s.amount)?'已付清':sourcePaid(s.id)>0n?'差额待核对':'未发放';
  const commissionPaid=e=>F.entryPaid(f,e);
  const accountOptions=(direction)=>[['','请选择公司 CNY 账户'],...f.accounts.filter(a=>state.scene!=='no-config'&&a.enabled&&a.opened&&(a.use==='both'||a.use===direction)).map(a=>[a.id,`${a.title} · 账面 ${money(F.balance(f,a.id))}`])];
  function titleBar(title,description,actions='') {
    if(!detail)return heading(title,description,actions);
    return `<header class="erp-page-header">${window.ERPBreadcrumb([{label:['purchases','suppliers'].includes(state.page)?'采购管理':'财务管理'},{label:titles[state.page],control:link(titles[state.page],'back')},{label:detail.label}])}<div class="erp-page-headline"><div><h1>${safe(title)}</h1><p class="erp-page-description">${safe(description)}</p></div><div class="od-actions">${button('返回列表','back')}${actions}</div></div></header>`;
  }
  function flow() {
    return `<div class="fn-flow" aria-label="财务闭环路径">${[['收款审核','reviews','确认客户付款 · 不入公司账'],['订单完结','list','确认 CNY 到账 · 计提'],['付款管理','payments','统一付款单 · 出纳执行'],['资金流水','ledger','追溯收支与余额']].map(([label,page,hint],i)=>`<div><span class="fn-step">${i+1}</span><div>${button(label,'nav',page,'od-link')}<small>${hint}</small></div></div>`).join('')}</div>`;
  }
  const rules=()=>`<details class="fn-rules"><summary>本轮演示口径 · 待业务确认</summary><p>D1：实际到账与税前收入分别确认，差异必须说明。D2：有待审收款或未完成采购阻止完结。D3：按订单创建时冻结的比例快照计提。D4：正利润计提、逐步四舍五入到分。D5 已确认：销售工资＝基本工资＋上月全部订单提成，代理佣金独立月结；次月整单全额发放。月份时区仍沿用本轮订单口径。正式权限及真实收支仍需核对。</p></details>`;
  function filter(extra='',withDates=false) {
    const v=state.filters[state.page];
    return `<form data-filter class="od-filters">${field(state.page==='company-accounts'?'账户名称 / 账号':'业务单号 / 名称','query',v.query,'type="search"')}${field('往来对象 / 人员','party',v.party,'type="search"')}${extra}${withDates?window.ERPDateRange.render('实际发生日期',v.start,v.end):''}${state.page==='ledger'?`<div class="fn-booked-range">${window.ERPDateRange.render('系统入账日期',v.bookStart,v.bookEnd)}</div>`:''}<button type="submit" class="od-btn od-primary">查询</button>${btn('重置','reset')}</form>`;
  }
  function matches(query,party='',actual='',booked='') {
    const v=state.filters[state.page];
    return String(query).toLowerCase().includes(v.query.toLowerCase().trim())&&String(party).toLowerCase().includes(v.party.toLowerCase().trim())&&(!v.start||actual.slice(0,10)>=v.start)&&(!v.end||actual.slice(0,10)<=v.end)&&(!v.bookStart||booked.slice(0,10)>=v.bookStart)&&(!v.bookEnd||booked.slice(0,10)<=v.bookEnd);
  }
  function list(headers,rows,label) {
    const v=state.filters[state.page],total=rows.length,pages=Math.max(1,Math.ceil(total/6));v.page=Math.min(v.page,pages);
    return rows.length?table(headers,rows.slice((v.page-1)*6,v.page*6).join(''),label)+`<footer class="od-pagination"><span>共 ${total} 条 · 每页 6 条（演示）</span><div class="od-actions">${btn('上一页','prev','','',v.page===1)}<span>${v.page} / ${pages}</span>${btn('下一页','next','','',v.page===pages)}</div></footer>`:empty('暂无符合条件的记录','调整筛选或完成上游业务后，记录会出现在这里。',btn('重置筛选','reset'));
  }
  function accountPage() {
    if(detail) {
      const a=f.accounts.find(a=>a.id===detail.id),logs=f.ledger.filter(l=>l.account===a.id),checks=f.checks.filter(c=>c.account===a.id);
      return titleBar(a.title,'公司 CNY 账户 · 账面余额以已登记结果为准',button('余额核对','reconcile',a.id,'od-primary',!a.opened))+`<div class="od-work">${panel('账户信息',`<div class="od-panel-body">${metadata([['账号',a.number],['户名',a.holder],['银行',a.bank],['用途',a.use==='both'?'收支两用':a.use==='in'?'仅收款':'仅付款'],['启账时点',date(a.opened)||'尚未启账'],['期初余额',money(a.opening)],['账面余额',money(F.balance(f,a.id))],['状态',a.enabled?'启用':'停用']])}</div>`)}${panel('余额核对记录',checks.length?table(['核对时点',['银行余额'],['同期账面'],['差额'],'原因 / 处理'],checks.map(c=>row(cell(safe(date(c.time))),num(c.bank),num(c.book),num(c.difference),cell(safe(c.note)))).join(''),'余额核对'):empty('尚无核对记录','填写银行余额和差异说明，不直接覆盖账面余额。'))}${panel('账户流水',logs.length?ledgerTable(logs):empty('暂无实际收支','期初余额不作为经营收入。'))}</div>`;
    }
    const result=f.accounts.filter(a=>matches(a.title+' '+a.number,a.holder));
    return titleBar('公司账户',descriptions[state.page],button('新增公司账户','account-new','','od-primary'))+`<div class="od-work">${flow()}<div class="od-stats">${stat('账面总余额',money(M.sum(f.accounts.map(a=>F.balance(f,a.id)))),'仅公司 CNY 账户')}${stat('已启账账户',f.accounts.filter(a=>a.opened).length,'期初不计经营收入')}${stat('登记流入（含更正）',money(M.sum(f.ledger.filter(l=>BigInt(l.amount)>0n).map(l=>l.amount))),'含退款与更正，不含期初')}${stat('待核对差异',f.checks.filter(c=>BigInt(c.difference)!==0n).length,'回来源补录或更正')}</div>${notice('公司账户与服务商收款账户分别维护。账面余额不是实时银行余额；待复核及待付款金额不提前扣账。')}<section class="od-panel">${filter()}${list(['账户名称 / 银行','账号 / 户名',['期初余额'],['账面余额'],'启账 / 状态','操作'],result.map(a=>row(cell(link(a.title,'account-detail',a.id)+`<small>${safe(a.bank)}</small>`),cell(safe(a.number)+`<small>${safe(a.holder)}</small>`),num(a.opening),num(F.balance(f,a.id)),cell(tag(a.enabled?'启用':'停用')+`<small>${a.opened?safe(date(a.opened)):'尚未启账'}</small>`),cell(`<div class="od-actions">${link('详情','account-detail',a.id)}${link(a.opened?'编辑':'确认期初','account-edit',a.id)}${link(a.enabled?'停用':'启用','account-toggle',a.id)}</div>`))),'公司资金账户')}</section>${rules()}</div>`;
  }
  function profitSummary(s) {
    return `<div class="fn-result"><div><span>公司最终利润 · CNY</span><strong>${money(s.final)}</strong><small>不含税收入 − 全部订单成本 − 销售实际应得 − 代理实际应得</small></div><dl><div><dt>不含税收入</dt><dd>${money(s.income)}</dd></div><div><dt>全部订单成本</dt><dd>− ${money(s.cost)}</dd></div><div><dt>销售实际应得</dt><dd>− ${money(s.sales)}</dd></div><div><dt>代理实际应得</dt><dd>− ${money(s.agent)}</dd></div></dl></div>`;
  }
  function completionRecord(o) {
    const s=o.closed,a=f.accounts.find(a=>a.id===s.account);
    return panel('订单完结记录',`<div class="od-panel-body">${profitSummary(s)}${problemOrders.orderPanel(o)}${panel('公司实际到账',`<div class="od-panel-body">${metadata([['实际到账金额',money(s.received)],['公司账户',a?.title],['实际到账时间',date(s.time)],['系统确认时间',s.booked],['完结月份',s.month+' · 按完结时间'],['确认人',s.actor],['收入流水','IN-'+s.id],['差异依据',s.difference||'到账与税前收入一致'],['后续入账更正',f.ledger.find(l=>l.id==='IN-'+s.id)?.correctedBy||'无']])}<p class="fn-proof">凭证：${safe(s.proof)}（演示资料）</p></div>`)}${panel('客户付款核对',table(['服务商收款账户','客户付款金额','审核结果'],o.receipts.map(r=>row(cell(safe(r.account.title)),cell(money(r.amount,o.currency)),cell(tag(r.status==='effective'?'已确认':'未生效')))).join(''),'完结客户付款核对'),'','只作服务商付款核对，不形成公司内部流水。')}${panel('成本与提成快照',`<div class="od-panel-body">${metadata([['提成前利润',money(s.profit)],['参考汇率',s.reference?Number(s.reference)/1000000+' CNY / '+o.currency+' · '+s.rateSource:'不适用'],['销售员',o.salesperson],['下单代理',s.snapshot.agent||'无代理'],['销售比例',s.snapshot.sales+'%'],['代理销售分配',s.snapshot.agent?s.snapshot.agentSales+'%':'不适用'],['代理公司分配',s.snapshot.agent?s.snapshot.agentCompany+'%':'不适用'],['原销售提成 S',money(s.originalSales)],['代理销售分配 A1',money(s.a1)],['代理公司分配 A2',money(s.a2)],['比例确认依据',s.snapshot.basis]])}</div>`+table(['成本项',['CNY 金额'],'来源'],s.costs.map(c=>row(cell(safe(c.name)),num(c.amount),cell(safe(c.source||'人工确认')))).join(''),'完结成本'))}${s.adjustments.length?panel('历史完结调整记录（旧口径 · 只读）',table(['调整号','原因',['最终利润差额'],['销售差额'],['代理差额'],'处理'],s.adjustments.map(a=>row(cell(safe(a.id)),cell(safe(a.reason)),num(a.profit),num(a.sales),num(a.agent),cell('历史调整后利润 '+money(a.result.final)))).join(''),'历史完结调整')):''}${notice('原完结利润及人员提成快照保持不变；订单发生客诉、损失或赔付时，请通过“销售管理 › 问题订单”独立处理。')}${button('查看资金流水','nav','ledger')}${button('查看销售提成','nav','sales-commissions')}${button('查看代理佣金','nav','agent-commissions')}</div>`);
  }
  function ledgerTable(logs) {
    return table(['流水 / 类型','公司账户',['收入'],['支出'],['入账后余额'],'实际发生 / 系统入账','来源 / 往来对象','操作'],logs.map(l=>row(cell(link(l.id,'ledger-detail',l.id)+`<small>${safe(l.type)}</small>`),cell(safe(l.accountSnapshot.title)),num(BigInt(l.amount)>0n?l.amount:0),num(BigInt(l.amount)<0n?-BigInt(l.amount):0),num(l.balance),cell(`${safe(date(l.time))}<small>${safe(l.booked)}</small>`),cell(`${safe(l.source)}<small>${safe(l.party)}</small>`),cell(link('查看','ledger-detail',l.id)))).join(''),'公司 CNY 资金流水');
  }
  function ledgerPage() {
    const v=state.filters[state.page],result=f.ledger.filter(l=>matches(l.id+' '+l.source+' '+l.order,l.party,l.time,l.booked)&&(!v.status||l.account===v.status)&&(!v.kind||l.type===v.kind));
    return titleBar('资金流水',descriptions[state.page])+`<div class="od-work"><div class="od-stats">${stat('筛选收入',money(M.sum(result.filter(l=>BigInt(l.amount)>0n).map(l=>l.amount))),'CNY · 含更正，不含期初')}${stat('筛选支出',money(-M.sum(result.filter(l=>BigInt(l.amount)<0n).map(l=>l.amount))),'CNY · 含退款及记账更正')}${stat('筛选净额',money(M.sum(result.map(l=>l.amount))),'收入 − 支出')}${stat('流水笔数',result.length,'原记录及更正均留存')}</div><section class="od-panel">${filter(select('公司账户','status',[['','全部公司账户'],...f.accounts.map(a=>[a.id,a.title])],v.status)+select('流水类型','kind',[['','全部类型'],...[...new Set(f.ledger.map(l=>l.type))].map(t=>[t,t])],v.kind||''),true)}${result.length?ledgerTable(result):empty('暂无实际 CNY 流水','客户收款审核、完结草稿、提成计提和付款复核均不生成支出。') }</section>${rules()}</div>`;
  }
  const commissionPage=()=>commissions.page();
  const payoutsPage=()=>commissions.payoutsPage();
  function suppliersPage() {
    return titleBar('供应商',descriptions[state.page],button('新增供应商','supplier-new','','od-primary'))+`<div class="od-work"><section class="od-panel">${filter()}${list(['供应商','联系人 / 电话','财务收款资料','状态','操作'],f.suppliers.filter(v=>matches(v.name,v.contact)).map(v=>row(cell(safe(v.name)),cell(`${safe(v.contact||'—')}<small>${safe(v.phone||'—')}</small>`),cell(recipientText(v)),cell(tag(v.enabled?'启用':'停用')),cell(link('编辑','supplier-edit',v.id)))),'供应商资料')}</section>${notice('供应商停用后不供新采购选择，历史采购和付款凭证保留原资料。')}</div>`;
  }
  function show(kind,title,body,footer,record={}) {
    state.modal={...record,kind:'finance-'+kind};openDialog('finance-'+kind,title,body,footer);dialog.querySelector('input,select,textarea')?.focus();
  }
  const values=()=>Object.fromEntries(new FormData(dialog.querySelector('form')));
  const form=body=>`<form class="od-grid" data-finance-form>${body}</form>`;
  const proof=()=>`<div class="od-wide fn-proof"><span>凭证 *</span><p data-finance-proof>尚未添加凭证</p>${button('添加演示凭证','proof')}<small>本地样例用于交互核对，不代表已上传真实银行凭证。</small></div>`;
  function addProof() {if(state.outcome==='proof-error'){state.outcome='success';modalError('凭证加载失败，尚未添加有效凭证。请重试。');return;}state.modal.proof='已核对银行回单（演示）';state.modalDirty=true;dialog.querySelector('[data-finance-proof]').textContent=state.modal.proof;}
  function submit(action,customAllowed=false) {
    if(!customAllowed&&!access().finance)return;
    save(()=>{try{if(state.outcome==='conflict'){state.outcome='success';throw Error('来源状态已变化，请重新核对后提交；输入已保留。');}action(values());}catch(e){const fields=[...dialog.querySelectorAll('form input,form select,form textarea')].filter(el=>el.type!=='checkbox'&&el.type!=='hidden'&&!el.readOnly&&!el.disabled&&el.getClientRects().length);const invalid=fields.find(el=>el.closest('.od-field')?.innerText.includes('*')&&!el.value.trim());const name=invalid?.name||(/余额|账户|启账/.test(e.message)?(dialog.querySelector('[name=account]')?'account':null):/金额|超过|两位/.test(e.message)?(dialog.querySelector('[name=amount]')?'amount':null):null);modalError(e.message,name);}});
  }
  function finish(text) {closeDialog(true);render();const h=view.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});toast(text);}
  function openAccount(id='') {
    const a=f.accounts.find(a=>a.id===id);
    show('account',a?'维护公司账户':'新增公司 CNY 账户',notice('期初经确认后不能直接修改；尚未启账账户不能参与收付。')+form(field('账户名称 *','title',a?.title)+field('账号 *','number',a?.number,'type="text"')+field('户名 *','holder',a?.holder)+field('银行 / 分行 *','bank',a?.bank)+select('用途','use',[['both','收支两用'],['in','仅收款'],['out','仅付款']],a?.use||'both')+(a?.opened?field('已确认期初','openingDisplay',money(a.opening),'readonly'):field('期初余额（CNY） *','opening','0','inputmode="decimal"')+field('启账截止时点 *','opened',time().replace(' ','T'),'type="datetime-local"'))),button(a?.opened?'保存资料':'确认启账','save-account','','od-primary'),{id});
  }
  function openCompletion(id) {
    const o=store.orders.find(o=>o.id===id);if(!o||o.closed)return;
    const d=f.drafts[id]||{},blocked=o.receipts.some(r=>r.status==='pending')||o.purchases.some(p=>!['已完成','已取消'].includes(p.state));
    show('complete','完结订单 · '+o.number,notice(`客户有效收款 ${money(M.receipts(o),o.currency)}；应收 ${money(BigInt(o.total)+BigInt(o.tax),o.currency)}。此处仅登记已实际到达公司的 CNY。`)+(blocked?`<div class="fn-alert" role="alert">完结前核对：请先处理待审收款及未完成采购。</div>`:'')+(!o.commissionSnapshot?`<div class="fn-alert" role="alert">本单建单比例快照异常，请联系管理员核查订单数据。</div>`:'')+form(field('不含税收入（CNY） *','income',d.income??'','inputmode="decimal"')+field('公司实际到账（CNY） *','received',d.received??'','inputmode="decimal"')+select('公司入账账户 *','account',accountOptions('in'),d.account||'')+field('实际到账时间 *','time',d.time||time().replace(' ','T'),'type="datetime-local"')+field('到账与税前收入差异依据','difference',d.difference||'')+field('零成本核对说明','zeroReason',d.zeroReason||'')+field('参考汇率（选填）','rate',d.rate||'','inputmode="decimal"','仅供核对，不改写收入或实际到账。')+proof()+`<label class="od-check od-wide"><input type="checkbox" name="negative"> 我已核对公司最终利润为负的风险（仅负值时必选）</label>`)+`<div id="fn-completion-preview" aria-live="polite"></div>`,button('保存完结草稿','completion-draft')+button('确认到账并完结','save-completion','','od-primary',blocked||!o.commissionSnapshot),{id,revision:o.revision,proof:d.proof||''});
    if(d.proof)dialog.querySelector('[data-finance-proof]').textContent=d.proof;preview();
  }
  function preview() {
    const box=dialog.querySelector('#fn-completion-preview');if(!box)return;
    const d=values(),o=store.orders.find(o=>o.id===state.modal.id);
    try{const income=F.amount(d.income),cost=M.costs(o),c=F.commission(income-cost.total,o.commissionSnapshot);box.innerHTML=profitSummary({...c,income:income.toString(),cost:cost.total.toString()})+notice(`提成前利润 ${money(c.profit)}；原销售 S ${money(c.originalSales)}；代理 A1 ${money(c.a1)}、A2 ${money(c.a2)}。`);}catch(e){box.innerHTML=notice(safe(e.message));}
  }
  function personnelContent(){
    const rows=sources().filter(s=>s.batch&&s.batch.state!=='已撤销'&&matches(s.description+' '+s.order,s.party)).map(s=>{
      const r=request(s.id),status=r?.status==='因调整暂停'?'调整待复核':sourcePaid(s.id)>=BigInt(s.amount)?'已发放':r?.status||'待申请';
      const action=!r||r.status==='已驳回'?link('提交发放复核','request',s.id):r.status==='待复核'?link('发放复核','review-payment',s.id):r.status==='因调整暂停'?link('重核原单','payout-reconcile',s.id):r.status==='结果待核对'?link('核对结果','resolve-payment',s.id):button('整单全额发放','pay',s.id,'od-link',F.hasPayoutPayment(f,s.id)||r.status!=='待付款');
      return row(cell(link(s.description,'source',s.id)+`<small>${s.batch.payoutMonth||F.moveMonth(s.batch.month)} 发放</small>`),cell(s.type),cell(recipientText(s.recipient)),num(s.amount),cell(tag(status)),cell(`<div class="od-actions">${action}${link('发放记录','payment-records',s.id)}</div>`));
    });
    return notice('销售工资由基本工资＋上月订单销售提成组成，代理佣金独立月结；金额锁定，核对通过后一次整单全额发放。')+list(['工资／佣金单据','业务类型','收款资料',['整单应发'],'状态','操作'],rows,'工资与佣金发放');
  }
  const purchasePage=()=>proc.purchasePage();
  const reimbursementsPage=()=>proc.reimbursementsPage();
  const paymentsPage=()=>proc.paymentsPage();
  function openRequest(id) {
    const s=findSource(id);if(!s)return;if(!s.batch)return;
    show('request','申请付款 · '+s.description,notice(`应付 ${money(s.amount)}，已付 ${money(sourcePaid(id))}。申请和复核均不扣余额。`)+form(select('费用支付方式','mode',s.type==='费用付款'?[['direct','公司直接付款'],['reimburse','员工垫付报销']]:[['direct','按来源收款资料']],request(id)?.mode||'direct')+field('收款户名 *','holder',s.recipient?.holder)+field('银行 *','bank',s.recipient?.bank)+field('收款账号 *','number',s.recipient?.number,'type="text"')+field('付款用途 / 说明 *','note',s.description)),button('提交复核','save-request','','od-primary'),{id});
  }
  function openPayment(id) {
    const s=findSource(id);if(!s)return;if(!s.batch)return;const initial=request(id)?.unresolved||{};
    show('pay','登记实际付款 · '+s.description,notice(`收款人：${safe(s.recipient?.holder)}；剩余 ${money(BigInt(s.amount)-sourcePaid(id))}。本单一次全额发放；工资包含基本工资与销售提成，代理佣金独立结算，不重复扣订单利润。`)+form(field('整单发放金额（CNY）','amount',initial.amount||rawMoney(s.amount),'readonly')+select('付款公司账户 *','account',accountOptions('out'),initial.account||'')+field('实际付款时间 *','time',initial.time||time().replace(' ','T'),'type="datetime-local"')+field('备注','note',initial.note||'')+proof())+(s.batch?`<div id="fn-allocation" aria-live="polite"></div>`:''),button('确认实际付款','save-payment','','od-primary'),{id,transaction:initial.transaction||nextId('OUT'),proof:initial.proof||''});if(initial.proof)dialog.querySelector('[data-finance-proof]').textContent=initial.proof;allocationPreview();
  }
  function allocationPreview() {
    const box=dialog.querySelector('#fn-allocation');if(!box)return;
    try{const s=findSource(state.modal.id),a=F.allocate(F.payoutEntries(s.batch),F.positive(values().amount),F.allocations(f,s.id));box.innerHTML=table(['工资构成／订单',['全额发放金额']],a.map(e=>row(cell(safe(e.order)),num(e.amount))).join(''),'工资与佣金全额发放构成');}catch(e){box.innerHTML=notice(safe(e.message));}
  }
  function paymentRecords(id) {
    const s=findSource(id);if(!s?.batch)return;const logs=f.ledger.filter(l=>l.source===id);
    show('records','整单发放记录 · '+s.description,notice(`整单应发 ${money(s.amount)}；${s.batch.role==='sales'?'基本工资 '+money(s.batch.baseSalary||'0')+'＋销售提成 '+money(s.batch.commissionTotal||'0'):'代理佣金独立结算'}。实际支付后生成发放流水和回执。`)+(logs.length?ledgerTable(logs):empty('尚未实际发放','申请、复核和工资单生成均不代表已经付款。')),'');
  }
  const payoutIsLocked=id=>f.payouts.find(p=>p.id===id)?.state==='已撤销'||!!request(id)?.unresolved;
  function openRecipient(id) {
    const p=f.payouts.find(p=>p.id===id);if(!p)return;
    show('recipient','财务发放资料 · '+p.person,notice('这是收款银行资料，与团队关联的登录账号无关。已经付款的记录继续保留当时资料。')+form(field('收款户名 *','holder',p.recipient?.holder)+field('银行 *','bank',p.recipient?.bank)+field('收款账号 *','number',p.recipient?.number,'type="text"')),button('保存发放资料','save-recipient','','od-primary'),{id});
  }
  function openSupplier(id='') {
    const v=f.suppliers.find(v=>v.id===id);
    show('supplier',v?'编辑供应商':'新增供应商',form(field('供应商名称 *','name',v?.name)+field('联系人','contact',v?.contact)+field('电话','phone',v?.phone)+field('收款户名 *','holder',v?.holder)+field('银行 *','bank',v?.bank)+field('收款账号 *','number',v?.number,'type="text"')+select('状态','enabled',[['on','启用'],['off','停用']],v?.enabled===false?'off':'on')),button('保存供应商','save-supplier','','od-primary'),{id});
  }
  function showDetailPage(type,id,label) {detail={type,id,label};render();const h=view.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus();document.getElementById('main-content').scrollTop=0;}
  const actions={
    back:()=>{const previous=detail;detail=null;render();if(previous)view.querySelector(`[data-fn="${previous.type}-detail"][data-id="${CSS.escape(previous.id)}"]`)?.focus();},nav:page=>leave(()=>{detail=null;section(page);}),order:id=>leave(()=>showDetail(id,'closing')),
    'account-new':()=>openAccount(),'account-edit':openAccount,'account-detail':id=>showDetailPage('account',id,'账户详情'),
    'account-toggle':id=>{const a=f.accounts.find(a=>a.id===id);show('toggle',a.enabled?'停用公司账户？':'启用公司账户？',notice('仅影响新收付款选择，历史收支及原账户归属保留。')+form(''),button('确认','save-toggle','','od-primary'),{id});},
    'save-toggle':()=>submit(()=>{const a=f.accounts.find(a=>a.id===state.modal.id);a.enabled=!a.enabled;finish('账户状态已更新。');}),
    'save-account':()=>submit(d=>{for(const key of ['title','number','holder','bank'])if(!d[key]?.trim())throw Error('请填写账户名称、账号、户名和银行。');const a=f.accounts.find(a=>a.id===state.modal.id);if(!a?.opened){F.amount(d.opening);if(!d.opened)throw Error('请填写启账截止时点。');}if(a)Object.assign(a,{title:d.title.trim(),number:d.number.trim(),holder:d.holder.trim(),bank:d.bank.trim(),use:d.use,...(!a.opened?{opened:d.opened,opening:F.amount(d.opening).toString()}:{})});else f.accounts.push({id:nextId('FA'),title:d.title.trim(),number:d.number.trim(),holder:d.holder.trim(),bank:d.bank.trim(),use:d.use,enabled:true,opened:d.opened,opening:F.amount(d.opening).toString()});finish('公司账户资料已保存，期初不计经营收入。');}),
    reconcile:id=>show('reconcile','余额核对',notice('按指定时点核对已登记的实际收支，差额留痕；需更正时回到来源记录。')+form(field('核对时点 *','time',time().replace(' ','T'),'type="datetime-local"')+field('银行余额（CNY） *','bank','','inputmode="decimal"')+field('差异原因 / 处理说明 *','note',''))+'<div id="fn-reconcile-preview" aria-live="polite"></div>',button('保存核对记录','save-reconcile','','od-primary'),{id}),
    'save-reconcile':()=>submit(d=>{const a=f.accounts.find(a=>a.id===state.modal.id),bank=F.amount(d.bank);if(!d.time||d.time<a.opened)throw Error('核对时点不得早于账户启账时点。');if(!d.note.trim())throw Error('请填写差异原因或核对说明。');const book=F.balance(f,a.id,d.time);f.checks.push({account:a.id,time:d.time,bank:bank.toString(),book:book.toString(),difference:(bank-book).toString(),note:d.note,actor:'陈会计'});finish('余额核对已保存，账面余额未被覆盖。');}),
    proof:addProof,
    'completion-draft':()=>submit(d=>{f.drafts[state.modal.id]={...d,proof:state.modal.proof};showDetail(state.modal.id,'closing');finish('完结草稿已保存，未入账、未计提、未完结。');}),
    'save-completion':()=>submit(d=>{const o=store.orders.find(o=>o.id===state.modal.id),s=F.complete(store,o,{...d,proof:state.modal.proof,revision:state.modal.revision},time());delete f.drafts[o.id];closeDialog(true);showDetail(o.id,'closing');document.getElementById('main-content').scrollTop=0;toast('订单已完结，到账入账、利润及提成应付已共同保存。');}),
    'completion-record':id=>{const s=completion(id);if(s)leave(()=>showDetail(s.orderId,'closing'));},
    request:openRequest,
    'save-request':()=>submit(d=>{const s=findSource(state.modal.id);if(payoutIsLocked(s.id))throw Error('发放单已撤销或原支付结果待核对。');if(!d.holder.trim()||!d.bank.trim()||!d.number.trim()||!d.note.trim())throw Error('请核对完整收款资料及付款说明。');const r=request(s.id);if(r&&!['已驳回'].includes(r.status))throw Error('来源已有有效申请，不能重复提交。');s.recipient={holder:d.holder,bank:d.bank,number:d.number};if(s.batch)s.batch.recipient=s.recipient;else if(s.purchase)s.purchase.recipient=s.recipient;else s.cost.recipient=s.recipient;const data={source:s.id,status:'待复核',mode:d.mode,note:d.note,recipient:structuredClone(s.recipient),time:time(),reason:''};if(r)Object.assign(r,data);else f.requests.push(data);finish('付款申请已提交，余额未变化。');}),
    'review-payment':id=>{const s=findSource(id);show('review','复核付款 · '+s.description,notice(`剩余应付 ${money(BigInt(s.amount)-sourcePaid(id))}；收款资料：${recipientText(s.recipient)}`)+form(field('复核意见 / 驳回原因','reason','')),button('驳回','reject-payment')+button('通过复核','approve-payment','','od-primary'),{id});},
    'approve-payment':()=>submit(d=>{const r=request(state.modal.id);if(r?.status!=='待复核')throw Error('申请状态已变化。');r.status='待付款';r.reason=d.reason;r.reviewer='陈会计';finish('复核通过，尚未扣款。');}),
    'reject-payment':()=>submit(d=>{if(!d.reason.trim())throw Error('驳回须填写原因。');const r=request(state.modal.id);if(r?.status!=='待复核')throw Error('申请状态已变化。');r.status='已驳回';r.reason=d.reason;finish('付款申请已驳回，原说明保留。');}),
    pay:openPayment,
    'save-payment':()=>submit(d=>{const s=findSource(state.modal.id);if(state.outcome==='unknown'){F.pay(structuredClone(f),s,{...d,proof:state.modal.proof},time(),state.modal.transaction);request(s.id).status='结果待核对';request(s.id).unresolved={...d,proof:state.modal.proof,transaction:state.modal.transaction};state.outcome='success';finish('付款结果待核对，暂未登记支出。核对原结果前禁止重付。');return;}const a=f.accounts.find(a=>a.id===d.account);if(a?.use==='in')throw Error('所选账户仅供收款。');const allocations=s.batch?F.allocate(F.payoutEntries(s.batch),F.positive(d.amount),F.allocations(f,s.id)):null;const l=F.pay(f,s,{...d,proof:state.modal.proof},time(),state.modal.transaction);l.recipient=structuredClone(s.recipient);if(allocations)l.allocations=allocations;delete request(s.id).unresolved;finish('实际付款已登记，账户出账一次，来源已付及逐单分配已更新。');}),
    'resolve-payment':id=>show('resolve','核对原付款结果',notice('确认原银行转账是否成功；成功后登记原实际付款，禁止再次转账。')+form(select('核对结果 *','result',[['','请选择'],['success','银行已成功 · 回填原付款'],['failure','银行未扣款 · 可重试']],'')),button('保存核对结果','save-resolve','','od-primary'),{id}),
    'save-resolve':()=>submit(d=>{if(!d.result)throw Error('请选择核对结果。');const id=state.modal.id,r=request(id);r.status='待付款';r.result=d.result;r.resultTime=time();if(d.result==='failure')delete r.unresolved;closeDialog(true);render();if(d.result==='success')openPayment(id);else toast('确认银行未扣款，可重新登记实际付款。');}),
    'payment-records':paymentRecords,
    source:id=>{if(proc.related(id))return;const s=findSource(id);if(!s)return;if(s.batch){section(s.batch.role==='sales'?'payroll':'agent-payouts');showDetailPage('payout',s.id,'发放单详情');}else if(s.purchase){section('purchases');showDetailPage('purchase',id,'采购单详情');}else showDetail(s.orderId,'costs');},
    'payout-detail':id=>{const p=f.payouts.find(p=>p.id===id);section(p.role==='sales'?'payroll':'agent-payouts');showDetailPage('payout',id,'发放单详情');},recipient:openRecipient,
    'save-recipient':()=>submit(d=>{if(payoutIsLocked(state.modal.id))throw Error('发放单已撤销或支付结果待核对，不能修改收款资料。');if(!d.holder.trim()||!d.bank.trim()||!d.number.trim())throw Error('请填写完整收款资料。');const p=f.payouts.find(p=>p.id===state.modal.id),r=request(p.id);p.recipient={holder:d.holder,bank:d.bank,number:d.number};if(r&&r.status==='待付款'){r.status='待复核';r.reason='发放资料发生变化，需要重新核对。';r.recipient=structuredClone(p.recipient);}finish('发放资料已保存；已复核来源在变更后须重新复核。');}),
    'supplier-new':()=>openSupplier(),'supplier-edit':openSupplier,
    'save-supplier':()=>submit(d=>{if(!d.name.trim()||!d.holder.trim()||!d.bank.trim()||!d.number.trim())throw Error('请填写供应商及完整收款资料。');const v=f.suppliers.find(v=>v.id===state.modal.id),data={...d,enabled:d.enabled==='on'};if(v)Object.assign(v,data);else f.suppliers.push({id:nextId('V'),...data});finish('供应商已保存，历史资料未变更。');}),
    
    'ledger-detail':id=>{const l=f.ledger.find(l=>l.id===id);show('ledger','流水详情 · '+l.id,metadata([['类型',l.type],['公司账户',l.accountSnapshot.title],['金额',money(l.amount)],['入账后余额',money(l.balance)],['实际发生时间',date(l.time)],['系统入账时间',l.booked],['来源',l.source],['往来对象',l.party],['登记 / 确认',l.actor+' / '+l.confirmer],['凭证',l.proof],['备注',l.note||'—']])+notice(l.correction?'记账更正，无新增银行收付。':'原流水保持留存；真实退款与误录更正分别处理。'),!l.correction&&!l.correctedBy?button('更正记账账户','correct',id)+button('实际 CNY 退款 / 退回','refund',id):l.correction==='replacement'?button('实际 CNY 退款 / 退回','refund',id):'',{id});},
    correct:id=>{const l=f.ledger.find(l=>l.id===id);show('correct','更正记账账户',notice('适用于银行实际收付未变、系统选错公司账户。原流水保留，同时记录原账户反向更正与正确账户记录，不重复核销来源。')+form(select('正确公司账户 *','account',[['','请选择'],...f.accounts.filter(a=>a.enabled&&a.opened&&a.id!==l.account&&(a.use==='both'||a.use===(BigInt(l.amount)>0n?'in':'out'))).map(a=>[a.id,a.title])],'')+field('更正记账时间 *','time',time().replace(' ','T'),'type="datetime-local"')+field('更正原因 *','reason','')+proof()),button('确认账户更正','save-correct','','od-primary'),{id,transaction:nextId('CORR')});},
    'save-correct':()=>submit(d=>{F.correctAccount(f,state.modal.id,d.account,d.reason,state.modal.proof,d.time,time(),state.modal.transaction);finish('记账账户已更正，原流水与两条更正记录共同保留；无新增银行收付。');}),
    refund:id=>{const l=f.ledger.find(l=>l.id===id);show('refund','实际 CNY 退款 / 退回',notice('真实发生的 CNY 资金反向变动。客户 TWD 退款不在这里登记；利润差额须另作完结后调整。')+form(field('实际退回金额（CNY） *','amount','','inputmode="decimal"')+field('实际退回时间 *','time',time().replace(' ','T'),'type="datetime-local"')+field('退款原因 *','note','')+proof()),button('确认真实退款','save-refund','','od-primary'),{id,transaction:nextId('REFUND')});},
    'save-refund':()=>submit(d=>{const l=f.ledger.find(l=>l.id===state.modal.id),n=F.positive(d.amount),used=M.sum(f.ledger.filter(x=>x.refundOf===l.id).map(x=>BigInt(x.amount)<0n?-BigInt(x.amount):BigInt(x.amount))),original=BigInt(l.amount)<0n?-BigInt(l.amount):BigInt(l.amount);if(l.correctedBy)throw Error('原流水已更正，请核对当前有效记录。');if(l.refundOf)throw Error('退款记录不能再次作为原付款退款。');if(n>original-used)throw Error('累计退款超过原实际收付款可退金额。');if(!d.note.trim())throw Error('请填写真实退款原因。');const restored=l.allocations?F.allocate(l.allocations.map(a=>({...a,id:a.entry})),n,f.ledger.filter(x=>x.refundOf===l.id).flatMap(x=>(x.allocations||[]).map(a=>({...a,amount:(-BigInt(a.amount)).toString()})))).map(a=>({...a,amount:(-BigInt(a.amount)).toString()})):null;const r=F.post(f,{id:state.modal.transaction,source:l.source,account:l.account,amount:BigInt(l.amount)>0n?-n:n,time:d.time,booked:time(),type:'真实 CNY 退款',party:l.party,order:l.order,proof:state.modal.proof,note:d.note,direction:l.direction==='payment'?'payment':'income'});r.refundOf=l.id;if(restored)r.allocations=restored;if(l.offsets)r.offsets=l.offsets.map(x=>({...x,amount:(-n).toString()}));window.PurchasePaymentModel.sync(store);finish('真实 CNY 退款已留痕；原流水及完结快照保留。');}),

  };
  const commissions=window.createCommissionWorkspace({...ctx,F,f,button,link,tag,num,row,cell,metadata,titleBar,filter,matches,list,show,values,form,proof,submit,finish,completion,showDetailPage,accountOptions,getDetail:()=>detail,openPersonnel:id=>proc.openPersonnel(id),openProblemOrder:id=>problemOrders.openDetail(id)});
  Object.assign(actions,commissions.actions);
  const proc=window.createPurchasePayments({...ctx,ledgerTable,personnelContent,openProblemOrder:id=>problemOrders.openDetail(id)});
  const problemOrders=window.createProblemOrderWorkspace({...ctx,F,f,titleBar,show,values,form,submit,finish,openPaymentDetail:id=>proc.openPaymentDetail(id),openExecutePayment:id=>proc.openExecute(id),openResolvePayment:id=>proc.openResolve(id)});
  root.addEventListener('click',event=>{const b=event.target.closest('[data-fn]');if(!b||b.disabled||state.busy||!canAct(b.dataset.fn))return;actions[b.dataset.fn]?.(b.dataset.id);});
  root.addEventListener('input',event=>{if(!event.target.closest('[data-finance-form]'))return;state.modalDirty=true;preview();allocationPreview();const box=dialog.querySelector('#fn-reconcile-preview');if(box){try{const d=values(),book=F.balance(f,state.modal.id,d.time);box.textContent=`同期账面 ${money(book)}；差额 ${money(F.amount(d.bank)-book)}`;}catch{box.textContent='填写有效银行余额后显示差额。';}}});
  root.addEventListener('change',event=>{if(event.target.closest('[data-finance-form]')){state.modalDirty=true;preview();}});
  return {pages,titles,orderPurchasesPanel:o=>proc.orderPanel(o),orderProblemPanel:o=>problemOrders.orderPanel(o),render(){if(state.scene==='empty'&&!['problem-orders','payments','sales-commissions','agent-commissions','payroll','agent-payouts'].includes(state.page))return titleBar(titles[state.page],descriptions[state.page])+`<div class="od-work">${panel(titles[state.page],empty('暂无记录','切回正常数据体验完整财务闭环。'))}</div>`;return ({'problem-orders':()=>problemOrders.page(),'company-accounts':accountPage,reimbursements:reimbursementsPage,payments:paymentsPage,ledger:ledgerPage,'sales-commissions':commissionPage,'agent-commissions':commissionPage,payroll:payoutsPage,'agent-payouts':payoutsPage,purchases:purchasePage,suppliers:suppliersPage})[state.page]();},reset(){detail=null;proc.reset();problemOrders.reset();},openCompletion,completionPanel(o){if(o.closed?.financeComplete)return completionRecord(o);if(o.closed)return panel('订单完结记录',notice('本单已完结，不能重复完结入账。'))+problemOrders.orderPanel(o);return panel('完结前核对',notice(o.commissionSnapshot?`本单比例快照：销售 ${safe(o.commissionSnapshot.sales)}%；代理销售分配 ${o.commissionSnapshot.agent?safe(o.commissionSnapshot.agentSales)+'%':'不适用'}；代理公司分配 ${o.commissionSnapshot.agent?safe(o.commissionSnapshot.agentCompany)+'%':'不适用'}。${safe(o.commissionSnapshot.basis)}；团队修改不会重算本单。`:'本单建单比例快照异常，请联系管理员核查订单数据。')+(f.drafts[o.id]?notice('有已保存的完结草稿，点击完结订单继续填写。'):''))+problemOrders.orderPanel(o);}};
};
