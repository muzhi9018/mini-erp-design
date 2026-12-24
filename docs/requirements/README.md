# 需求设计文档索引

2026-12-14 按功能整理，保留各文档原有的业务确认日期。

按业务对象查字段、权限、操作和验收，按[信息架构](../product/information-architecture.md)查页面入口。下表说明同一业务经过多个模块时，哪份文档负责哪一步。目录调整不改变菜单、审批节点或权限。

安排开发时，先查[需求与正式项目实现对照](../decisions/requirement-coverage.md)，再按[开发落地执行方案](../decisions/delivery-plan.md)核对任务依赖和分批验收条件。

[商品](#商品管理) · [销售](#销售管理) · [采购](#采购管理) · [财务](#财务管理) · [团队](#团队管理) · [权限](#系统管理) · [验收与决策](#验收与决策)

## 跨模块业务边界

| 场景 | 业务起点 | 关联结果与限制 |
| --- | --- | --- |
| 选品、套模板、复制报价 | [商品档案](product-management/product-catalog.md)维护当前资料，[模板](sales-management/quotation-templates.md)按当前 SKU 和售价校验 | [复制报价](sales-management/quotation-implementation-plan.md)的保留行沿用原快照和单价。[历史快照](product-management/product-snapshots.md)不含当前库存，选品不扣库存 |
| 报价转单与取消 | [建单](sales-management/order-creation.md)承接原快照、两级优惠及成交条件，创建成功才锁报价 | [订单取消](sales-management/order-management-plan.md#104-未完结订单取消与关联处理)作废本单收款，保留历史及报价锁定。[采购](purchasing-management/purchase-orders.md)独立处理，可显式解除已取消订单的关联 |
| 客户付款与公司收入 | [收款审核](finance-management/receipt-review.md)核对原币应收，按订单币种累计 | [完结](finance-management/order-posting.md)保存结算和成本预览。独立入账才按服务商实际 CNY 结算金额更新余额、收入流水和计提 |
| 采购付款与成本 | [采购审批](purchasing-management/purchase-orders.md)锁定垫付与直付拆分。[报销](finance-management/purchase-reimbursements.md)核对通过才生成关联报销单的付款单，直付按阶段关联采购单 | [实付](finance-management/payments.md)核销同一应付。[验收](purchasing-management/purchase-fulfillment.md)按来源计一次成本。无订单采购属于公司内部支出，关联采购须付款、验收、核票均完成且无待处理变更或差异才允许订单完结 |
| 人员配置与发放 | [销售档案](team-management/salespeople.md)维护当前归属、比例与基本工资，订单冻结适用身份和比例 | [入账计提](finance-management/commissions.md)按完结月份归属。[生成工资](finance-management/monthly-payouts.md)时读取基本工资，代理独立月结。实付不重复扣订单利润 |
| 损失和赔付 | [问题订单](sales-management/problem-order-management-plan.md)确认新增 CNY 损失，原币只溯源 | [实际赔付](finance-management/problem-compensation.md)记支出，不重复计损或覆盖原入账结果。例外扣销售提成只记录待处理决定 |
| 当前关系与历史访问 | [我的销售](team-management/my-salespeople.md)读取当前名单，历史订单按建单快照授权 | [角色与数据范围](system-management/access-control.md)控制跨模块回查。查询不自动授予修改、审核或付款权 |

## 验收与决策

[采购 P 系列](purchasing-management/purchase-supplier-management-plan.md#6-验收口径)、[财务 F 系列](finance-management/finance-management-plan.md#10-验收场景)和[团队 T 系列](team-management/salesperson-agent-implementation-plan.md#9-验收场景)保留原编号，由各功能文档维护预期结果。订单的 P1～P10 是[订单决策](sales-management/order-management-plan.md#确认记录与待定规则)，请与采购验收编号区分。原文中已有外部引用的部分章节保留旧节号，便于从设计规范及历史记录回查。

已确认、建议和待讨论事项沿用各功能原有标记。查阅[财务决策](finance-management/finance-management-plan.md#11-已确认决策与待定事项)时，注意区分已确认的精度与亏损规则和仍属建议的代理公司分配基数。设计验收目标不代表原型、正式实现或联调已经完成。旧方案见[历史归档](../history/README.md)。

## 商品管理

| 功能需求 | 业务边界 |
| --- | --- |
| [商品管理](product-management/product-management-design.md) | 维护内部商品和选品资料，向报价、订单提供可追溯的商品快照。 |
| [商品分类与计量单位](product-management/categories-and-units.md) | 分类决定查询范围，单位描述计量含义，数量精度随 SKU 保存。 |
| [商品档案、规格与 SKU](product-management/product-catalog.md) | 维护商品与图片，选择规格组合，设置 SKU 精度、采购价和售价，控制选品与删除。 |
| [SKU 人工库存](product-management/inventory.md) | 按 SKU 设置当前绝对数量，校验精度与版本。报价、建单和采购均不自动改变库存。 |
| [商品版本与历史快照](product-management/product-snapshots.md) | 商品版本决定快照复用，单据另存成交条件。转单继承报价快照，历史图片和精度保持不变。 |
| [商品 V8 界面与视觉验收](product-management/product-ui-spec.md) | 核对分类、单位、商品档案、SKU 和库存的页面布局及交互尺寸。 |

关联流程见[商品维护到客户报价](../workflows/product-to-quotation.md)。

## 销售管理

| 功能需求 | 业务边界 |
| --- | --- |
| [报价单](sales-management/quotation-implementation-plan.md) | 维护同币种报价、两级优惠、编号、复制与转单锁定。历史行沿用冻结的单价和快照。 |
| [报价模板](sales-management/quotation-templates.md) | 维护个人和公共模板，按当前 SKU 校验可用性及售价，区分初始化与替换草稿。 |
| [客户版报价单](sales-management/customer-quotation.md) | 预览、历史查看和截图共用长页正文，按报价归属读取，不向客户展示内部操作。 |
| [报价 V14 界面与视觉验收](sales-management/quotation-ui-spec.md) | 核对报价列表、编辑、详情、选品及优惠交互。模板与客户版各自维护专用布局。 |
| [订单管理](sales-management/order-management-plan.md) | 确定归属、状态和正式单修改边界，处理未完结取消，保留报价、收款和采购的历史关系。 |
| [新建订单与报价转单](sales-management/order-creation.md) | 按来源确定可改字段，保存商品快照、客户资料、税金与正式单号。成功转单才锁定报价。 |
| [问题订单与损失确认](sales-management/problem-order-management-plan.md) | 关联原订单，确认新增人民币损失、赔付额度和例外责任。原币只溯源，既有利润和提成快照保留。 |

关联流程包括[订单创建到完结与入账](../workflows/order-to-completion.md)和[问题订单到人民币赔付](../workflows/problem-order-to-compensation.md)。

## 采购管理

| 功能需求 | 业务边界 |
| --- | --- |
| [采购与供应商主需求](purchasing-management/purchase-supplier-management-plan.md) | 采购可以独立发生。采购审批决定金额和付款条件，财务负责报销核对、付款与核销。 |
| [采购单、审批与取消](purchasing-management/purchase-orders.md) | 维护采购明细及可选的订单关联，锁定垫付与公司直付拆分，控制变更、取消及下游单据。 |
| [供应商档案](purchasing-management/suppliers.md) | 维护往来与收款资料，确认是否同步已生成未付款单，保留已付快照和停用前的业务。 |
| [收货验收、核票与采购完成](purchasing-management/purchase-fulfillment.md) | 分开跟进付款、验收和票据。按来源归集成本，判断关联订单何时可以完结。 |
| [采购单 UI 与交互](purchasing-management/purchase-ui-spec.md) | 核对采购表单、三项进度、异常、取消与解除订单关联的页面反馈。 |

关联流程见[采购审批到付款核销](../workflows/purchase-to-payment.md)。

## 财务管理

| 功能需求 | 业务边界 |
| --- | --- |
| [财务管理与跨模块结算](finance-management/finance-management-plan.md) | 区分原币收款、公司 CNY 资金、成本与经营结果，按来源追溯收入、付款及人员应付。 |
| [服务商收款账户](finance-management/receipt-accounts.md) | 配置服务商提供的客户汇款账户，控制启停并保留历史收款快照。 |
| [客户收款与财务审核](finance-management/receipt-review.md) | 订单详情登记原币付款，财务审核同一笔记录。只更新有效收款和订单进度。 |
| [成本项配置与订单成本](finance-management/order-costs.md) | 财务配置成本项。关联采购验收通过时计入订单成本，实付时记录公司支出。 |
| [订单完结与独立入账](finance-management/order-posting.md) | 在订单详情确认结算与成本。完结只保存预览，手动或满 10 个自然日入账才更新资金、计提并锁定。 |
| [公司 CNY 账户与启账](finance-management/company-accounts.md) | 公司 CNY 账户按核定期初启账，保留期初调整和余额核对，与服务商收款账户分开维护。 |
| [资金流水、更正与退款](finance-management/funds-ledger.md) | 按业务动作核对公司资金，保留发生日和入账日，区分系统误录与真实退款。 |
| [报销管理（F2 采购报销）](finance-management/purchase-reimbursements.md) | 报销管理独立维护报销单。F2 仅支持采购报销，按批准的实际垫付额自动生成报销单。财务核对凭证、金额及员工，通过后生成直接关联报销单的统一付款单，实付回写原报销。 |
| [付款管理与供应商应付](finance-management/payments.md) | 统一付款单直接关联来源单据。供应商应付按已审批采购单汇总，采购报销和供应商直付按实付净额共同核销，实付才出账。 |
| [问题订单赔付](finance-management/problem-compensation.md) | 按问题单确认额度执行 CNY 赔付。两个入口共用同一付款，实付扣余额，不重复计损。 |
| [销售提成、代理佣金与利润计算](finance-management/commissions.md) | 入账按订单快照计提。销售净提成和代理佣金分别查询，前者关联工资单，后者关联代理结算单。 |
| [销售薪资与代理发放](finance-management/monthly-payouts.md) | 按完结月归集已入账提成，次月 15 日分别整单发放。任务失败只补缺失工资，生成不出账。 |
| [财务 UI 与交互设计](finance-management/finance-ui-spec.md) | 查找财务菜单、关联业务页面与共同交互要求，按功能核对页面状态和角色差异。 |
| [财务分阶段交付](finance-management/finance-delivery.md) | 保留 F0～F5 的交付顺序、职责和采购付款交接清单，区分设计目标与正式验收。 |

关联流程见[计提到月度发放](../workflows/commission-to-payout.md)。

## 团队管理

| 功能需求 | 业务边界 |
| --- | --- |
| [团队档案与账号绑定](team-management/salesperson-agent-implementation-plan.md) | 区分销售员、代理和登录账号，维护绑定与启停，控制敏感字段和变更记录。 |
| [销售档案与逐人配置](team-management/salespeople.md) | 维护销售员资料、基本工资、自身提成和所属代理的两项分配比例，记录改绑历史。 |
| [代理档案与关联名单](team-management/agents.md) | 管理代理基本资料和当前关联销售员名单。分配比例按销售员配置，不给代理设置统一比例。 |
| [我的销售](team-management/my-salespeople.md) | 代理只读查看当前名单及两项分配比例，历史订单按创建时冻结的代理归属另查。 |
| [团队管理 UI 与前端实施规范](team-management/salesperson-agent-ui-spec.md) | 共用布局、编辑控件、权限裁剪、冲突处理及窄屏反馈。 |

关联流程见[档案与归属维护](../workflows/salesperson-agent.md)。

## 系统管理

| 功能需求 | 业务边界 |
| --- | --- |
| [跨模块角色与数据范围](system-management/access-control.md) | 按当前角色和业务归属判定查询、维护、审批及支付权限，区分当前关系与历史快照。 |

这里只列已有的跨模块授权规则。系统登录、密码库及官网管理尚无独立需求文档。
