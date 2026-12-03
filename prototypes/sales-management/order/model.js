(function (host) {
  'use strict';
  const decimal = (value, scale = 2) => {
    if (!new RegExp(`^\\d{1,14}(?:\\.\\d{1,${scale || 1}})?$`).test(String(value)) || (!scale && String(value).includes('.'))) return null;
    const [whole, fraction = ''] = String(value).split('.');
    return BigInt(whole) * 10n ** BigInt(scale) + BigInt(fraction.padEnd(scale, '0') || '0');
  };
  const round = (value, divisor) => (value + divisor / 2n) / divisor;
  const sum = values => values.reduce((total, value) => total + BigInt(value), 0n);
  const line = row => {
    const qty = decimal(row.qty, row.scale), price = decimal(row.price, 6);
    return qty == null || qty <= 0n || price == null ? null : round(qty * price, 10n ** BigInt(row.scale + 4));
  };
  const sale = draft => draft.quote ? BigInt(draft.quote.total) : draft.rows.some(row => line(row) == null) ? null : sum(draft.rows.map(line));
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
  const status = order => order.closed ? '已完结' : receipts(order) >= BigInt(order.total) + BigInt(order.tax) ? '待完结' : '收款中';
  const filterOrders = (orders, {number = '', customer = '', status:orderStatus = '', currency = '', sales = '', agent = '', payment = '', start = '', end = ''} = {}) => {
    const code = number.trim().toLowerCase(), name = customer.trim().toLowerCase();
    return orders.filter(order => order.number.toLowerCase().includes(code) && order.customer.toLowerCase().includes(name)
      && (!orderStatus || status(order) === orderStatus) && (!currency || order.currency === currency)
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
  // shortcut: 演示身份在本地模拟收款来源，正式接入时使用后端判断结果。
  const receiptSource = (order,permissions,salesId,previous = null) => {
    if (!order || order.closed) return null;
    const own = permissions.create && order.salesId === salesId;
    if (previous) return own && previous.source === 'sales' && previous.status === 'rejected' ? 'sales' : null;
    return permissions.finance ? 'finance' : own ? 'sales' : null;
  };
  const skuLine = (product, currency, previous = {}) => ({
    source:'sku', sku:product.id, name:product.name, spec:product.spec, unit:product.unit,
    scale:product.scale, version:product.productVersion, skuVersion:product.skuVersion, stock:product.stock,
    qty:previous.qty ?? '1', note:previous.note ?? '',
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
    if (!draft.customer.trim()) errors.customer = '请填写客户名称。';
    if (!draft.rows.length) errors.rows = '请先选择商品，或手动添加商品信息。';
    draft.rows.forEach((row,i) => {
      if (!row.name.trim()) errors[`name-${i}`] = '请填写商品名称。';
      if (decimal(row.qty,row.scale) == null || decimal(row.qty,row.scale) <= 0n) errors[`qty-${i}`] = `数量须大于 0，最多 ${row.scale} 位小数。`;
      if (decimal(row.price,6) == null) errors[`price-${i}`] = '单价必填、非负，最多 14 位整数和 6 位小数。';
      if (!row.confirmed) errors[`confirm-${i}`] = '成交币种已变化，请核对本行单价并确认。';
    });
    if (tax(draft) == null) errors.taxInput = draft.invoice === 'rate' ? '税点须为 0～100，最多两位小数。' : '税额须非负，最多两位小数。';
    return errors;
  };
  function number(currency, now, sequence) {
    if (sequence > 999) throw new Error('本日演示流水已满，请改日再试。');
    const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
    const [year,month,day] = date.split('-');
    return `SO-${currency === 'TWD' ? Number(year) - 1911 : year}${month}${day}-${String(sequence).padStart(3,'0')}`;
  }
  host.OrderModel = {decimal, round, sum, line, sale, tax, receipts, costs, status, filterOrders, filterReviews, filterAccounts, receiptSource, skuLine, settlement, validateDraft, number};
})(typeof window === 'undefined' ? module.exports : window);
