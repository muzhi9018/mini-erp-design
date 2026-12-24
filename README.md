# 築綠 MINI ERP · 产品设计中心

本仓库交付**产品需求设计文档**和 **UI 交互原型**。需求文档明确业务规则和验收标准，原型让评审者按角色操作并核对结果。被替代的方案及历史验证见[历史归档](docs/history/README.md)。

使用 Codex、Antigravity、DeepSeek Harness 或其他 AI 工具时，统一遵循根目录 [AGENTS.md](AGENTS.md) 中的[设计交付边界](AGENTS.md#设计交付边界)和[审查标准](AGENTS.md#一致性审查与优先级)。若工具未自动加载项目规则，在其项目配置中指向此文件。

## 项目分工

| 项目 | 职责 |
| --- | --- |
| mini-erp-design | 需求、流程、字段、交互、设计规范、原型及设计资源 |
| mini-erp-api | 正式业务逻辑、权限、API、数据库、迁移及后端联调文档 |
| mini-erp-web | 正式 React＋Ant Design Pro 页面、路由、状态及接口对接 |

本仓库不复制 API、数据库或后端开发文档；保留与任务无关的本地改动。

## 现行资料与阅读顺序

从[需求设计文档索引](docs/requirements/README.md)按功能查找业务规则、页面交互与验收场景，或先查看[跨模块业务边界](docs/requirements/README.md#跨模块业务边界)。

| 资料 | 入口 |
| --- | --- |
| 项目约定与视觉总则 | [协作规范](AGENTS.md)、[设计系统](DESIGN.md)、[原型 UI 实施规范](DESIGN.md#附录-原型-ui-实施规范) |
| 范围、页面与术语 | [产品概览](docs/product/overview.md)、[信息架构](docs/product/information-architecture.md)、[术语](docs/product/terminology.md) |
| 开发落地与验收 | [分期执行方案](docs/decisions/delivery-plan.md)、[逐份需求与正式项目实现对照](docs/decisions/requirement-coverage.md) |
| 商品与报价 | [商品需求](docs/requirements/product-management/product-management-design.md)、[报价需求](docs/requirements/sales-management/quotation-implementation-plan.md) |
| 订单与取消 | [订单需求](docs/requirements/sales-management/order-management-plan.md)、[订单到完结](docs/workflows/order-to-completion.md) |
| 采购与供应商 | [采购与供应商](docs/requirements/purchasing-management/purchase-supplier-management-plan.md)、[采购单 UI](docs/requirements/purchasing-management/purchase-ui-spec.md)、[采购流程](docs/workflows/purchase-to-payment.md) |
| 财务衔接与页面 | [财务计划](docs/requirements/finance-management/finance-management-plan.md)负责公司资金及成本衔接；[财务 UI 交接](docs/requirements/finance-management/finance-ui-spec.md)负责页面与交互 |
| 提成与发放 | [提成与利润计算](docs/requirements/finance-management/commissions.md)、[薪资与代理发放](docs/requirements/finance-management/monthly-payouts.md)、[月度发放流程](docs/workflows/commission-to-payout.md) |
| 问题订单 | [问题订单需求](docs/requirements/sales-management/problem-order-management-plan.md)、[人民币赔付流程](docs/workflows/problem-order-to-compensation.md) |
| 角色与数据范围 | [跨模块角色与数据范围](docs/requirements/system-management/access-control.md)说明销售本人订单、代理历史归属、采购维护、角色切换及额外查询授权 |
| 团队档案 | [档案需求](docs/requirements/team-management/salesperson-agent-implementation-plan.md)、[UI 规范](docs/requirements/team-management/salesperson-agent-ui-spec.md)、[维护流程](docs/workflows/salesperson-agent.md) |
| 工作区结构 | [统一原型工作区](docs/decisions/prototype-workspace.md) |
| 旧方案及验证 | [历史归档索引](docs/history/README.md)；仅供追溯，不作为现行需求或工作指令 |

## 文档组织

`docs/product/` 管理总体说明，`docs/requirements/` 按商品、销售、采购、财务、团队及系统权限组织需求，`docs/workflows/` 串联业务，`docs/decisions/` 维护现行结构约定，`docs/history/` 保存旧方案和历史验证。原型位于 `prototypes/`，公共资源按实际需要放在 `_shared/` 和 `assets/`。历史 HTML 保留在各模块 `history/`。

现行文档中的“已确认”与“建议／待定”分别标明。亏损订单两类提成记录 0；停用代理不挂新单；未审批收款可改，完结后独立入账。普通字段与附件不新增限制，代理公司分配基数等未另确认内容保留原建议，例外责任执行后续设计，不由旧演示值补成正式规则。

## 查看原型

在仓库根目录执行：

```bash
python3 -m http.server 8787 --bind 127.0.0.1
```

访问[统一工作区](http://127.0.0.1:8787/prototypes/)。原型采用原生 HTML／CSS／JavaScript 和演示数据，无需安装依赖或构建；业务页在一套顶部栏和侧栏中切换，不嵌套 iframe。

| 原型入口 | 内容 |
| --- | --- |
| [商品](prototypes/index.html#product/catalog)、[分类](prototypes/index.html#product/categories)、[单位](prototypes/index.html#product/units) | 商品 V8、SKU、图片及人工库存 |
| [报价](prototypes/index.html#quotation/list)、[模板](prototypes/index.html#quotation/templates)、[客户版样稿](prototypes/sales-management/quotation/customer-preview.html) | 报价 V14、优惠及客户版 |
| [订单](prototypes/index.html#order/list)、[问题订单](prototypes/index.html#order/problem-orders)、[收款审核](prototypes/index.html#finance/reviews) | 订单创建、收款、完结与入账、问题处理及赔付 |
| [公司账户](prototypes/index.html#finance/company-accounts)、[报销](prototypes/index.html#finance/reimbursements)、[付款](prototypes/index.html#finance/payments)、[流水](prototypes/index.html#finance/ledger) | 公司 CNY 资金与采购付款相关入口 |
| [销售提成](prototypes/index.html#finance/sales-commissions)、[代理佣金](prototypes/index.html#finance/agent-commissions)、[销售薪资](prototypes/index.html#finance/payroll)、[代理发放](prototypes/index.html#finance/agent-payouts) | 分别展示及跟进，不以入口存在证明工资任务已实现 |
| [采购单](prototypes/index.html#purchasing/purchases)、[供应商](prototypes/index.html#purchasing/suppliers) | 独立采购及供应商资料 |
| [销售档案](prototypes/index.html#team/salespeople)、[代理档案](prototypes/index.html#team/agents)、[我的销售](prototypes/index.html#team/my-salespeople) | 团队档案及代理本人范围 |

模块切换保留会话内已模拟保存的数据和筛选，刷新恢复演示样例；未保存内容沿用离开保护。旧模块 `index.html` 继续作为兼容入口。菜单、主题、响应式与模块接口见工作区约定，具体业务效果以现行需求交接、另行验证。

## 修改与验证

按[修改与验证规范](AGENTS.md#修改与验证)选择检查范围。纯文档调整检查内容一致性、引用与文件完整性。原型改动在浏览器核对相关交互及桌面、窄屏布局。导航改动须运行第一条命令，第二条供需要全量回归时使用。本地测试脚本按需生成于 Git 忽略的 `tests/`，使用 `<功能名>.test.cjs` 命名。

```bash
node --test tests/navigation.test.cjs
node --test tests/*.test.cjs
```

官网、系统登录及密码库的独立页面继续按产品范围规划。原型使用演示数据，设计评审结果不代表正式功能已实现、联调或验收。
