# 产品概览

## 定位

「築綠 MINI ERP」面向实际经营中的商品维护与销售报价，逐步承接官网内容、团队权限和密码库等配套能力。本仓库定义产品需求、页面与交互，正式实现分别由 `mini-erp-api` 和 `mini-erp-web` 承担。

## 当前范围

| 模块 | 业务内容 | 设计资料 |
| --- | --- | --- |
| 商品管理 | 类目、商品档案、结构化规格、SKU、单位、采购价、售价、图片、人工库存与快照 | [需求与 V8 验收](../requirements/product-management/product-management-design.md) |
| 销售管理 | 报价、个人与公共模板、优惠、客户版、历史快照与转单状态 | [需求与 V14 验收](../requirements/sales-management/quotation-implementation-plan.md) |
| 销售管理 | 订单归属、四类建单、逐笔收款、成本归集、采购关联及财务完结 | [订单首轮规划](../requirements/sales-management/order-management-plan.md)、[订单交互原型](../../prototypes/index.html#order/list)，含待确认规则 |
| 财务管理 | 订单收款审核、收款账户与成本项配置；订单详情内确认人民币结算及利润 | [收款审核原型](../../prototypes/index.html#finance/reviews)与同一[订单规划](../requirements/sales-management/order-management-plan.md)；不含账户余额、资金流水或提成发放 |
| 团队管理 | 销售员与代理档案、一对多归属、逐销售员分配配置、可选账号绑定及代理本人查看「我的销售」 | [档案实施方案](../requirements/team-management/salesperson-agent-implementation-plan.md)、[UI 规范](../requirements/team-management/salesperson-agent-ui-spec.md)、[交互原型](../../prototypes/index.html#team/salespeople) |
| 官网管理 | 独立维护对外展示的商品、多语言内容与图片附件 | 暂无独立设计文档或原型 |
| 系统管理 | 团队角色权限，以及采用独立认证的密码库 | 暂无独立设计文档或原型 |

## 明确边界

- 库存由人工按 SKU 设置当前数量，不含仓库、库存流水、自动扣减或预占。
- 内部商品与官网商品独立维护，目前不自动同步。
- 采购与销售参考价独立设置 CNY 或 TWD，不自动换汇；每张报价仅使用一种币种。
- 历史报价通过快照保留商品资料，报价行另存成交相关信息。
- 订单已提供[交互原型](../../prototypes/index.html#order/list)，正式功能由实现项目承担。报价转单承接原快照与成交条件，保存成功后锁定报价并可返回关联订单；取消或失败不锁定。
- 订单整单同币种，按订单币种收款，客户应收为总售价加税金；成本及内部结算统一 CNY，财务手填不含税结算金额，税金不参与利润，参考汇率不自动改写收入。采购成本归集为订单成本后只扣一次；额外完结条件及编号细节仍为订单规划中的待确认建议。
- 团队管理目前只设计档案及配置，不扩展其他业务的关联与流程；销售员提成基数统一为利润，最多归属一位代理，两个代理分配比例按销售员分别设置，尚未实现实际计提与发放。

## 设计交付

先确认业务需求、流程、字段和权限，再验证原型，随后由前后端项目实现并联调。设计交付包括需求与验收口径、交互原型和受影响的设计规范；后端开发与接口文档由 `mini-erp-api` 维护。

当前页面入口见 [原型工作区](../../prototypes/index.html)，页面归属见 [信息架构](information-architecture.md)。入口提供欢迎页与统一业务侧栏，商品、报价、订单、财务审核与配置、团队档案在同一页面切换。原型使用演示数据，设计验收口径不等同于正式环境的完成状态。
