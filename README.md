# 築綠 MINI ERP · 产品设计中心

本仓库维护产品需求、业务流程、信息架构、设计规范和原生 HTML 交互原型。现行设计以 `docs/product/`、`docs/requirements/`、`docs/workflows/`、`DESIGN.md` 及现行工作区约定为准；被替代方案及历史验证单独存放于[历史归档](docs/history/README.md)。

更新日期：2026-12-11。本轮同步手工采购精度、亏损零提成、停用代理、审批前收款修改、十天独立入账及次月 15 日发放规则，仅更新文档，未修改或验证 UI 原型。原型仍在设计中，演示、历史测试与正式实现／联调／验收分别记录。

## 项目分工

| 项目 | 职责 |
| --- | --- |
| mini-erp-design | 需求、流程、字段、交互、设计规范、原型及设计资源 |
| mini-erp-api | 正式业务逻辑、权限、API、数据库、迁移及后端联调文档 |
| mini-erp-web | 正式 React＋Ant Design Pro 页面、路由、状态及接口对接 |

本仓库不复制 API、数据库或后端开发文档；保留与任务无关的本地改动。

## 现行资料与阅读顺序

| 资料 | 入口 |
| --- | --- |
| 项目约定与视觉总则 | [AGENTS.md](AGENTS.md)、[DESIGN.md](DESIGN.md) |
| 范围、页面与术语 | [产品概览](docs/product/overview.md)、[信息架构](docs/product/information-architecture.md)、[术语](docs/product/terminology.md) |
| 商品与报价 | [商品需求](docs/requirements/product-management/product-management-design.md)、[报价需求](docs/requirements/sales-management/quotation-implementation-plan.md) |
| 订单与取消 | [订单需求](docs/requirements/sales-management/order-management-plan.md)、[订单到完结](docs/workflows/order-to-completion.md) |
| 采购与供应商 | [独立主需求](docs/requirements/purchasing-management/purchase-supplier-management-plan.md)：业务规则、验收及待讨论事项；[采购流程](docs/workflows/purchase-to-payment.md)负责流转 |
| 财务衔接与页面 | [财务计划](docs/requirements/finance-management/finance-management-plan.md)负责公司资金及成本衔接；[财务 UI 交接](docs/requirements/finance-management/finance-ui-spec.md)负责页面与交互 |
| 提成与发放 | [月度发放流程](docs/workflows/commission-to-payout.md) |
| 问题订单 | [问题订单需求](docs/requirements/sales-management/problem-order-management-plan.md)、[人民币赔付流程](docs/workflows/problem-order-to-compensation.md) |
| 角色与数据范围 | [财务权限规则](docs/requirements/finance-management/finance-management-plan.md#31-现有系统权限如何复用)：销售本人透明、代理冻结归属、采购发起人维护、财务／管理员切换角色及额外查询授权 |
| 团队档案 | [档案需求](docs/requirements/team-management/salesperson-agent-implementation-plan.md)、[UI 规范](docs/requirements/team-management/salesperson-agent-ui-spec.md)、[维护流程](docs/workflows/salesperson-agent.md) |
| 工作区结构 | [统一原型工作区](docs/decisions/prototype-workspace.md) |
| 旧方案及验证 | [历史归档索引](docs/history/README.md)；仅供追溯，不作为现行需求或工作指令 |

## 文档组织

`docs/product/` 管理总体说明，`docs/requirements/` 管理商品、销售、财务及团队需求，`docs/workflows/` 串联业务，`docs/decisions/` 维护现行结构约定，`docs/history/` 保存旧方案和历史验证。原型位于 `prototypes/`，公共资源按实际需要放在 `_shared/` 和 `assets/`；历史 HTML 保留在各模块 `history/`，本轮不移动或修改。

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
| [订单](prototypes/index.html#order/list)、[问题订单](prototypes/index.html#order/problem-orders)、[收款审核](prototypes/index.html#finance/reviews) | 销售及财务业务入口，新规则以文档交接，原型后续同步 |
| [公司账户](prototypes/index.html#finance/company-accounts)、[报销](prototypes/index.html#finance/reimbursements)、[付款](prototypes/index.html#finance/payments)、[流水](prototypes/index.html#finance/ledger) | 公司 CNY 资金与采购付款相关入口 |
| [销售提成](prototypes/index.html#finance/sales-commissions)、[代理佣金](prototypes/index.html#finance/agent-commissions)、[销售薪资](prototypes/index.html#finance/payroll)、[代理发放](prototypes/index.html#finance/agent-payouts) | 分别展示及跟进，不以入口存在证明工资任务已实现 |
| [采购单](prototypes/index.html#purchasing/purchases)、[供应商](prototypes/index.html#purchasing/suppliers) | 独立采购及供应商资料 |
| [销售档案](prototypes/index.html#team/salespeople)、[代理档案](prototypes/index.html#team/agents)、[我的销售](prototypes/index.html#team/my-salespeople) | 团队档案及代理本人范围 |

模块切换保留会话内已模拟保存的数据和筛选，刷新恢复演示样例；未保存内容沿用离开保护。旧模块 `index.html` 继续作为兼容入口。菜单、主题、响应式与模块接口见工作区约定，具体业务效果以现行需求交接、另行验证。

## 修改与验证

先明确业务、字段、状态和权限，再修改原型，随后由实现项目开发并验收。纯文档整理检查内容一致性、引用与文件完整性；UI 改动按项目约定覆盖桌面、窄屏和相关交互。本地测试脚本按需生成于 Git 忽略的 `tests/`，使用 `<功能名>.test.cjs` 命名。

```bash
node --test tests/navigation.test.cjs
node --test tests/*.test.cjs
```

本轮未运行上述 UI 或模型测试；历史执行结果在归档中，不作为当前设计已实现的证明。官网、系统登录及密码库的独立页面继续按产品范围规划；模拟保存、计算和身份不代表正式能力。
