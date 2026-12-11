# 历史设计与验证归档

归档日期：2026-12-11。本目录保存被替代方案、修订追加说明、原型演示及历史验证。归档仅供追溯，不覆盖现行需求；其中“当前／已实现／已通过”等均指记录当时，不能作为现行 UI、正式实现或验收的证明。本轮未修改 UI 原型。

| 归档 | 内容 | 现行依据 |
| --- | --- | --- |
| [订单](order-prototype-records.md) | 原第 14～24 节、旧金额表单、采购门槛、尺寸演变及测试 | [订单需求](../requirements/sales-management/order-management-plan.md) |
| [财务](finance-prototype-records.md) | 手工工资、历史提成核对、旧发放和旧原型样例及验证；已撤销 F27 留于此 | [财务计划](../requirements/finance-management/finance-management-plan.md)、[采购与供应商主需求](../requirements/purchasing-management/purchase-supplier-management-plan.md)、[发放流程](../workflows/commission-to-payout.md) |
| [报价](quotation-prototype-records.md) | 转单与选品调整、旧图片／列宽／备注布局及测试 | [报价需求](../requirements/sales-management/quotation-implementation-plan.md) |
| [团队](team-prototype-records.md) | 旧默认比例、身份样例与浏览器验证 | [团队需求](../requirements/team-management/salesperson-agent-implementation-plan.md) |
| [问题订单](problem-order-prototype-records.md) | 修订说明和既往模型／浏览器检查 | [问题订单需求](../requirements/sales-management/problem-order-management-plan.md) |
| [工作区](workspace-change-records.md) | 外壳、导航、菜单和交接变更，原 README 演示说明 | [工作区约定](../decisions/prototype-workspace.md) |
| [结构原始建议](project-structure-proposal.md) | 原目录方案和 AGENTS／DESIGN 草案，只供追溯 | [README](../../README.md)、[AGENTS](../../AGENTS.md) |
| [旧订单调整验证](legacy-order-adjustment-validation.md) | 已废止的订单内损失重算及提成退回记录 | [问题订单需求](../requirements/sales-management/problem-order-management-plan.md) |
| [权限旧方案](access-control-before-20261211.md) | 本轮确认前的订单与代理限制、参考采购价限制，以及财务／出纳互斥演示；仅供追溯 | [财务权限规则](../requirements/finance-management/finance-management-plan.md#31-现有系统权限如何复用)、[订单需求](../requirements/sales-management/order-management-plan.md) |
| [采购闭环旧方案](procurement-completion-before-20261211.md) | 先完结后完成采购、供应商旧待定项及负责人双关系的整理前记录 | [采购与供应商主需求](../requirements/purchasing-management/purchase-supplier-management-plan.md) |

## 旧方案与现行规则的关系

| 归档中的旧方案 | 现行规则入口 |
| --- | --- |
| 独立税前 CNY 收入与实际到账分别填写 | 财务计划 D1：内部统一采用服务商实际人民币结算，税金用于溯源 |
| 历史采购门槛及先完结后采购方案 | 按最新订单 P5：有关联采购时须付款、验收、票据全部闭环后才可完结；无采购不强制造单 |
| 每一步提成舍入到分 | 财务第 6.2 节：中间六位，最终人员应得两位，公司按最终应得求差 |
| 手工纳入／生成正常工资、历史提成补录 | 正常月度任务自动生成，任务失败后按同规则手动补缺，次月整单全额发放；本期无历史提成补录 |
| 原订单损失调整、利润变动后自动追回 | 独立问题单默认公司承担，原提成不自动重算，例外扣成仅待处理 |
| 默认补零比例、完结前手工确认比例 | 建档明确设置，0% 须显式填写；建单读取并冻结，完结不补录 |
| 无取消路径、取消后解锁报价或强制取消采购 | 订单取消永久终态、收款审批作废、报价仍锁定；采购独立并可解除关联留痕 |
| 销售成本利润另限管理、参考采购价仅管理可见 | 销售本人订单成本利润依据完整可查，商品档案参考采购价向销售开放，仍不进入客户版 |
| 代理只有当前名单、财务／出纳互斥 | 代理可查冻结归属订单成本利润，历史不迁移；财务／管理员可兼任全部已列操作，自审须切换角色 |

现行文档继续明确保留尚未确认的业务事项，归档整理不补造审批、字段规则、负利润处理、工资任务细节或正式实现结论。
