# 需求与正式项目实现对照

2026-12-14 · [开发落地执行方案](delivery-plan.md) · [需求设计文档索引](../requirements/README.md)

逐项列出 38 份现行需求的代码依据、需要补齐的业务结果和验收入口。先看“交付任务”定位[首批任务](delivery-plan.md#首批任务)或[后续批次](delivery-plan.md#后续批次)，再打开对应需求查字段和预期。下表的验收编号沿用原文，采购 P01～P35 与订单决策 P1～P10 分开。

按文档统计，11 份复验，10 份补齐，11 份新增，6 份随批。一份主需求可以涉及多个任务，文档数量不能用来推算开发完成率。

## 核对基线

| 来源 | 版本与检查范围 |
| --- | --- |
| mini-erp-design | `e4878e5` 及核对时工作区的订单列表快捷操作、问题单原订单选择器两处需求补充。原型只供设计参考 |
| mini-erp-api | `develop@0389f7f`。查 `src/main/java/com/muzhi/minierp/` 下的业务入口、校验、服务和业务对象。下表服务名省略 `ServiceImpl`，例如 `sales/SalesOrder` 对应 `service/sales/impl/SalesOrderServiceImpl.java` |
| mini-erp-web | `develop@18c1085`。查 `config/routes.ts`、`src/pages/`、`src/services/`、角色切换入口和权限判断。下表页面路径相对 `src/pages/`，具体文件名在相应模块内查找 |

**复验**表示两端已有相应代码，需验证业务结果。**补齐**表示已见部分链路，有明确差异或缺少下游。**新增**表示本次检查范围内未找到相应正式业务入口。**随批**表示界面规范或组织性文档随所属功能验收。表内“未见”仅针对以上源码范围，不推断其他分支或部署环境。未执行正式应用、数据库或浏览器联验。

## 商品管理

| 需求 | 处置 | API 现状 | Web 现状 | 复验或补齐内容 | 交付任务与验收 |
| --- | --- | --- | --- | --- | --- |
| [商品管理](../requirements/product-management/product-management-design.md) | 复验 | product/Product、ProductSku 已有商品与选品查询 | product-manager 与 website-config 分开 | 保持内外商品独立，检查商品页采购价授权和选品裁剪 | A1 · 商品 1～34 |
| [商品分类与计量单位](../requirements/product-management/categories-and-units.md) | 复验 | product/ProductCategory、ProductUnit | product-category、product-unit | 树范围、引用保护、单位不决定 SKU 精度 | A1 · 商品 1、10、28 |
| [商品档案、规格与 SKU](../requirements/product-management/product-catalog.md) | 复验 | product/Product、ProductSku 有规格组合、图片、两类参考价 | product/create、CombinationPicker、SkuTable | CNY／TWD 采购价与售价各自维护，校验 SKU 精度及停用、删除 | A1 · 商品 2～4、8～9、19～20、22～25、27、29～33 |
| [SKU 人工库存](../requirements/product-management/inventory.md) | 复验 | product/ProductSku.setStock 按版本和精度设置 | StockModal.tsx | 旧版本提交失败，零库存可报价和建单，采购不自动改库存 | A1、C1 · 商品 5～7 |
| [商品版本与历史快照](../requirements/product-management/product-snapshots.md) | 复验 | product/ProductSnapshot.getOrCreate、readForDocument | product/detail、报价和订单详情 | 同版本复用，改价、改图、停用后原单仍可追溯，库存不进快照 | A1 · 商品 11～18、21、26 |
| [商品 V8 界面与视觉验收](../requirements/product-management/product-ui-spec.md) | 随批 | 复用商品资料与校验 | product-manager/product 含编辑、图片与批量填写组件 | 对照 V8 验证桌面、窄屏、弹窗、错误与键盘操作 | A1 · 商品 34 |

## 销售管理

| 需求 | 处置 | API 现状 | Web 现状 | 复验或补齐内容 | 交付任务与验收 |
| --- | --- | --- | --- | --- | --- |
| [报价单](../requirements/sales-management/quotation-implementation-plan.md) | 复验 | sales/Quotation 有归属、优惠、复制及转单后编辑限制 | sales-manager/quotation 含编辑、复制和转单入口 | 校验两级优惠、编号、保存冲突、创建人及成功后锁定 | A1 · 报价业务验收 |
| [报价模板](../requirements/sales-management/quotation-templates.md) | 复验 | sales/QuotationTemplate 有可见范围和可用性检查 | quotation-template、TemplateChooser | 套用读取现行售价，检查失效行修复和权限 | A1 · 模板业务验收 |
| [客户版报价单](../requirements/sales-management/customer-quotation.md) | 复验 | 复用 sales/Quotation 预览与详情 | QuotationPaper.tsx 含截图模式 | 长备注全显，检查内部字段、访问权限及缓存 | A1 · 客户版业务验收 |
| [报价 V14 界面与视觉验收](../requirements/sales-management/quotation-ui-spec.md) | 随批 | 复用报价与选品结果 | QuotationEditor、SkuPicker、DiscountControl | 对照 V14 复验列表、编辑、预览及响应式布局 | A1 · V14 规格 |
| [订单管理](../requirements/sales-management/order-management-plan.md) | 补齐 | sales/SalesOrder 有列表、详情、建单及收款状态，未见取消和备注维护 | sales-manager/order 列表行现有详情入口 | 补取消作废、原报价锁定回查、备注留痕、快捷操作与采购独立处理 | A3、A5、C4、R2 · 订单验收 · F46、F48、F49、F50 |
| [新建订单与报价转单](../requirements/sales-management/order-creation.md) | 补齐 | sales/SalesOrder 有 directItems、quotationItems、applyOwnership | order/create 含 SKU、自填、混合及转入 | 修正客户必填、订单编号上限和停用代理，复验转单优惠、税金、切换币种及失败恢复 | A1、A2 · 建单验收 |
| [问题订单与损失确认](../requirements/sales-management/problem-order-management-plan.md) | 新增 | 未见问题单与损失确认业务 | 未见问题单路由 | 新建、处理、确认、关联原单与例外决定，确认损失不扣资金 | G1、G2 · 问题单设计验收 |

## 采购管理

| 需求 | 处置 | API 现状 | Web 现状 | 复验或补齐内容 | 交付任务与验收 |
| --- | --- | --- | --- | --- | --- |
| [采购与供应商主需求](../requirements/purchasing-management/purchase-supplier-management-plan.md) | 新增 | 未见独立采购业务入口 | 未见采购路由 | 核对发起人、关联订单销售、财务与管理员范围及自审切换 | C1～C4 · 采购验收 · P21、P22 |
| [采购单、审批与取消](../requirements/purchasing-management/purchase-orders.md) | 新增 | 现有销售订单不承担采购审批 | 未见采购单表单和审批 | 可独立采购或关联一单，补编号、明细、拆分、审批、变更与取消 | C1、C4 · P01、P02、P03、P05、P14、P15、P19、P20、P27、P28、P29、P30、P31、P32、P33、P35、F28、F29、F35 |
| [供应商档案](../requirements/purchasing-management/suppliers.md) | 新增 | 未见供应商档案业务 | 未见供应商页面 | 收款资料必填、停用保留在途业务、确认同步范围与历史保护 | C1、C2 · P23、P24、P25、P34 |
| [收货验收、核票与采购完成](../requirements/purchasing-management/purchase-fulfillment.md) | 新增 | finance/OrderCost 有采购来源概念，未见验收核票业务 | 未见三项进度及异常跟进 | 接入收货、票据与成本，未满足条件不能完结 | C3、C4、R1 · P06、P07、P16、P26、F34A |
| [采购单 UI 与交互](../requirements/purchasing-management/purchase-ui-spec.md) | 随批 | 依赖采购状态和操作范围 | 未见采购交互入口 | 检查拆分、付款条件、变更、取消与解除关联反馈 | C1～C4 · 采购 UI 规格 |

## 财务管理

| 需求 | 处置 | API 现状 | Web 现状 | 复验或补齐内容 | 交付任务与验收 |
| --- | --- | --- | --- | --- | --- |
| [财务管理与跨模块结算](../requirements/finance-management/finance-management-plan.md) | 补齐 | finance 包已有收款、配置、成本及完结 | finance-manager 下有收款审核、账户、成本项 | 按 D1～D8 财务决策核对原币、CNY、成本和人员应付 | F0～F5 · 财务验收 |
| [服务商收款账户](../requirements/finance-management/receipt-accounts.md) | 复验 | finance/PaymentAccount 有筛选、启停和版本核对 | finance-manager/payment-account | 三项独立筛选、前导零、停用与历史快照，不承载公司余额 | A4、B1 · 配置验收 |
| [客户收款与财务审核](../requirements/finance-management/receipt-review.md) | 补齐 | finance/OrderPayment 有登记、通过、驳回与补正 | PaymentModal、payment-review、Voucher | 补审批前修改及版本记录、过期审核拒绝、取消联动作废 | A4、A5 · 收款验收 · F01、F02、F47 |
| [成本项配置与订单成本](../requirements/finance-management/order-costs.md) | 补齐 | finance/CostItem、OrderCost 已有配置和人工项 | cost-item、CostModal | 补采购验收来源、同源去重、手工成本与实际支出区分 | A3、C3、R1 · 成本验收 · F07、F09、F10 |
| [订单完结与独立入账](../requirements/finance-management/order-posting.md) | 补齐 | finance/OrderCompletion 有预览、确认和预览变化检查 | CompletionModal 与订单详情 | 完结资格、待入账修订、到期处理、唯一入账及失败恢复 | A5、R1、R2 · 完结验收 · F03、F12、F23、F60 |
| [公司 CNY 账户与启账](../requirements/finance-management/company-accounts.md) | 新增 | PaymentAccount 用于客户收款，未见公司资金账户 | 未见内部账户启账页 | 按账户核定期初和截止时点，调整留痕，不迁移历史资金 | B1 · F04、F05 |
| [资金流水、更正与退款](../requirements/finance-management/funds-ledger.md) | 新增 | 未见公司资金流水及余额业务 | 未见流水查询 | 单列表查已入账收支、更正及真实退款，保留来源回查 | B2、R2、E2、G2 · F06、F22 |
| [采购报销](../requirements/finance-management/purchase-reimbursements.md) | 新增 | 未见采购报销业务 | 未见核对和「员工报销」页签 | 独立报销管理，F2 仅按实际垫付生成采购报销，核对通过后生成关联报销单的统一付款单，实付回写 | C2 · P04、P18、F33、F37、F40 |
| [付款管理与供应商应付](../requirements/finance-management/payments.md) | 新增 | OrderPayment 处理客户收款，未见对外付款及采购应付 | payment-review 用于客户收款审核 | 按采购单和批准版本汇总全额应付，直付按阶段生成关联采购单的统一付款单，两路按实际流水净额核销，保留结果待核对 | B2、C2、C4 · P08、P09、P10、P11、P12、P13、P17、F08、F11、F30、F31、F32、F34、F36、F38、F39 |
| [问题订单赔付](../requirements/finance-management/problem-compensation.md) | 新增 | 未见问题赔付和额度管理 | 未见问题单与付款双入口 | 付款共用额度，实付不重复确认损失 | G1、G2 · F20、F21、F41、F42、F43、F44、F45 |
| [销售提成、代理佣金与利润计算](../requirements/finance-management/commissions.md) | 补齐 | sales/SalesOrder 保存比例，finance/OrderCompletion 计算提成前利润 | 团队配置和订单利润可复用，未见计提明细 | 用冻结比例计提、区分净提成与佣金，确认 D4 剩余建议 | A2、R2 · F13、F14、F15、F15A、F16、F61 |
| [销售薪资与代理发放](../requirements/finance-management/monthly-payouts.md) | 新增 | 未见工资生成与代理月结 | 未见发放及本人查询 | 上月入账后生成，失败只补缺，整单支付及回执 | E1、E2 · F17、F18、F19、F51、F52、F53、F62 |
| [财务 UI 与交互设计](../requirements/finance-management/finance-ui-spec.md) | 随批 | 复用现有业务结果，按阶段扩展 | finance-manager 与订单详情已有部分页面 | 各批复验来源回查、权限、失败恢复、草稿和响应式 | F0～F5 · F25、F26 |
| [财务分阶段交付](../requirements/finance-management/finance-delivery.md) | 随批 | 由各业务承担 | 由各业务承担 | 每阶段核对进入条件、交付结果及未决事项 | F0～F5 · 交付门槛 |

## 团队管理

| 需求 | 处置 | API 现状 | Web 现状 | 复验或补齐内容 | 交付任务与验收 |
| --- | --- | --- | --- | --- | --- |
| [团队档案与账号绑定](../requirements/team-management/salesperson-agent-implementation-plan.md) | 补齐 | team/Salesperson、Agent、TeamProfileChange 有绑定、状态和变更 | team-manager 下有 Profiles、ProfilePicker、ChangeHistory | 保留档案与账号分离，补工资权限和历史归属回查，复验绑定冲突 | A2、A3、E1、E2 · T07、T08、T09、T10、T17、T18、T19、T20、T30、T31、T32 |
| [销售档案与逐人配置](../requirements/team-management/salespeople.md) | 补齐 | team/Salesperson.create 有零值初始化，未见基本工资 | model.ts 新建默认 0，ProfileEditor 有比例与代理 | 新增明确填比例，工资区分空与零，改绑不覆盖历史 | A2、E1 · T01、T03、T04、T06、T11、T12、T13、T14、T15、T21、T28、T29、T33 |
| [代理档案与关联名单](../requirements/team-management/agents.md) | 复验 | team/Agent 有档案、绑定、状态 | team-manager/agent、ProfileDetail | 代理无统一比例，停用保留已有关系并核对关联名单 | A2 · T02、T05、T16、T22 |
| [我的销售](../requirements/team-management/my-salespeople.md) | 复验 | team/Agent.mySalespeople | team-manager/my-salespeople | 当前名单只读，不返回工资，按历史归属另查订单 | A2、A3 · T23、T24、T25、T26、T27 |
| [团队管理 UI 与前端实施规范](../requirements/team-management/salesperson-agent-ui-spec.md) | 随批 | 依赖档案授权与版本结果 | ProfileEditor、Filters、PeopleTable | 补基本工资、空值和无权状态，核对冲突恢复及窄屏 | A2、A3 · 团队 UI 规格 |

## 系统管理

| 需求 | 处置 | API 现状 | Web 现状 | 复验或补齐内容 | 交付任务与验收 |
| --- | --- | --- | --- | --- | --- |
| [跨模块角色与数据范围](../requirements/system-management/access-control.md) | 补齐 | system/SysUser.changeCurrentRole 已有，订单查询分全部和本人销售 | src/components/RightContent/AvatarDropdown.tsx 和页面权限判断 | 补代理历史归属、本人完整利润依据、各项独立授权及跨角色回查验证 | A3 及各新增业务 · F24、F54、F55、F56、F57、F58、F59 |

## 优先修正的现有行为

| 代码核对点 | 已见行为及业务影响 | 最小复验动作 |
| --- | --- | --- |
| A1 · `OrderValidation`、`order/create/index.tsx` | 两端均在客户名称为空时阻止建单，影响直接建单和未填客户的报价转单 | 客户名称留空，其他必填项完整，两条路径均可保存 |
| A1 · `SalesOrderServiceImpl.nextSequence / lockQuotation` | 订单流水达到 999 后拒绝继续取号，已转报价再次提交会提示已生成。需区分同一次请求重试和另行转单 | 订单可取 1000，报价原上限保留。同一请求超时重试可找回原单，不能多建 |
| A2 · `TeamProfileValidation.configuration`、`SalespersonServiceImpl.create`、团队 `model.ts` | 配置整体省略时可以跳过比例校验，服务初始值及新建页面草稿均为 0。无法区分漏填和明确不计提 | 分别用无配置权限、留空和显式 0 新增，只有具备权限且明确填写时才允许保存 |
| A2 · `SalesOrderServiceImpl.applyOwnership` | 有代理编号时读取代理及比例，未见按代理启停状态排除。新单可能错误带入已停用代理 | 停用后直接建单及报价转单均应成功，本单无代理，旧单仍有原代理 |
| A3 · `SalesOrderServiceImpl.list / checkReadable`、`order/detail/index.tsx` | 当前判断区分全部订单和本人销售，代理筛选条件不能承担历史归属授权。成本与完结展示还受成本查询权限控制 | 两名代理改绑前后分别查列表、详情和成本。销售看全本人依据且不可越权 |
| A4 · `OrderPaymentServiceImpl.create / approve / reject`、`PaymentModal.tsx` | 当前能按驳回记录补正，未见待审修改与审核人所见版本的比对路径 | 同时打开登记与审核，改凭证后旧审核页不能直接通过 |
| A5 · `SalesOrderServiceImpl.refreshPaymentStatus`、`order/index.tsx` | 按有效金额决定收款中或待完结，列表行提供详情。未见取消终态与收款作废联动 | 取消与收款审核相遇时，终态不能被迟到操作改回，原报价仍锁定 |
| R1 · `OrderCompletionServiceImpl.checkCompletable / evaluate`、`CompletionModal.tsx` | 完结条件判断当前只看待完结，已有结算减成本的利润预览。未见全部待审、采购进度及独立入账检查 | 有效金额已收齐但仍有待审，或一张有效采购待票，均不得完结。清除阻断后只进入待入账 |
