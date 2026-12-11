# 问题订单修订与历史验证

归档日期：2026-12-11。本文仅保存修订过程、旧方案及历史检查，**不作为现行需求、实施指令或本轮验收证明**。旧记录中“本次／当前／已通过”等均指原记录时点，可能已被后续规则替代。

现行入口见[产品概览](../product/overview.md)；全部归档见[归档索引](README.md)。旧结构建议中的 AGENTS／DESIGN 样例同样只供追溯，不得当作现行工作指令。

## 记录 1：问题订单原型历史验证记录

来源：[现行文件](../requirements/sales-management/problem-order-management-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:problem-order-prototype-records.md:1 -->
本轮交互原型已完成本地模型校验（`tests/problem-order-model.test.cjs`、`tests/commission-model.test.cjs`）、工作区导航校验（`tests/navigation.test.cjs`）及 Chromium 浏览器回归（`tests/problem-order-ui.test.cjs`、`tests/commission-ui.test.cjs`、`tests/finance-ui.test.cjs`、`tests/source-payment-entries.test.cjs`），覆盖无汇率双币种独立录入、默认公司承担与原提成不变、原订单与提成页旧调整／追回入口移除、新增损失不重复计损／实付不重复扣利润、付款管理“付款单”汇总跨入口分笔执行与保留前导零、线下补记与结果待核对保护、例外扣成拦截结案、权限隔离，以及 `1920 × 1080`、`390 × 844`、深浅主题、键盘焦点与草稿离开保护（0 脚本错误、无整页横向溢出）。本次验证基于本地演示数据，不代表正式后端接口、并发控制、权限服务、真实银行付款或自动扣薪已联调实现。
<!-- /archive-record:problem-order-prototype-records.md:1 -->

## 记录 2：整理前的修订追加说明

来源：[现行文件](../requirements/sales-management/problem-order-management-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:problem-order-prototype-records.md:2 -->
## 问题订单：问题、损失与人民币赔付

更新日期：2026-12-10。状态：交互原型已接入统一工作区（`#order/problem-orders`）并通过本地模型、导航与浏览器验收；正式前后端、银行付款、权限服务与自动扣薪均由实现项目另行承接。

本文件替代此前“在原订单完结分区调整损失、按利润变化自动重算人员提成、从订单或提成页登记追回”的方案。问题订单的主要目的是记录订单问题、原因和损失，默认全部由公司承担，销售提成扣除仅保留例外业务入口。
<!-- /archive-record:problem-order-prototype-records.md:2 -->

## 记录 3：已归档的旧说明与验证

来源：[现行文件](../workflows/problem-order-to-compensation.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:problem-order-prototype-records.md:3 -->
问题订单规划归“销售管理”，列表地址 `#order/problem-orders`，尚未修改菜单、路由或原型；详情／编辑从列表进入，刷新回问题列表，沿用工作区草稿与会话规则。后续 UI 验证需覆盖新导航、公司默认承担、无汇率输入、不重复计损与支付、异常及权限，并检查桌面、窄屏与主题。正式资金及并发由实现项目验收，本次仅验证文档。
<!-- /archive-record:problem-order-prototype-records.md:3 -->

## 记录 4：移出的旧实施说明及验证

来源：[现行文件](../product/information-architecture.md)。以下仅为整理前历史内容。

<!-- archive-record:problem-order-prototype-records.md:4 -->
- 问题订单已接入销售管理菜单与统一工作区（`#order/problem-orders`），共用 `#erp-order-prototype` 根节点与会话数据，不复制订单或新建外币资金账；原型验证已覆盖导航、草稿离开保护、跨入口赔付回写及多端布局，不代表正式后端或银行联调通过。
<!-- /archive-record:problem-order-prototype-records.md:4 -->
