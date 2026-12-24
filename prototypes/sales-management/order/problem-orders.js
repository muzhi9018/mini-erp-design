window.createProblemOrderWorkspace = function(ctx) {
  'use strict';
  const { root, view, dialog, store, state, M, F, f, safe, money, rawMoney, time, btn, field, select, notice, empty, panel, table, metadata, stat, titleBar, show, values, form, submit, finish, section, leave, access, showDetail, closeDialog, modalError, toast, render } = ctx;
  const PO = window.ProblemOrderModel;
  const P = window.PurchasePaymentModel;
  const canEdit = () => access().create || access().finance;
  const canConfirm = () => access().finance;
  const canCash = () => access().finance;
  const actorName = () => { if(state.role==='sales')return `${state.currentSalesName||'销售'} · ${state.salesLogin}（销售）`; return state.role==='admin'?'管理员 · admin（管理员）':state.role==='finance'?'陈会计 · finance.chen（财务）':state.role==='finance-read'?'财务只读 · finance.read（财务只读）':'经办人'; };
  const cnyLossText = value => value === '' || value == null ? '未填写' : money(value);
  const visibleOrders = () => store.orders.filter(o => M.isOrderVisible(o, state.role, { salesId: state.currentSalesId, agentId: access().agentId }));
  const visibleProblems = () => state.scene === 'empty' ? [] : PO.list(store).filter(po => {
    const o = store.orders.find(x => x.id === po.orderId);
    if (o) return M.isOrderVisible(o, state.role, { salesId: state.currentSalesId, agentId: access().agentId });
    return state.role === 'sales' ? Boolean(state.currentSalesId) && po.salesId === state.currentSalesId : !access().agent;
  });
  const num = value => `<td class="od-number">${money(value)}</td>`;
  const cell = value => `<td>${value}</td>`;
  const tag = text => `<span class="od-badge ${['已关闭', '已确认', '已付清', '已支付', '无需赔付', '不扣'].includes(text) ? 'od-success' : /待|部分|处理中|变更/.test(text) ? 'od-warning' : /作废|驳回/.test(text) ? 'od-rejected' : ''}">${safe(text)}</span>`;
  const button = (label, act, id = '', cls = '', disabled = false, title = '') => `<button type="button" class="od-btn ${cls}" data-po="${act}" data-id="${safe(id)}" ${disabled ? 'disabled' : ''}${title ? ` title="${safe(title)}"` : ''}>${safe(label)}</button>`;
  const link = (label, act, id = '', disabled = false) => button(label, act, id, 'od-link', disabled);
  const saleLossText = po => po.saleLossAmount === '' || po.saleLossAmount == null ? `${safe(po.saleCurrency)} · 未记录` : money(po.saleLossAmount, po.saleCurrency);
  const sourceTypeLabel = t => t === 'existing' ? '已在原成本／其他来源体现' : t === 'mixed' ? '部分新增＋部分已体现' : '本次新增计损';
  const moneyInput = (label, name, value = '', prefix = '¥', attrs = '', hint = '') => `<div class="od-field"><span>${safe(label)}</span><div class="od-price-entry fn-po-money-entry"><span class="od-price-prefix" aria-hidden="true">${safe(prefix)}</span><input aria-label="${safe(label)}" name="${safe(name)}" value="${safe(value)}" ${attrs}></div>${hint ? `<small>${safe(hint)}</small>` : ''}</div>`;

  let detailId = null;

  function openDetail(id) {
    if (state.page !== 'problem-orders') section('problem-orders');
    detailId = id;
    render();
    const h = view.querySelector('h1');
    h?.setAttribute('tabindex', '-1');
    h?.focus({ preventScroll: true });
    const main = document.getElementById('main-content');
    if (main) main.scrollTop = 0;
  }

  function listPage() {
    if (detailId) return detailPage();
    const v = state.filters['problem-orders'];
    const all = visibleProblems();
    const filtered = all.filter(po => {
      const pay = PO.paymentTotals(store, po);
      const q = (v.query || '').trim().toLowerCase();
      const ord = (v.orderNumber || '').trim().toLowerCase();
      const party = (v.party || '').trim().toLowerCase();
      const matchQ = !q || `${po.id} ${po.title} ${po.type}`.toLowerCase().includes(q);
      const matchOrd = !ord || po.orderNumber.toLowerCase().includes(ord);
      const matchParty = !party || `${po.customer} ${po.salesperson}`.toLowerCase().includes(party);
      const matchProc = !v.processStatus || po.processStatus === v.processStatus;
      const matchPay = !v.payStatus || pay.status === v.payStatus;
      const matchStart = !v.start || po.discoveredDate >= v.start;
      const matchEnd = !v.end || po.discoveredDate <= v.end;
      return matchQ && matchOrd && matchParty && matchProc && matchPay && matchStart && matchEnd;
    });
    const active = all.filter(po => po.processStatus !== '已作废');
    const confirmedList = active.filter(po => po.confirmed);
    const totalConfirmedLoss = M.sum(confirmedList.map(po => po.confirmed.cnyLossAmount));
    const totalNewLoss = M.sum(confirmedList.map(po => po.confirmed.newCnyLossAmount));
    const totalComp = M.sum(confirmedList.map(po => po.confirmed.needCompensation ? po.confirmed.compensationTotal : '0'));
    const totalPaid = M.sum(active.map(po => PO.paymentTotals(store, po).paid));
    const totalRem = totalComp > totalPaid ? totalComp - totalPaid : 0n;
    const pendingDeductCount = confirmedList.filter(po => po.confirmed.deductCommission && po.confirmed.deductStatus === '待处理').length;

    const stats = `<div class="od-stats">${stat('全部问题单', all.length, `处理中 ${all.filter(x => x.processStatus === '处理中').length} · 草稿 ${all.filter(x => x.processStatus === '草稿').length}`)}${stat('确认人民币损失', money(totalConfirmedLoss), `有效新增计损 ${money(totalNewLoss)} · 不含原币折算`)}${stat('确认赔付总额（CNY）', money(totalComp), `有效已付 ${money(totalPaid)}`)}${stat('剩余待付赔付（CNY）', money(totalRem), pendingDeductCount ? `另含 ${pendingDeductCount} 笔待处理例外扣成` : '默认全部损失由公司承担')}</div>`;

    const filters = `<form class="erp-filters" data-filter>${field('问题单号 / 标题', 'query', v.query || '', 'type="search" placeholder="输入问题单号或标题"')}${field('原订单号', 'orderNumber', v.orderNumber || '', 'type="search" placeholder="输入关联订单号"')}${field('客户 / 销售员', 'party', v.party || '', 'type="search" placeholder="输入客户或销售员"')}${select('处理状态', 'processStatus', [['', '全部状态'], ...['草稿', '处理中', '已关闭', '已作废'].map(s => [s, s])], v.processStatus || '')}${select('赔付状态', 'payStatus', [['', '全部赔付状态'], ...['无需赔付', '待支付', '部分已付', '已付清', '结果待核对'].map(s => [s, s])], v.payStatus || '')}${window.ERPDateRange.render('发现日期', v.start || '', v.end || '')}<div class="erp-filter-actions"><button type="submit" class="erp-filter-btn is-primary">查询</button><button type="button" class="erp-filter-btn" data-od="reset">重置</button></div></form>`;

    const total = filtered.length, pageCount = Math.max(1, Math.ceil(total / 6));
    v.page = Math.min(v.page || 1, pageCount);
    const rows = filtered.slice((v.page - 1) * 6, v.page * 6).map(po => {
      const pay = PO.paymentTotals(store, po);
      const eff = po.confirmed || po;
      const activePmts = PO.paymentsFor(f, po.id);
      const execPmt = activePmts.find(p => ['待执行', '部分已支付'].includes(P.paymentState(store, p)));
      const canSchedulePay = po.processStatus !== '已关闭' && po.processStatus !== '已作废' && po.financeStatus === '已确认' && po.confirmed?.needCompensation && pay.unscheduled > 0n && (canConfirm() || canCash());
      const canExecExisting = !canSchedulePay && po.processStatus !== '已关闭' && po.processStatus !== '已作废' && po.financeStatus === '已确认' && po.confirmed?.needCompensation && pay.remaining > 0n && execPmt && canCash();
      const canEditBtn = !['已关闭', '已作废'].includes(po.processStatus) && canEdit();
      return `<tr>
        ${cell(link(po.id, 'detail', po.id) + `<small>${safe(po.title)} · ${safe(po.type)}</small>`)}
        ${cell(link(po.orderNumber, 'order', po.orderId) + `<small>${safe(po.customer)}</small>`)}
        ${cell(safe(po.salesperson))}
        ${cell(safe(po.discoveredDate))}
        ${cell(tag(po.processStatus) + `<small>${safe(po.financeStatus)}</small>`)}
        ${cell(`<span>${safe(saleLossText(po))}</span><small>原币仅溯源</small>`)}
        ${cell(`<span class="od-number">${cnyLossText(eff.cnyLossAmount)}</span><small>${po.confirmed ? `新增计损 ${money(po.confirmed.newCnyLossAmount)}` : eff.cnyLossAmount === '' || eff.cnyLossAmount == null ? '待填写并确认' : '待财务确认'}</small>`)}
        ${cell(eff.needCompensation ? `<span class="od-number">${money(eff.compensationTotal)}</span><small>已付 ${money(pay.paid)} · 未付 ${money(pay.remaining)}</small>` : '<span class="od-muted">无需赔付</span>')}
        ${cell(tag(pay.status))}
        ${cell(eff.deductCommission ? `${tag(eff.deductStatus || '待处理')}<small>需扣 ${money(eff.deductAmount)}</small>` : '<span class="od-muted">否（公司承担）</span>')}
        ${cell(`<div class="fn-row-actions">${link('详情', 'detail', po.id)}${canEditBtn ? link('编辑', 'edit', po.id) : ''}${canSchedulePay ? link('赔付', 'pay', po.id) : canExecExisting ? link('执行赔付', 'exec-existing', execPmt.id) : ''}</div>`)}
      </tr>`;
    }).join('');

    const content = rows
      ? table(['问题单 / 标题', '关联订单 / 客户', '销售员', '发现日期', '处理 / 确认', '销售币种损失', '人民币损失（CNY）', '赔付总额 / 进度', '赔付状态', '例外扣提成', '操作'], rows, '问题订单列表') + `<footer class="od-pagination"><span>共 ${total} 条 · 每页 6 条（演示）</span><div class="od-actions">${btn('上一页', 'prev', '', '', v.page === 1)}<span>${v.page} / ${pageCount}</span>${btn('下一页', 'next', '', '', v.page >= pageCount)}</div></footer>`
      : empty(all.length ? '暂无符合条件的问题单' : '暂无问题订单', all.length ? '调整筛选条件或重置筛选后查看。' : '订单出现异常、客诉或赔付时，可从此处新建独立问题单；默认全部损失由公司承担。', all.length ? btn('重置筛选', 'reset') : button('新建问题单', 'new', '', 'od-primary', !canEdit()));

    return titleBar('问题订单', '独立记录订单问题、原因、双币种损失与人民币赔付；默认公司承担，不自动改写原提成或工资。', button('新建问题单', 'new', '', 'od-primary', !canEdit())) +
      `<div class="od-work">${stats}${notice('销售币种损失仅用于溯源，不做汇率折算，也不与人民币损失相加。人民币新增损失确认后计入一次经营结果；实际赔付才扣公司 CNY 账户，不重复扣利润。')}<section class="od-panel">${filters}${content}</section></div>`;
  }

  function detailPage() {
    const po = PO.find(store, detailId);
    const linkedOrder = po ? store.orders.find(x => x.id === po.orderId) : null;
    if (!po || (linkedOrder ? !M.isOrderVisible(linkedOrder, state.role, { salesId: state.currentSalesId, agentId: access().agentId }) : (state.role === 'sales' ? (!state.currentSalesId || po.salesId !== state.currentSalesId) : access().agent))) { detailId = null; return listPage(); }
    const o = linkedOrder;
    const pay = PO.paymentTotals(store, po);
    const adj = o ? PO.orderAdjustedResult(store, o) : { closed: false, originalFinal: null, newLoss: 0n, adjusted: null };
    const payments = PO.allPaymentsFor(f, po.id);
    const activePayments = PO.paymentsFor(f, po.id);
    const paidLogs = f.ledger.filter(l => payments.some(x => x.id === l.source));
    const eff = po.confirmed || po;
    const plannedCompany = PO.companyPlannedShare(po);
    const isFinal = ['已关闭', '已作废'].includes(po.processStatus);
    const execPct = pay.confirmed > 0n ? Math.min(100, Math.max(0, Number((pay.paid * 1000n) / pay.confirmed) / 10)) : 100;
    const executablePayment = activePayments.find(p => ['待执行', '部分已支付'].includes(P.paymentState(store, p)));
    const unknownPayment = activePayments.find(p => !!p.unknown);

    const headerActions = [
      button('返回列表', 'back'),
      o ? button('查看原订单', 'order', o.id) : '',
      !isFinal ? button('编辑', 'edit', po.id, '', !canEdit()) : '',
      !isFinal ? button(po.confirmed ? '重新确认方案' : '财务确认损失', 'confirm', po.id, po.financeStatus !== '已确认' ? 'od-primary' : '', !canConfirm()) : '',
      !isFinal && po.financeStatus === '已确认' && po.confirmed?.needCompensation && pay.remaining > 0n
        ? button(pay.unscheduled > 0n ? '赔付' : '继续执行赔付', pay.unscheduled > 0n ? 'pay' : 'exec-existing', pay.unscheduled > 0n ? po.id : (executablePayment?.id || ''), 'od-primary', pay.unscheduled > 0n ? !(canConfirm() || canCash()) : !canCash() || !executablePayment)
        : '',
      !isFinal && unknownPayment ? button('核对原结果', 'resolve-payment', unknownPayment.id, '', !canCash()) : '',
      !isFinal ? button('关闭问题单', 'close', po.id, '', !canConfirm()) : '',
      !isFinal ? button('作废', 'void', po.id, 'od-danger', !canConfirm() || pay.paid > 0n || pay.hasUnknown) : ''
    ].filter(Boolean).join('');

    const headerHtml = `<header class="erp-page-header">${window.ERPBreadcrumb([{ label: '销售管理' }, { label: '问题订单', control: link('问题订单', 'back') }, { label: po.id }])}<div class="erp-page-headline"><div><h1>${safe(po.id)}</h1><p class="erp-page-description">${safe(po.title)} · ${safe(po.orderNumber)} · ${safe(po.customer)}</p></div><div class="od-actions">${headerActions}</div></div></header>`;

    const banner = po.processStatus === '已作废'
      ? `<div class="fn-pd-banner is-err"><span>已作废</span><p>作废原因：${safe(po.voidReason || '—')}。原记录完整留痕，不计入经营结果。</p></div>`
      : po.processStatus === '已关闭'
        ? `<div class="fn-pd-banner is-ok"><span>已关闭</span><p>问题处理说明、财务确认及应赔付进度均已结清；原订单快照与实际支出流水完整保留。</p></div>`
        : po.financeStatus === '变更待确认'
          ? `<div class="fn-pd-banner is-warn"><span>变更待确认</span><p>金额或方案已修改（${safe(po.pendingChange?.reason || '等待复核')}），须由财务重新确认后生效；确认前暂停相关赔付执行。</p></div>`
          : pay.hasUnknown
            ? `<div class="fn-pd-banner is-warn"><span>结果待核对</span><p>存在待核对的原赔付交易，暂未登记出账；请先核对原交易结果，核实前禁止重付。</p></div>`
            : po.confirmed?.deductCommission
              ? `<div class="fn-pd-banner is-info"><span>含例外扣提成</span><p>本单已登记例外扣除销售提成 ${money(po.confirmed.deductAmount)}（状态：待处理）。未实现扣薪／回收执行衔接前，不可模拟已扣或直接关闭结案。</p></div>`
              : po.financeStatus === '未确认'
                ? `<div class="fn-pd-banner is-info"><span>待财务确认</span><p>当前为未确认草稿或处理中记录，尚未计入经营结果或开放赔付；请由财务确认人民币损失与赔付决定。</p></div>`
                : '';

    const statsHtml = `<div class="od-stats fn-pd-stats">
      <div class="od-stat"><span>人民币确认损失</span><strong>${po.confirmed ? money(po.confirmed.cnyLossAmount) : '待确认'}</strong><small>${po.confirmed ? `新增计损 ${money(po.confirmed.newCnyLossAmount)} · V${po.confirmedVersion}` : po.cnyLossAmount === '' || po.cnyLossAmount == null ? '尚未填写人民币损失' : `暂填 ${money(po.cnyLossAmount)}`}</small></div>
      <div class="od-stat"><span>确认赔付总额（CNY）</span><strong>${eff.needCompensation ? money(eff.compensationTotal) : '无需赔付'}</strong><small>${eff.needCompensation ? `已执行 ${execPct}% · 属于损失组成` : '不生成付款单或资金流水'}</small>${eff.needCompensation ? `<div class="fn-pd-meter" aria-hidden="true"><i style="width:${execPct}%"></i></div>` : ''}</div>
      <div class="od-stat"><span>有效已付净额</span><strong>${money(pay.paid)}</strong><small>${paidLogs.length ? `共 ${paidLogs.length} 笔真实 CNY 支出` : '尚未实际出账'}</small></div>
      <div class="od-stat ${pay.remaining === 0n ? 'is-settled' : 'is-due'}"><span>剩余待付赔付</span><strong>${money(pay.remaining)}</strong><small>${pay.unscheduled > 0n ? `尚余 ${money(pay.unscheduled)} 未建付款单` : pay.remaining > 0n ? '已生成待执行付款单' : '无待付余额'}</small></div>
    </div>`;

    const pendingBooking = Boolean(o?.closed && o.closed.bookingStatus === 'pending');
    const pendingProfitLabel = pendingBooking ? '待入账后确认' : '待完结后计算';
    const originPanel = panel('问题详情与原订单溯源', `<div class="od-panel-body fn-pd-info-body">
      <dl class="od-metadata fn-pd-meta-base">
        <div><dt>问题处理状态</dt><dd>${tag(po.processStatus)}</dd></div>
        <div><dt>财务确认状态</dt><dd>${tag(po.financeStatus)}</dd></div>
        <div><dt>赔付进度</dt><dd>${tag(pay.status)}</dd></div>
        <div><dt>例外扣成</dt><dd>${tag(eff.deductCommission ? (eff.deductStatus || '待处理') : '不扣')}</dd></div>
        <div><dt>关联原订单</dt><dd>${o ? link(po.orderNumber, 'order', o.id) : safe(po.orderNumber)}</dd></div>
        <div><dt>客户名称</dt><dd>${safe(po.customer)}</dd></div>
        <div><dt>归属销售员</dt><dd>${safe(po.salesperson)} · ${safe(po.salesId)}</dd></div>
        <div><dt>原订单销售币种</dt><dd>${safe(po.saleCurrency)}（仅溯源）</dd></div>
        <div><dt>问题类型</dt><dd>${safe(po.type)}</dd></div>
        <div><dt>发现日期</dt><dd>${safe(po.discoveredDate)}</dd></div>
        <div><dt>原完结公司利润</dt><dd>${adj.closed ? money(adj.originalFinal) : pendingProfitLabel}</dd></div>
        <div><dt>问题处理后经营结果</dt><dd><strong>${adj.closed ? money(adj.adjusted) : pendingProfitLabel}</strong></dd></div>
      </dl>
      <div class="fn-prb-notes">
        <div><span>问题描述</span><p>${safe(po.description)}</p></div>
        <div><span>产生原因</span><p>${safe(po.reason)}</p></div>
        <div><span>处理说明</span><p>${safe(po.handlingNote || '尚未补充处理说明')}</p></div>
        <div><span>附件资料</span><p>${po.attachments?.length ? safe(po.attachments.join('、')) : '暂无附件'}</p></div>
      </div>
    </div>`);

    const lossPanel = panel('双币种损失与计损口径', `<div class="od-panel-body fn-prb-loss-grid">
      <div class="fn-prb-loss-box">
        <div class="fn-prb-loss-head"><span>销售币种损失（仅溯源）</span><span class="fn-po-count-badge">${safe(po.saleCurrency)}</span></div>
        <strong>${safe(saleLossText(po))}</strong>
        <p>币种从原订单带入，独立录入不要求汇率，不做原币转人民币折算，也不与人民币损失相加或生成外币流水。</p>
      </div>
      <div class="fn-prb-loss-box is-cny">
        <div class="fn-prb-loss-head"><span>人民币损失与经营核算（CNY）</span><span class="fn-po-count-badge">${safe(sourceTypeLabel(eff.lossSourceType))}</span></div>
        <strong>${cnyLossText(eff.cnyLossAmount)}</strong>
        <dl class="od-metadata fn-pd-kv">
          <div><dt>本次新增计损额</dt><dd>${cnyLossText(eff.newCnyLossAmount)}</dd></div>
          <div><dt>计划公司承担</dt><dd>${plannedCompany == null ? '未填写' : money(plannedCompany)}</dd></div>
          <div><dt>损失组成说明</dt><dd>${safe(po.lossComposition || '—')}</dd></div>
          <div><dt>已体现来源引用</dt><dd>${safe(eff.existingSourceRef || '无（全部为本次新增）')}</dd></div>
        </dl>
        <p>确认有效新增人民币损失仅计入一次经营结果，不扣公司账户余额；实际赔付才扣减 CNY 余额，不再次扣减利润。</p>
      </div>
    </div>`);

    const canViewFunds = access().financePages;
    const paymentRowsHtml = payments.map(p => {
      const st = P.paymentState(store, p), pPaid = P.paymentPaid(f, p), pRem = BigInt(p.amount) - pPaid;
      const canExec = canCash() && ['待执行', '部分已支付'].includes(st);
      const idEl = canViewFunds ? link(p.id, 'open-payment', p.id) : `<strong>${safe(p.id)}</strong>`;
      const rowOps = canViewFunds
        ? `${link('详情', 'open-payment', p.id)}${canExec ? link('执行支付', 'exec-existing', p.id) : ''}${p.unknown ? link('核对原结果', 'resolve-payment', p.id, !canCash()) : ''}`
        : '<span class="od-muted">只读</span>';
      return `<tr>
        ${cell(idEl + `<small>${p.offlineRecorded ? '线下已付补记' : '问题订单赔付'}</small>`)}
        ${cell(`${safe(p.recipient.holder)}<small>${safe(p.recipient.bank)} · <span class="fn-cm-code">${safe(p.recipient.number)}</span></small>`)}
        ${num(p.amount)}${num(pPaid)}${num(pRem)}
        ${cell(tag(st))}
        ${cell(`<div class="fn-row-actions">${rowOps}</div>`)}
      </tr>`;
    }).join('');

    const payActionBtn = !isFinal && po.financeStatus === '已确认' && po.confirmed?.needCompensation && pay.unscheduled > 0n
      ? button('安排／登记赔付', 'pay', po.id, 'od-primary', !(canConfirm() || canCash()))
      : '';
    const paidLogsHtml = paidLogs.length
      ? canViewFunds
        ? `<div><h3 style="margin:4px 0 10px">已登记 CNY 赔付流水</h3>${table(['流水号', '公司付款账户', ['支出金额'], ['入账后余额'], '实际时间', '回单 / 备注'], paidLogs.map(l => `<tr>${cell(`<button type="button" class="od-btn od-link" data-fn="ledger-detail" data-id="${safe(l.id)}">${safe(l.id)}</button>`)}${cell(safe(l.accountSnapshot?.title || '—'))}${num(-BigInt(l.amount))}${num(l.balance)}${cell(safe(String(l.time).replace('T', ' ')))}${cell(safe(l.proof) + (l.note ? `<small>${safe(l.note)}</small>` : ''))}</tr>`).join(''), '问题单实际赔付流水')}</div>`
        : `<div><h3 style="margin:4px 0 10px">已登记 CNY 赔付记录与回单</h3>${table(['赔付类型', ['赔付金额（CNY）'], '实际时间', '回单凭证 / 备注'], paidLogs.map(l => {
          const amt = BigInt(l.amount), isOut = amt < 0n;
          return `<tr>${cell(safe(l.type || '问题订单赔付'))}${num(isOut ? -amt : amt)}${cell(safe(String(l.time).replace('T', ' ')))}${cell(safe(l.proof || '—') + (l.note ? `<small>${safe(l.note)}</small>` : ''))}</tr>`;
        }).join(''), '问题单实际赔付流水')}</div>`
      : '';
    const paymentPanel = panel('赔付付款与实付记录', `<div class="od-panel-body fn-pd-info-body">
      ${po.compensationNote ? notice('赔付说明：' + safe(po.compensationNote)) : ''}
      ${payments.length ? table(['付款单', '收款对象 / 银行 / 账号快照', ['锁定金额'], ['已付'], ['未付'], '状态', '操作'], paymentRowsHtml, '问题单关联赔付付款单') : empty(eff.needCompensation ? '尚未安排赔付付款单' : '本问题单无需赔付', eff.needCompensation ? '财务确认后，点击“赔付”手填收款户名、银行、账号与本次 CNY 金额；也可同步在付款管理“订单赔付”或“付款汇总”中执行。' : '仅记录损失，不生成待付款或资金支出。')}
      ${paidLogsHtml}
    </div>`, payActionBtn, '与付款管理“付款汇总”及“订单赔付”页签共用同一付款记录与剩余额度；账号按文本保留前导零，不建立供应商档案或采购报销。');

    const deductPanel = panel('例外扣除销售提成（责任记录）', `<div class="od-panel-body">
      ${eff.deductCommission
        ? `${metadata([['是否扣销售提成', '是（例外决定）'], ['关联销售员', `${po.deductPerson} · ${po.deductPersonId}`], ['需扣金额（CNY）', money(eff.deductAmount)], ['执行状态', eff.deductStatus || '待处理'], ['计划公司承担', plannedCompany == null ? '未填写' : money(plannedCompany)], ['原因及依据', eff.deductReason]])}${notice('该记录仅表示已确认的责任归属（待处理），不自动重算原订单销售提成、代理佣金或基本工资，不视为已收回资金。后续工资扣回或责任款到账衔接另行设计。')}`
        : notice('默认全部损失由公司承担（不扣销售提成），原订单销售提成、代理佣金及员工工资不受影响。')}
    </div>`);

    const historyPanel = panel('操作留痕', `<div class="od-panel-body">${po.history.map(h => `<p class="od-log">${safe(h.time)} · ${safe(h.actor || '经办人')} · ${safe(h.action)}</p>`).join('')}</div>`);

    return headerHtml + `<div class="od-work">${banner}${statsHtml}${originPanel}${lossPanel}${paymentPanel}${deductPanel}${historyPanel}</div>`;
  }

  function orderPanel(o) {
    const items = PO.orderProblems(store, o.number);
    const adj = PO.orderAdjustedResult(store, o);
    const closed = adj.closed, pendingBooking = Boolean(o.closed && o.closed.bookingStatus === 'pending');
    const pendingProfitLabel = pendingBooking ? '待入账后确认' : '待完结后计算';
    const stats = `<div class="fn-ex-amount-grid fn-cm-4col">
      <div class="fn-ex-metric"><span>原完结公司利润</span><strong>${closed ? money(adj.originalFinal) : pendingProfitLabel}</strong><small>${closed ? '原入账快照保留不变' : pendingBooking ? '已完结待入账，入账后锁定确认' : '原订单尚未完结，不伪造利润'}</small></div>
      <div class="fn-ex-metric"><span>关联问题单</span><strong>${items.length} 张</strong><small>有效已确认 ${items.filter(x => x.processStatus !== '已作废' && x.confirmed).length} 张</small></div>
      <div class="fn-ex-metric${adj.newLoss > 0n ? ' is-err' : ''}"><span>累计有效新增人民币损失</span><strong>${money(adj.newLoss)}</strong><small>仅计入一次，不含原币折算</small></div>
      <div class="fn-ex-metric is-rem"><span>问题处理后经营结果</span><strong>${closed ? money(adj.adjusted) : pendingProfitLabel}</strong><small>${closed ? '原入账利润 − 累计有效新增损失' : pendingBooking ? '入账确认后按最终利润扣减' : '入账后自动关联计算'}</small></div>
    </div>`;
    const rows = items.map(po => {
      const pay = PO.paymentTotals(store, po), eff = po.confirmed || po;
      return `<tr>
        ${cell(link(po.id, 'detail', po.id) + `<small>${safe(po.title)}</small>`)}
        ${cell(tag(po.processStatus) + `<small>${safe(po.financeStatus)}</small>`)}
        ${cell(safe(saleLossText(po)))}
        ${cell(`<span class="od-number">${cnyLossText(eff.cnyLossAmount)}</span><small>新增 ${po.confirmed ? money(po.confirmed.newCnyLossAmount) : '待确认'}</small>`)}
        ${cell(tag(pay.status) + (eff.needCompensation ? `<small>已付 ${money(pay.paid)} / ${money(eff.compensationTotal)}</small>` : ''))}
        ${cell(eff.deductCommission ? `${tag('待处理')}<small>需扣 ${money(eff.deductAmount)}</small>` : '<span class="od-muted">公司承担</span>')}
      </tr>`;
    }).join('');
    return panel('关联问题订单与处理后经营结果（只读）', `<div class="od-panel-body fn-pd-info-body">${stats}${items.length ? table(['问题单 / 标题', '处理 / 确认', '销售币种损失', '人民币损失', '赔付进度', '例外扣成'], rows, '原订单关联问题单') : empty('暂无关联问题单', '订单如发生客诉、损失或赔付，请在“销售管理 › 问题订单”中独立建单处理；本页仅只读汇总结果。')}</div>`, button('前往问题订单', 'go-list'), '默认公司承担，不因问题损失重算原销售提成、代理佣金或工资。');
  }

  function syncFormVisibility() {
    if (state.modal?.kind !== 'finance-problem-form') return;
    const fEl = dialog.querySelector('[data-problem-form]');
    if (!fEl) return;
    const orderSel = fEl.querySelector('[name="orderId"]');
    const ord = store.orders.find(x => x.id === (orderSel?.value || state.modal.orderId));
    const cur = ord?.currency || 'CNY';
    const salePrefix = fEl.querySelector('[data-prb-sale-prefix]');
    if (salePrefix) salePrefix.textContent = cur;
    const saleLabel = fEl.querySelector('[data-prb-sale-label]');
    if (saleLabel) saleLabel.textContent = `销售币种损失（${cur} · 选填，仅溯源）`;
    const orderInfo = fEl.querySelector('[data-prb-order-info]');
    if (orderInfo) {
      orderInfo.innerHTML = ord
        ? `客户：<strong>${safe(ord.customer)}</strong> · 销售员：<strong>${safe(ord.salesperson)}</strong> · 销售币种：<strong>${safe(ord.currency)}</strong> · ${ord.closed?.financeComplete ? `原完结公司利润 ${money(ord.closed.final)}` : '原订单尚未完结（处理后经营结果待完结后计算）'}`
        : '选择关联原订单后自动带入客户、销售员与销售币种（不复制原订单）。';
    }
    const srcType = fEl.querySelector('[name="lossSourceType"]')?.value || 'new';
    const mixedBox = fEl.querySelector('[data-prb-mixed]');
    const refBox = fEl.querySelector('[data-prb-existing-ref]');
    if (mixedBox) mixedBox.hidden = srcType !== 'mixed';
    if (refBox) refBox.hidden = srcType === 'new';

    const needComp = fEl.querySelector('[name="needCompensation"]')?.value === 'yes';
    const compBox = fEl.querySelector('[data-prb-comp-box]');
    if (compBox) compBox.hidden = !needComp;

    const deduct = fEl.querySelector('[name="deductCommission"]')?.value === 'yes';
    const deductBox = fEl.querySelector('[data-prb-deduct-box]');
    if (deductBox) deductBox.hidden = !deduct;
    const deductPerson = fEl.querySelector('[data-prb-deduct-person]');
    if (deductPerson && ord) {
      const lim = PO.orderSalesCommissionLimit(store, ord.number, state.modal.id || '');
      deductPerson.textContent = `${ord.salesperson}（${ord.salesId}）${ord.closed?.financeComplete ? ` · 本单销售提成剩余可扣额度 ${money(lim.available)}` : ' · 订单尚未完结'}`;
    }
    const attachText = fEl.querySelector('[data-prb-attachments]');
    if (attachText) attachText.textContent = state.modal.attachments?.length ? state.modal.attachments.join('、') : '尚未添加附件';
  }

  function syncOrderTrigger() {
    if (state.modal?.kind !== 'finance-problem-form') return;
    const fEl = dialog.querySelector('[data-problem-form]');
    if (!fEl) return;
    const orderId = state.modal.orderId || '';
    const ord = store.orders.find(x => x.id === orderId) || null;
    const hidden = fEl.querySelector('input[name="orderId"]');
    if (hidden) hidden.value = orderId;
    const triggerBtn = fEl.querySelector('[data-po="pick-order"]');
    if (triggerBtn) {
      triggerBtn.classList.toggle('is-selected', Boolean(ord));
      triggerBtn.setAttribute('aria-invalid', 'false');
      triggerBtn.title = ord ? `${ord.number} · ${ord.customer}` : '点击选择关联原订单';
      triggerBtn.innerHTML = ctx.orderTriggerContent(ord, triggerBtn.disabled, '点击选择关联原订单…');
    }
  }

  function openProblemOrderPicker() {
    if (state.modal?.kind !== 'finance-problem-form') return;
    const triggerBtn = dialog.querySelector('[data-po="pick-order"]');
    if (triggerBtn?.disabled) return;
    ctx.openOrderPicker({
      orders: visibleOrders,
      currentOrderId: state.modal.orderId || '',
      title: '选择关联原订单',
      subtitle: '一张问题单关联一张原订单，同一订单可建多张问题单；不复制或改写原订单（双击行可快速选用）。',
      statusOptions: [['', '全部状态'], ['收款中', '收款中'], ['待完结', '待完结'], ['已完结', '已完结'], ['已取消', '已取消']],
      metaUnit: '笔可选订单',
      emptyTitle: '未找到符合条件的订单',
      emptyHint: '请调整订单编号、客户名称或筛选条件后重试。',
      tableLabel: '可选关联原订单列表',
      statusColHeader: '状态 / 问题单',
      statusSubtext: o => {
        const count = PO.orderProblems(store, o.number).length;
        return count ? `已关联 ${count} 张问题单` : '暂无问题单';
      },
      triggerSelector: '[data-po="pick-order"]',
      onSelect: chosen => {
        if (chosen !== (state.modal.orderId || '')) {
          state.modal.orderId = chosen;
          state.modalDirty = true;
          syncOrderTrigger();
          syncFormVisibility();
          const errEl = dialog.querySelector('.od-dialog-error');
          if (errEl) errEl.hidden = true;
        }
        dialog.querySelector('[data-po="pick-order"]')?.focus();
      }
    });
  }

  function openForm(id = '') {
    if (!canEdit()) return;
    const po = id ? PO.find(store, id) : null;
    if (po && ['已关闭', '已作废'].includes(po.processStatus)) return;
    const lockedOrder = Boolean(po?.confirmed);
    const selectedOrder = po ? store.orders.find(x => x.id === po.orderId) : null;
    const saleCur = selectedOrder?.currency || 'CNY';
    const att = po ? [...(po.attachments || [])] : [];
    const orderControl = `<div class="od-field"><span>关联原订单 *</span><input type="hidden" name="orderId" value="${safe(po?.orderId || '')}"><button type="button" class="fn-po-order-trigger${selectedOrder ? ' is-selected' : ''}" data-po="pick-order" ${lockedOrder ? 'disabled' : ''} aria-haspopup="dialog" aria-label="选择关联原订单" title="${safe(selectedOrder ? `${selectedOrder.number} · ${selectedOrder.customer}` : '点击选择关联原订单')}">${ctx.orderTriggerContent(selectedOrder, lockedOrder, '点击选择关联原订单…')}</button>${lockedOrder ? '<small>问题单已财务确认，关联原订单已锁定。</small>' : ''}</div>`;
    const card1 = `<section class="fn-po-card"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">1</span><div><h3>关联订单与问题描述</h3><p>一张问题单关联一张原订单，同一订单可建多张问题单；不复制或改写原订单</p></div></div></header><div class="fn-po-card-body"><div class="od-grid">${orderControl}${select('问题类型 *', 'type', PO.TYPES.map(t => [t, t]), po?.type || '客诉折让')}<div class="od-wide fn-prb-order-banner" data-prb-order-info></div>${field('问题标题 *', 'title', po?.title || '', 'maxlength="128" placeholder="简明概括订单问题"')}${field('发现日期 *', 'discoveredDate', po?.discoveredDate || time().slice(0, 10), 'type="date"')}<label class="od-field od-wide"><span>问题描述 *</span><textarea name="description" rows="2" maxlength="1024" placeholder="描述具体异常事实">${safe(po?.description || '')}</textarea></label>${field('产生原因 *', 'reason', po?.reason || '', 'maxlength="512" placeholder="初始未明可填写“待核实”"')}${field('处理说明', 'handlingNote', po?.handlingNote || '', 'maxlength="1024" placeholder="当前跟进或协商处理结果"')}<div class="od-wide fn-proof"><span>问题附件（选填）</span><p data-prb-attachments>${safe(att.length ? att.join('、') : '尚未添加附件')}</p>${button('添加演示附件', 'add-attachment')}${att.length ? button('清空附件', 'clear-attachment', '', 'od-link od-danger') : ''}<small>仅用于交互演示；不要求上传汇兑或换汇证明。</small></div></div></div></section>`;

    const card2 = `<section class="fn-po-card"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">2</span><div><h3>双币种损失与计损来源</h3><p>销售币种仅溯源、人民币进入经营核算；两种金额独立填写，无汇率、不换算、不相加</p></div></div></header><div class="fn-po-card-body"><div class="od-grid"><div class="od-field"><span data-prb-sale-label>销售币种损失（${safe(saleCur)} · 选填，仅溯源）</span><div class="od-price-entry fn-po-money-entry"><span class="od-price-prefix" data-prb-sale-prefix aria-hidden="true">${safe(saleCur)}</span><input name="saleLossAmount" value="${safe(po?.saleLossAmount ? rawMoney(po.saleLossAmount) : '')}" inputmode="decimal" placeholder="资料不足可留空（显示未记录）"></div><small>不要求与人民币损失存在固定换算比例。</small></div>${moneyInput('人民币损失金额（CNY）', 'cnyLossAmount', po && po.cnyLossAmount !== '' && po.cnyLossAmount != null ? rawMoney(po.cnyLossAmount) : '', '¥', 'inputmode="decimal" placeholder="非负金额，0 须显式填写"', '草稿可留空；确认时必须明确填写非负金额（0 须显式输入），不自动将空值转为 0。')}${select('计损来源 *', 'lossSourceType', [['new', '本次新增计损（全额计入经营结果）'], ['existing', '已在原订单成本／其他来源体现（不重复计损）'], ['mixed', '部分新增＋部分已体现']], po?.lossSourceType || 'new')}<div data-prb-mixed hidden>${moneyInput('本次新增计损金额（CNY）', 'newCnyLossAmount', po && po.newCnyLossAmount !== '' && po.newCnyLossAmount != null ? rawMoney(po.newCnyLossAmount) : '', '¥', 'inputmode="decimal" placeholder="非负金额，0 须显式填写"', '不能超过本问题人民币损失总额。')}</div><div class="od-wide" data-prb-existing-ref hidden>${field('已计损来源说明 *', 'existingSourceRef', po?.existingSourceRef || '', 'maxlength="256" placeholder="说明已在哪笔原订单成本、采购单或其他问题单中体现"')}</div><div class="od-wide">${field('人民币损失组成／核对说明', 'lossComposition', po?.lossComposition || '', 'maxlength="512" placeholder="说明赔付、补发等包含项，避免重复计损"')}</div></div></div></section>`;

    const card3 = `<section class="fn-po-card"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">3</span><div><h3>赔付决定与例外扣成</h3><p>默认全部损失由公司承担，不改变原销售提成、代理佣金及员工工资</p></div></div></header><div class="fn-po-card-body"><div class="od-grid">${select('是否需要人民币赔付', 'needCompensation', [['no', '否（无需赔付）'], ['yes', '是（需要人民币赔付）']], po?.needCompensation ? 'yes' : 'no')}<div class="od-wide od-grid" data-prb-comp-box hidden>${moneyInput('人民币确认赔付总额（CNY） *', 'compensationTotal', po?.needCompensation ? rawMoney(po.compensationTotal) : '', '¥', 'inputmode="decimal" placeholder="不得超过人民币损失总额"', '赔付属于损失组成，不与损失重复相加。')}${field('赔付说明', 'compensationNote', po?.compensationNote || '', 'maxlength="512" placeholder="赔付对象、协商方式等说明"')}</div>${select('是否扣销售提成（例外入口）', 'deductCommission', [['no', '否（默认公司全额承担）'], ['yes', '是（例外登记待处理责任记录）']], po?.deductCommission ? 'yes' : 'no')}<div class="od-wide od-grid fn-prb-deduct-sub" data-prb-deduct-box hidden><div class="od-wide"><small class="od-muted">关联销售员：<strong data-prb-deduct-person></strong></small></div>${moneyInput('需扣销售提成金额（CNY） *', 'deductAmount', po?.deductCommission ? rawMoney(po.deductAmount) : '', '¥', 'inputmode="decimal" placeholder="明确填写 CNY 金额"', '仅登记待处理责任，不自动重算或扣减工资。')}${field('扣成原因及依据 *', 'deductReason', po?.deductReason || '', 'maxlength="512" placeholder="填写经确认的责任认定依据"')}</div>${po?.confirmed ? `<div class="od-wide">${field('金额／方案变更原因（修改已确认金额时必填）', 'changeReason', '', 'maxlength="512" placeholder="如修改损失、赔付总额或扣成决定，请说明变更原因"')}</div>` : ''}</div></div></section>`;

    const footer = po
      ? button('保存修改', 'save-form', 'submit', 'od-primary')
      : button('保存草稿', 'save-form', 'draft') + button('保存并提交处理', 'save-form', 'submit', 'od-primary');
    show('problem-form', po ? `编辑问题单 · ${po.id}` : '新建问题订单', `<form class="fn-po-form" data-problem-form novalidate>${card1}${card2}${card3}</form>`, footer, { id: po?.id || '', orderId: po?.orderId || '', attachments: att });
    syncFormVisibility();
    dialog.querySelector('[data-po="pick-order"]:not(:disabled), [data-problem-form] select, [data-problem-form] input:not([type="hidden"])')?.focus();
  }

  function openConfirm(id) {
    if (!canConfirm()) return;
    const po = PO.find(store, id);
    if (!po || ['已关闭', '已作废'].includes(po.processStatus)) return;
    const pay = PO.paymentTotals(store, po);
    const changeSummary = po.confirmed
      ? po.pendingChange
        ? notice(`待重新确认变更（原 V${po.confirmedVersion}）：人民币损失 ${money(po.pendingChange.before.cnyLossAmount)} → ${cnyLossText(po.cnyLossAmount)}，新增计损 ${money(po.pendingChange.before.newCnyLossAmount)} → ${cnyLossText(po.newCnyLossAmount)}，赔付总额 ${po.pendingChange.before.needCompensation ? money(po.pendingChange.before.compensationTotal) : '无需赔付'} → ${po.needCompensation ? money(po.compensationTotal) : '无需赔付'}；变更原因：${safe(po.pendingChange.reason)}。确认弹窗仅核对当前待确认版本，不可直接改写金额。`)
        : notice(`当前已是已确认版本 V${po.confirmedVersion}，金额只读展示；重复确认同一版本不重复计损。如需调整金额或赔付方案，请先通过「编辑问题单」填写变更原因后再重新确认。`)
      : '';
    const amountInputs = po.confirmed
      ? ''
      : `${moneyInput('确认人民币损失金额（CNY） *', 'cnyLossAmount', po.cnyLossAmount !== '' && po.cnyLossAmount != null ? rawMoney(po.cnyLossAmount) : '', '¥', 'inputmode="decimal" placeholder="必填，0 须显式输入"', '空值与 0 分开；确认时必须明确填写非负金额，0 须显式输入。')}${po.lossSourceType === 'mixed' ? moneyInput('本次新增计损金额（CNY） *', 'newCnyLossAmount', po.newCnyLossAmount !== '' && po.newCnyLossAmount != null ? rawMoney(po.newCnyLossAmount) : '', '¥', 'inputmode="decimal" placeholder="必填，0 须显式输入"', '不能超过确认人民币损失。') : ''}`;
    const body = `<form class="fn-po-form" data-problem-confirm novalidate>
      <section class="fn-po-card"><header class="fn-ex-card-head"><div class="fn-ex-doc-meta"><strong class="fn-ex-doc-id">${safe(po.id)}</strong><span>${safe(po.orderNumber)} · ${safe(po.customer || '未填写客户')}</span>${tag(po.financeStatus)}</div><span class="fn-po-count-badge">${po.confirmed ? `当前版本 V${po.confirmedVersion}` : '首次财务确认'}</span></header><div class="fn-po-card-body fn-ex-summary-body"><div class="fn-ex-amount-grid fn-cm-4col"><div class="fn-ex-metric"><span>销售币种损失（溯源）</span><strong>${safe(saleLossText(po))}</strong><small>不折算、不进财务账</small></div><div class="fn-ex-metric is-rem"><span>${po.pendingChange ? '待确认人民币损失' : '当前人民币损失'}</span><strong>${cnyLossText(po.cnyLossAmount)}</strong><small>${safe(sourceTypeLabel(po.lossSourceType))}</small></div><div class="fn-ex-metric"><span>本次新增计损</span><strong>${cnyLossText(po.newCnyLossAmount)}</strong><small>确认后只计一次经营结果</small></div><div class="fn-ex-metric"><span>拟确认赔付总额</span><strong>${po.needCompensation ? money(po.compensationTotal) : '无需赔付'}</strong><small>已付净额 ${money(pay.paid)}</small></div></div>${changeSummary}${po.deductCommission ? notice(`含例外扣除销售提成：${safe(po.deductPerson)} · ${money(po.deductAmount)}（${safe(po.deductReason)}）。确认后保持「待处理」，不自动扣薪或视为已收回。`) : notice('默认公司全额承担，不改变原销售提成、代理佣金或工资。财务确认不扣公司账户余额。')}<div class="od-grid">${amountInputs}<div class="od-wide">${field('财务确认说明（选填）', 'confirmNote', po.pendingChange?.reason || '', 'maxlength="512" placeholder="可补充核算依据或核对意见"')}</div></div></div></section>
    </form>`;
    show('problem-confirm', `${po.confirmed ? '重新确认' : '财务确认'} · ${po.id}`, body, button('确认生效', 'save-confirm', '', 'od-primary'), { id });
  }

  function syncPayModal() {
    if (state.modal?.kind !== 'finance-problem-pay') return;
    const fEl = dialog.querySelector('[data-problem-pay-form]');
    if (!fEl) return;
    const mode = fEl.querySelector('[name="execMode"]')?.value || 'schedule';
    const execSection = fEl.querySelector('[data-prb-exec-section]');
    if (execSection) execSection.hidden = mode === 'schedule';
    const submitBtn = dialog.querySelector('[data-po="save-pay"]');
    if (submitBtn) {
      submitBtn.textContent = mode === 'schedule' ? '生成待执行付款单' : mode === 'offline' ? '补记线下已赔付' : '确认并实际出账';
      submitBtn.disabled = mode !== 'schedule' && !canCash();
    }
    const acctHint = fEl.querySelector('[data-prb-acct-hint]');
    const acctId = fEl.querySelector('[name="account"]')?.value || '';
    const amtRaw = fEl.querySelector('[name="amount"]')?.value || '';
    if (acctHint) {
      if (!acctId) acctHint.textContent = '仅展示已启账且可用于付款的公司 CNY 账户';
      else {
        const bal = F.balance(f, acctId);
        const amt = M.decimal(amtRaw);
        if (amt != null && amt > 0n) {
          const after = bal - amt;
          acctHint.textContent = after < 0n ? `当前账面 ${money(bal)}，余额不足（差额 ${money(-after)}）` : `当前账面 ${money(bal)} → 扣款后预计 ${money(after)}`;
          acctHint.className = after < 0n ? 'fn-ex-hint is-err' : 'fn-ex-hint';
        } else {
          acctHint.textContent = `当前账面 ${money(bal)}`;
          acctHint.className = 'fn-ex-hint';
        }
      }
    }
  }

  function openPay(id) {
    const po = PO.find(store, id);
    if (!po || po.financeStatus !== '已确认' || !po.confirmed?.needCompensation) return;
    const pay = PO.paymentTotals(store, po);
    if (pay.unscheduled <= 0n) { toast('确认赔付总额已全部安排至付款单，请直接执行对应待付款单。'); return; }
    const accounts = [['', '请选择公司 CNY 付款账户'], ...f.accounts.filter(a => state.scene !== 'no-config' && a.enabled && a.opened && a.use !== 'in').map(a => [a.id, `${a.title} · 账面 ${money(F.balance(f, a.id))}`])];
    const summaryCard = `<section class="fn-po-card"><header class="fn-ex-card-head"><div class="fn-ex-doc-meta"><strong class="fn-ex-doc-id">${safe(po.id)}</strong><span>${safe(po.orderNumber)} · ${safe(po.customer)}</span>${tag(pay.status)}</div><span class="fn-po-count-badge">固定 CNY · 不建供应商档案</span></header><div class="fn-po-card-body fn-ex-summary-body"><div class="fn-ex-amount-grid fn-cm-4col"><div class="fn-ex-metric"><span>确认人民币损失</span><strong>${money(po.confirmed.cnyLossAmount)}</strong><small>已计入经营结果</small></div><div class="fn-ex-metric"><span>确认赔付总额</span><strong>${money(pay.confirmed)}</strong><small>属于损失组成</small></div><div class="fn-ex-metric"><span>有效已付净额</span><strong>${money(pay.paid)}</strong><small>实付不再次扣利润</small></div><div class="fn-ex-metric is-rem"><span>本次最多可安排</span><strong>${money(pay.unscheduled)}</strong><small>支持分笔支付</small></div></div></div></section>`;

    const modeOptions = canCash()
      ? [['execute', '连贯确认实际出账（生成同源付款单并立即登记实付）'], ['schedule', '仅生成待执行付款单（进入付款管理“订单赔付”及“付款汇总”由财务执行）'], ['offline', '补记线下已赔付（一步补记实付流水，不再留待付款）']]
      : [['schedule', '生成待执行付款单（进入付款管理“订单赔付”及“付款汇总”由财务执行）']];

    const payForm = `<form class="fn-po-form" data-problem-pay-form novalidate>${summaryCard}
      <section class="fn-po-card"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">1</span><div><h3>手填收款资料与本次赔付金额</h3><p>无需预先维护供应商档案；收款账号按文本原样保存，保留前导零，每笔实付留存快照</p></div></div></header><div class="fn-po-card-body"><div class="od-grid">${field('收款对象 / 户名 *', 'holder', po.customer, 'maxlength="128" placeholder="手填实际收款人或单位户名"')}${field('开户银行 *', 'bank', '', 'maxlength="128" placeholder="如 招商银行深圳分行"')}${field('收款账号 *', 'number', '', 'type="text" maxlength="128" placeholder="按文本保留前导零，如 00088123456"')}${moneyInput('本次人民币赔付金额（CNY） *', 'amount', rawMoney(pay.unscheduled), '¥', 'inputmode="decimal"', `最多可安排 ${money(pay.unscheduled)}，支持分笔支付。`)}</div></div></section>
      <section class="fn-po-card"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">2</span><div><h3>付款执行方式</h3><p>与付款管理“付款汇总”及“订单赔付”页签共用同一单据与剩余额度，不进入员工报销、采购货款、员工薪资或代理佣金分类</p></div></div></header><div class="fn-po-card-body"><div class="od-grid"><div class="od-wide">${select('处理方式', 'execMode', modeOptions, canCash() ? 'execute' : 'schedule')}</div><div class="od-wide od-grid" data-prb-exec-section>${select('公司 CNY 付款账户 *', 'account', accounts, '')}<small class="fn-ex-hint od-wide" data-prb-acct-hint aria-live="polite"></small>${field('实际付款时间 *', 'time', time().replace(' ', 'T'), 'type="datetime-local"')}${field('付款备注', 'note', '', 'maxlength="512" placeholder="流水摘要或对账说明（选填）"')}<div class="od-wide fn-proof"><span>实际付款回单 *</span><p data-prb-proof>尚未添加回单凭证</p>${button('添加演示回单', 'pay-proof')}<small>仅用于交互演示，不发起网银代付。</small></div></div></div></div></section>
    </form>`;
    show('problem-pay', `问题订单赔付 · ${po.id}`, payForm, button('确认并实际出账', 'save-pay', '', 'od-primary'), { id, proof: '', transaction: 'PRBPAY-' + Date.now() });
    syncPayModal();
  }

  function openClose(id) {
    if (!canConfirm()) return;
    const po = PO.find(store, id);
    if (!po) return;
    show('problem-close', `关闭问题单 · ${po.id}`, notice('关闭前须处理说明完整、财务已确认、应赔付已付清或无需赔付，且无待核对交易或待处理例外扣成。') + form(`<label class="od-field od-wide"><span>处理结案说明 *</span><textarea name="handlingNote" rows="3" maxlength="1024">${safe(po.handlingNote || '')}</textarea></label>`), button('确认关闭', 'save-close', '', 'od-primary'), { id });
  }

  function openVoid(id) {
    if (!canConfirm()) return;
    const po = PO.find(store, id);
    if (!po) return;
    show('problem-void', `作废问题单 · ${po.id}`, notice('仅无实付流水且无结果待核对时可作废；作废后保留原记录，不再计入经营结果，未执行赔付单同步作废。') + form(`<div class="od-wide">${field('作废原因 *', 'reason', '', 'maxlength="512" placeholder="请说明作废依据"')}</div>`), button('确认作废', 'save-void', '', 'od-danger'), { id });
  }

  const actions = {
    back: () => { detailId = null; render(); },
    'go-list': () => leave(() => { detailId = null; section('problem-orders'); }),
    detail: id => leave(() => openDetail(id)),
    order: id => leave(() => showDetail(id, 'closing')),
    new: () => openForm(''),
    edit: id => openForm(id),
    'pick-order': openProblemOrderPicker,
    confirm: openConfirm,
    pay: openPay,
    close: openClose,
    void: openVoid,
    'open-payment': id => ctx.openPaymentDetail(id),
    'exec-existing': id => ctx.openExecutePayment(id),
    'resolve-payment': id => ctx.openResolvePayment(id),
    'add-attachment': () => {
      if (state.outcome === 'proof-error') { state.outcome = 'success'; return modalError('附件加载失败，请重试；尚未添加有效附件。'); }
      state.modal.attachments ??= [];
      state.modal.attachments.push(`问题证据-${state.modal.attachments.length + 1}.jpg（演示）`);
      state.modalDirty = true;
      syncFormVisibility();
    },
    'clear-attachment': () => { state.modal.attachments = []; state.modalDirty = true; syncFormVisibility(); },
    'pay-proof': () => {
      if (state.outcome === 'proof-error') { state.outcome = 'success'; return modalError('回单加载失败，请重试；尚未添加有效回单。'); }
      state.modal.proof = '问题赔付银行回单（演示）';
      state.modalDirty = true;
      const el = dialog.querySelector('[data-prb-proof]');
      if (el) el.textContent = state.modal.proof;
    },
    'save-form': mode => {
      const fEl = dialog.querySelector('[data-problem-form]');
      const orderId = fEl?.querySelector('input[name="orderId"]')?.value || state.modal?.orderId || '';
      if (!orderId) {
        const triggerBtn = fEl?.querySelector('[data-po="pick-order"]');
        if (triggerBtn) triggerBtn.setAttribute('aria-invalid', 'true');
        modalError('请先选择关联的原订单。');
        triggerBtn?.focus();
        return;
      }
      submit(() => {
        const d = Object.fromEntries(new FormData(fEl));
        const wasEdit = Boolean(state.modal.id);
        const payload = { ...d, id: state.modal.id || '', orderId: d.orderId || state.modal.orderId, attachments: state.modal.attachments || [], submit: mode === 'submit' };
        const saved = PO.save(store, payload, time(), actorName());
        closeDialog(true);
        openDetail(saved.id);
        toast(wasEdit ? '问题单已更新。' : mode === 'submit' ? '问题单已创建并提交处理；尚未财务确认，未计入经营结果。' : '问题单草稿已保存。');
      }, true);
    },
    'save-confirm': () => submit(() => {
      const d = Object.fromEntries(new FormData(dialog.querySelector('[data-problem-confirm]')));
      PO.confirm(store, state.modal.id, d, time(), actorName());
      finish('财务已确认问题单损失与赔付方案；新增人民币损失计入一次经营结果，账户余额暂未扣减。');
    }),
    'save-pay': () => submit(() => {
      const d = Object.fromEntries(new FormData(dialog.querySelector('[data-problem-pay-form]')));
      const mode = d.execMode || 'schedule';
      if (mode === 'schedule') {
        const p = PO.createPayment(store, state.modal.id, d, time(), actorName());
        finish(`已生成待执行赔付付款单 ${p.id}，已同步进入付款管理“订单赔付”及“付款汇总”；尚未扣减公司账户余额。`);
        return;
      }
      if (!canCash()) throw Error('当前角色没有付款执行权限，请切换为财务或管理员角色。');
      const payload = { ...d, proof: state.modal.proof, offline: mode === 'offline' };
      if (state.outcome === 'unknown') {
        const trial = structuredClone(store);
        PO.payNow(trial, state.modal.id, payload, time(), state.modal.transaction, actorName());
        const p = PO.createPayment(store, state.modal.id, payload, time(), actorName());
        p.unknown = { amount: d.amount, account: d.account, time: d.time, proof: state.modal.proof, note: d.note || '', transaction: state.modal.transaction };
        state.outcome = 'success';
        finish('原赔付结果待核对，未登记出账；核实原交易前禁止重付。');
        return;
      }
      PO.payNow(store, state.modal.id, payload, time(), state.modal.transaction, actorName());
      finish(mode === 'offline' ? '线下已赔付流水已补记至同一来源，公司余额及问题单已付进度已同步更新，不再重复生成待付款。' : '实际人民币赔付已确认出账，公司账户、资金流水、付款管理及问题单已同步更新。');
    }, true),
    'save-close': () => submit(() => {
      const d = Object.fromEntries(new FormData(dialog.querySelector('form')));
      PO.close(store, state.modal.id, d.handlingNote, time(), actorName());
      finish('问题单已关闭；处理与资金记录完整保留。');
    }),
    'save-void': () => submit(() => {
      const d = Object.fromEntries(new FormData(dialog.querySelector('form')));
      PO.voidOrder(store, state.modal.id, d.reason, time(), actorName());
      finish('问题单已作废，原记录保留且不再计入经营结果。');
    })
  };

  root.addEventListener('click', event => {
    const b = event.target.closest('[data-po]');
    if (!b || b.disabled || state.busy) return;
    actions[b.dataset.po]?.(b.dataset.id);
  });
  root.addEventListener('input', event => {
    if (event.target.closest('[data-problem-form]')) { state.modalDirty = true; syncFormVisibility(); }
    if (event.target.closest('[data-problem-pay-form]')) { state.modalDirty = true; syncPayModal(); }
  });
  root.addEventListener('change', event => {
    if (event.target.closest('[data-problem-form]')) { state.modalDirty = true; syncFormVisibility(); }
    if (event.target.closest('[data-problem-pay-form]')) { state.modalDirty = true; syncPayModal(); }
  });

  return {
    page: listPage,
    orderPanel,
    openDetail,
    reset() { detailId = null; }
  };
};
