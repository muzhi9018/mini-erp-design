# 统一原型工作区

更新日期：2026-12-11。本文维护现行工作区结构、路由、模块接口及验证要求；业务规则以对应现行需求与流程为准。本轮只整理文档，不修改 UI、导航或资源。

采购与供应商的功能需求见[采购模块索引](../requirements/purchasing-management/purchase-supplier-management-plan.md)，跨模块流转见[采购流程](../workflows/purchase-to-payment.md)，页面呈现见[采购单 UI](../requirements/purchasing-management/purchase-ui-spec.md)与[财务 UI](../requirements/finance-management/finance-ui-spec.md)。本轮仅调整文档归属及引用，现有采购／供应商入口、路由和资源保持。

历史结构调整、旧方案及检查结果已移至[工作区归档](../history/workspace-change-records.md)，不作为本轮实现或验收证明。

## 入口与页面

`prototypes/index.html` 从原型链接列表改为可交互应用入口：顶部品牌栏通栏显示，左侧保留一条业务侧栏，主区域显示选中页面。参考截图最左侧的蓝色浏览器边栏属于浏览器界面，不纳入原型。默认打开欢迎页，只列出已有业务原型。商品 V8 与报价 V14 的业务主体保持原有字段、演示数据、计算、操作及视觉规格。

| 地址片段 | 页面 |
| --- | --- |
| `#welcome` | 欢迎与业务快捷入口 |
| `#product/catalog` | 商品档案 |
| `#product/categories` | 商品分类 |
| `#product/units` | 计量单位 |
| `#quotation/list` | 报价单列表 |
| `#quotation/templates` | 报价模板，默认个人模板 |
| `#order/list` | 订单列表；新建和详情在页面内进入 |
| `#order/problem-orders` | 问题订单独立列表、新建／编辑、详情、财务确认与人民币赔付 |
| `#finance/reviews` | 收款审核 |
| `#finance/accounts` | 收款账户配置 |
| `#finance/cost-items` | 成本项配置 |
| `#finance/company-accounts` | 公司 CNY 账户及余额核对 |
| `#finance/reimbursements` | 独立采购报销列表、财务核对、补正与本人实付回执 |
| `#finance/payments` | 付款汇总（默认）、员工报销、采购货款、订单赔付、员工薪资、代理佣金六个同级页签 |
| `#finance/ledger` | CNY 资金流水及追溯 |
| `#finance/sales-commissions` | 销售提成逐单明细 |
| `#finance/agent-commissions` | 代理佣金逐单明细 |
| `#finance/payroll` | 销售薪资及发放单 |
| `#finance/agent-payouts` | 代理月度发放 |
| `#purchasing/purchases` | 最小采购单 |
| `#purchasing/suppliers` | 供应商及财务收款资料 |
| `#team/salespeople` | 销售档案 |
| `#team/agents` | 代理档案 |
| `#team/my-salespeople` | 代理本人只读查看我的销售及两个分配比例 |
| `#resources` | 需求文档、客户版样稿与历史版本 |

旧模块目录中的 `index.html` 保留为转向入口；历史文件和客户版长页样稿保持原样。报价内的客户版预览和截图暂时收起应用导航，通过原有返回按钮回到业务页面。

## 实现约定

