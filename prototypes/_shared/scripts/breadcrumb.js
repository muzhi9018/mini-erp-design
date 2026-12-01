(function (host) {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  host.ERPBreadcrumb = items => `<nav class="erp-page-crumb" aria-label="面包屑"><ol>${items.map((item,index) => `<li>${index === items.length - 1 ? `<span aria-current="page">${escape(item.label)}</span>` : item.control || `<span>${escape(item.label)}</span>`}</li>`).join('')}</ol></nav>`;
})(typeof window === 'undefined' ? module.exports : window);
