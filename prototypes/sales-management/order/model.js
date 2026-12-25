(function (host) {
  'use strict';
  const decimal = (value, scale = 2, allowTrailing = false) => {
    const text = String(value ?? '');
    if (allowTrailing) {
      const match = /^(\d{1,14})(?:\.(\d+))?$/.exec(text);
      if (!match) return null;
      const trimmed = (match[2] || '').replace(/0+$/, '');
      if (trimmed.length > scale) return null;
      return BigInt(match[1]) * 10n ** BigInt(scale) + BigInt(trimmed.padEnd(scale, '0') || '0');
    }
    if (!new RegExp(`^\\d{1,14}(?:\\.\\d{1,${scale || 1}})?$`).test(text) || (!scale && text.includes('.'))) return null;
    const [whole, fraction = ''] = text.split('.');
    return BigInt(whole) * 10n ** BigInt(scale) + BigInt(fraction.padEnd(scale, '0') || '0');
  };
  const round = (value, divisor) => (value + divisor / 2n) / divisor;
  const sum = values => values.reduce((total, value) => total + BigInt(value), 0n);
  const neutralDiscount = () => ({ mode: 'none', value: '' });
  const foldValue = input => {
    const text = String(input ?? '').trim();
    const match = /^(\d{1,2})(?:\.(\d{1,3}))?$/.exec(text);
    if (!match) return null;
    const scaled = BigInt(match[1]) * 1000n + BigInt((match[2] || '').padEnd(3, '0'));
    return scaled <= 10000n ? scaled : null;
  };
  const foldNumber = input => {
    const scaled = foldValue(input);
    if (scaled == null) return '';
    const fraction = String(scaled % 1000n).padStart(3, '0').replace(/0+$/, '');
    return `${scaled / 1000n}${fraction ? `.${fraction}` : ''}`;
  };
  const foldText = input => {
    const num = foldNumber(input);
    return num ? `${num} 折` : '—';
  };
  const normalizeDiscount = discount => {
    const mode = discount?.mode || 'none';
    const raw = String(discount?.value ?? '').trim();
    if (mode === 'none' || !raw) return neutralDiscount();
    if (mode === 'rate') {
      const normalized = foldNumber(raw);
      return normalized ? { mode: 'rate', value: normalized } : neutralDiscount();
    }
    return { mode: 'amount', value: raw };
  };
  const discountTotal = (amount, discount, currency = 'CNY') => {
    if (amount == null) return { value: null, error: '' };
    const mode = discount?.mode || 'none';
    const raw = String(discount?.value ?? '').trim();
    if (mode === 'none' || !raw) return { value: amount, error: '' };
    if (mode === 'rate') {
      const fold = foldValue(raw);
      return fold == null
        ? { value: null, error: '折扣须为 0～10 折，最多三位小数。' }
        : { value: round(amount * fold, 10000n), error: '' };
    }
    if (mode === 'amount') {
      const input = decimal(raw, 2);
      if (input == null || input > amount) {
        return { value: null, error: `金额须为 ${formatCents(0n, currency)}～${formatCents(amount, currency)}，最多两位小数。` };
      }
      return { value: input, error: '' };
    }
    return { value: amount, error: '' };
  };
  const discountText = (discount, currency = 'CNY') => {
    const mode = discount?.mode || 'none';
    const raw = String(discount?.value ?? '').trim();
    if (mode === 'none' || !raw) return '—';
    if (mode === 'rate') return foldText(raw);
    const input = decimal(raw, 2);
    return input == null ? '—' : formatCents(input, currency);
  };
  const lineOriginal = row => {
    const qty = decimal(row.qty, row.scale, true), price = decimal(row.price, 6);
    return qty == null || qty <= 0n || price == null ? null : round(qty * price, 10n ** BigInt(row.scale + 4));
  };
  const lineCalc = (row, currency = 'CNY') => {
    const original = lineOriginal(row);
    const result = discountTotal(original, row.discount, currency);
    return {
      original,
      value: result.value,
      saved: original != null && result.value != null ? original - result.value : null,
      error: result.error
    };
  };
  const line = (row, currency = 'CNY') => lineCalc(row, currency).value;
  const totals = draft => {
    const currency = draft?.currency || 'CNY';
    if (draft?.quote) {
      const original = BigInt(draft.quote.original ?? draft.quote.total);
      const subtotal = BigInt(draft.quote.subtotal ?? draft.quote.total);
      const saleAmount = BigInt(draft.quote.total);
      const lineDiscount = original - subtotal;
      const orderDiscount = subtotal - saleAmount;
      const hasDiscount = lineDiscount > 0n || orderDiscount > 0n
        || Boolean(draft.quote.discountText && draft.quote.discountText !== '—')
        || (draft.rows || []).some(r => r.discountText && r.discountText !== '—');
      return {
        lines: (draft.rows || []).map(r => {
          const orig = r.originalAmount != null ? BigInt(r.originalAmount) : lineOriginal(r);
          const deal = r.dealAmount != null ? BigInt(r.dealAmount) : orig;
          return { original: orig, value: deal, saved: orig != null && deal != null ? orig - deal : 0n, error: '' };
        }),
        original,
        lineDiscount,
        subtotal,
        orderDiscount,
        orderDiscountError: '',
        sale: saleAmount,
        hasDiscount
      };
    }
    const lines = (draft?.rows || []).map(row => lineCalc(row, currency));
    const original = lines.some(item => item.original == null) ? null : sum(lines.map(item => item.original));
    const subtotal = lines.some(item => item.value == null) ? null : sum(lines.map(item => item.value));
    const orderResult = discountTotal(subtotal, draft?.discount, currency);
    const saleAmount = orderResult.value;
    const lineDiscount = original != null && subtotal != null ? original - subtotal : null;
    const orderDiscount = subtotal != null && saleAmount != null ? subtotal - saleAmount : null;
    const hasDiscount = Boolean(
      (lineDiscount != null && lineDiscount > 0n)
      || (orderDiscount != null && orderDiscount > 0n)
      || (draft?.discount?.mode && draft.discount.mode !== 'none' && String(draft.discount.value ?? '').trim())
      || (draft?.rows || []).some(r => r.discount?.mode && r.discount.mode !== 'none' && String(r.discount.value ?? '').trim())
    );
    return {
      lines,
      original,
      lineDiscount,
      subtotal,
      orderDiscount,
      orderDiscountError: orderResult.error,
      sale: saleAmount,
      hasDiscount
    };
  };
  const sale = draft => totals(draft).sale;
  const tax = draft => {
    const total = sale(draft);
    if (draft.invoice === 'none') return 0n;
    const value = decimal(draft.taxInput);
    if (value == null || total == null || (draft.invoice === 'rate' && value > 10000n)) return null;
    return draft.invoice === 'rate' ? round(total * value, 10000n) : value;
  };
  const receipts = (order, status = 'effective') => sum(order.receipts.filter(r => r.status === status).map(r => r.amount));
  const costs = order => {
    const purchase = sum(order.costs.filter(c => c.source).map(c => c.amount));
    const other = sum(order.costs.filter(c => !c.source).map(c => c.amount));
    return {purchase, other, total:purchase + other};
  };
  const status = order => order.cancelled ? '已取消' : order.closed ? '已完结' : receipts(order) >= BigInt(order.total) + BigInt(order.tax) ? '待完结' : '收款中';
  const bookingStatus = order => !order?.closed ? null : order.closed.bookingStatus === 'pending' ? (order.closed.lastBookingFailed ? '入账失败待重试' : '待入账') : '已入账';
  const isOrderVisible = (order, role, { salesId = 'S-001', agentId = null } = {}) => {
    if (!order || role === 'none') return false;
    if (role === 'sales') return order.salesId === salesId;
    if (agentId || role === 'agent') return Boolean(agentId && order.commissionSnapshot?.agentId === agentId);
    return true;
  };
  const filterOrders = (orders, {number = '', customer = '', status:orderStatus = '', booking = '', currency = '', sales = '', agent = '', payment = '', start = '', end = ''} = {}) => {
    const code = number.trim().toLowerCase(), name = customer.trim().toLowerCase();
    return orders.filter(order => order.number.toLowerCase().includes(code) && order.customer.toLowerCase().includes(name)
      && (!orderStatus || status(order) === orderStatus)
      && (!booking || (booking === 'pending' ? order.closed?.bookingStatus === 'pending' : booking === 'failed' ? Boolean(order.closed?.bookingStatus === 'pending' && order.closed?.lastBookingFailed) : booking === 'booked' ? Boolean(order.closed && order.closed.bookingStatus !== 'pending') : true))
      && (!currency || order.currency === currency)
      && (!sales || order.salesId === sales) && (!agent || (order.agent === '无代理') === (agent === 'none'))
      && (!payment || order.payment === payment) && (!start || order.created.slice(0,10) >= start) && (!end || order.created.slice(0,10) <= end));
  };
  const filterReviews = (records, {number = '', customer = '', actor = '', status = ''} = {}) => {
    const code=number.trim().toLowerCase(), name=customer.trim().toLowerCase(), recorder=actor.trim().toLowerCase();
    return records.filter(({o,r}) => o.number.toLowerCase().includes(code) && o.customer.toLowerCase().includes(name)
      && r.actor.toLowerCase().includes(recorder) && (!status || r.status === status));
  };
  const filterAccounts = (accounts, {title = '', number = '', holder = '', status = ''} = {}) => {
    const label=title.trim().toLowerCase(), code=number.trim().toLowerCase(), name=holder.trim().toLowerCase();
    return accounts.filter(account => account.title.toLowerCase().includes(label) && account.number.toLowerCase().includes(code)
      && account.holder.toLowerCase().includes(name) && (!status || account.enabled === (status === 'on')));
  };
  const formatCents = (value, currency = 'CNY') => {
    const n = BigInt(value), a = n < 0n ? -n : n;
    return `${currency} ${n < 0n ? '−' : ''}${(a / 100n).toLocaleString('en-US')}.${String(a % 100n).padStart(2,'0')}`;
  };
  // shortcut: 演示身份在本地模拟收款来源，正式接入时使用后端判断结果。
  const receiptSource = (order,permissions,salesId,previous = null) => {
    if (!order || order.closed || order.cancelled) return null;
    const own = permissions.create && order.salesId === salesId;
    if (previous) return own && previous.source === 'sales' && previous.status === 'rejected' ? 'sales' : null;
    return permissions.finance ? 'finance' : own ? 'sales' : null;
  };
  const canEditPendingReceipt = (order, receipt, permissions, salesId) => Boolean(
    order && !order.closed && !order.cancelled && receipt && receipt.status === 'pending'
    && (permissions.finance || (permissions.create && order.salesId === salesId))
  );
  const canCancelOrder = (order, permissions, salesId) => Boolean(
    order && !order.closed && !order.cancelled && (permissions.finance || (permissions.create && order.salesId === salesId))
  );
  const canMaintainNotes = (order, permissions, salesId) => Boolean(
    order && (permissions.finance || (permissions.create && order.salesId === salesId))
  );
  function editPendingReceipt(order, receiptId, next, { actor = '经办人', role = '', time = '', expectedVersion = null } = {}) {
    if (!order) throw new Error('订单不存在。');
    if (order.cancelled) throw new Error('订单已取消，收款已作废，不可修改。');
    if (order.closed) throw new Error('订单已完结，不可修改收款。');
    const r = order.receipts.find(x => x.id === receiptId);
    if (!r) throw new Error('收款记录不存在。');
    if (r.status !== 'pending') throw new Error('仅待审核收款允许修改；已生效或已作废收款只读。');
    const currentVersion = r.version || 1;
    if (expectedVersion != null && currentVersion !== expectedVersion) {
      throw new Error(`收款已更新为版本 V${currentVersion}，请重新加载核对后再修改。`);
    }
    const amount = decimal(next.amount);
    if (amount == null || amount <= 0n) throw new Error('收款金额须大于 0，最多 14 位整数和两位小数。');
    if (!next.account) throw new Error('请选择有效的收款账户。');
    if (!next.time) throw new Error('请选择收款时间。');
    const files = Array.isArray(next.files) ? next.files : [];
    if (!files.length || files.some(f => f.status !== 'success')) {
      throw new Error('至少一份凭证须上传成功；请等待上传完成，或移除失败的附件。');
    }
    const nextNote = String(next.note ?? '');
    if (nextNote.length > 1024) throw new Error('收款备注不能超过 1024 个字符。');
    const changes = [];
    if (amount.toString() !== String(r.amount)) {
      changes.push({ field: 'amount', label: '收款金额', before: formatCents(r.amount, order.currency), after: formatCents(amount, order.currency) });
    }
    if (next.account.id !== r.account?.id || next.account.title !== r.account?.title) {
      changes.push({ field: 'account', label: '收款账户', before: `${r.account?.title || '—'}（${r.account?.number || '—'}）`, after: `${next.account.title}（${next.account.number}）` });
    }
    if (next.time !== r.time) {
      changes.push({ field: 'time', label: '收款时间', before: String(r.time || '').replace('T', ' '), after: String(next.time).replace('T', ' ') });
    }
    const fileIdentity = f => f ? [f.id || '', f.fingerprint || '', f.url || '', f.name || '', f.size ?? '', f.lastModified ?? '', f.version ?? ''].join('|') : '';
    const prevFiles = r.files || [];
    const attachmentsChanged = prevFiles.length !== files.length || prevFiles.some((f, i) => fileIdentity(f) !== fileIdentity(files[i]));
    if (attachmentsChanged) {
      const oldNames = prevFiles.map(f => f.name).join('、') || '无';
      const newNames = files.map(f => f.name).join('、') || '无';
      const formatFile = f => f.fingerprint ? `${f.name}（#${f.fingerprint}）` : f.id ? `${f.name}（${f.id}）` : f.name;
      const sameNames = oldNames === newNames;
      changes.push({
        field: 'files',
        label: '凭证附件',
        before: sameNames ? `${prevFiles.map(formatFile).join('、')} · V${currentVersion} 原附件` : oldNames,
        after: sameNames ? `${files.map(formatFile).join('、')} · 替换为 V${currentVersion + 1} 新附件` : newNames
      });
    }
    if (nextNote !== String(r.note ?? '')) {
      changes.push({ field: 'note', label: '收款备注', before: r.note || '（空）', after: nextNote || '（空）' });
    }
    if (!changes.length) throw new Error('待审收款内容未发生变化，无需保存。');
    if (attachmentsChanged) {
      r.fileHistory ??= [];
      r.fileHistory.push({
        version: currentVersion,
        time,
        actor,
        role,
        amount: String(r.amount),
        currency: order.currency,
        account: structuredClone(r.account),
        receiptTime: r.time,
        note: String(r.note ?? ''),
        files: structuredClone(prevFiles)
      });
    }
    r.amount = amount.toString();
    r.account = structuredClone(next.account);
    r.time = next.time;
    r.files = structuredClone(files);
    r.note = nextNote;
    r.version = currentVersion + 1;
    r.updatedAt = time;
    r.updatedBy = actor;
    r.updatedRole = role;
    r.editLogs ??= [];
    r.editLogs.push({ version: r.version, fromVersion: currentVersion, time, actor, role, changes, ...(attachmentsChanged ? { previousFiles: structuredClone(prevFiles), nextFiles: structuredClone(files) } : {}) });
    r.history ??= [];
    const summary = changes.map(c => `${c.label}：${c.before} → ${c.after}`).join('；');
    r.history.push(`${actor}${role ? `（${role}）` : ''} · ${time} 修改待审收款（V${currentVersion} → V${r.version}，保持待审）：${summary}`);
    order.revision++;
    return { receipt: r, changes };
  }
  function auditReceipt(order, receiptId, { approve = false, reason = '', expectedVersion = null, actor = '陈会计', role = '财务', time = '' } = {}) {
    if (!order) throw new Error('订单不存在。');
    if (order.cancelled) throw new Error('订单已取消，本单收款已统一作废，不可审核生效。');
    if (order.closed) throw new Error('订单已完结，不可审核待审收款。');
    const r = order.receipts.find(x => x.id === receiptId);
    if (!r) throw new Error('收款记录不存在。');
    if (r.status === 'voided') throw new Error('该笔收款已因订单取消作废，不可审核。');
    if (r.status !== 'pending') throw new Error('该笔收款状态已变化，请重新查看。');
    const currentVersion = r.version || 1;
    if (expectedVersion != null && currentVersion !== expectedVersion) {
      throw new Error(`收款已更新为最新版本 V${currentVersion}，审核须核对最新版本，请重新加载后再审核。`);
    }
    const text = String(reason || '').trim();
    if (!approve && !text) throw new Error('请填写驳回原因。');
    r.status = approve ? 'effective' : 'rejected';
    r.reviewer = actor;
    r.reviewerRole = role;
    r.reviewed = time;
    r.auditedVersion = currentVersion;
    r.history ??= [];
    r.history.push(`${actor}${role ? `（${role}）` : ''} · ${time} ${approve ? `核对 V${currentVersion} 审核通过` : `核对 V${currentVersion} 驳回：${text}`}`);
    order.revision++;
    return r;
  }
  function cancelOrder(order, { reason = '', actor = '经办人', role = '', time = '', expectedRevision = null } = {}) {
    if (!order) throw new Error('订单不存在。');
    if (order.cancelled) return { order, alreadyCancelled: true };
    if (order.closed) throw new Error('订单已完结，不可执行未完结取消。');
    if (expectedRevision != null && order.revision !== expectedRevision) {
      throw new Error('订单状态已变化，请重新核对后再提交取消。');
    }
    const text = String(reason || '').trim();
    if (!text) throw new Error('请填写取消原因，不能以空白代替。');
    const previousStatus = status(order);
    const effectiveBefore = receipts(order, 'effective');
    const pendingBefore = receipts(order, 'pending');
    const statusLabels = { pending: '待审核', effective: '已生效', rejected: '已驳回' };
    for (const r of order.receipts) {
      if (r.status === 'voided') continue;
      r.voidedBeforeStatus = r.status;
      r.status = 'voided';
      r.voidedAt = time;
      r.voidedBy = actor;
      r.voidedRole = role;
      r.voidReason = text;
      r.history ??= [];
      r.history.push(`${actor}${role ? `（${role}）` : ''} · ${time} 因订单取消统一作废（取消前：${statusLabels[r.voidedBeforeStatus] || r.voidedBeforeStatus}，金额 ${formatCents(r.amount, order.currency)}；仅终止本单收款，不生成退款或公司资金冲销）`);
    }
    order.cancelled = {
      reason: text,
      actor,
      role,
      time,
      previousStatus,
      effectiveBefore: effectiveBefore.toString(),
      pendingBefore: pendingBefore.toString(),
      voidedReceiptCount: order.receipts.length
    };
    order.revision++;
    return { order, alreadyCancelled: false };
  }
  function updateOrderNotes(order, { note, rowNotes = [], actor = '经办人', role = '', time = '' } = {}) {
    if (!order) throw new Error('订单不存在。');
    const nextOrderNote = String(note ?? '');
    if (nextOrderNote.length > 1024) throw new Error('订单备注不能超过 1024 个字符。');
    const changes = [];
    if (nextOrderNote !== String(order.note ?? '')) {
      changes.push({ target: '订单备注', before: order.note || '（空）', after: nextOrderNote || '（空）' });
    }
    const normalizedRowNotes = order.rows.map((row, index) => {
      const value = rowNotes[index] == null ? String(row.note ?? '') : String(rowNotes[index]);
      if (value.length > 1024) throw new Error(`第 ${index + 1} 行备注不能超过 1024 个字符。`);
      if (value !== String(row.note ?? '')) {
        changes.push({ target: `第 ${index + 1} 行 · ${row.name}`, before: row.note || '（空）', after: value || '（空）' });
      }
      return value;
    });
    if (!changes.length) throw new Error('订单备注及行备注均未发生变化。');
    order.note = nextOrderNote;
    order.rows.forEach((row, index) => { row.note = normalizedRowNotes[index]; });
    order.noteLogs ??= [];
    order.noteLogs.push({ time, actor, role, changes });
    return { order, changes };
  }
  function customerRefundSummary(order, receiptId = null) {
    const list = (order?.customerRefunds || []).filter(item => !receiptId || item.receiptId === receiptId);
    const total = sum(list.map(item => item.amount));
    if (!receiptId) return { list, total };
    const receipt = (order?.receipts || []).find(r => r.id === receiptId) || null;
    const original = receipt ? BigInt(receipt.amount || '0') : 0n;
    const remaining = original > total ? original - total : 0n;
    return { list, total, original, remaining, receipt };
  }
  function recordCustomerRefund(order, data = {}, { actor = '陈会计', role = '财务', time = '' } = {}) {
    if (!order) throw new Error('订单不存在。');
    if (order.cancelled) throw new Error('已取消订单的收款审批已作废，不登记或伪造客户侧已退款记录。');
    const receipt = (order.receipts || []).find(r => r.id === data.receiptId);
    if (!receipt || receipt.status !== 'effective') throw new Error('请选择一笔已生效的客户原收款进行关联核对。');
    const amount = decimal(data.amount);
    if (amount == null || amount <= 0n) throw new Error(`客户侧退款金额须为大于 0 的 ${order.currency} 金额，最多两位小数。`);
    const summary = customerRefundSummary(order, receipt.id);
    if (amount > summary.remaining) throw new Error(`累计客户侧退款不能超过关联原收款金额（剩余可核对 ${formatCents(summary.remaining, order.currency)}）。`);
    const refundTime = String(data.time || '').trim();
    if (!refundTime) throw new Error('请填写服务商退款时间。');
    const result = String(data.result || '').trim();
    if (!result) throw new Error('请选择或填写客户侧核对结果。');
    const reason = String(data.reason || '').trim();
    if (!reason) throw new Error('请填写客户退款说明及核对依据。');
    const proof = String(data.proof || '').trim();
    order.customerRefunds ??= [];
    const record = {
      id: data.id || `CRF-${order.customerRefunds.length + 1}`,
      receiptId: receipt.id,
      receiptCategory: receipt.category,
      receiptAmount: receipt.amount,
      receiptTime: receipt.time,
      account: structuredClone(receipt.account),
      currency: order.currency,
      amount: amount.toString(),
      time: refundTime,
      result,
      reason,
      proof: proof || '服务商客户退款核对回单（演示）',
      actor,
      role,
      created: time,
      companyLedgerImpact: '无公司 CNY 流水 · 不换汇 · 不改变公司账户余额'
    };
    order.customerRefunds.push(record);
    receipt.history ??= [];
    receipt.history.push(`${actor}${role ? `（${role}）` : ''} · ${time} 登记客户侧服务商退款核对（${formatCents(amount, order.currency)} · ${result}；不生成公司 CNY 流水或余额变动）`);
    return record;
  }
  const skuLine = (product, currency, previous = {}) => ({
    source:'sku', sku:product.id, name:product.name, spec:product.spec, unit:product.unit,
    scale:product.scale, version:product.productVersion, skuVersion:product.skuVersion, stock:product.stock,
    qty:previous.qty ?? '1', note:previous.note ?? '',
    discount:previous.discount ? structuredClone(previous.discount) : neutralDiscount(),
    price:product.currency === currency && product.price != null ? product.price : '',
    reference:product.price == null ? '无参考售价' : product.currency + ' ' + product.price,
    confirmed:true, snapshot:structuredClone(product)
  });
  const settlement = (order, value, rate = '') => {
    const amount = decimal(value), ratio = rate === '' ? null : decimal(rate, 6);
    if (amount == null || (rate !== '' && (ratio == null || ratio <= 0n))) return null;
    const cost = costs(order), total = BigInt(order.total);
    const reference = ratio ?? (total ? round(amount * 1000000n, total) : null);
    return {amount:amount.toString(), profit:(amount - cost.total).toString(), reference:reference == null ? null : reference.toString(), rateSource:rate === '' ? '自动推导' : '手填参考', difference:ratio == null ? null : (amount - round(total * ratio, 1000000n)).toString(), ...Object.fromEntries(Object.entries(cost).map(([k,v]) => [k,v.toString()]))};
  };
  const validateDraft = draft => {
    const errors = {};
    if (!['CNY','TWD'].includes(draft.currency)) errors.currency = '请选择订单币种。';
    if (!draft.rows.length) errors.rows = '请先选择商品，或手动添加商品信息。';
    draft.rows.forEach((row,i) => {
      if (!row.name.trim()) errors[`name-${i}`] = '请填写商品名称。';
      const qty = decimal(row.qty, row.scale, true);
      if (qty == null || qty <= 0n) errors[`qty-${i}`] = `数量须大于 0，最多 ${row.scale} 位小数。`;
      if (decimal(row.price,6) == null) errors[`price-${i}`] = '单价必填、非负，最多 14 位整数和 6 位小数。';
      if (!row.confirmed) errors[`confirm-${i}`] = '成交币种已变化，请核对本行单价并确认。';
      if (!draft.quote) {
        const calc = lineCalc(row, draft.currency);
        if (calc.error) errors[`discount-${i}`] = calc.error;
      }
    });
    if (!draft.quote) {
      const result = totals(draft);
      if (result.orderDiscountError) errors.orderDiscount = result.orderDiscountError;
    }
    if (tax(draft) == null) errors.taxInput = draft.invoice === 'rate' ? '税点须为 0～100，最多两位小数。' : '税额须非负，最多两位小数。';
    return errors;
  };
  function number(currency, now, sequence) {
    if (!Number.isInteger(sequence) || sequence < 1) throw new Error('订单流水须为正整数。');
    const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
    const [year,month,day] = date.split('-');
    return `SO-${currency === 'TWD' ? Number(year) - 1911 : year}${month}${day}-${String(sequence).padStart(3,'0')}`;
  }
  host.OrderModel = {decimal, round, sum, neutralDiscount, foldValue, foldNumber, foldText, normalizeDiscount, discountTotal, discountText, lineOriginal, lineCalc, line, totals, sale, tax, receipts, costs, status, bookingStatus, isOrderVisible, filterOrders, filterReviews, filterAccounts, receiptSource, canEditPendingReceipt, canCancelOrder, canMaintainNotes, editPendingReceipt, auditReceipt, cancelOrder, updateOrderNotes, customerRefundSummary, recordCustomerRefund, skuLine, settlement, validateDraft, number};
})(typeof window === 'undefined' ? module.exports : window);