- 使用原生 HTML、CSS、普通 JavaScript 脚本，无框架、构建或动态 `fetch` 加载。模块直接渲染到页面中的独立根节点，移除导出工具的 iframe、运行时及模块重复侧栏。
- 入口加载公共 Token、基础排版、业务页头 `page-header.css` 及面包屑 `breadcrumb.css / breadcrumb.js`；标准页头共用 [DESIGN.md 的统一规格](../../DESIGN.md#31-统一业务页头)，模块的样式继续按 `#erp-product-demo`、`#erp-quote-prototype` 、`#erp-team-prototype` 与 `#erp-order-prototype` 限定作用范围，外壳样式由 `prototypes/styles.css` 维护。
- `prototypes/app.js` 负责菜单、Hash 路由、选中态、焦点和窄屏菜单。模块脚本通过 `window.ERPModules` 暴露 `navigate`、`leave`、`isDirty`，业务页变化通过 `erp:section` 事件同步菜单。
- 菜单切换和浏览器历史切换均等待模块的离开确认。取消不改变页面、地址或草稿；确认后才切换。刷新时有未保存草稿会触发浏览器原生提醒，仍以浏览器自身策略为准。
- 切换模块保留会话内已模拟保存的数据和筛选；整页刷新恢复样例。详情和编辑没有独立深链接，刷新回到所属列表。商品与团队各自维护会话样例；报价转单显式承接快照并锁定报价，新订单创建时显式读取已保存团队配置并冻结比例，均不向旧单自动同步。订单与财务共用一份会话数据。
- 顶部栏高 `64px`，左侧无额外浏览器边栏占位。桌面业务侧栏展开宽 `224px`，通过右边缘的圆形箭头按钮收起至 `64px`，保留欢迎、商品管理、销售管理、团队管理及设计资料图标；当前模块持续高亮。点击模块图标使用原生 Popover 打开子菜单，选择后沿用路由和草稿离开确认，支持 Esc 关闭并恢复图标焦点。
- 视口不超过 `800px` 时，主内容使用完整页面宽度，由顶部菜单按钮打开覆盖菜单。打开后限制背景交互，支持 Tab、Esc、遮罩关闭和焦点恢复；桌面收起状态不影响窄屏完整菜单。宽表仅在自己的容器内滚动。
- 顶部主题按钮默认跟随系统，可在深色与浅色之间切换；手动选择保留至当前页面会话结束，刷新恢复跟随系统，不写入本地存储。根节点 `data-theme` 控制 `color-scheme`，商品、报价与团队继承同一主题；业务背景统一引用公共 Token，主题切换不重绘表单或触发离开确认。窄屏按钮仅显示图标并保留可访问名称，覆盖菜单打开时限制其交互。客户版保持固定配色。
- 导航图标使用本地 SVG。业务图标沿用已有 Lucide CDN，加载失败时保留原有字符替代。

## 验收

修改工作区或导航时，生成或更新本地 `tests/navigation.test.cjs`，运行 `node --test tests/navigation.test.cjs`，检查深链接、未知路由回退、草稿离开确认、历史切换、内部菜单同步、修饰键和刷新保护。测试统一采用 `<功能名>.test.cjs` 命名并放在根目录 `tests/`，该目录由 Git 忽略，克隆后不自带测试脚本；检查使用 Node.js 自带工具，无需安装依赖。

浏览器使用仓库约定的本地 HTTP 服务检查：

1. 默认欢迎页、全部现用业务菜单入口（含销售管理下独立「问题订单」入口及财务闭环拆分后的销售提成、代理佣金独立入口）、菜单选中态与收起展开；桌面仅一条业务侧栏，收起后保留图标与模块子菜单，顶部无浏览器边栏占位。
2. 商品与单位操作、报价详情、模板范围页签、客户版预览及截图返回。
3. 商品新增、报价编辑、模板编辑、团队档案及订单／财务草稿的取消保留与确认离开。
4. 刷新恢复所属页面、浏览器前进后退、旧模块入口转向、资料及历史链接。
5. `1920 × 1080` 与 `390 × 844` 视口，检查主页面不被宽表撑开，窄屏菜单和键盘操作可达。





团队管理包含两个管理列表和「我的销售」本人列表，共用模块资源与独立挂载点；管理详情和新增 / 编辑保留列表地址，接入同一草稿保护和刷新提醒。本人列表从模拟登录账号确定范围，只读展示两个分配比例；正式认证与服务端范围控制由实现项目承担。具体 UI、原型状态与前端实施见[团队 UI 规范](../requirements/team-management/salesperson-agent-ui-spec.md)。

本轮仅整理文档，不执行工作区、文件协议、导航或 UI 实测；历史结果见工作区归档。后续修改原型时按上述目标独立验证。
