# 财务 UI 与交互设计

[需求设计文档索引](../README.md) · [财务管理与跨模块结算](finance-management-plan.md)

原需求更新于 2026-12-11。本文描述现行设计交接目标，采购与供应商业务口径以[独立主需求](../purchasing-management/purchase-supplier-management-plan.md)为准；财务资金及订单自身规则分别见[财务需求](finance-management-plan.md)、[订单需求](../sales-management/order-management-plan.md)，跨模块顺序见[采购流程](../../workflows/purchase-to-payment.md)。

本轮只清理文档，不修改或验证 UI；页面入口、交互目标与实际原型完成状态分别记录。历史方案、演示与验证见[财务归档](../../history/finance-prototype-records.md)。

## 页面范围与入口

| 工作区入口 | 页面职责与交互目标 |
| --- | --- |
| [订单列表](../../../prototypes/index.html#order/list) | 正常完结、采购、成本、原最终利润；问题单只读关联摘要，不提供旧损失调整或提成退回 |
| [问题订单](../../../prototypes/index.html#order/problem-orders) | 销售管理独立菜单；关联订单、问题原因、原币溯源、人民币损失与赔付，默认公司承担，见[问题订单需求](../sales-management/problem-order-management-plan.md) |
| [收款账户](../../../prototypes/index.html#finance/accounts) | 服务商汇款资料与启停，历史收款保留快照 |
| [收款审核](../../../prototypes/index.html#finance/reviews) | 核对原币收款、凭证与最后保存版本 |
| [成本项配置](../../../prototypes/index.html#finance/cost-items) | 人工成本分类，保留系统采购成本项 |
| [采购单](../../../prototypes/index.html#purchasing/purchases) | 明细、三种垫付方式、采购业务审批、拆分锁定、采购变更、验收及发票匹配 |
| [报销单](../../../prototypes/index.html#finance/reimbursements) | 独立采购报销列表、财务核对、凭证补正、实付进度与回执；员工仅查看本人 |
| [付款管理](../../../prototypes/index.html#finance/payments) | 保留四页签；付款单汇总展示“问题订单赔付”类型及来源回查，不另加赔付侧栏或报销核对 |
| [供应商](../../../prototypes/index.html#purchasing/suppliers) | 联系及收款资料、启停和历史快照；权限、建档必填、停用及收款资料修改时同步未付款单的确认交互见[供应商档案](../purchasing-management/suppliers.md) |
| [公司账户](../../../prototypes/index.html#finance/company-accounts) | CNY 账户及期初、启停、余额核对与账户流水 |
| [资金流水](../../../prototypes/index.html#finance/ledger) | 实际 CNY 收支、凭证、来源、更正及真实退回 |
| [销售提成](../../../prototypes/index.html#finance/sales-commissions) | 逐单销售净提成、完结月份、计划发放月份、已发状态及关联工资单 |
| [代理佣金](../../../prototypes/index.html#finance/agent-commissions) | 逐单代理转分 A1、公司分配 A2、佣金合计、两个月份及关联佣金结算单 |
| [销售薪资](../../../prototypes/index.html#finance/payroll)、[代理发放](../../../prototypes/index.html#finance/agent-payouts) | 月度任务读取销售员基本工资自动生成，任务失败时手动补生成缺失工资；查看、复核及整单发放保留，代理佣金独立月结 |

## 按操作查交互

| 功能需求 | 业务边界 |
| --- | --- |
| [客户收款与财务审核](receipt-review.md) | 订单详情登记原币付款，财务审核同一笔记录。只更新有效收款和订单进度。 |
| [服务商收款账户](receipt-accounts.md) | 配置服务商提供的客户汇款账户，控制启停并保留历史收款快照。 |
| [成本项配置与订单成本](order-costs.md) | 财务配置成本项。关联采购验收通过时计入订单成本，实付时记录公司支出。 |
| [订单完结与独立入账](order-posting.md) | 在订单详情确认结算与成本。完结只保存预览，手动或满 10 个自然日入账才更新资金、计提并锁定。 |
| [公司 CNY 账户与启账](company-accounts.md) | 维护内部账户、期初及余额，核对启账截止时间和历史收支，区分服务商收款账户。 |
| [资金流水、更正与退款](funds-ledger.md) | 按业务动作核对公司资金，保留发生日和入账日，区分系统误录与真实退款。 |
| [采购报销](purchase-reimbursements.md) | 采购审批通过后，按实际垫付生成报销单。财务核对凭证、金额及员工，通过后生成员工付款单，实付回写原报销。 |
| [付款管理与供应商应付](payments.md) | 按已批准的来源生成付款单。员工报销与供应商直付共同核销一条采购应付，实付才出账。 |
| [销售提成、代理佣金与利润计算](commissions.md) | 入账按订单快照计提。销售净提成和代理佣金分别查询，前者关联工资单，后者关联代理结算单。 |
| [销售薪资与代理发放](monthly-payouts.md) | 按完结月归集已入账提成，次月 15 日分别整单发放。任务失败只补缺失工资，生成不出账。 |
| [问题订单赔付](problem-compensation.md) | 按问题单确认额度执行 CNY 赔付。两个入口共用同一付款，实付扣余额，不重复计损。 |
| [采购单 UI 与交互](../purchasing-management/purchase-ui-spec.md) | 核对采购表单、三项进度、异常、取消与解除订单关联的页面反馈。 |
| [供应商档案](../purchasing-management/suppliers.md) | 维护往来与收款资料，确认是否同步已生成未付款单，保留已付快照和停用前的业务。 |
| [跨模块角色与数据范围](../system-management/access-control.md) | 按当前角色和业务归属判定查询、维护、审批及支付权限，区分当前关系与历史快照。 |

报销单作为独立业务页接入 `#finance/reimbursements`，与付款管理并列于财务管理；复用标准页头、面包屑、顶部栏、单一侧栏、公共日期区间和主题，不建立第二套应用外壳、员工应付或核销菜单。当前已确认完整的报销范围仅为采购报销，其他类型后续另定，不提供通用报销创建或类型入口。详情及编辑从所属列表进入，刷新返回列表。已模拟保存数据及筛选仅在当前会话保留，刷新恢复样例。

## 设计评审样例

以下是设计验收目标，不表示原型已通过本轮检查。

- 采购 100 CNY＝员工已垫付 30＋公司直付供应商 70：报销核对后生成员工付款 30；供应商 70 按采购约定执行。两路实付共同核销同一应付，报销不重复增加供应商已收，成本按来源只计一次。
- 服务商人民币结算 2,200，确认采购及其他成本 1,500＋100，提成前利润 600；按财务计划当前建议的 10%／20%／5% 基数算例，最终销售 48、代理 42、公司 510。中间精度与小额舍入目标统一见[提成计算](commissions.md)，亏损及零利润已确认销售／代理金额均为 0，分配基数的其余建议状态保持。
- 未完结订单取消：销售收款审批全部作废留痕，内部账户不因该动作变化；采购独立继续或取消，可显式解除已取消订单关联，保留原资金和来源历史。

## 工作区与权限

页面按[角色和数据范围](../system-management/access-control.md#页面可见性与身份切换)裁剪字段和操作。

所有分区沿用现有根节点、Token、原生控件及共享模态。未保存编辑关闭／跨模块先确认，取消保留页面、地址和内容；刷新接入浏览器原生提醒。模态支持焦点管理、Tab 和 Esc；失败保留输入，成功显示持久状态。窄屏表格只在容器内滚动。

采购付款计算在 `closure/procurement-model.js`，UI 在 `closure/procurement.js`，复用既有 `FinanceModel` 精确金额及公司入账、账户、流水能力；前者先于演示数据，后者先于财务及订单工作区加载。无新增运行依赖或正式业务接口。

## 设计验收与验证边界

现行验收目标见[财务验收索引](finance-management-plan.md#10-验收场景)、[采购与供应商主需求第 6 节](../purchasing-management/purchase-supplier-management-plan.md#6-验收口径) P01～P35，以及[订单验收](../sales-management/order-management-plan.md#设计验收口径)。审批前收款修改、停用代理不挂新单、手工采购两位小数、供应商未付款资料同步确认、完结后十天自动入账、入账前修改留痕／入账后锁定、亏损两类提成为零及次月 15 日发放均按现行文档交接，需后续分别验证。

本轮仅检查文档一致性、引用、归档完整性及原型文件未变。此前本地模型、浏览器、布局、导航和 UI 测试结果均已移至[财务归档](../../history/finance-prototype-records.md)，不代表新规则已实现、已联调或已验收。

## 财务验收

| 编号 | 场景 | 预期结果 |
| --- | --- | --- |
| F25 | 保存失败、凭证失败、过期数据、付款结果不明 | 不产生半笔资金或错误已付；保留输入，结果不明先核对原支付，不盲目重付 |
| F26 | 桌面、窄屏、键盘、深浅主题及草稿保护 | 符合统一工作区；宽表自身滚动；离开取消保留地址及输入，焦点可恢复 |
