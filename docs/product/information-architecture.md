# 信息架构

## 业务模块与页面

[功能需求索引](../requirements/README.md)按业务职责拆分。下表中间一列链接到对应的功能需求，右侧列出原型入口与设计状态。

| 模块 | 页面与需求 | 原型入口与设计状态 |
| --- | --- | --- |
| 商品管理 | [商品档案](../requirements/product-management/product-catalog.md)、商品详情、新增与编辑、规格组合、SKU、图片、[库存](../requirements/product-management/inventory.md) | [商品 V8](../../prototypes/product-management/product/index.html) |
| 商品管理 | [商品分类、计量单位](../requirements/product-management/categories-and-units.md) | 同一商品 V8 工作区内切换 |
| 销售管理 | [报价列表](../requirements/sales-management/quotation-implementation-plan.md)、详情、新增、修改、复制、[个人与公共模板](../requirements/sales-management/quotation-templates.md) | [报价 V14](../../prototypes/sales-management/quotation/index.html) |
| 销售管理 | [客户版预览与截图](../requirements/sales-management/customer-quotation.md) | 报价工作区内预览；[长页样稿](../../prototypes/sales-management/quotation/customer-preview.html) |
| 销售管理 | [订单列表](../requirements/sales-management/order-management-plan.md)、[新建](../requirements/sales-management/order-creation.md)与详情；[收款](../requirements/finance-management/receipt-review.md)、[成本](../requirements/finance-management/order-costs.md)、关联采购、[完结](../requirements/finance-management/order-posting.md)、未完结取消及备注维护 | [订单原型](../../prototypes/index.html#order/list)、[需求说明](../requirements/sales-management/order-management-plan.md)；本轮取消及正式商品锁定／备注维护仅文档交接，不新增菜单，UI 待同步 |
| 销售管理 | [问题订单](../requirements/sales-management/problem-order-management-plan.md)独立列表、新建／编辑、详情、问题原因与人民币损失／[赔付](../requirements/finance-management/problem-compensation.md) | [问题订单原型](../../prototypes/index.html#order/problem-orders)、[需求与交互交接](../requirements/sales-management/problem-order-management-plan.md)；原订单仅只读关联 |
| 财务管理 | [收款审核](../requirements/finance-management/receipt-review.md)、[收款账户](../requirements/finance-management/receipt-accounts.md)、[成本项配置](../requirements/finance-management/order-costs.md) | [审核](../../prototypes/index.html#finance/reviews)、[账户](../../prototypes/index.html#finance/accounts)、[成本项](../../prototypes/index.html#finance/cost-items)，与订单共用会话数据 |
| 财务管理 | 独立[采购报销](../requirements/finance-management/purchase-reimbursements.md)列表、财务核对、凭证补正、本人进度与实付回执 | [报销单](../../prototypes/index.html#finance/reimbursements)；仅采购报销已确认完整，核对通过后生成付款单交付款管理执行，其他报销后续另定 |
| 财务管理（首轮闭环设计） | [公司 CNY 账户](../requirements/finance-management/company-accounts.md)、[付款管理](../requirements/finance-management/payments.md)、[CNY 资金流水](../requirements/finance-management/funds-ledger.md)、[订单完结记录](../requirements/finance-management/order-posting.md)及公司最终利润、[销售提成、代理佣金](../requirements/finance-management/commissions.md)、[销售薪资](../requirements/finance-management/monthly-payouts.md#销售薪资)、[代理发放](../requirements/finance-management/monthly-payouts.md#代理发放) | [财务闭环计划](../requirements/finance-management/finance-management-plan.md)，内部仅 CNY；完结在[现有订单详情](../../prototypes/index.html#order/list)执行，财务侧提供公司账户、独立报销单、付款、资金流水（单列表，无页签）、销售提成、代理佣金与两类发放入口，可点击范围见[UI 说明](../requirements/finance-management/finance-ui-spec.md) |
| 采购管理 | [独立采购](../requirements/purchasing-management/purchase-orders.md)、[供应商](../requirements/purchasing-management/suppliers.md)、唯一审批及付款约定，付款／[验收／发票](../requirements/purchasing-management/purchase-fulfillment.md)分别跟进；可选订单关联 | [采购与供应商主需求](../requirements/purchasing-management/purchase-supplier-management-plan.md)汇总功能入口，[流程](../workflows/purchase-to-payment.md)说明衔接；已有[采购单](../../prototypes/index.html#purchasing/purchases)和[供应商](../../prototypes/index.html#purchasing/suppliers)入口，本轮不改 UI |
| 团队管理 | [销售员列表](../requirements/team-management/salespeople.md)、详情、新增与编辑、启停、自身提成比例、所属代理及本销售员的两个代理分配比例 | [销售员原型](../../prototypes/index.html#team/salespeople)、[UI 与前端规范](../requirements/team-management/salesperson-agent-ui-spec.md) |
| 团队管理 | [代理列表](../requirements/team-management/agents.md)、详情、新增与编辑、启停、关联销售员名单及逐人分配配置展示 | [代理原型](../../prototypes/index.html#team/agents)，同一团队工作区 |
| 团队管理 | [代理本人当前销售名单](../requirements/team-management/my-salespeople.md)及两个分配比例只读；订单查询按冻结代理归属另判 | [我的销售](../../prototypes/index.html#team/my-salespeople)保留当前名单；相关历史订单从已有订单列表回查，权限仅文档交接 |
| 官网管理 | 官网商品、多语言内容、图片 | 暂无独立设计文档或原型 |
| 系统管理 | 团队、[角色权限](../requirements/system-management/access-control.md)、密码库 | [角色与数据范围](../requirements/system-management/access-control.md)沿用现有授权能力，系统登录和密码库暂无独立设计文档或原型 |

## 权限范围与现有入口

销售角色在已有订单入口仅查本人订单及完整成本利润依据，关联采购只读回查；采购发起人、财务和管理员可维护采购。代理从已有订单入口只读查看冻结归属本代理的订单明细、成本和利润，“我的销售”当前名单不限制旧单归属。销售薪资在原入口提供本人只读工资和发放记录；余额、资金流水及他人当前提成比例须另有对应权限，可由财务配置。资金来源回查不能绕过他人订单限制，不增加独立员工或代理财务门户。

财务、管理员均可承担审核、完结、采购审批、报销核对、工资复核、付款及损失赔付额度确认；同账号自审须先切换到财务／管理员角色，不合并全部角色能力。管理员维护基本工资、比例及代理归属，销售离职停用不迁移历史订单或利润分配，本版无接管功能。完整规则见[跨模块角色与数据范围](../requirements/system-management/access-control.md)；本轮不改菜单、路由或原型，入口权限与角色切换需后续同步 UI。

供应商新增、修改及启停按对应权限控制，建档必须填齐收款资料，停用不阻断已有业务；关联采购全部付款、验收和票据核对完成后订单才可完结。采购人由系统记录，不另设负责人关系。采购取消在现有采购列表／详情内操作，按已确认条件执行，保留关联历史并排除无业务已取消采购的完结阻塞；无 SKU 手工明细数量最多两位小数、单位选填，不新增入口。供应商改收款资料时确认同步已生成未付款单；公司资金充足，不增加筹资或补充资金前置；本轮不改 UI。

## 导航原则

- [原型工作区](../../prototypes/index.html) 默认显示欢迎页，通过固定侧栏切换业务原型；这是演示入口，不承担正式登录或业务统计。
- 商品、销售、财务与团队业务页共用同一个应用外壳，主区域直接渲染页面，不嵌套预览框架。未设计的模块暂不加入菜单。
- 顶部栏通栏显示，左侧仅一条业务侧栏；桌面通过边缘圆形按钮收起为模块图标栏，点击模块图标可访问子菜单。窄屏由顶部按钮打开完整覆盖菜单。浏览器边栏不属于原型界面。
- 菜单使用 Hash 路由，支持刷新与浏览器前进后退；详情和编辑通过业务页内操作进入，暂不提供独立地址。离开未保存草稿时先确认，取消后保留页面、地址和草稿。
- 模块内及跨模块切换保留已模拟保存的数据与筛选，整页刷新恢复样例。商品与团队的演示数据独立维护；报价仅在显式转单时向订单传递快照并回写状态，订单与财务共用会话数据。
- 客户版采用独立长页版式，操作工具栏位于单据正文之外。
- 需求与历史版本从「设计资料」访问；历史版本归档在各原型的 `history/`，不作为默认实施入口。旧的模块 `index.html` 转到新入口，业务主体仍以商品 V8、报价 V14 为基准。
- 新增页面先明确所属模块，只有产生实际设计内容时才建立目录。
- 订单与财务使用同一模块根节点和业务记录。完结位于订单详情，财务审核核对同一收款记录，进入订单时同步所属菜单。采购与供应商规则按采购模块各功能文档交接，资金、提成及发放按财务计划交接，原型是否符合最新规则需独立核对。
- 下一阶段页面归属及依赖见[财务分阶段交付](../requirements/finance-management/finance-delivery.md)。现有收款账户保留为服务商提供的客户汇款账户，另设公司 CNY 资金账户；审核客户付款不记公司流水，订单详情将完结与入账分开，手动或完结满 10 天自动入账才加余额并计提，入账前可改财务数据留痕，入账后锁定；相关入口已随首轮设计加入，建议口径有明确标记，正式权限沿用现有系统；可操作和未完成范围见 UI 说明。
- 团队管理已接入统一工作区，详情和编辑沿用所属列表地址；代理名单进入销售员时同步菜单，并提供返回原代理入口。业务档案归本模块维护，现有登录账号与角色权限仍归系统管理。

- 页面面包屑统一采用「模块 › 所属列表 › 当前页」；父级返回沿用草稿保护，报价模板保留个人 / 公共范围，当前项不可点击。完整命名与视觉约定见[统一面包屑](../../DESIGN.md#32-统一面包屑)。

- 销售提成与代理佣金按各自菜单核对订单应得／已发净额及差额，销售提成不提供逐单手工纳入。基本工资直接在销售员现有提成配置区维护；销售薪资在上月订单入账完成后、次月 15 日前由月度任务生成，任务失败时在原页面提供“手动生成工资”补缺，复用同一规则，已有工资不重建。代理独立月结，付款管理执行整单全额支付。新订单只在创建时承接已保存团队比例；无新增配置或任务管理菜单，完整规则见[提成到发放](../workflows/commission-to-payout.md)，本轮仅文档交接。

- 原「提成与佣金」已拆分为财务管理下的「销售提成」（`#finance/sales-commissions`）与「代理佣金」（`#finance/agent-commissions`）两个独立菜单，各自独立查询、分页与跟进，不再设页面内切换页签；旧 `#finance/commissions` 地址兼容转向销售提成。销售工资仅基本工资＋上月订单提成；代理佣金独立结算。工资与佣金按次月 15 日整单全额发放，11 月完结对应 12 月 15 日、12 月对应次年 1 月 15 日；入账在完结后 10 天，工资生成安排在上月订单入账完成后、15 日前；采购部分支付规则保留。

- [付款管理](../../prototypes/index.html#finance/payments)内设「付款汇总」「员工报销」「采购货款」「订单赔付」「员工薪资」「代理佣金」。后两项分别执行销售工资和代理月度佣金发放。侧栏「代理佣金」保留逐单计提查询，侧栏「报销单」保留采购报销核对。

- 最新问题损失从独立“问题订单”处理，默认公司承担；原订单移除损失调整、处理差额及提成／佣金退回快捷入口，只读展示原完结、关联问题及处理后经营结果。销售提成不再因问题损失自动追回；例外需扣仅在问题单记录金额及依据，不自动执行。原币只溯源、无汇率，人民币确认损失与实际赔付分别影响经营结果和资金，赔付可在付款管理的「付款汇总」及「订单赔付」页签执行，使用同一付款记录。

- 问题订单归销售管理，列表地址 `#order/problem-orders`，共用 `#erp-order-prototype` 根节点与会话边界，不复制订单或建立外币资金账；导航、草稿保护、跨入口赔付及多端布局按现行需求验收，本轮不验证 UI。
