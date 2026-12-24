(function(host) {
  'use strict';
  const M = host.OrderModel || require('./model.js').OrderModel;
  const F = host.FinanceModel || require('../../finance-management/closure/model.js').FinanceModel;
  const P = host.PurchasePaymentModel || require('../../finance-management/closure/procurement-model.js').PurchasePaymentModel;
  const fail = message => { throw new Error(message); };
  const sum = M.sum;
  const TYPES = ['质量异常', '破损短少', '交期延误', '售后补发', '客诉折让', '其他'];

  function list(store) {
    store.finance.problemOrders ??= [];
    return store.finance.problemOrders;
  }

  function find(store, id) {
    return list(store).find(p => p.id === id) || null;
  }

  function optionalAmount(raw, label) {
    const text = String(raw ?? '').trim();
    if (!text) return '';
    const n = M.decimal(text);
    if (n == null) fail(`${label}须为非负金额，最多两位小数。`);
    return n.toString();
  }

  function paymentsFor(f, problemId) {
    return (f.paymentOrders || []).filter(p => p.kind === 'problem' && p.source === problemId && p.state !== '已作废');
  }

  function allPaymentsFor(f, problemId) {
    return (f.paymentOrders || []).filter(p => p.kind === 'problem' && p.source === problemId);
  }

  function paymentTotals(store, po) {
    const f = store.finance;
    const active = paymentsFor(f, po.id);
    const confirmed = po.confirmed?.needCompensation ? BigInt(po.confirmed.compensationTotal || '0') : 0n;
    const paid = sum(active.map(p => P.paymentPaid(f, p)));
    const planned = sum(active.map(p => BigInt(p.amount || '0')));
    const remaining = confirmed > paid ? confirmed - paid : 0n;
    const unscheduled = confirmed > planned ? confirmed - planned : 0n;
    const hasUnknown = active.some(p => !!p.unknown);
    let status = '无需赔付';
    if (confirmed > 0n) {
      status = hasUnknown ? '结果待核对' : paid >= confirmed ? '已付清' : paid > 0n ? '部分已付' : '待支付';
    }
    return { confirmed, paid, planned, remaining, unscheduled, hasUnknown, status };
  }

  function orderProblems(store, orderNumber) {
    return list(store).filter(p => p.orderNumber === orderNumber);
  }

  function orderEffectiveNewLoss(store, orderNumber) {
    return sum(orderProblems(store, orderNumber)
      .filter(p => p.processStatus !== '已作废' && p.confirmed)
      .map(p => p.confirmed.newCnyLossAmount || '0'));
  }

  function orderAdjustedResult(store, o) {
    const newLoss = orderEffectiveNewLoss(store, o.number);
    if (!o.closed?.financeComplete) return { closed: false, originalFinal: null, newLoss, adjusted: null };
    const originalFinal = BigInt(o.closed.final);
    return { closed: true, originalFinal, newLoss, adjusted: originalFinal - newLoss };
  }

  function orderSalesCommissionLimit(store, orderNumber, excludeId = '') {
    const f = store.finance;
    const groups = F.commissionGroups(f).filter(g => g.completion === orderNumber && g.role === 'sales');
    const total = sum(groups.map(g => g.amount));
    const used = sum(orderProblems(store, orderNumber)
      .filter(p => p.id !== excludeId && p.processStatus !== '已作废' && p.confirmed?.deductCommission)
      .map(p => p.confirmed.deductAmount || '0'));
    return { total, used, available: total > used ? total - used : 0n };
  }

  function centsToYuan(value) {
    if (value === '' || value == null) return '';
    const n = BigInt(value);
    return `${n / 100n}.${String(n % 100n).padStart(2, '0')}`;
  }

  function normalizeNumbers(store, o, d, excludeId = '', { requireCnyLoss = false } = {}) {
    const saleLossAmount = optionalAmount(d.saleLossAmount, `${o.currency} 销售币种损失`);
    const cnyRaw = String(d.cnyLossAmount ?? '').trim();
    const lossSourceType = ['new', 'existing', 'mixed'].includes(d.lossSourceType) ? d.lossSourceType : 'new';
    const needCompensation = d.needCompensation === true || d.needCompensation === 'true' || d.needCompensation === 'yes' || d.needCompensation === 'on';
    const deductCommission = d.deductCommission === true || d.deductCommission === 'true' || d.deductCommission === 'yes' || d.deductCommission === 'on';
    const existingSourceRef = String(d.existingSourceRef || '').trim();
    if (lossSourceType !== 'new' && !existingSourceRef) fail('请填写已在原订单成本或其他来源体现的说明。');

    let cnyLoss = null;
    if (!cnyRaw) {
      if (requireCnyLoss) fail('确认时必须明确填写人民币损失金额（非负，最多两位小数）；0 须显式填写，不能留空。');
      if (needCompensation || deductCommission) fail('需要赔付或例外扣成时，请先明确填写人民币损失金额。');
    } else {
      cnyLoss = F.amount(cnyRaw);
    }

    let newCnyLoss = cnyLoss;
    if (lossSourceType === 'existing') {
      newCnyLoss = cnyLoss == null ? null : 0n;
    } else if (lossSourceType === 'mixed') {
      const mixedRaw = String(d.newCnyLossAmount ?? '').trim();
      if (!mixedRaw) {
        if (requireCnyLoss) fail('计损来源为部分新增时，请明确填写本次新增计损金额（0 须显式填写）。');
        newCnyLoss = null;
      } else {
        if (cnyLoss == null) fail('请先明确填写人民币损失金额。');
        newCnyLoss = F.amount(mixedRaw);
      }
    }
    if (cnyLoss != null && newCnyLoss != null && newCnyLoss > cnyLoss) fail('本次新增计损金额不能超过本问题人民币确认损失。');

    const compensationTotal = needCompensation ? F.positive(d.compensationTotal) : 0n;
    if (needCompensation && compensationTotal > cnyLoss) fail('人民币确认赔付总额不能超过人民币确认损失，请先核对损失组成。');

    let deductAmount = 0n;
    let deductReason = '';
    if (deductCommission) {
      deductAmount = F.positive(d.deductAmount);
      deductReason = String(d.deductReason || '').trim();
      if (!deductReason) fail('选择例外扣销售提成时，必须填写原因及依据。');
      if (deductAmount > cnyLoss) fail('例外扣销售提成金额不能超过本问题人民币确认损失。');
      const limit = orderSalesCommissionLimit(store, o.number, excludeId);
      if (o.closed?.financeComplete && deductAmount > limit.available) {
        fail(`例外扣成金额超过本单销售提成剩余可扣额度（剩余 CNY ${(Number(limit.available) / 100).toFixed(2)}）。`);
      }
    }
    return {
      saleLossAmount,
      cnyLossAmount: cnyLoss == null ? '' : cnyLoss.toString(),
      lossSourceType,
      newCnyLossAmount: newCnyLoss == null ? '' : newCnyLoss.toString(),
      existingSourceRef,
      needCompensation,
      compensationTotal: compensationTotal.toString(),
      deductCommission,
      deductAmount: deductAmount.toString(),
      deductReason,
      deductStatus: deductCommission ? '待处理' : '不扣'
    };
  }

  function save(store, d, stamp, actor = '销售林青') {
    const items = list(store);
    const existing = d.id ? find(store, d.id) : null;
    if (existing && ['已关闭', '已作废'].includes(existing.processStatus)) fail('已关闭或已作废的问题单不可编辑。');
    if (existing && d.orderId && d.orderId !== existing.orderId && existing.confirmed) fail('已确认的问题单不能更换关联订单。');
    const orderId = existing?.confirmed ? existing.orderId : (d.orderId || existing?.orderId);
    const o = store.orders.find(x => x.id === orderId);
    if (!o) fail('请先选择关联的原订单。');
    const title = String(d.title || '').trim();
    const discoveredDate = String(d.discoveredDate || '').trim();
    const description = String(d.description || '').trim();
    const reason = String(d.reason || '').trim();
    if (!title || !discoveredDate || !description || !reason) fail('请填写问题标题、发现日期、问题描述及产生原因（未明可填写“待核实”）。');
    const type = TYPES.includes(d.type) ? d.type : '其他';
    const nums = normalizeNumbers(store, o, d, existing?.id || '', { requireCnyLoss: Boolean(existing?.confirmed) });
    const financialChanged = existing?.confirmed && (
      existing.confirmed.cnyLossAmount !== nums.cnyLossAmount ||
      existing.confirmed.newCnyLossAmount !== nums.newCnyLossAmount ||
      existing.confirmed.needCompensation !== nums.needCompensation ||
      existing.confirmed.compensationTotal !== nums.compensationTotal ||
      existing.confirmed.deductCommission !== nums.deductCommission ||
      existing.confirmed.deductAmount !== nums.deductAmount
    );
    const changeReason = String(d.changeReason || '').trim();
    if (financialChanged) {
      const pay = paymentTotals(store, existing);
      if (pay.hasUnknown) fail('存在结果待核对的赔付交易，请先核对原结果后再变更额度。');
      if (BigInt(nums.compensationTotal) < pay.paid) fail('确认赔付总额不能低于当前有效已付净额。');
      if (!changeReason) fail('已确认问题单调整损失、赔付或扣成金额时，必须填写变更原因。');
    }
    const base = {
      orderId: o.id,
      orderNumber: o.number,
      customer: o.customer,
      salesId: o.salesId,
      salesperson: o.salesperson,
      saleCurrency: o.currency,
      title,
      type,
      discoveredDate,
      description,
      reason,
      handlingNote: String(d.handlingNote || '').trim(),
      lossComposition: String(d.lossComposition || '').trim(),
      compensationNote: String(d.compensationNote || '').trim(),
      attachments: Array.isArray(d.attachments) ? [...d.attachments] : (existing?.attachments || []),
      deductPersonId: o.salesId,
      deductPerson: o.salesperson,
      ...nums,
      updatedAt: stamp
    };
    if (existing) {
      const before = existing.confirmed ? structuredClone(existing.confirmed) : null;
      Object.assign(existing, base);
      if (financialChanged) {
        existing.financeStatus = '变更待确认';
        existing.pendingChange = { reason: changeReason, before, after: structuredClone(nums), time: stamp, actor };
        existing.history.push({ time: stamp, actor, action: `提交金额／方案变更（待财务重新确认）：${changeReason}` });
      } else {
        existing.history.push({ time: stamp, actor, action: '更新问题与处理说明' });
      }
      return existing;
    }
    const id = d.number || `PRB-${stamp.slice(0, 7).replace('-', '')}-${String(items.length + 1).padStart(3, '0')}`;
    const po = {
      id,
      ...base,
      processStatus: d.submit ? '处理中' : '草稿',
      financeStatus: '未确认',
      confirmedVersion: 0,
      confirmed: null,
      pendingChange: null,
      createdBy: actor,
      createdAt: stamp,
      history: [{ time: stamp, actor, action: d.submit ? '新建问题单并进入处理中' : '保存问题单草稿' }]
    };
    items.push(po);
    return po;
  }

  function confirm(store, id, d, stamp, actor = '陈会计') {
    const po = find(store, id);
    if (!po || ['已关闭', '已作废'].includes(po.processStatus)) fail('当前问题单不可确认。');
    const o = store.orders.find(x => x.id === po.orderId);
    const lockFields = ['cnyLossAmount', 'newCnyLossAmount', 'lossSourceType', 'needCompensation', 'compensationTotal', 'deductCommission', 'deductAmount'];
    const hasOverride = d && lockFields.some(k => Object.hasOwn(d, k));
    if (po.confirmed) {
      if (hasOverride) {
        const merged = {
          saleLossAmount: centsToYuan(po.saleLossAmount),
          cnyLossAmount: centsToYuan(po.cnyLossAmount),
          lossSourceType: po.lossSourceType,
          newCnyLossAmount: centsToYuan(po.newCnyLossAmount),
          existingSourceRef: po.existingSourceRef,
          needCompensation: po.needCompensation,
          compensationTotal: po.needCompensation ? centsToYuan(po.compensationTotal) : '',
          deductCommission: po.deductCommission,
          deductAmount: po.deductCommission ? centsToYuan(po.deductAmount) : '',
          deductReason: po.deductReason,
          ...d
        };
        let candidate;
        try {
          candidate = normalizeNumbers(store, o, merged, po.id, { requireCnyLoss: true });
        } catch {
          fail('已确认问题单不能在确认时直接修改金额或方案，请先编辑并填写变更原因后再重新确认。');
        }
        const tampered =
          candidate.cnyLossAmount !== po.cnyLossAmount ||
          candidate.newCnyLossAmount !== po.newCnyLossAmount ||
          candidate.lossSourceType !== po.lossSourceType ||
          candidate.needCompensation !== po.needCompensation ||
          candidate.compensationTotal !== po.compensationTotal ||
          candidate.deductCommission !== po.deductCommission ||
          candidate.deductAmount !== po.deductAmount;
        if (tampered) fail('已确认问题单不能在确认时直接修改金额或方案，请先编辑并填写变更原因后再重新确认。');
      }
      if (po.cnyLossAmount === '' || po.cnyLossAmount == null) fail('确认时必须明确填写人民币损失金额（非负，最多两位小数）；0 须显式填写，不能留空。');
      if (po.lossSourceType === 'mixed' && (po.newCnyLossAmount === '' || po.newCnyLossAmount == null)) fail('计损来源为部分新增时，请明确填写本次新增计损金额（0 须显式填写）。');
    } else if (hasOverride) {
      const merged = {
        saleLossAmount: centsToYuan(po.saleLossAmount),
        cnyLossAmount: centsToYuan(po.cnyLossAmount),
        lossSourceType: po.lossSourceType,
        newCnyLossAmount: centsToYuan(po.newCnyLossAmount),
        existingSourceRef: po.existingSourceRef,
        needCompensation: po.needCompensation,
        compensationTotal: po.needCompensation ? centsToYuan(po.compensationTotal) : '',
        deductCommission: po.deductCommission,
        deductAmount: po.deductCommission ? centsToYuan(po.deductAmount) : '',
        deductReason: po.deductReason,
        ...d
      };
      const nums = normalizeNumbers(store, o, merged, po.id, { requireCnyLoss: true });
      const pay = paymentTotals(store, po);
      if (pay.hasUnknown) fail('存在结果待核对的赔付交易，请先核实原交易。');
      if (BigInt(nums.compensationTotal) < pay.paid) fail('确认赔付总额不能低于当前已付净额。');
      Object.assign(po, nums);
      if (d.lossComposition != null) po.lossComposition = String(d.lossComposition).trim();
      if (d.compensationNote != null) po.compensationNote = String(d.compensationNote).trim();
    } else {
      if (po.cnyLossAmount === '' || po.cnyLossAmount == null) fail('确认时必须明确填写人民币损失金额（非负，最多两位小数）；0 须显式填写，不能留空。');
      if (po.lossSourceType === 'mixed' && (po.newCnyLossAmount === '' || po.newCnyLossAmount == null)) fail('计损来源为部分新增时，请明确填写本次新增计损金额（0 须显式填写）。');
    }
    const pay = paymentTotals(store, po);
    if (pay.hasUnknown) fail('存在结果待核对的赔付交易，请先核实原交易。');
    if (BigInt(po.compensationTotal) < pay.paid) fail('确认赔付总额不能低于有效已付净额。');
    if (po.financeStatus === '已确认' && !po.pendingChange && po.confirmed &&
      po.confirmed.cnyLossAmount === po.cnyLossAmount &&
      po.confirmed.newCnyLossAmount === po.newCnyLossAmount &&
      po.confirmed.needCompensation === po.needCompensation &&
      po.confirmed.compensationTotal === po.compensationTotal &&
      po.confirmed.deductCommission === po.deductCommission &&
      po.confirmed.deductAmount === po.deductAmount) {
      return po;
    }
    // 若已确认赔付总额低于已安排的未执行待付款，先将多余未执行付款单作废以防超付
    if (pay.planned > BigInt(po.compensationTotal)) {
      for (const p of paymentsFor(store.finance, po.id)) {
        if (P.paymentPaid(store.finance, p) === 0n && !p.unknown) {
          p.state = '已作废';
          p.history.push({ time: stamp, actor, action: '问题单赔付额度重新确认，原未执行付款单作废留痕' });
        }
      }
      if (paymentTotals(store, po).planned > BigInt(po.compensationTotal)) fail('现有已部分执行的付款单额度超过新确认总额，请先核对原付款。');
    }
    po.confirmedVersion += 1;
    const snap = {
      version: po.confirmedVersion,
      cnyLossAmount: po.cnyLossAmount,
      newCnyLossAmount: po.newCnyLossAmount,
      lossSourceType: po.lossSourceType,
      existingSourceRef: po.existingSourceRef,
      needCompensation: po.needCompensation,
      compensationTotal: po.compensationTotal,
      deductCommission: po.deductCommission,
      deductAmount: po.deductAmount,
      deductPerson: po.deductPerson,
      deductPersonId: po.deductPersonId,
      deductReason: po.deductReason,
      deductStatus: po.deductCommission ? '待处理' : '不扣',
      confirmedBy: actor,
      confirmedAt: stamp
    };
    const isReconfirm = !!po.confirmed;
    po.confirmed = snap;
    po.financeStatus = '已确认';
    if (po.processStatus === '草稿') po.processStatus = '处理中';
    const note = String(d?.confirmNote || po.pendingChange?.reason || '').trim();
    po.pendingChange = null;
    po.updatedAt = stamp;
    po.history.push({
      time: stamp,
      actor,
      action: `${isReconfirm ? '重新确认' : '财务确认'}（V${po.confirmedVersion}）：CNY 损失 ${(Number(snap.cnyLossAmount) / 100).toFixed(2)}，新增计损 ${(Number(snap.newCnyLossAmount) / 100).toFixed(2)}${snap.needCompensation ? `，确认赔付 ${(Number(snap.compensationTotal) / 100).toFixed(2)}` : '，无需赔付'}${snap.deductCommission ? `，例外扣提成 ${(Number(snap.deductAmount) / 100).toFixed(2)}（待处理）` : '，公司全额承担'}${note ? ' · ' + note : ''}`
    });
    return po;
  }

  function createPayment(store, problemId, d, stamp, actor = '陈会计') {
    const f = store.finance;
    const po = find(store, problemId);
    if (!po || ['已关闭', '已作废'].includes(po.processStatus)) fail('问题单已关闭或已作废，不能发起赔付。');
    if (po.financeStatus !== '已确认' || !po.confirmed) fail('请先由财务确认问题单人民币损失与赔付总额。');
    if (!po.confirmed.needCompensation || BigInt(po.confirmed.compensationTotal) <= 0n) fail('本问题单已确认为无需赔付。');
    const t = paymentTotals(store, po);
    if (t.hasUnknown) fail('存在结果待核对的原赔付交易，请先核实结果后再安排新赔付。');
    const holder = String(d.holder || '').trim();
    const bank = String(d.bank || '').trim();
    const number = String(d.number || '').trim();
    if (!holder || !bank || !number) fail('请完整手填收款对象／户名、开户银行及收款账号（保留前导零）。');
    const amount = F.positive(d.amount);
    if (amount > t.unscheduled) fail(`本次赔付金额超过剩余可安排额度（剩余 CNY ${(Number(t.unscheduled) / 100).toFixed(2)}）。`);
    const seq = allPaymentsFor(f, po.id).length + 1;
    const id = d.paymentId || `PAY-${po.id}-${seq}`;
    const existing = f.paymentOrders.find(x => x.id === id);
    if (existing) return existing;
    const payment = {
      id,
      kind: 'problem',
      purchase: null,
      stage: 'compensation',
      stageLabel: '问题订单赔付',
      source: po.id,
      order: po.orderNumber,
      orderId: po.orderId,
      amount: amount.toString(),
      recipient: { holder, bank, number },
      party: holder,
      state: '待执行',
      offsets: [],
      version: po.confirmedVersion,
      offlineRecorded: !!d.offline,
      history: [{ time: stamp, actor, action: d.offline ? '线下已赔付，创建同源记录准备补记实付' : `从问题单 ${po.id} 生成待执行赔付付款单` }]
    };
    f.paymentOrders.push(payment);
    po.updatedAt = stamp;
    po.history.push({ time: stamp, actor, action: `${d.offline ? '补记线下赔付来源' : '生成赔付付款单'} ${id}（CNY ${(Number(amount) / 100).toFixed(2)} · 收款：${holder}）` });
    return payment;
  }

  function payNow(store, problemId, d, stamp, transaction, actor = '出纳') {
    const f = store.finance;
    const oldLedger = f.ledger.find(l => l.id === transaction);
    if (oldLedger) {
      if (oldLedger.problemOrder !== problemId) fail('交易号已用于其他问题单。');
      return { payment: f.paymentOrders.find(p => p.id === oldLedger.source), ledger: oldLedger };
    }
    const trial = structuredClone(store);
    const trialPayment = createPayment(trial, problemId, d, stamp, actor);
    P.execute(trial, trialPayment.id, { amount: d.amount, account: d.account, time: d.time, proof: d.proof, note: d.note }, stamp, transaction, false, actor);
    // 校验通过后再提交真实状态，保证失败零半笔写入
    const payment = createPayment(store, problemId, d, stamp, actor);
    const ledger = P.execute(store, payment.id, { amount: d.amount, account: d.account, time: d.time, proof: d.proof, note: d.note }, stamp, transaction, false, actor);
    return { payment, ledger };
  }

  function close(store, id, note, stamp, actor = '陈会计') {
    const po = find(store, id);
    if (!po || po.processStatus === '已作废') fail('问题单不存在或已作废。');
    if (po.processStatus === '已关闭') return po;
    const handling = String(note ?? po.handlingNote ?? '').trim();
    if (!handling) fail('请补充完整的处理说明后再关闭问题单。');
    if (po.financeStatus !== '已确认' || !po.confirmed) fail('人民币损失尚未完成财务确认或存在待确认变更，暂不可关闭。');
    const pay = paymentTotals(store, po);
    if (!['无需赔付', '已付清'].includes(pay.status)) fail(`赔付进度为「${pay.status}」，须结清或确认为无需赔付且无待核对交易后才能关闭。`);
    if (po.confirmed.deductCommission && po.confirmed.deductStatus === '待处理') {
      fail('存在「待处理」的例外销售提成扣除记录，未完成执行衔接前不能标记财务结清或关闭。');
    }
    po.handlingNote = handling;
    po.processStatus = '已关闭';
    po.updatedAt = stamp;
    po.history.push({ time: stamp, actor, action: '确认业务处理与资金进度已结清，关闭问题单' });
    return po;
  }

  function voidOrder(store, id, reason, stamp, actor = '陈会计') {
    const po = find(store, id);
    if (!po || po.processStatus === '已作废') fail('问题单不存在或已作废。');
    const text = String(reason || '').trim();
    if (!text) fail('作废问题单必须填写作废原因。');
    const pay = paymentTotals(store, po);
    if (pay.paid > 0n || pay.hasUnknown) fail('已存在实付流水或结果待核对交易，禁止作废问题单。');
    for (const p of paymentsFor(store.finance, po.id)) {
      p.state = '已作废';
      p.history.push({ time: stamp, actor, action: `源问题单 ${po.id} 作废：${text}` });
    }
    po.processStatus = '已作废';
    po.voidReason = text;
    po.updatedAt = stamp;
    po.history.push({ time: stamp, actor, action: `作废问题单：${text}` });
    return po;
  }

  function companyPlannedShare(po) {
    const src = po.confirmed || po;
    if (src.cnyLossAmount === '' || src.cnyLossAmount == null) return null;
    const loss = BigInt(src.cnyLossAmount);
    const deduct = src.deductCommission ? BigInt(src.deductAmount || '0') : 0n;
    return loss > deduct ? loss - deduct : 0n;
  }

  host.ProblemOrderModel = {
    TYPES,
    list,
    find,
    paymentsFor,
    allPaymentsFor,
    paymentTotals,
    orderProblems,
    orderEffectiveNewLoss,
    orderAdjustedResult,
    orderSalesCommissionLimit,
    companyPlannedShare,
    save,
    confirm,
    createPayment,
    payNow,
    close,
    voidOrder
  };
})(typeof window === 'undefined' ? module.exports : window);
