# 团队旧比例配置与历史验证

归档日期：2026-12-11。本文仅保存修订过程、旧方案及历史检查，**不作为现行需求、实施指令或本轮验收证明**。旧记录中“本次／当前／已通过”等均指原记录时点，可能已被后续规则替代。

现行入口见[产品概览](../product/overview.md)；全部归档见[归档索引](README.md)。旧结构建议中的 AGENTS／DESIGN 样例同样只供追溯，不得当作现行工作指令。

## 记录 1：团队 UI 历史验证与代理本人场景记录

来源：[现行文件](../requirements/team-management/salesperson-agent-ui-spec.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:1 -->
#### 7.1 本次原型验证记录

2026-12-01：15 项自动检查通过，`git diff --check` 通过，文档引用及工作区资源路径检查通过。

浏览器在 `1920 × 1080` 与 `390 × 844` 验证列表、详情和表单布局，页面宽度分别保持 1920px 与 390px；窄屏表单单列，保存栏在工作区底部可达，宽表在自身区域内滚动。本轮使用系统深色主题，浅色与高对比主题未单独实测。

已操作验证：独立销售员 / 代理建档、筛选无结果与重置、分页、不可用账号标记、账号同类占用提示、初始比例与未关联状态、更换代理需重填、两项 60% 配置、解除同时清空、原比例不变时改绑仍完整记录前后配置、普通资料维护保留比例、比例只读视角、仅代理权限不展开名单、停用关系保留、代理停用人数提示、启停反馈、保存失败保留输入、超时先查结果、版本冲突与取消读取、菜单和浏览器历史离开确认、折叠子菜单、刷新返回列表及原有商品 / 报价入口转向。已检查选择弹窗 Esc 与焦点恢复、窄屏菜单 Esc；检查时未见控制台警告或错误。

未在本轮穷举全部键盘 Tab 顺序、真实请求下的候选状态竞态、真实权限与并发；候选失效有本地演示分支和模型校验。浏览器原生刷新提醒受浏览器策略影响，自动检查只验证已接入提醒处理。正式联调仍需独立执行业务方案全部验收场景。

#### 7.2 代理本人场景补充验证

2026-12-01：新增「我的销售」本人列表后，最终检查包含 13 项工作区检查与 7 项模型检查，共 20 项通过，语法、差异空白和 48 个文档本地链接检查通过。

浏览器验证 `1920 × 1080` 与 `390 × 844`：页面宽度分别为 1920px 和 390px；窄屏表格可视宽 341px、内容宽 446px，横向滚动限定在表格容器内，键盘方向键可滚动。两个比例逐人展示，零值保留为 0%；页面没有新增、编辑、启停、改绑或管理详情入口。

已验证代理本人视角无需管理查询权限即可读取自己名单；模拟两个代理账号分别只显示各自销售，搜索其他代理销售不返回结果。未绑定账号、停用账号、查询失败分别展示对应状态；状态筛选、重置、身份切换清除旧结果、管理页面拒绝访问均符合本方案。账号同时关联销售档案时，本人范围仍由其代理档案确定。

已验证进入本人列表前的草稿取消保留、确认放弃后切换、菜单选中、刷新、浏览器前进后退、窄屏菜单 Esc，以及商品 / 报价旧入口转向。检查时未见控制台错误或警告。改绑后移出原代理名单、停用代理和重复账号绑定的拒绝分支由模型检查覆盖；真实认证、服务端字段裁剪和越权请求仍需在正式项目验证，原型内完整演示数据不构成安全隔离。


2026-12-01 主题修正补充：团队、商品与报价的页面 / 面板背景已统一为公共蓝灰色 Token，顶部可切换浅色与深色；本次已实测两种模式与 1920 × 1080 / 390 × 844。主题切换保留表单草稿和地址，刷新回到跟随系统；完整验证见[工作区主题记录](workspace-change-records.md#深色--浅色切换验证2026-12-01)。高对比主题仍未单独实测。
<!-- /archive-record:team-prototype-records.md:1 -->

## 记录 2：团队档案与订单快照演示补充记录

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:2 -->
### 2026-12-10 订单创建时的比例快照承接

本轮按后续设计任务，在新订单创建时显式读取当前会话已保存的团队绑定及比例：按账号定位唯一启用销售档案，以档案 ID 保存销售／代理身份、三个比例、销售档案版本和确认时间。团队未保存草稿不参与，修改关系和比例不回写已有订单；已保存订单保持原快照，当前不做历史提成补录或核对。为与原订单账号一致，补充 `sales.lin／S-001 林青／A-001 青禾代理` 演示档案，其余团队页面规则保留。正式认证身份、权限与历史版本由实现项目承担。流程及验证见[提成到发放](../workflows/commission-to-payout.md)。
<!-- /archive-record:team-prototype-records.md:2 -->

## 记录 3：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:3 -->
| 销售员提成比例 | 必填，0～100%，最多两位小数；新增默认 0% | 标明「0% 表示不计提销售员提成」 |
<!-- /archive-record:team-prototype-records.md:3 -->

## 记录 4：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:4 -->
| 销售员提成分配比例 | 有所属代理时必填，0～100%，最多两位小数；首次关联默认 0% | 该代理从本销售员的提成中取得的比例；不是销售员自身的提成比例 |
<!-- /archive-record:team-prototype-records.md:4 -->

## 记录 5：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:5 -->
| 公司利润分配比例 | 有所属代理时必填，0～100%，最多两位小数；首次关联默认 0% | 该代理在本销售员对应配置中从公司利润取得的比例 |
<!-- /archive-record:team-prototype-records.md:5 -->

## 记录 6：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:6 -->
- 销售员自身提成比例新增可预填 `0`；首次关联代理时，两项代理分配比例可预填 `0`。必填时用户清空属于缺失值，不能在保存时悄悄变回 `0`。零值和未填写分别展示。
<!-- /archive-record:team-prototype-records.md:6 -->

## 记录 7：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:7 -->
具备销售员新增权限但不具备比例维护权限时，销售员自身提成比例初始化为明确的 `0%`，所属代理留空，两项代理分配比例不适用；表单说明使用默认配置，后续由授权人员配置。新建代理没有比例字段。普通编辑只保存有权修改的字段，不能把隐藏比例清空，也不能通过解除代理绕过比例维护权限。
<!-- /archive-record:team-prototype-records.md:7 -->

## 记录 8：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:8 -->
| T15 | 无比例维护权限的用户新增档案 | 新销售员自身提成初始化为 0%，代理留空且两项比例不适用，由授权人员后续配置；新代理没有比例字段 |
<!-- /archive-record:team-prototype-records.md:8 -->

## 记录 9：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-ui-spec.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:9 -->
自身提成新增默认 `0`，提成基数固定显示「利润」。两个代理分配的来源不同，分别校验，`60% + 60%` 允许保存配置；本期不计算应付金额或组合提成。
<!-- /archive-record:team-prototype-records.md:9 -->

## 记录 10：已替代的默认比例及相关说明

来源：[现行文件](../requirements/team-management/salesperson-agent-ui-spec.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:10 -->
1. 选择弹窗按名称、电话、ID 搜索，候选仅启用代理；同名时依靠电话与 ID 区分。初次关联两项比例预填 `0`，由操作者确认。
<!-- /archive-record:team-prototype-records.md:10 -->

## 记录 11：已替代的默认比例及相关说明

来源：[现行文件](../workflows/salesperson-agent.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:11 -->
2. 新增销售员，填写姓名和基本资料；自身提成按利润配置，默认 0%。无配置权限时保留默认值，后续由授权人员处理。
<!-- /archive-record:team-prototype-records.md:11 -->

## 记录 12：已替代的默认比例及相关说明

来源：[现行文件](../workflows/salesperson-agent.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:12 -->
3. 可选所属代理，首次关联预填两个 0%，分别确认销售员提成分配与公司利润分配比例；不关联时两项不适用。
<!-- /archive-record:team-prototype-records.md:12 -->

## 记录 13：整理前的修订追加说明

来源：[现行文件](../requirements/team-management/salesperson-agent-implementation-plan.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:team-prototype-records.md:13 -->
## 销售员与代理档案实施方案

更新日期：2026-12-01。

本方案只设计「团队管理」中的销售档案、代理档案、归属关系和提成比例配置，以及业务档案与现有系统账号的可选绑定。销售员和代理各自拥有独立的业务身份，账号用于登录与权限。

已确认：销售员统一按利润配置提成比例；一位销售员最多归属一位代理，一位代理可有多位销售员；代理从销售员提成和公司利润中取得的两个分配比例，按每位销售员分别设置。其余字段、页面和操作规则为本次实施建议，供原型与正式开发采用；本文件不代表功能已经实现或验收。

本期不设计订单、采购、结算、工资发放、资金流水及其关联规则，不增加底薪、收款账户、应付金额、历史业绩或其他模块字段。数据库表、索引、SQL、迁移和正式 API 契约由 `mini-erp-api` 维护，本仓库只定义业务对象、字段含义与交互验收。

后续实际计提及发放见[财务闭环计划](../requirements/finance-management/finance-management-plan.md)（2026-12-04，待确认）。该计划复用本模块已确认的利润基数、逐销售员比例及独立业务身份。2026-12-10 本轮已补充订单创建时读取已保存团队配置的快照承接及相同身份样例；不向旧订单同步，详见文末补充及提成到发放流程。
<!-- /archive-record:team-prototype-records.md:13 -->
