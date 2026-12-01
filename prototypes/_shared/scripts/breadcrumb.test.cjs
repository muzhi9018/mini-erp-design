const assert = require('node:assert/strict');
const {test} = require('node:test');
const {ERPBreadcrumb} = require('./breadcrumb.js');

test('面包屑只标记最后一项为当前页，并保留现有父级返回控件', () => {
  const control='<button type="button" data-act="template-scope" data-id="public">报价模板</button>';
  const html=ERPBreadcrumb([{label:'销售管理'},{label:'报价模板',control},{label:'模板详情',control:'<button>不可点击的当前项</button>'}]);
  assert.match(html,/<nav class="erp-page-crumb" aria-label="面包屑"><ol>/);
  assert.ok(html.includes(control));
  assert.match(html,/<span aria-current="page">模板详情<\/span>/);
  assert.equal((html.match(/aria-current=/g)||[]).length,1);
  assert.equal(html.includes('不可点击的当前项'),false);
});

test('面包屑标签按纯文本转义', () => {
  const html=ERPBreadcrumb([{label:'模块 <script>'},{label:'"档案" & <img>'}]);
  assert.equal(html.includes('<script>'),false);
  assert.match(html,/模块 &lt;script&gt;/);
  assert.match(html,/&quot;档案&quot; &amp; &lt;img&gt;/);
});
