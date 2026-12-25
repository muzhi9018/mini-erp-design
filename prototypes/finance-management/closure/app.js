window.createFinanceWorkspace = function(ctx) {
  'use strict';
  const {root,view,dialog,store,state,M,safe,money,rawMoney,time,btn,field,select,notice,empty,panel,table,badge,metadata,stat,heading,openDialog,closeDialog,modalError,save,toast,render,section,leave,access,showDetail,ask,actorName,roleName}=ctx;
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
  const supplierActions=new Set(['supplier-new','supplier-edit','supplier-toggle','save-supplier','save-supplier-toggle','supplier-sync-cancel','supplier-sync-archive','supplier-sync-payments']);
  const canAct=act=>readActions.has(act)||supplierActions.has(act)||access().finance;
  const supplierMode=()=>['auto','all','create','edit','toggle','none'].includes(state.supplierAccess)?state.supplierAccess:'auto';
  const supplierCan=action=>supplierMode()==='auto'?access().finance:supplierMode()==='all'||supplierMode()===action;
  const supplierPermLabel=()=>{const list=[['create','新增'],['edit','修改'],['toggle','启停']].filter(([key])=>supplierCan(key)).map(([,label])=>label);return list.length?list.join('、'):'无操作权限';};
  const button=(label,act,id='',cls='',disabled=false,title='')=>`<button type="button" class="od-btn ${cls}" data-fn="${act}" data-id="${safe(id)}" ${disabled||!canAct(act)?'disabled':''}${title?` title="${safe(title)}"`:''}>${safe(label)}</button>`;
  const money6=(value,currency='CNY')=>{if(value==null)return '—';const n=BigInt(value),a=n<0n?-n:n;return `${currency} ${n<0n?'−':''}${(a/1000000n).toLocaleString('en-US')}.${String(a%1000000n).padStart(6,'0')}`;};
  const num=value=>`<td class="od-number">${money(value)}</td>`;
  const row=(...cells)=>`<tr>${cells.join('')}</tr>`;
  const cell=value=>`<td>${value}</td>`;
  const link=(label,act,id,disabled=false,title='')=>button(label,act,id,'od-link',disabled,title);
  const tag=text=>`<span class="od-badge ${['已完成','已入账','已付清','已发放','已随工资发放','启用','成功'].includes(text)?'od-success':/待|部分|暂停|退回/.test(text)?'od-warning':/驳回|失败|作废|取消/.test(text)?'od-rejected':''}">${safe(text)}</span>`;
  const recipientText=r=>r?`${safe(r.holder)}<small>${safe(r.bank)} · ${safe(r.number)}</small>`:'<span class="od-muted">待核对收款资料</span>';
  const date=value=>String(value||'').replace('T',' ');
  const sourcePaid=id=>F.paid(f,id);
  function sources() {
    return [
      ...store.orders.flatMap(o=>[
        ...o.purchases.filter(p=>p.payableConfirmed&&!['草稿','已取消'].includes(p.state)).map(p=>({id:`${o.id}:${p.number}`,amount:p.amount,order:o.number,orderId:o.id,party:f.suppliers.find(s=>s.id===p.supplier)?.name||'历史供应商',recipient:p.recipient,type:'采购付款',description:p.number,purchase:p,record:p,closed:!!o.closed})),
        ...o.costs.filter(c=>!c.source&&c.payableConfirmed).map(c=>({id:`${o.id}:${c.id}`,amount:c.amount,order:o.number,orderId:o.id,party:c.recipient?.holder||'待核对收款对象',recipient:c.recipient,type:'费用付款',description:c.name,cost:c,record:c,closed:!!o.closed}))
      ]),
      ...f.payouts.filter(p=>!p.zeroNoPayout&&BigInt(p.amount||'0')>0n).map(p=>({id:p.id,amount:p.amount,order:p.entries.map(e=>e.order).filter((v,i,a)=>a.indexOf(v)===i).join('、'),party:p.person,recipient:p.recipient,type:p.role==='sales'?'销售工资':'代理佣金',description:p.id,batch:p}))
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
    const allowed=page=>page==='reviews'?access().finance:page==='payments'?access().financePages:page==='ledger'?access().ledgerQuery:access().read;
    return `<div class="fn-flow" aria-label="财务闭环路径">${[['收款审核','reviews','确认客户付款 · 不入公司账'],['订单完结','list','确认 CNY 到账 · 计提'],['付款管理','payments','统一付款单 · 财务执行'],['资金流水','ledger','追溯收支与余额']].map(([label,page,hint],i)=>`<div><span class="fn-step">${i+1}</span><div>${button(label,'nav',page,'od-link',!allowed(page))}<small>${hint}</small></div></div>`).join('')}</div>`;
  }
  const rules=()=>`<details class="fn-rules"><summary>本轮规则对齐说明</summary><p>D1：内部收入与入账统一采用「服务商人民币结算金额」，允许显式填写 0。D2：收款审核收齐且全部有效关联采购付款、验收、核票闭环且无变更／差异后方可完结。D3：按订单创建时冻结的有效身份及比例快照计提。D4：中间保留六位小数，最终销售、代理应得四舍五入到两位，公司最终利润按提成前利润减两类最终应得求差；亏损订单两类提成记录 0，正常处理。D5：提成归完结月份、次月 15 日整单全额发放，已有单据继续原单核对及支付。</p></details>`;
  function filter(extra='',withDates=false) {
    const v=state.filters[state.page];
    return `<form data-filter class="erp-filters">${field(state.page==='company-accounts'?'账户名称 / 账号':'业务单号 / 名称','query',v.query,'type="search" placeholder="输入单号或名称"')}${field('往来对象 / 人员','party',v.party,'type="search" placeholder="输入往来对象或人员"')}${extra}${withDates?window.ERPDateRange.render('实际发生日期',v.start,v.end):''}${state.page==='ledger'?window.ERPDateRange.render('系统入账日期',v.bookStart,v.bookEnd):''}<div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-od="reset">重置</button></div></form>`;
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
      const a=f.accounts.find(a=>a.id===detail.id),logs=f.ledger.filter(l=>l.account===a.id),checks=f.checks.filter(c=>c.account===a.id),ledgerAllowed=access().ledgerQuery;
      return titleBar(a.title,'公司 CNY 账户 · 账面余额以已登记结果为准',button('余额核对','reconcile',a.id,'od-primary',!a.opened))+`<div class="od-work">${panel('账户信息',`<div class="od-panel-body">${metadata([['账号',a.number],['户名',a.holder],['银行',a.bank],['用途',a.use==='both'?'收支两用':a.use==='in'?'仅收款':'仅付款'],['启账时点',date(a.opened)||'尚未启账'],['期初余额',money(a.opening)],['账面余额',money(F.balance(f,a.id))],['状态',a.enabled?'启用':'停用']])}</div>`)}${ledgerAllowed?panel('余额核对记录',checks.length?table(['核对时点',['银行余额'],['同期账面'],['差额'],'原因 / 处理'],checks.map(c=>row(cell(safe(date(c.time))),num(c.bank),num(c.book),num(c.difference),cell(safe(c.note)))).join(''),'余额核对'):empty('尚无核对记录','填写银行余额和差异说明，不直接覆盖账面余额。'))+panel('账户流水',logs.length?ledgerTable(logs):empty('暂无实际收支','期初余额不作为经营收入。')):notice('当前仅获公司账户余额查询授权，不展示资金流水及核对明细。')}</div>`;
    }
    const result=f.accounts.filter(a=>matches(a.title+' '+a.number,a.holder)),ledgerAllowed=access().ledgerQuery;
    return titleBar('公司账户',descriptions[state.page],button('新增公司账户','account-new','','od-primary'))+`<div class="od-work">${flow()}<div class="od-stats">${stat('账面总余额',money(M.sum(f.accounts.map(a=>F.balance(f,a.id)))),'仅公司 CNY 账户')}${stat('已启账账户',f.accounts.filter(a=>a.opened).length,'期初不计经营收入')}${ledgerAllowed?stat('登记流入（含更正）',money(M.sum(f.ledger.filter(l=>BigInt(l.amount)>0n).map(l=>l.amount))),'含退款与更正，不含期初')+stat('待核对差异',f.checks.filter(c=>BigInt(c.difference)!==0n).length,'回来源补录或更正'):''}</div>${notice(ledgerAllowed?'公司账户与服务商收款账户分别维护。账面余额不是实时银行余额；待复核及待付款金额不提前扣账。':'当前仅获公司账户余额查询授权；不展示资金流水、来源回查或财务执行入口。')}<section class="od-panel">${filter()}${list(['账户名称 / 银行','账号 / 户名',['期初余额'],['账面余额'],'启账 / 状态','操作'],result.map(a=>row(cell(link(a.title,'account-detail',a.id)+`<small>${safe(a.bank)}</small>`),cell(safe(a.number)+`<small>${safe(a.holder)}</small>`),num(a.opening),num(F.balance(f,a.id)),cell(tag(a.enabled?'启用':'停用')+`<small>${a.opened?safe(date(a.opened)):'尚未启账'}</small>`),cell(`<div class="od-actions">${link('详情','account-detail',a.id)}${link(a.opened?'编辑':'确认期初','account-edit',a.id)}${link(a.enabled?'停用':'启用','account-toggle',a.id)}</div>`))),'公司资金账户')}</section>${rules()}</div>`;
  }
  function profitSummary(s, isPreview = false) {
    return `<div class="fn-result${isPreview ? ' fn-result-preview' : ''}"><div><span>${isPreview ? `公司最终利润预览（待入账 · V${s.version || 1}）` : '公司最终利润 · CNY（已入账锁定）'}</span><strong>${money(s.final)}</strong><small>服务商人民币结算金额 − 全部订单成本 − 销售实际应得 − 代理实际应得${isPreview ? ' · 入账前仅供预览，不增加余额或生成正式提成' : ''}</small></div><dl><div><dt>服务商人民币结算金额</dt><dd>${money(s.settlementAmount??s.income)}</dd></div><div><dt>全部订单成本</dt><dd>− ${money(s.cost)}</dd></div><div><dt>销售实际应得</dt><dd>− ${money(s.sales)}</dd></div><div><dt>代理实际应得</dt><dd>− ${money(s.agent)}</dd></div></dl></div>`;
  }
  function revisionHistoryPanel(s) {
    const items = s.revisions || [];
    return panel('入账前财务修改历史', items.length
      ? table(['版本','修改时间','操作人 / 角色','修改原因','变更明细（前后值）'], items.slice().reverse().map(rev => row(cell(`V${rev.fromVersion} → V${rev.version}`), cell(safe(rev.time)), cell(`${safe(rev.actor)}<small>${safe(rev.role || '—')}</small>`), cell(`<span class="od-wrap">${safe(rev.reason)}</span>`), cell(`<div class="od-wrap">${rev.changes.map(c => `<div><strong>${safe(c.label)}</strong>：${safe(c.before)} → ${safe(c.after)}</div>`).join('')}</div>`))).join(''), '入账前财务修改历史')
      : empty('暂无入账前修改记录', '入账前如修订结算金额、账户、依据或人工成本，将在此保留每次修改的原因、前后值、人员、角色、时间和版本。'));
  }
  function bookingLogsPanel(s) {
    const logs = s.bookingLogs || [];
    return panel('入账执行与重试记录', logs.length
      ? table(['执行时间','入账来源','执行人 / 角色','版本','结果','流水号 / 说明'], logs.slice().reverse().map(log => row(cell(safe(log.time)), cell(log.source === 'auto' ? '满 10 天自动入账' : '财务手动入账'), cell(`${safe(log.actor)}<small>${safe(log.role || '—')}</small>`), cell('V' + (log.version || 1)), cell(tag(log.result === 'success' ? '成功' : '失败')), cell(`<div class="od-wrap">${log.ledgerId ? (access().financePages ? link(log.ledgerId, 'ledger-detail', log.ledgerId) + ' · ' : safe(log.ledgerId) + ' · ') : ''}${safe(log.message)}</div>`))).join(''), '入账执行记录')
      : empty('尚未执行入账', `计划于 ${s.plannedBookAt || '完结后满 10 个自然日'} 自动入账，也可由财务／管理员手动入账。`));
  }
  function completionRecord(o) {
    const s=o.closed, a=f.accounts.find(a=>a.id===s.account), isPending = s.bookingStatus === 'pending';
    const navButtons = access().agent
      ? ''
      : state.role==='sales'
        ? button('查看本人工资','nav','payroll')
        : button('查看资金流水','nav','ledger')+button('查看销售提成','nav','sales-commissions')+button('查看代理佣金','nav','agent-commissions');
    const pendingActions = isPending && access().finance
      ? `${button('修订入账前数据','revise-booking',o.id)}${button(s.lastBookingFailed ? '重试手动入账' : `手动入账（V${s.version}）`,'manual-book',o.id,'od-primary')}${button('模拟到期自动入账','auto-book',o.id)}`
      : '';
    const failAlert = isPending && s.lastBookingFailed
      ? `<div class="fn-alert" role="alert"><strong>上次入账失败（当前仍为待入账）</strong>：${safe(s.bookingError)}。未增加公司账户余额、未生成流水或提成；请核对或修订财务数据后重试。</div>`
      : '';
    const bookSourceLabel = s.bookSource === 'auto' ? '满 10 个自然日自动入账' : s.bookSource === 'manual' ? '财务手动入账' : '待入账';
    const ledgerRef = s.ledgerId ? (access().financePages ? link(s.ledgerId, 'ledger-detail', s.ledgerId) : safe(s.ledgerId)) : '尚未生成（入账后唯一生成）';
    const statusMeta = isPending
      ? [['订单完结状态','已完结（待入账预览）'],['入账状态',s.lastBookingFailed ? '入账失败待重试' : '待入账'],['当前版本','V' + (s.version || 1)],['完结人 / 角色',`${s.actor}${s.actorRole ? ' · ' + s.actorRole : ''}`],['完结时间',s.closedAt || '—'],['计划自动入账时间',`${s.plannedBookAt || '—'}（完结 + 10 个自然日，修订不重置）`],['完结月份与发放',`${s.month} 完结 · 计划 ${F.payoutDate(s.month)} 全额发放`],['服务商人民币结算金额',money(s.settlementAmount??s.received)],['计划入账公司账户',a?.title || '—'],['结算到账时间',date(s.time)],['结算说明',s.note||s.difference||'—'],['收入流水','待入账后唯一生成']]
      : [['订单完结状态','已完结'],['入账状态','已入账（财务结果已锁定）'],['入账来源',bookSourceLabel],['入账版本','V' + (s.bookedVersion || s.version || 1)],['完结时间',s.closedAt || '—'],['计划自动入账时间',s.plannedBookAt || '—'],['实际入账时间',s.bookedAt || s.booked || '—'],['入账执行人',`${s.bookedBy || s.actor}${s.bookedRole ? ' · ' + s.bookedRole : ''}`],['完结月份与发放',`${s.month} 完结 · 次月 15 日（${F.payoutDate(s.month)}）发放`],['服务商人民币结算金额',money(s.settlementAmount??s.received)],['公司入账账户',a?.title || '—'],['结算到账时间',date(s.time)],['结算说明',s.note||s.difference||'—'],['后续入账更正',f.ledger.find(l=>l.id==='IN-'+s.id)?.correctedBy||'无']];
    return panel(isPending ? '订单完结与待入账预览' : '订单完结与已入账记录',`<div class="od-panel-body">${failAlert}${profitSummary(s, isPending)}${problemOrders.orderPanel(o)}${panel('服务商人民币结算与入账进度',`<div class="od-panel-body">${metadata(statusMeta)}<p class="fn-proof">收入流水：${ledgerRef} · 凭证：${safe(s.proof)}（演示资料）</p></div>`,pendingActions)}${panel('客户付款核对',table(['服务商收款账户','客户付款金额','审核结果'],o.receipts.map(r=>row(cell(safe(r.account.title)),cell(money(r.amount,o.currency)),cell(tag(r.status==='effective'?'已确认':r.status==='voided'?'已作废':'未生效')))).join(''),'完结客户付款核对'),'','只作服务商付款核对，不形成公司内部流水。')}${panel(isPending ? '成本与提成快照预览（待入账）' : '成本与提成最终快照（已入账锁定）',`<div class="od-panel-body">${metadata([['提成前利润',money(s.profit)],['参考汇率',s.reference?Number(s.reference)/1000000+' CNY / '+o.currency+' · '+s.rateSource:'不适用'],['销售员',o.salesperson],['下单代理（冻结）',s.snapshot.agent||'无代理'],['销售比例',s.snapshot.sales+'%'],['代理销售分配',s.snapshot.agent?s.snapshot.agentSales+'%':'不适用'],['代理公司分配',s.snapshot.agent?s.snapshot.agentCompany+'%':'不适用'],['原销售提成 S（中间六位）',money6(s.originalSales)],['代理销售分配 A1（中间六位）',money6(s.a1)],['代理公司分配 A2（中间六位）',money6(s.a2)],['比例确认依据',s.snapshot.basis]])}</div>`+table(['成本项',['CNY 金额'],'来源','发生日期','备注'],s.costs.map(c=>row(cell(safe(c.name)),num(c.amount),cell(safe(c.source||'人工确认')),cell(safe(c.time||'—')),cell(`<span class="od-wrap">${safe(c.note||'—')}</span>`))).join(''),'完结成本'))}${revisionHistoryPanel(s)}${bookingLogsPanel(s)}${s.adjustments?.length?panel('历史完结调整记录（旧口径 · 只读）',table(['调整号','原因',['最终利润差额'],['销售差额'],['代理差额'],'处理'],s.adjustments.map(a=>row(cell(safe(a.id)),cell(safe(a.reason)),num(a.profit),num(a.sales),num(a.agent),cell('历史调整后利润 '+money(a.result.final)))).join(''),'历史完结调整')):''}${notice(isPending ? '待入账期间可按权限修订结算金额、账户、依据及人工成本（采购成本须回原采购处理）；修订不重置完结时间与 10 天自动入账计划。' : '已入账财务结果已锁定，不可覆盖或解锁；订单发生客诉、损失或赔付时，请通过“销售管理 › 问题订单”独立处理。')}${navButtons ? `<div class="od-actions">${navButtons}</div>` : ''}</div>`);
  }
  function ledgerTable(logs) {
    const showBalance=access().balanceQuery;
    const headers=['流水 / 类型','公司账户',['收入'],['支出'],...(showBalance?[['入账后余额']]:[]),'实际发生 / 系统入账','来源 / 往来对象','操作'];
    return table(headers,logs.map(l=>row(cell(link(l.id,'ledger-detail',l.id)+`<small>${safe(l.type)}</small>`),cell(safe(l.accountSnapshot.title)),num(BigInt(l.amount)>0n?l.amount:0),num(BigInt(l.amount)<0n?-BigInt(l.amount):0),...(showBalance?[num(l.balance)]:[]),cell(`${safe(date(l.time))}<small>${safe(l.booked)}</small>`),cell(`${safe(l.source)}<small>${safe(l.party)}</small>`),cell(link('查看','ledger-detail',l.id)))).join(''),'公司 CNY 资金流水');
  }
  function ledgerPage() {
    const v=state.filters[state.page],result=f.ledger.filter(l=>matches(l.id+' '+l.source+' '+l.order,l.party,l.time,l.booked)&&(!v.status||l.account===v.status)&&(!v.kind||l.type===v.kind));
    return titleBar('资金流水',descriptions[state.page])+`<div class="od-work"><div class="od-stats">${stat('筛选收入',money(M.sum(result.filter(l=>BigInt(l.amount)>0n).map(l=>l.amount))),'CNY · 含更正，不含期初')}${stat('筛选支出',money(-M.sum(result.filter(l=>BigInt(l.amount)<0n).map(l=>l.amount))),'CNY · 含退款及记账更正')}${stat('筛选净额',money(M.sum(result.map(l=>l.amount))),'收入 − 支出')}${stat('流水笔数',result.length,'原记录及更正均留存')}</div><section class="od-panel">${filter(select('公司账户','status',[['','全部公司账户'],...f.accounts.map(a=>[a.id,a.title])],v.status)+select('流水类型','kind',[['','全部类型'],...[...new Set(f.ledger.map(l=>l.type))].map(t=>[t,t])],v.kind||''),true)}${result.length?ledgerTable(result):empty('暂无实际 CNY 流水','客户收款审核、完结草稿、提成计提和付款复核均不生成支出。') }</section>${rules()}</div>`;
  }
  const commissionPage=()=>commissions.page();
  const payoutsPage=()=>commissions.payoutsPage();
  function suppliersPage() {
    const canCreate=supplierCan('create'),canEdit=supplierCan('edit'),canToggle=supplierCan('toggle');
    return titleBar('供应商',descriptions[state.page],button('新增供应商','supplier-new','','od-primary',!canCreate,canCreate?'':'当前演示授权无供应商新增权限'))+`<div class="od-work">${notice(`当前演示授权：${safe(supplierPermLabel())}。供应商新增、修改、启停分别校验对应操作权限，采购维护权限不自动授予供应商维护权限。`)}<section class="od-panel">${filter()}${list(['供应商','联系人 / 电话','财务收款资料','状态','操作'],f.suppliers.filter(v=>matches(v.name,v.contact)).map(v=>row(cell(safe(v.name)),cell(`${safe(v.contact||'—')}<small>${safe(v.phone||'—')}</small>`),cell(recipientText(v)),cell(tag(v.enabled?'启用':'停用')),cell(`<div class="od-actions">${link('编辑','supplier-edit',v.id,!canEdit,canEdit?'':'无供应商修改权限')}${link(v.enabled?'停用':'启用','supplier-toggle',v.id,!canToggle,canToggle?'':'无供应商启停权限')}</div>`))),'供应商资料')}</section>${notice('供应商停用后不供新采购选择，历史采购、报销、付款、验收及核票保留原资料并继续办理。')}</div>`;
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
    const o=store.orders.find(o=>o.id===id);if(!o||o.closed||o.cancelled)return;
    const d=f.drafts[id]||{},pendingReceipts=o.receipts.some(r=>r.status==='pending'),purchaseIssues=F.purchaseClosureIssues(store,o),blocked=pendingReceipts||purchaseIssues.length>0;
    const blockReasons=[...(pendingReceipts?['存在待审核客户收款']:[]),...(purchaseIssues.length?['有效关联采购未全部闭环：'+purchaseIssues.join('；')]:[])];
    show('complete','完结订单 · '+o.number,notice(`客户有效收款 ${money(M.receipts(o),o.currency)}；应收 ${money(BigInt(o.total)+BigInt(o.tax),o.currency)}。完结仅保存结算、成本和利润预览并进入「待入账」（满 10 个自然日自动入账或手动入账），不立即增加公司余额或生成正式提成。`)+(blocked?`<div class="fn-alert" role="alert">完结前核对未通过：${safe(blockReasons.join('；'))}。</div>`:'')+(!o.commissionSnapshot?`<div class="fn-alert" role="alert">本单建单比例快照异常，请联系管理员核查订单数据。</div>`:'')+form(field('服务商人民币结算金额（CNY） *','settlementAmount',d.settlementAmount??d.income??'','inputmode="decimal" placeholder="非负金额，0 须显式填写"','同一金额用于内部收入、利润核算及后续公司账户入账。')+select('计划公司入账账户 *','account',accountOptions('in'),d.account||'')+field('实际到账时间 *','time',d.time||time().replace(' ','T'),'type="datetime-local"')+field('结算说明（选填）','note',d.note??d.difference??'')+field('零成本核对说明','zeroReason',d.zeroReason||'')+field('参考汇率（选填）','rate',d.rate||'','inputmode="decimal"','仅供核对溯源，不改写服务商人民币结算金额。')+proof()+`<label class="od-check od-wide" data-fn-neg-check hidden><input type="checkbox" name="negative"> 正利润比例组合导致公司最终利润为负，我已核对风险（待确认规则演示）</label>`)+`<div id="fn-completion-preview" aria-live="polite"></div>`,button('保存完结草稿','completion-draft')+button('确认完结（进入待入账）','save-completion','','od-primary',blocked||!o.commissionSnapshot),{id,revision:o.revision,proof:d.proof||''});
    if(d.proof)dialog.querySelector('[data-finance-proof]').textContent=d.proof;preview();
  }
  function renderManualCostsEditor() {
    const box = dialog.querySelector('#fn-revise-manual-costs');
    if (!box || !state.modal?.manualCosts) return;
    const enabledNames = store.costItems.filter(c => c.enabled && !c.system).map(c => c.name);
    const items = state.modal.manualCosts;
    box.innerHTML = items.length
      ? items.map((c, i) => {
        const choices = [...new Set([...enabledNames, c.name].filter(Boolean))];
        return `<div class="fn-rev-cost-row" data-rev-cost="${i}">${select('人工成本项 *', `mc-name-${i}`, [['','请选择'],...choices.map(n=>[n,n])], c.name)}${field('金额（CNY） *', `mc-amount-${i}`, c.amount, 'inputmode="decimal"')}${field('发生日期 *', `mc-time-${i}`, c.time, 'type="date"')}${field('备注', `mc-note-${i}`, c.note || '', 'maxlength="512"')}<div class="fn-rev-cost-act">${button('移除','rev-remove-cost',String(i),'od-link od-danger')}</div></div>`;
      }).join('')
      : '<p class="od-muted" style="margin:0">当前无订单人工成本；可按需添加人工成本项。</p>';
  }
  function openReviseBooking(id) {
    const o = store.orders.find(x => x.id === id);
    if (!o || o.cancelled || !o.closed || o.closed.bookingStatus !== 'pending' || !access().finance) return;
    const s = o.closed;
    const purchaseCosts = o.costs.filter(c => c.source);
    const manualCosts = o.costs.filter(c => !c.source).map(c => ({ id: c.id, name: c.name, amount: rawMoney(c.amount), time: c.time, note: c.note || '', actor: c.actor, payableConfirmed: c.payableConfirmed, recipient: c.recipient }));
    const purchaseReadOnly = purchaseCosts.length
      ? `<div class="od-wide fn-rev-purchase-box"><strong>采购来源成本（只读 · 共 ${money(M.sum(purchaseCosts.map(c=>c.amount)))}）</strong><small>采购成本须回原采购来源处理，不可在此手改或重复归集：${safe(purchaseCosts.map(c=>`${c.source} ${money(c.amount)}`).join('；'))}</small></div>`
      : '';
    show('revise-booking', `入账前财务修订 · ${o.number}（当前 V${s.version}）`,
      notice(`当前完结时间 ${safe(s.closedAt)}、计划自动入账时间 ${safe(s.plannedBookAt)} 均保持不变，修订不重置 10 天计划，也不立即产生资金变化。`)
      + form(
        field('服务商人民币结算金额（CNY） *','settlementAmount',rawMoney(s.settlementAmount),'inputmode="decimal"')
        + select('公司入账账户 *','account',accountOptions('in'),s.account)
        + field('结算到账时间 *','time',s.time,'type="datetime-local"')
        + field('结算说明（选填）','note',s.note || '')
        + field('零成本核对说明','zeroReason',s.zeroReason || '')
        + field('参考汇率（选填）','rate',s.rate || '','inputmode="decimal"')
        + proof()
        + purchaseReadOnly
        + `<div class="od-wide fn-rev-manual-section"><div class="fn-rev-manual-head"><strong>订单人工成本（可维护）</strong>${button('添加人工成本','rev-add-cost','','od-link')}</div><div id="fn-revise-manual-costs"></div></div>`
        + `<label class="od-field od-wide"><span>修订原因 *</span><textarea name="reason" rows="2" maxlength="512" placeholder="请说明本次修订财务数据的具体原因（必填）"></textarea></label>`
        + `<label class="od-check od-wide" data-fn-neg-check hidden><input type="checkbox" name="negative" ${s.negative ? 'checked' : ''}> 正利润比例组合导致公司最终利润为负，我已核对风险</label>`
      ) + `<div id="fn-completion-preview" aria-live="polite"></div>`,
      button('保存修订（生成 V' + (s.version + 1) + '）','save-revise-booking','','od-primary'),
      { id, expectedVersion: s.version, proof: s.proof || '', manualCosts }
    );
    if (s.proof) dialog.querySelector('[data-finance-proof]').textContent = s.proof;
    renderManualCostsEditor();
    preview();
  }
  function openManualBook(id) {
    const o = store.orders.find(x => x.id === id);
    if (!o || o.cancelled || !o.closed || o.closed.bookingStatus !== 'pending' || !access().finance) return;
    const s = o.closed, a = f.accounts.find(x => x.id === s.account);
    show('manual-book', `手动入账确认 · ${o.number}（V${s.version}）`,
      notice(`入账将按当前最新版本 V${s.version} 一次性将结算金额计入公司账户、生成唯一收入流水 IN-${safe(o.number)} 并按建单冻结比例计提正式销售提成与代理佣金；入账成功后财务结果永久锁定，自动入账任务不会重复处理。`)
      + (s.lastBookingFailed ? `<div class="fn-alert" role="alert">上次入账失败：${safe(s.bookingError)}。核对无误后可立即重试。</div>` : '')
      + profitSummary(s, true)
      + metadata([['当前版本','V' + s.version],['结算金额（CNY）',money(s.settlementAmount)],['入账公司账户',a ? `${a.title}（当前账面 ${money(F.balance(f,a.id))}）` : '账户无效'],['结算到账时间',date(s.time)],['原完结时间',s.closedAt],['计划自动入账时间',s.plannedBookAt],['提成归属月份',`${s.month} 完结 · ${F.payoutDate(s.month)} 发放`],['销售 / 代理提成',`${money(s.sales)} / ${money(s.agent)}${BigInt(s.profit)<=0n ? '（零／亏损记录 0，正常入账）' : ''}`]])
      + form(''),
      button('确认入账并锁定','confirm-manual-book','','od-primary'),
      { id, expectedVersion: s.version }
    );
  }
  function triggerAutoBook(id) {
    const o = store.orders.find(x => x.id === id);
    if (!o || o.cancelled || !o.closed || !access().finance) return;
    const s = o.closed;
    if (s.bookingStatus === 'booked' || s.financeComplete) {
      toast('本单已完成入账，自动入账任务不会重复入账。');
      return;
    }
    const simFail = state.outcome === 'failure' ? '模拟 10 天自动入账任务执行失败（银行对账服务暂不可用），请核对后重试。' : '';
    if (simFail) state.outcome = 'success';
    const runStamp = time() >= s.plannedBookAt ? time() : s.plannedBookAt;
    save(() => {
      const res = F.runAutoBooking(store, runStamp, { orderId: o.id, simulateFailure: simFail });
      render();
      if (res.failed.length) toast(`自动入账失败（保持待入账）：${res.failed[0].error}`);
      else if (res.succeeded.length) toast(`已按 V${res.succeeded[0].version} 完成 10 天自动入账（流水 ${res.succeeded[0].ledgerId}），财务结果已锁定。`);
      else toast('本单已入账或未满足自动入账条件，未重复入账。');
    });
  }
  function preview() {
    const box=dialog.querySelector('#fn-completion-preview');if(!box)return;
    const d=values(),o=store.orders.find(o=>o.id===state.modal.id);
    const negRow=dialog.querySelector('[data-fn-neg-check]');
    try{
      const settlement=F.amount(d.settlementAmount);
      let cost;
      if(state.modal?.kind==='finance-revise-booking' && Array.isArray(state.modal.manualCosts)){
        const purchase=M.sum(o.costs.filter(c=>c.source).map(c=>c.amount));
        const other=M.sum(state.modal.manualCosts.map(c=>F.positive(c.amount)));
        cost={purchase,other,total:purchase+other};
      } else {
        cost=M.costs(o);
      }
      const c=F.commission(settlement-cost.total,o.commissionSnapshot);const positiveWithNegFinal=BigInt(c.profit)>0n&&BigInt(c.final)<0n;if(negRow)negRow.hidden=!positiveWithNegFinal;box.innerHTML=profitSummary({...c,settlementAmount:settlement.toString(),cost:cost.total.toString(),version:o.closed?.version || 1}, true)+notice(`提成前利润 ${money(c.profit)}；中间六位：S ${money6(c.originalSales)}、A1 ${money6(c.a1)}、A2 ${money6(c.a2)}；最终两位：销售 ${money(c.sales)}、代理 ${money(c.agent)}、公司 ${money(c.final)}。${BigInt(c.profit)<=0n?' 提成前利润非正，销售提成与代理佣金均记录 0，正常完结与入账。':''}`);
    }catch(e){if(negRow)negRow.hidden=true;box.innerHTML=notice(safe(e.message));}
  }
  const personnelItems=()=>sources().filter(s=>s.batch&&s.batch.state!=='已撤销');
  function personnelAction(s,st){
    return st.hasPaid
      ?''
      :st.unresolved
        ?link('核对结果','resolve-payment',s.id)
        :st.paused
          ?link('重核原单','payout-reconcile',s.id)
          :st.status==='待申请'||st.status==='已驳回'
            ?link('提交发放复核','request',s.id)
            :st.status==='待复核'
              ?link('发放复核','review-payment',s.id)
              :button('整单全额发放','pay',s.id,'od-link',st.status!=='待付款');
  }
  function personnelContent(role='sales'){
    const isSales=role!=='agent';
    const v=state.filters.payments;
    const all=state.scene==='empty'?[]:personnelItems().filter(s=>s.batch.role===(isSales?'sales':'agent'));
    if(!all.length){
      return empty(
        isSales?'暂无销售工资发放单':'暂无代理佣金发放单',
        isSales?'销售工资按完结月份在“销售薪资”生成，基本工资＋上月完结订单销售提成复核通过后，次月 15 日整单全额发放；此处不手工建单。':'代理佣金按完结月份在“代理发放”归集生成结算单，复核通过后次月 15 日整单全额发放；此处不手工建单。',
        button(isSales?'前往销售薪资':'前往代理发放','nav',isSales?'payroll':'agent-payouts')
      );
    }
    const rows=all.filter(s=>{
      const st=F.payoutState(f,s.batch);
      return matches(`${s.id} ${s.description} ${s.batch.month} ${s.order}`,s.party)&&(!v.docStatus||v.docStatus===st.status);
    }).map(s=>{
      const st=F.payoutState(f,s.batch);
      const action=personnelAction(s,st);
      const amountSub=st.hasPaid&&st.realRefunded>0n?`<small>净发放 ${money(st.netPaid)}（退回 ${money(-st.realRefunded)}）</small>`:'';
      const sourceMeta=isSales
        ?`${safe(s.batch.month)} 月结 · 销售薪资<small>基本工资 ${money(s.batch.baseSalary||'0')} ＋ 提成 ${money(s.batch.commissionTotal||'0')}</small>`
        :`${safe(s.batch.month)} 月结 · 代理发放<small>${s.batch.entries?.length?`共 ${s.batch.entries.length} 笔订单佣金`:'代理佣金独立结算'}</small>`;
      return row(
        cell(link(s.description,'source',s.id)+`<small>计划 ${safe(s.batch.payoutDate||F.payoutDate(s.batch.month))} 发放</small>`),
        cell(safe(s.party)+(s.batch.personId?`<small>${safe(s.batch.personId)}</small>`:'')),
        cell(sourceMeta),
        cell(recipientText(st.recipientSnapshot)),
        cell(`<span class="od-number" style="display:block">${money(s.amount)}</span>${amountSub}`),
        cell(tag(st.status)),
        cell(`<div class="od-actions">${link('详情','source',s.id)}${action}${link('发放记录','payment-records',s.id)}</div>`)
      );
    });
    if(!rows.length){
      return empty(
        isSales?'暂无符合条件的销售工资发放单':'暂无符合条件的代理佣金发放单',
        isSales?'请调整工资单号、归属月份、销售员或发放状态筛选条件，或重置筛选后查看。':'请调整佣金结算单号、归属月份、代理或发放状态筛选条件，或重置筛选后查看。',
        '<button type="button" class="od-btn" data-pr="reset">重置筛选</button>'
      );
    }
    return list(
      [isSales?'工资单号':'佣金结算单号',isSales?'销售员':'代理','归属与来源','收款资料',['整单应发'],'状态','操作'],
      rows,
      isSales?'销售工资发放单':'代理佣金发放单'
    );
  }
  const purchasePage=()=>proc.purchasePage();
  const reimbursementsPage=()=>proc.reimbursementsPage();
  const paymentsPage=()=>proc.paymentsPage();
  function openRequest(id) {
    const s=findSource(id);if(!s||!s.batch)return;
    const st=F.payoutState(f,s.batch);
    if(st.locked)return toast(st.lockReason);
    show('request','申请付款 · '+s.description,notice(`应付 ${money(s.amount)}，已付 ${money(sourcePaid(id))}。申请和复核均不扣余额。`)+form(select('费用支付方式','mode',s.type==='费用付款'?[['direct','公司直接付款'],['reimburse','员工垫付报销']]:[['direct','按来源收款资料']],request(id)?.mode||'direct')+field('收款户名 *','holder',s.recipient?.holder)+field('银行 *','bank',s.recipient?.bank)+field('收款账号 *','number',s.recipient?.number,'type="text"')+field('付款用途 / 说明 *','note',s.description)),button('提交复核','save-request','','od-primary'),{id});
  }
  function openPayment(id) {
    const s=findSource(id);if(!s||!s.batch)return;
    const st=F.payoutState(f,s.batch);
    if(st.hasPaid||st.isZero||st.cancelled)return toast(st.lockReason||'本单已实际发放或不可执行付款。');
    const initial=request(id)?.unresolved||{};
    const plannedDate=s.batch.payoutDate||F.payoutDate(s.batch.month),nowTime=time().replace(' ','T'),defaultTime=nowTime.slice(0,10)<plannedDate?`${plannedDate}T10:00`:nowTime;
    show('pay','登记实际付款 · '+s.description,notice(`收款人：${safe(s.recipient?.holder)}；计划发放日 ${safe(plannedDate)}；剩余 ${money(BigInt(s.amount)-sourcePaid(id))}。本单一次整单全额发放；归完结月份、次月 15 日发放（逾期实际补记亦可登记）。`)+form(field('整单发放金额（CNY）','amount',initial.amount||rawMoney(s.amount),'readonly')+select('付款公司账户 *','account',accountOptions('out'),initial.account||'')+field('实际付款时间 *','time',initial.time||defaultTime,'type="datetime-local"')+field('备注','note',initial.note||'')+proof())+(s.batch?`<div id="fn-allocation" aria-live="polite"></div>`:''),button('确认实际付款','save-payment','','od-primary'),{id,transaction:initial.transaction||nextId('OUT'),proof:initial.proof||''});if(initial.proof)dialog.querySelector('[data-finance-proof]').textContent=initial.proof;allocationPreview();
  }
  function allocationPreview() {
    const box=dialog.querySelector('#fn-allocation');if(!box)return;
    try{const s=findSource(state.modal.id),a=F.allocate(F.payoutEntries(s.batch),F.positive(values().amount),F.allocations(f,s.id));box.innerHTML=table(['工资构成／订单',['全额发放金额']],a.map(e=>row(cell(safe(e.order)),num(e.amount))).join(''),'工资与佣金全额发放构成');}catch(e){box.innerHTML=notice(safe(e.message));}
  }
  function paymentRecords(id) {
    const batch=f.payouts.find(p=>p.id===id);if(!batch)return;
    if(state.role==='sales'&&(batch.role!=='sales'||!state.currentSalesId||batch.personId!==state.currentSalesId))return;
    const st=F.payoutState(f,batch),cf=st.cashflow,ownOnly=state.role==='sales';
    const summaryStrip=st.isZero
      ?notice('本期整单应发 CNY 0.00（无需发放），未发起付款，不产生资金流水。')
      :notice(`整单应发 ${money(batch.amount)}；实际发放 ${money(cf.realPaid)}${cf.realRefunded>0n?`；真实退回 ${money(-cf.realRefunded)}`:''}；净发放 ${money(cf.netPaid)}。计划发放日 ${safe(batch.payoutDate||F.payoutDate(batch.month))}；${batch.role==='sales'?'基本工资 '+money(batch.baseSalary||'0')+'＋销售提成 '+money(batch.commissionTotal||'0'):'代理佣金独立结算'}。`);
    const ownerEventDesc=ev=>ev.kind==='payment'
      ?`工资单 ${batch.id} 整单实际发放${batch.entries?.length?`（来源订单：${batch.entries.map(e=>e.order).join('、')}）`:''}`
      :`工资单 ${batch.id} 真实 CNY 退回（冲减已发净额）`;
    const realBody=cf.realEvents.length
      ?(ownOnly
        ?table(['类型','实际发生时间',['净发放金额'],'凭证 / 回执','业务说明'],cf.realEvents.map(ev=>row(cell(tag(ev.label)),cell(safe(date(ev.time))),cell(`<span class="od-number ${ev.kind==='refund'?'fn-neg-amount':''}" style="display:block">${money(ev.netDelta)}</span>`),cell(safe(ev.proof||'—')),cell(`<span class="od-wrap">${safe(ownerEventDesc(ev))}</span>`))).join(''),'本人工资发放与退回回执')
        :table(['流水号','类型','公司账户','实际发生时间',['净发放影响'],'凭证','备注'],cf.realEvents.map(ev=>row(cell(link(ev.effectiveLedgerId||ev.id,'ledger-detail',ev.effectiveLedgerId||ev.id)+(ev.corrected?`<small>原流水 ${safe(ev.id)} · 已更正记账账户</small>`:ev.refundOf?`<small>关联原流水 ${safe(ev.refundOf)}</small>`:'')),cell(tag(ev.label)),cell(safe(ev.accountTitle||'—')+(ev.corrected?`<small>原账户 ${safe(ev.originalAccountTitle)}</small>`:'')),cell(safe(date(ev.time))),cell(`<span class="od-number ${ev.kind==='refund'?'fn-neg-amount':''}" style="display:block">${money(ev.netDelta)}</span>`),cell(safe(ev.proof||'—')),cell(`<span class="od-wrap">${safe(ev.note||'—')}</span>`))).join(''),'实际发放与真实退回记录'))
      :empty('尚未实际发放',st.isZero?'本期应发 CNY 0.00（无需发放），不产生付款记录。':'申请、复核和工资单生成均不代表已经付款。');
    const corrSection=!ownOnly&&cf.correctionChain.length
      ?`<div class="fn-payroll-confirm-section"><h3>内部记账账户更正链（无新增银行收付 · ${cf.correctionChain.length} 条流水）</h3><p class="fn-payroll-confirm-note">以下原流水与正反向更正记录仅用于更正内部记账账户，不代表再次付款或真实退回；真实发放仍仅 1 笔（${money(cf.realPaid)}），不重复扣款或重复分配。</p>${ledgerTable(cf.correctionChain)}</div>`
      :'';
    show('records','整单发放记录 · '+batch.id,summaryStrip+realBody+corrSection,'');
  }
  const payoutLockState=id=>F.payoutState(f,f.payouts.find(p=>p.id===id));
  const payoutIsLocked=id=>Boolean(payoutLockState(id)?.locked);
  function openRecipient(id) {
    const p=f.payouts.find(p=>p.id===id);if(!p)return;
    const st=F.payoutState(f,p);
    if(st.locked)return toast(st.lockReason);
    show('recipient','财务发放资料 · '+p.person,notice('这是收款银行资料，与团队关联的登录账号无关。实际发放后将按实付快照锁定为只读，不再允许改写。')+form(field('收款户名 *','holder',p.recipient?.holder)+field('银行 *','bank',p.recipient?.bank)+field('收款账号 *','number',p.recipient?.number,'type="text"')),button('保存发放资料','save-recipient','','od-primary'),{id});
  }
  function normalizedSupplier(d){
    return {name:String(d.name||'').trim(),contact:String(d.contact||'').trim(),phone:String(d.phone||'').trim(),holder:String(d.holder||'').trim(),bank:String(d.bank||'').trim(),number:String(d.number||'').trim()};
  }
  function applySupplierFields(v,d){
    Object.assign(v,normalizedSupplier(d));
  }
  function supplierAuditEntry(action,detail={}){
    return {action,time:time(),actor:actorName(),role:roleName(),...detail};
  }
  function openSupplier(id='',draft=null){
    const v=id?f.suppliers.find(x=>x.id===id):null;
    if(id&&(!v||!supplierCan('edit')))return toast('当前演示授权无供应商修改权限。');
    if(!id&&!supplierCan('create'))return toast('当前演示授权无供应商新增权限。');
    const src=draft||v||{};
    const status=v?metadata([['当前状态',v.enabled?'启用':'停用'],['收款资料变更','如有已生成且未实付的有效付款单，保存前将二次确认是否同步']]):'';
    show('supplier',v?'编辑供应商':'新增供应商',
      notice(v?'修改供应商收款户名、银行或收款账号时，如存在已生成且未实付的有效付款单，将先展示原／新资料及受影响单据，再选择是否同步。仅修改联系人、电话不触发确认。':'建档必须填写供应商名称、收款户名、银行及收款账号；账号按文本保留前导零，不新增同名或同账号去重规则。')
      +form(field('供应商名称 *','name',src.name,'maxlength="128"')+field('联系人','contact',src.contact,'maxlength="64"')+field('电话','phone',src.phone,'maxlength="64"')+field('收款户名 *','holder',src.holder,'maxlength="256"')+field('银行 *','bank',src.bank,'maxlength="128"')+field('收款账号 *','number',src.number,'type="text" maxlength="128"'))+status,
      button('保存供应商','save-supplier','','od-primary'),{id,supplierDraft:draft});
  }
  let supplierSyncDialog=null;
  function closeSupplierSync(){
    if(supplierSyncDialog?.open)supplierSyncDialog.close();
  }
  function openSupplierSync(supplier,draft,affected){
    if(!supplierSyncDialog){
      supplierSyncDialog=document.createElement('dialog');
      supplierSyncDialog.className='od-dialog fn-supplier-sync';
      supplierSyncDialog.setAttribute('aria-labelledby','fn-supplier-sync-title');
      root.append(supplierSyncDialog);
      supplierSyncDialog.addEventListener('cancel',event=>{event.preventDefault();event.stopPropagation();actions['supplier-sync-cancel']();});
    }
    const before=F.supplierRecipientOf(supplier),after=normalizedSupplier(draft);
    state.modal={...state.modal,supplierSync:{id:supplier.id,draft,affectedIds:affected.map(x=>x.id),before,after}};
    const rowsHtml=affected.map(payment=>`<tr><td>${safe(payment.id)}</td><td>${safe(payment.stageLabel||'全款')}</td><td class="od-number">${money(payment.amount)}</td><td>${safe(payment.state||'待执行')}</td><td>${safe(payment.recipient?.holder||'—')}<small>${safe(payment.recipient?.bank||'—')} · ${safe(payment.recipient?.number||'—')}</small></td></tr>`).join('');
    supplierSyncDialog.innerHTML=`<header class="od-dialog-head"><div><h2 id="fn-supplier-sync-title">确认是否同步未付款单</h2><p class="fn-sup-sync-sub">供应商 ${safe(supplier.name)} 的收款资料已变更，保存前请确认是否同步到尚未实付的有效付款单。</p></div><button type="button" class="od-btn fn-po-close-btn" data-fn="supplier-sync-cancel" aria-label="取消并保留编辑草稿">×</button></header><div class="od-dialog-body fn-sup-sync-body">
      <div class="fn-sup-sync-diff"><div><span>原收款资料</span><strong>${safe(before.holder)}</strong><small>${safe(before.bank)} · ${safe(before.number)}</small></div><div><span>新收款资料</span><strong>${safe(after.holder)}</strong><small>${safe(after.bank)} · ${safe(after.number)}</small></div></div>
      <div class="fn-sup-sync-note">同步仅更新以下已生成、有效且尚未发生实付的供应商付款单收款快照；不改变采购金额、付款阶段、付款进度、核销关系、已付事实或历史回单。已实付、部分实付、结果待核对及已作废单据不在同步范围。</div>
      ${table(['付款单号','付款阶段',['锁定金额'],'当前状态','当前收款资料'],rowsHtml,'受影响供应商付款单','fn-sup-sync-table')}
    </div><footer class="od-dialog-footer"><button type="button" class="od-btn" data-fn="supplier-sync-cancel">取消</button><button type="button" class="od-btn" data-fn="supplier-sync-archive">仅修改供应商档案</button><button type="button" class="od-btn od-primary" data-fn="supplier-sync-payments">同步修改未付款单</button></footer>`;
    supplierSyncDialog.showModal();
    supplierSyncDialog.querySelector('[data-fn="supplier-sync-cancel"]')?.focus();
  }
  function finishSupplierChange(v,d,sync,expectedIds=[],action='修改供应商资料'){
    const before=supplierRecipientOf(v);
    const changed=F.supplierRecipientChanged(before,d);
    const result=changed?F.recordSupplierRecipientChange(store,v.id,d,{sync,actor:actorName(),role:roleName(),time:time(),expectedIds}):null;
    applySupplierFields(v,d);
    v.history??=[];
    v.history.push(supplierAuditEntry(action,{before,after:F.supplierRecipientOf(v),recipientChoice:result?.choice}));
    return result;
  }
  function supplierRecipientOf(v){return F.supplierRecipientOf(v);}
  function showDetailPage(type,id,label) {detail={type,id,label};render();const h=view.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus();document.getElementById('main-content').scrollTop=0;}
  const actions={
    back:()=>{const previous=detail;detail=null;render();if(previous)view.querySelector(`[data-fn="${previous.type}-detail"][data-id="${CSS.escape(previous.id)}"]`)?.focus();},nav:page=>leave(()=>{detail=null;section(page);}),order:id=>leave(()=>showDetail(id,'closing')),
    'account-new':()=>openAccount(),'account-edit':openAccount,'account-detail':id=>{if(!access().financePages)return;showDetailPage('account',id,'账户详情');},
    'account-toggle':id=>{const a=f.accounts.find(a=>a.id===id);if(!a)return;ask(a.enabled?'停用公司账户？':'启用公司账户？','仅影响新收付款选择，历史收支及原账户归属保留。',()=>{a.enabled=!a.enabled;render();toast('账户状态已更新。');},{tone:a.enabled?'warning':'info',confirmText:a.enabled?'确认停用':'确认启用'});},
    'save-toggle':()=>submit(()=>{const a=f.accounts.find(a=>a.id===state.modal.id);a.enabled=!a.enabled;finish('账户状态已更新。');}),
    'save-account':()=>submit(d=>{for(const key of ['title','number','holder','bank'])if(!d[key]?.trim())throw Error('请填写账户名称、账号、户名和银行。');const a=f.accounts.find(a=>a.id===state.modal.id);if(!a?.opened){F.amount(d.opening);if(!d.opened)throw Error('请填写启账截止时点。');}if(a)Object.assign(a,{title:d.title.trim(),number:d.number.trim(),holder:d.holder.trim(),bank:d.bank.trim(),use:d.use,...(!a.opened?{opened:d.opened,opening:F.amount(d.opening).toString()}:{})});else f.accounts.push({id:nextId('FA'),title:d.title.trim(),number:d.number.trim(),holder:d.holder.trim(),bank:d.bank.trim(),use:d.use,enabled:true,opened:d.opened,opening:F.amount(d.opening).toString()});finish('公司账户资料已保存，期初不计经营收入。');}),
    reconcile:id=>show('reconcile','余额核对',notice('按指定时点核对已登记的实际收支，差额留痕；需更正时回到来源记录。')+form(field('核对时点 *','time',time().replace(' ','T'),'type="datetime-local"')+field('银行余额（CNY） *','bank','','inputmode="decimal"')+field('差异原因 / 处理说明 *','note',''))+'<div id="fn-reconcile-preview" aria-live="polite"></div>',button('保存核对记录','save-reconcile','','od-primary'),{id}),
    'save-reconcile':()=>submit(d=>{const a=f.accounts.find(a=>a.id===state.modal.id),bank=F.amount(d.bank);if(!d.time||d.time<a.opened)throw Error('核对时点不得早于账户启账时点。');if(!d.note.trim())throw Error('请填写差异原因或核对说明。');const book=F.balance(f,a.id,d.time);f.checks.push({account:a.id,time:d.time,bank:bank.toString(),book:book.toString(),difference:(bank-book).toString(),note:d.note,actor:actorName(),role:roleName()});finish('余额核对已保存，账面余额未被覆盖。');}),
    proof:addProof,
    'completion-draft':()=>submit(d=>{f.drafts[state.modal.id]={...d,proof:state.modal.proof};if(state.mode==='detail')showDetail(state.modal.id,'closing');finish('完结草稿已保存，未入账、未计提、未完结。');}),
    'save-completion':()=>submit(d=>{const o=store.orders.find(o=>o.id===state.modal.id),s=F.complete(store,o,{...d,proof:state.modal.proof,revision:state.modal.revision,actor:actorName(),role:roleName()},time());delete f.drafts[o.id];closeDialog(true);if(state.mode==='detail'){showDetail(o.id,'closing');document.getElementById('main-content').scrollTop=0;}else render();toast(`订单已完结并进入「待入账」（计划 ${s.plannedBookAt} 自动入账）；尚未增加公司余额或生成正式提成。`);}),
    'revise-booking':id=>openReviseBooking(id),
    'rev-add-cost':()=>{if(state.modal?.kind!=='finance-revise-booking')return;const first=store.costItems.find(c=>c.enabled&&!c.system);state.modal.manualCosts.push({id:'',name:first?.name||'运输费',amount:'',time:time().slice(0,10),note:''});state.modalDirty=true;renderManualCostsEditor();preview();},
    'rev-remove-cost':idx=>{if(state.modal?.kind!=='finance-revise-booking')return;state.modal.manualCosts.splice(Number(idx),1);state.modalDirty=true;renderManualCostsEditor();preview();},
    'save-revise-booking':()=>submit(d=>{const o=store.orders.find(o=>o.id===state.modal.id),s=F.revisePendingBooking(store,o,{...d,proof:state.modal.proof,expectedVersion:state.modal.expectedVersion,manualCosts:state.modal.manualCosts,actor:actorName(),role:roleName()},time());closeDialog(true);if(state.mode==='detail')showDetail(o.id,'closing');else render();toast(`入账前财务数据已修订为 V${s.version}，原完结时间及 10 天计划不变。`);}),
    'manual-book':id=>openManualBook(id),
    'confirm-manual-book':()=>{if(!access().finance)return;const simFail=state.outcome==='failure'?'模拟手动入账失败（账务写入异常），请核对后重试。':'';if(simFail)state.outcome='success';submit(()=>{const o=store.orders.find(o=>o.id===state.modal.id);const res=F.bookOrder(store,o,{source:'manual',actor:actorName(),role:roleName(),time:time(),expectedVersion:state.modal.expectedVersion,simulateFailure:simFail});closeDialog(true);if(state.mode==='detail'){showDetail(o.id,'closing');document.getElementById('main-content').scrollTop=0;}else render();toast(res.alreadyBooked?'本单已完成入账，未重复记账。':`手动入账成功（V${res.closed.bookedVersion}，流水 ${res.ledger.id}），财务结果及提成已锁定。`);});},
    'auto-book':id=>triggerAutoBook(id),
    'completion-record':id=>{const s=completion(id);if(s)leave(()=>showDetail(s.orderId,'closing'));},
    request:openRequest,
    'save-request':()=>submit(d=>{const s=findSource(state.modal.id);if(!s?.batch)throw Error('发放单不存在或无需发放。');const st=F.payoutState(f,s.batch);if(st.locked)throw Error(st.lockReason);if(!d.holder.trim()||!d.bank.trim()||!d.number.trim()||!d.note.trim())throw Error('请核对完整收款资料及付款说明。');const r=request(s.id);if(r&&!['已驳回'].includes(r.status))throw Error('来源已有有效申请，不能重复提交。');s.recipient={holder:d.holder.trim(),bank:d.bank.trim(),number:d.number.trim()};s.batch.recipient=s.recipient;s.batch.history??=[];s.batch.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'request',recipient:structuredClone(s.recipient),action:'核对收款资料并提交发放复核',reason:`收款人：${s.recipient.holder} · ${s.recipient.bank} · ${s.recipient.number}`});const data={source:s.id,status:'待复核',mode:d.mode,note:d.note,recipient:structuredClone(s.recipient),time:time(),reason:''};if(r)Object.assign(r,data);else f.requests.push(data);finish('付款申请已提交，余额未变化。');}),
    'review-payment':id=>{const s=findSource(id);if(!s?.batch)return;const st=F.payoutState(f,s.batch);if(st.locked)return toast(st.lockReason);show('review','复核付款 · '+s.description,notice(`剩余应付 ${money(BigInt(s.amount)-sourcePaid(id))}；收款资料：${recipientText(s.recipient)}`)+form(field('复核意见 / 驳回原因','reason','')),button('驳回','reject-payment')+button('通过复核','approve-payment','','od-primary'),{id});},
    'approve-payment':()=>submit(d=>{const batch=f.payouts.find(p=>p.id===state.modal.id),st=batch&&F.payoutState(f,batch);if(st?.locked)throw Error(st.lockReason);const r=request(state.modal.id);if(r?.status!=='待复核')throw Error('申请状态已变化。');r.status='待付款';r.reason=d.reason;r.reviewer=actorName();r.reviewerRole=roleName();if(batch){batch.history??=[];batch.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'review-approve',action:'发放复核通过',reason:d.reason?.trim()||'复核通过，待整单全额发放'});}finish('复核通过，尚未扣款。');}),
    'reject-payment':()=>submit(d=>{const batch=f.payouts.find(p=>p.id===state.modal.id),st=batch&&F.payoutState(f,batch);if(st?.locked)throw Error(st.lockReason);if(!d.reason.trim())throw Error('驳回须填写原因。');const r=request(state.modal.id);if(r?.status!=='待复核')throw Error('申请状态已变化。');r.status='已驳回';r.reason=d.reason;if(batch){batch.history??=[];batch.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'review-reject',action:'发放复核驳回',reason:d.reason.trim()});}finish('付款申请已驳回，原说明保留。');}),
    pay:openPayment,
    'save-payment':()=>submit(d=>{const s=findSource(state.modal.id);if(!s?.batch)throw Error('发放单不存在或无需发放。');const st=F.payoutState(f,s.batch);if(st.hasPaid||st.isZero||st.cancelled)throw Error(st.lockReason);if(state.outcome==='unknown'){F.pay(structuredClone(f),s,{...d,proof:state.modal.proof},time(),state.modal.transaction);request(s.id).status='结果待核对';request(s.id).unresolved={...d,proof:state.modal.proof,transaction:state.modal.transaction};state.outcome='success';finish('付款结果待核对，暂未登记支出。核对原结果前禁止重付。');return;}const a=f.accounts.find(a=>a.id===d.account);if(a?.use==='in')throw Error('所选账户仅供收款。');const allocations=s.batch?F.allocate(F.payoutEntries(s.batch),F.positive(d.amount),F.allocations(f,s.id)):null;const l=F.pay(f,s,{...d,proof:state.modal.proof},time(),state.modal.transaction);l.actor=actorName();l.confirmer=actorName();l.role=roleName();l.recipient=structuredClone(s.recipient);l.recipientSnapshot=structuredClone(s.recipient);if(allocations)l.allocations=allocations;if(s.batch){s.batch.history??=[];s.batch.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'payment',amount:s.amount,proof:state.modal.proof,ledgerId:l.id,action:'登记实际整单发放',reason:`流水 ${l.id} · 实付 ${money(s.amount)} · 回执：${state.modal.proof}`});}delete request(s.id).unresolved;finish('实际付款已登记，账户出账一次，来源已付及逐单分配已更新。');}),
    'resolve-payment':id=>show('resolve','核对原付款结果',notice('确认原银行转账是否成功；成功后登记原实际付款，禁止再次转账。')+form(select('核对结果 *','result',[['','请选择'],['success','银行已成功 · 回填原付款'],['failure','银行未扣款 · 可重试']],'')),button('保存核对结果','save-resolve','','od-primary'),{id}),
    'save-resolve':()=>submit(d=>{if(!d.result)throw Error('请选择核对结果。');const id=state.modal.id,r=request(id);r.status='待付款';r.result=d.result;r.resultTime=time();if(d.result==='failure')delete r.unresolved;closeDialog(true);render();if(d.result==='success')openPayment(id);else toast('确认银行未扣款，可重新登记实际付款。');}),
    'payment-records':paymentRecords,
    source:id=>{if(proc.related(id))return;const s=findSource(id);if(!s)return;if(s.batch){section(s.batch.role==='sales'?'payroll':'agent-payouts');showDetailPage('payout',s.id,'发放单详情');}else if(s.purchase){section('purchases');showDetailPage('purchase',id,'采购单详情');}else showDetail(s.orderId,'costs');},
    'payout-detail':id=>{const p=f.payouts.find(p=>p.id===id);if(!p||(state.role==='sales'&&(p.role!=='sales'||!state.currentSalesId||p.personId!==state.currentSalesId)))return;section(p.role==='sales'?'payroll':'agent-payouts');showDetailPage('payout',id,'发放单详情');},recipient:openRecipient,
    'save-recipient':()=>submit(d=>{const p=f.payouts.find(p=>p.id===state.modal.id),st=p&&F.payoutState(f,p);if(!p||st.locked)throw Error(st?.lockReason||'发放单已锁定，不能修改收款资料。');if(!d.holder.trim()||!d.bank.trim()||!d.number.trim())throw Error('请填写完整收款资料。');const r=request(p.id);p.recipient={holder:d.holder.trim(),bank:d.bank.trim(),number:d.number.trim()};p.history??=[];p.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'recipient',recipient:structuredClone(p.recipient),action:'核对并保存收款资料',reason:`${p.recipient.holder} · ${p.recipient.bank} · ${p.recipient.number}`});if(r&&r.status==='待付款'){r.status='待复核';r.reason='发放资料发生变化，需要重新核对。';r.recipient=structuredClone(p.recipient);}finish('发放资料已保存；已复核来源在变更后须重新复核。');}),
    'supplier-new':()=>openSupplier(),'supplier-edit':openSupplier,
    'supplier-toggle':id=>{const v=f.suppliers.find(x=>x.id===id);if(!v||!supplierCan('toggle'))return toast('当前演示授权无供应商启停权限。');show('supplier-toggle',v.enabled?'停用供应商？':'启用供应商？',notice(v.enabled?'停用仅影响后续新采购选择，不影响已有采购、报销、付款、验收及核票；历史快照保留。':'启用后可供后续新采购选择，历史资料不变。')+metadata([['供应商',v.name],['当前状态',v.enabled?'启用':'停用']]),button(v.enabled?'确认停用':'确认启用','save-supplier-toggle','','od-primary'),{id});},
    'save-supplier-toggle':()=>{const v=f.suppliers.find(x=>x.id===state.modal?.id);if(!v||!supplierCan('toggle'))return toast('当前演示授权无供应商启停权限。');v.enabled=!v.enabled;v.history??=[];v.history.push(supplierAuditEntry(v.enabled?'启用供应商':'停用供应商'));finish(v.enabled?'供应商已启用；历史采购及付款资料不变。':'供应商已停用；仅影响后续新采购选择，已有业务继续。');},
    'save-supplier':()=>submit(()=>{
      const isNew=!state.modal?.id,v=isNew?null:f.suppliers.find(x=>x.id===state.modal.id);
      if(isNew&&!supplierCan('create'))throw Error('当前演示授权无供应商新增权限。');
      if(!isNew&&(!v||!supplierCan('edit')))throw Error('当前演示授权无供应商修改权限。');
      const d=values();
      if(!String(d.name||'').trim()||!String(d.holder||'').trim()||!String(d.bank||'').trim()||!String(d.number||'').trim())throw Error('请填写供应商名称、收款户名、银行及收款账号。');
      if(isNew){
        const created={id:nextId('V'),...normalizedSupplier(d),enabled:true,history:[supplierAuditEntry('创建供应商',{after:normalizedSupplier(d)})]};
        f.suppliers.push(created);finish('供应商已创建；账号按文本保留前导零。');return;
      }
      const normalized=normalizedSupplier(d);
      const changed=F.supplierRecipientChanged(v,normalized);
      const affected=changed?F.pendingSupplierPayments(store,v.id):[];
      if(affected.length){openSupplierSync(v,normalized,affected);return;}
      const result=finishSupplierChange(v,normalized,false,[]);
      finish(result?'供应商资料已保存；收款资料已写入档案，未付款单保留原收款资料。':'供应商资料已保存，未发生收款资料变更。');
    },true),
    'supplier-sync-cancel':()=>{const pending=state.modal?.supplierSync;closeSupplierSync();if(pending)openSupplier(pending.id,pending.draft);},
    'supplier-sync-archive':()=>{
      const pending=state.modal?.supplierSync;if(!pending)return;
      const v=f.suppliers.find(x=>x.id===pending.id);if(!v||!supplierCan('edit'))return toast('当前演示授权无供应商修改权限。');
      try{finishSupplierChange(v,pending.draft,false,pending.affectedIds);closeSupplierSync();finish('已仅修改供应商档案；未付款单保留原收款资料，已付、部分已付、结果待核对及已作废单据未覆盖。');}catch(e){toast(e.message);}
    },
    'supplier-sync-payments':()=>{
      const pending=state.modal?.supplierSync;if(!pending)return;
      const v=f.suppliers.find(x=>x.id===pending.id);if(!v||!supplierCan('edit'))return toast('当前演示授权无供应商修改权限。');
      try{
        const expected=pending.affectedIds,current=F.pendingSupplierPayments(store,v.id).map(x=>x.id),nowPaid=expected.filter(id=>!current.includes(id));
        const result=finishSupplierChange(v,pending.draft,true,expected);
        closeSupplierSync();
        finish(`已保存供应商资料并同步 ${result.updated.length} 张未付款单${result.skipped.length?`；${result.skipped.length} 张单据因付款状态已变化未覆盖`:''}${nowPaid.length?'（确认时重新核对付款状态）':''}。`);
      }catch(e){toast(e.message);}
    },
    
    'ledger-detail':id=>{
      if(!access().financePages&&!access().ledgerQuery)return;
      const rs=F.ledgerRefundState(f,id);if(!rs)return;
      const l=rs.entry,canWrite=access().finance,showBalance=access().balanceQuery;
      const rawAmt=BigInt(l.amount||'0'),isIncome=rawAmt>0n,isExpense=rawAmt<0n;
      const heroTone=isIncome?'is-in':isExpense?'is-out':'is-zero';
      const dirBadge=isIncome?'<span class="od-badge od-success">实际收入</span>':isExpense?'<span class="od-badge od-rejected">实际支出</span>':'<span class="od-badge">零金额</span>';
      const statusBadge=rs.isSuperseded?'<span class="od-badge od-warning">已更正账户</span>'
        :rs.isReplacement?'<span class="od-badge od-success">更正有效记录</span>'
        :rs.isReversal?'<span class="od-badge od-warning">记账反向更正</span>'
        :rs.isRefund?'<span class="od-badge od-warning">真实退款</span>'
        :'';
      const relItems=[
        ...(rs.isSuperseded&&rs.effective?[['当前有效记录',rs.effective.id,`账户 ${rs.effective.accountSnapshot?.title||'—'}`]]:[]),
        ...(rs.isReplacement&&rs.origin?[['原更正流水',rs.origin.id,`原账户 ${rs.origin.accountSnapshot?.title||'—'}`]]:[]),
        ...(rs.isReversal&&rs.origin?[['更正来源流水',rs.origin.id,rs.effective?`有效记录 ${rs.effective.id}`:'']]:[]),
        ...(rs.isRefund&&rs.origin?[['关联原有效流水',rs.origin.id,`账户 ${rs.origin.accountSnapshot?.title||'—'}`]]:[])
      ];
      const relBar=relItems.length
        ?`<div class="fn-lg-rel-bar">${relItems.map(([label,targetId,extra])=>`<div class="fn-lg-rel-item"><span>${label}</span>${link(targetId,'ledger-detail',targetId)}${extra?`<small>${safe(extra)}</small>`:''}</div>`).join('')}</div>`
        :'';
      const accountTitle=l.accountSnapshot?.title||'—';
      const chips=`<span class="fn-ex-src-item"><span>公司账户</span><strong>${safe(accountTitle)}</strong></span><span class="fn-ex-src-item"><span>来源</span><strong class="fn-cm-code">${safe(l.source||'—')}</strong></span>`;
      const balanceBox=showBalance
        ?`<div class="fn-lg-balance-box"><span>入账后账户余额</span><strong>${money(l.balance)}</strong></div>`
        :'';
      const heroCard=`<section class="fn-po-card fn-lg-hero ${heroTone}" aria-label="流水金额与账户摘要"><header class="fn-ex-card-head"><div class="fn-ex-doc-meta"><span class="od-badge">${safe(l.type)}</span>${dirBadge}${statusBadge}</div><div class="fn-ex-src-chips">${chips}</div></header><div class="fn-lg-hero-body"><div class="fn-lg-hero-amount"><span>本笔流水金额（CNY）</span><strong class="fn-lg-amount-val ${heroTone}">${money(l.amount)}</strong></div>${balanceBox}</div>${relBar}</section>`;
      const actorText=`${l.actor||'—'}${l.role?`（${l.role}）`:''} / ${l.confirmer||'—'}${l.role?`（${l.role}）`:''}`;
      const kvItems=[
        ['实际发生时间',date(l.time),'fn-pd-mono'],
        ['系统入账时间',l.booked||'—','fn-pd-mono'],
        ['往来对象',l.party||'—',''],
        ['登记 / 确认',actorText,'']
      ];
      const proofIcon='<svg class="fn-po-icon fn-po-icon-sm" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 1.75h5.5L13 5.25v9H4z"/><path d="M9.5 1.75v3.5H13"/><path d="M6.25 8.5h4.5M6.25 11h3"/></svg>';
      const infoCard=`<section class="fn-po-card" aria-label="账务与凭证明细"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>账务与凭证明细</h3></div></div></header><div class="fn-po-card-body fn-lg-detail-body"><dl class="fn-lg-kv-grid">${kvItems.map(([k,v,cls])=>`<div><dt>${k}</dt><dd class="${cls}">${safe(v)}</dd></div>`).join('')}</dl><div class="fn-lg-note-grid"><div class="fn-lg-note-box"><span class="fn-lg-note-label">${proofIcon}回单 / 凭证</span><p>${safe(l.proof||'—')}</p></div><div class="fn-lg-note-box"><span class="fn-lg-note-label">备注说明</span><p class="${l.note?'':'od-muted'}">${safe(l.note||'无备注')}</p></div></div></div></section>`;
      const refundBadge=rs.refunds.length
        ?`<span class="fn-po-count-badge">${rs.exhausted?'已全额退回':`已退 ${rs.refunds.length} 笔 · ${money(rs.refundedAmount)}`}</span>`
        :'<span class="fn-po-count-badge">尚无退回</span>';
      const refundPct=rs.originalAmount>0n&&rs.refundedAmount>0n
        ?Math.min(100,Number((rs.refundedAmount*100n)/rs.originalAmount))
        :0;
      const refundMeter=refundPct>0
        ?`<span class="fn-pd-meter is-prob" role="progressbar" aria-valuenow="${refundPct}" aria-valuemin="0" aria-valuemax="100" aria-label="真实退回占比 ${refundPct}%"><i style="width:${refundPct}%"></i></span>`
        :'';
      const refundRecordsHtml=rs.refunds.length
        ?`<div class="fn-cm-table-body fn-lg-refund-table">${table(['退回流水号','公司账户','实际发生时间',['退回金额'],'凭证','原因'],rs.refunds.map(x=>{const amt=BigInt(x.amount)<0n?-BigInt(x.amount):BigInt(x.amount);return row(cell(link(x.id,'ledger-detail',x.id)),cell(safe(x.accountSnapshot?.title||'—')),cell(safe(date(x.time))),num(amt),cell(safe(x.proof||'—')),cell(`<span class="od-wrap">${safe(x.note||'—')}</span>`));}).join(''),'关联真实退款记录')}</div>`
        :`<div class="fn-lg-refund-empty"><div class="fn-cm-empty"><strong>尚无真实退款 / 退回记录</strong><span>${rs.isReplacement||rs.isSuperseded?'当前有效收付尚无真实退款／退回记录；记账账户更正不计入真实退回。':canWrite?'如需登记真实资金退回，可通过底部「实际 CNY 退款 / 退回」办理。':'当前为只读权限，仅展示已发生的真实退回记录。'}</span></div></div>`;
      const refundCard=`<section class="fn-po-card" aria-label="真实退款与退回进度"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>真实退款 / 退回进度</h3><p>记账账户更正不计入真实退回，累计退回不超过原实际收付</p></div></div>${refundBadge}</header><div class="fn-po-card-body fn-ex-summary-body"><div class="fn-ex-amount-grid"><div class="fn-ex-metric"><span>原实际收付</span><strong>${money(rs.originalAmount)}</strong><small>${safe(rs.directionLabel)}${rs.effective?` · 有效流水 ${safe(rs.effective.id)}`:''}</small></div><div class="fn-ex-metric${rs.refundedAmount>0n?' is-warn':''}"><span>累计真实已退</span><strong>${money(rs.refundedAmount)}</strong><small>${rs.refunds.length?`共 ${rs.refunds.length} 笔真实退回（更正不计入）`:'尚无真实退回（更正不计入）'}</small></div><div class="fn-ex-metric${rs.canRefund&&rs.remainingAmount>0n?' is-rem':''}"><span>剩余可退金额</span><strong>${money(rs.remainingAmount)}</strong><small>${rs.exhausted?'已全额退回，不可再退':rs.canRefund?'当前可退上限':'本条记录不可直接办理退款'}</small></div></div>${refundMeter}</div>${refundRecordsHtml}</section>`;
      const tip=!canWrite
        ?(!showBalance?'当前仅获资金流水只读查询权限（未获公司账户余额查询权限），已隐藏公司账户入账后余额，且不可执行记账更正或退款登记。':'当前为只读查询权限，仅可查看资金流水与真实退款进度，不可执行记账更正或退款登记。')
        :rs.blockReason||(rs.isReplacement?`记账更正后的当前有效记录（无新增银行收付），记账更正不计入真实退回；剩余可退 ${money(rs.remainingAmount)}。`:'原流水保持留存；真实退款与误录更正分别处理。');
      const tipTone=!canWrite?'is-info':rs.blockReason?'is-warn':'is-info';
      const tipLabel=!canWrite?'只读权限':rs.blockReason?'操作限制':'账务留存';
      const tipBanner=`<div class="fn-pd-banner ${tipTone}"><span>${tipLabel}</span><p>${safe(tip)}</p></div>`;
      const footerActions=(canWrite
        ?(rs.canCorrect?button('更正记账账户','correct',id):'')
          +(!rs.isRefund&&!rs.isReversal&&!rs.isSuperseded?button('实际 CNY 退款 / 退回','refund',id,rs.canRefund?'od-primary':'',!rs.canRefund,rs.canRefund?'':rs.blockReason):'')
        :'')+(rs.isSuperseded&&rs.effective?button('查看当前有效记录','ledger-detail',rs.effective.id,'od-primary'):'');
      show('ledger','流水详情 · '+l.id,`<div class="fn-ex-layout">${heroCard}${infoCard}${refundCard}${tipBanner}</div>`,footerActions,{id});
      const headClose=dialog.querySelector('.od-dialog-head [data-od="modal-close"]');
      if(headClose){headClose.className='od-btn fn-po-close-btn';headClose.setAttribute('aria-label','关闭');headClose.textContent='×';}
      const footClose=dialog.querySelector('.od-dialog-footer [data-od="modal-close"]');
      if(footClose)footClose.textContent='关闭';
    },
    correct:id=>{
      if(!access().finance)return;
      const rs=F.ledgerRefundState(f,id);if(!rs||!rs.canCorrect)return toast(rs?.refunds?.length?'原流水已有真实退款，请先人工核对退款链，不可直接更正账户。':'此流水已更正或不支持记账账户更正。');
      const l=rs.entry;
      show('correct','更正记账账户',notice('适用于银行实际收付未变、系统选错公司账户。原流水保留，同时记录原账户反向更正与正确账户记录，不重复核销来源。')+form(select('正确公司账户 *','account',[['','请选择'],...f.accounts.filter(a=>a.enabled&&a.opened&&a.id!==l.account&&(a.use==='both'||a.use===(BigInt(l.amount)>0n?'in':'out'))).map(a=>[a.id,a.title])],'')+field('更正记账时间 *','time',time().replace(' ','T'),'type="datetime-local"')+field('更正原因 *','reason','')+proof()),button('确认账户更正','save-correct','','od-primary'),{id,transaction:nextId('CORR')});
    },
    'save-correct':()=>submit(d=>{const orig=f.ledger.find(x=>x.id===state.modal.id);const corrected=F.correctAccount(f,state.modal.id,d.account,d.reason,state.modal.proof,d.time,time(),state.modal.transaction,actorName(),roleName());const batch=orig&&f.payouts.find(p=>p.id===orig.source);if(batch){const targetAcc=f.accounts.find(a=>a.id===d.account);batch.history??=[];batch.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'correct-account',internalAccounting:true,action:'记账账户更正（无新增收付）',reason:`原流水 ${orig.id} 记账账户更正至 ${targetAcc?.title||d.account}（${corrected.id}）；实际发放仍为 1 笔，未重复扣款或分配：${d.reason.trim()}`});}finish('记账账户已更正，原流水与两条更正记录共同保留；无新增银行收付。');}),
    refund:id=>{
      if(!access().finance)return;
      const rs=F.ledgerRefundState(f,id);
      if(!rs||!rs.canRefund)return toast(rs?.blockReason||'当前流水不可办理真实退款。');
      const l=rs.entry;
      const refundSummary=`<div class="fn-commission-metrics">${stat('原实际收付',money(rs.originalAmount),rs.directionLabel+(rs.isReplacement?` · 有效记录 ${l.id}（原流水 ${rs.origin?.id||''}）`:` · 流水 ${l.id}`))}${stat('累计真实已退',money(rs.refundedAmount),rs.refunds.length?`已登记 ${rs.refunds.length} 笔真实退回`:'尚未发生真实退回（更正不计入）')}${stat('剩余可退金额',money(rs.remainingAmount),'本次可退上限（超额将拦截）')}</div>`;
      const prevList=rs.refunds.length
        ?`<div class="fn-payroll-confirm-section"><h3>已关联真实退回记录（${rs.refunds.length} 笔）</h3>${table(['退回流水号','实际发生时间',['退回金额'],'凭证','原因'],rs.refunds.map(x=>{const amt=BigInt(x.amount)<0n?-BigInt(x.amount):BigInt(x.amount);return row(cell(safe(x.id)),cell(safe(date(x.time))),num(amt),cell(safe(x.proof||'—')),cell(`<span class="od-wrap">${safe(x.note||'—')}</span>`));}).join(''),'已关联真实退回记录')}</div>`
        :'';
      show('refund','实际 CNY 退款 / 退回',notice('真实发生的 CNY 资金反向变动。客户 TWD 退款不在这里登记；记账账户更正不计入真实退回。累计真实退回不得超过原实际收付可退金额。')+refundSummary+prevList+form(field('实际退回金额（CNY） *','amount','','inputmode="decimal"',`本次可退上限 ${money(rs.remainingAmount)}（正数，最多两位小数）`)+field('实际退回时间 *','time',time().replace(' ','T'),'type="datetime-local"')+field('退款原因 *','note','')+proof()),button('确认真实退款','save-refund','','od-primary'),{id,transaction:nextId('REFUND')});
    },
    'save-refund':()=>submit(d=>{
      const l=f.ledger.find(x=>x.id===state.modal.id);
      const r=F.refundLedger(f,state.modal.id,{amount:d.amount,time:d.time,note:d.note,proof:state.modal.proof},time(),state.modal.transaction,actorName(),roleName());
      const n=BigInt(r.amount)<0n?-BigInt(r.amount):BigInt(r.amount);
      const batch=l&&f.payouts.find(p=>p.id===l.source);
      if(batch){
        batch.history??=[];
        batch.history.push({time:time(),actor:actorName(),role:roleName(),eventType:'refund',amount:(-n).toString(),proof:state.modal.proof,ledgerId:r.id,refundOf:l.id,action:'登记真实 CNY 退回',reason:`退回流水 ${r.id}（关联 ${l.id}）· 退回金额 ${money(-n)} · 回执：${state.modal.proof} · 原因：${d.note.trim()}`});
      }
      window.PurchasePaymentModel.sync(store);
      const afterRs=F.ledgerRefundState(f,state.modal.id);
      finish(`真实 CNY 退款已留痕（本次退回 ${money(n)}，剩余可退 ${money(afterRs?.remainingAmount||0n)}）；原流水及完结快照保留。`);
    }),

  };
  const commissions=window.createCommissionWorkspace({...ctx,F,f,money6,button,link,tag,num,row,cell,metadata,titleBar,filter,matches,list,show,values,form,proof,submit,finish,completion,showDetailPage,accountOptions,ledgerTable,getDetail:()=>detail,openPersonnel:(id,role)=>proc.openPersonnel(id,role),openProblemOrder:id=>problemOrders.openDetail(id)});
  Object.assign(actions,commissions.actions);
  const proc=window.createPurchasePayments({...ctx,ledgerTable,personnelContent,personnelItems,personnelAction,fnLink:link,openProblemOrder:id=>problemOrders.openDetail(id)});
  const problemOrders=window.createProblemOrderWorkspace({...ctx,F,f,titleBar,show,values,form,submit,finish,openPaymentDetail:id=>proc.openPaymentDetail(id),openExecutePayment:id=>proc.openExecute(id),openResolvePayment:id=>proc.openResolve(id),openOrderPicker:cfg=>proc.openOrderPicker(cfg),orderTriggerContent:(o,locked,placeholder)=>proc.orderTriggerContent(o,locked,placeholder)});
  root.addEventListener('click',event=>{const b=event.target.closest('[data-fn]');if(!b||b.disabled||state.busy||!canAct(b.dataset.fn))return;actions[b.dataset.fn]?.(b.dataset.id);});
  root.addEventListener('input',event=>{if(!event.target.closest('[data-finance-form]'))return;state.modalDirty=true;const mcRow=event.target.closest('[data-rev-cost]');if(mcRow&&state.modal?.manualCosts){const idx=Number(mcRow.dataset.revCost),item=state.modal.manualCosts[idx],name=event.target.name||'';if(item){if(name.startsWith('mc-amount-'))item.amount=event.target.value;else if(name.startsWith('mc-time-'))item.time=event.target.value;else if(name.startsWith('mc-note-'))item.note=event.target.value;}}preview();allocationPreview();const box=dialog.querySelector('#fn-reconcile-preview');if(box){try{const d=values(),book=F.balance(f,state.modal.id,d.time);box.textContent=`同期账面 ${money(book)}；差额 ${money(F.amount(d.bank)-book)}`;}catch{box.textContent='填写有效银行余额后显示差额。';}}});
  root.addEventListener('change',event=>{if(event.target.closest('[data-finance-form]')){state.modalDirty=true;const mcRow=event.target.closest('[data-rev-cost]');if(mcRow&&state.modal?.manualCosts){const idx=Number(mcRow.dataset.revCost),item=state.modal.manualCosts[idx],name=event.target.name||'';if(item&&name.startsWith('mc-name-'))item.name=event.target.value;}preview();}});
  return {pages,titles,orderPurchasesPanel:o=>proc.orderPanel(o),orderProblemPanel:o=>problemOrders.orderPanel(o),openManualBook,render(){if(state.scene==='empty'&&!['problem-orders','payments','sales-commissions','agent-commissions','payroll','agent-payouts'].includes(state.page))return titleBar(titles[state.page],descriptions[state.page])+`<div class="od-work">${panel(titles[state.page],empty('暂无记录','切回正常数据体验完整财务闭环。'))}</div>`;return ({'problem-orders':()=>problemOrders.page(),'company-accounts':accountPage,reimbursements:reimbursementsPage,payments:paymentsPage,ledger:ledgerPage,'sales-commissions':commissionPage,'agent-commissions':commissionPage,payroll:payoutsPage,'agent-payouts':payoutsPage,purchases:purchasePage,suppliers:suppliersPage})[state.page]();},reset(){detail=null;proc.reset();problemOrders.reset();},openCompletion,completionPanel(o){if(o.closed?.bookingStatus||o.closed?.financeComplete)return completionRecord(o);if(o.closed)return panel('订单完结记录',notice('本单已完结，不能重复完结入账。'))+problemOrders.orderPanel(o);return panel('完结前核对',notice(o.commissionSnapshot?`本单比例快照：销售 ${safe(o.commissionSnapshot.sales)}%；代理销售分配 ${o.commissionSnapshot.agent?safe(o.commissionSnapshot.agentSales)+'%':'不适用'}；代理公司分配 ${o.commissionSnapshot.agent?safe(o.commissionSnapshot.agentCompany)+'%':'不适用'}。${safe(o.commissionSnapshot.basis)}；团队修改不会重算本单。`:'本单建单比例快照异常，请联系管理员核查订单数据。')+(f.drafts[o.id]?notice('有已保存的完结草稿，点击完结订单继续填写。'):''))+problemOrders.orderPanel(o);}};
};
