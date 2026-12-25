# 築綠 MINI ERP 设计系统

## 适用范围

本文件定义产品的视觉原则、公共 Token、布局与交互默认值，供 HTML 原型和正式前端共同参考。项目规范优先于第三方 Skill 的通用建议。

需求文档与交互原型的交付标准见[设计交付边界](AGENTS.md#设计交付边界)。原生 HTML 原型的组件参数、响应式布局和交互约束见[附录](#附录-原型-ui-实施规范)。

[商品 V8](docs/requirements/product-management/product-management-design.md#82-v8-界面实施与视觉验收) 和[报价 V14](docs/requirements/sales-management/quotation-implementation-plan.md#8-报价-ui-原型与实施验收) 按各自已确认的页面规格验收。目录调整时保留既有样式和交互，不将通用默认值批量覆盖到历史页面。

团队管理的页面布局、表单、权限状态与正式前端交接见 [UI 与前端实施规范](docs/requirements/team-management/salesperson-agent-ui-spec.md)。

## 1. 设计原则

- 先让商品、数量、价格、状态和操作清楚可见，再增加材质与装饰。
- 采用 macOS / iPadOS 的层级、排版、即时反馈与空间一致性，兼顾桌面业务操作的密度。
- 品牌绿色用于产品识别和设计中心导航；商品 V8、报价 V14 的蓝色业务操作色继续沿用。
- 同一操作保持相同名称、位置和反馈，编辑与客户版中的金额、备注、币种口径一致。
- 使用原型验证流程和状态，避免把模拟逻辑当作正式实现。

## 2. Design Tokens

公共实现位于 [tokens.css](prototypes/_shared/styles/tokens.css)，基础排版位于 [base.css](prototypes/_shared/styles/base.css)。当前历史原型保留自己的样式，新页面按需接入公共资源。

| Token | 浅色 / 深色默认值 | 用途 |
| --- | --- | --- |
| `--brand` | `#1d7559` / `#78d6af` | 品牌与设计中心导航 |
| `--action` | `#2057c9` / `#a6c4ff` | 业务操作与链接 |
| `--background` | `#f5f7fb` / `#101827` | 页面背景 |
| `--surface` | `#ffffff` / `#172133` | 实体面板 |
| `--surface-muted` | `#f7f9fd` / `#1b293d` | 次级区域 |
| `--text` | `#14243d` / `#ebf2fd` | 正文 |
| `--text-secondary` | `#53647b` / `#a8b8cf` | 辅助文字 |
| `--border` | `#dee6f0` / `#314057` | 分隔与边框 |
| `--success` | `#17674e` / `#8de3bd` | 成功与启用 |
| `--warning` | `#885721` / `#f8d09a` | 警告 |
| `--danger` | `#ac283c` / `#ffadba` | 错误与破坏性操作 |
| `--font-sans` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "PingFang TC", "Microsoft YaHei", system-ui, sans-serif` | 全站中西文主字体 |
| `--font-mono` | `ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace` | 编码类字段（SKU、单号、流水号） |
| `--font-weight-regular` / `-medium` / `-semibold` | `400` / `500` / `600` | 全站 3 档主力字重 |
| `--text-title-lg` / `--text-kpi` | `24px` / `24px` | 页面主标题、统计与汇总大数 |
| `--text-title-md` / `--text-title-sm` | `16px` / `14px` | 区块/弹窗标题、分组标题/主名称 |
| `--text-body` / `--text-caption` / `--text-micro` | `13px` / `12px` / `11px` | 业务基准正文、辅助/表头/标签、计数徽标 |
| `--radius-control` / `--radius-panel` | `8px` / `12px` | 控件与业务面板 |
| `--space-1` 至 `--space-6` | `4 / 8 / 12 / 16 / 24 / 32px` | 通用间距档位 |

业务页的页面、面板、表头、控件与弹窗背景统一使用公共 Token，与商品 V8 / 报价 V14 的蓝灰色主题基准一致；具体尺寸优先遵循页面规格。顶部提供「深色模式 / 浅色模式」切换按钮，文字表示切换目标；默认跟随系统，手动选择覆盖当前页面会话，切换模块保留，刷新后恢复跟随系统。主题切换只更新根节点的 `data-theme` 与 `color-scheme`，不重新渲染业务页面或改变未保存草稿。客户版沿用深蓝、白、暖金配色，以 [长页样稿](prototypes/sales-management/quotation/customer-preview.html) 为准。

## 3. 布局与排版

- 桌面业务验收基准为 `1920 × 1080` 视口、100% 缩放，尺寸按可见外框计量。
- 常规业务内容左右留白 `36px`，工作区上 `22px`、下 `28px`，区块间距 `16px`，面板边框 `1px`、圆角 `12px`。
- 业务工作台以 `13px / 20px` 为基准正文（表格、表单、按钮、侧栏与页签统一对齐），辅助文字与表头 `12px / 18px`，主标题 `24px / 32px`（字重 `600`），区块标题 `16px / 24px`（字重 `600`）；阅读型页面（如欢迎页、设计资料）正文可保留 `14px / 1.6`。完整字号、字重与字距体系见 [3.6 统一字体与排版规范](#36-统一字体与排版规范)。
- 采用系统字体与严格 3 档字重（`400 / 500 / 600`），开启 `font-optical-sizing: auto`；大字微收字距、正文归零、小字微松；金额使用主字体配合 `tabular-nums` 默认右对齐，编码类字段使用 `--font-mono`。报价编辑明细的表头与内容统一左对齐；订单新建的成交单价输入及下方参考价左对齐，小计和汇总保持右对齐，具体以对应页面规格为准。
- 列表的筛选、主体、分页分组明确，常用行操作在桌面直接可见。
- 窄屏优先调整分栏与内容换行，宽表仅在自身容器内横向滚动；不要让整页被固定宽度撑开。
- 分类、单位和商品档案复用商品工作区；报价列表与模板复用报价工作区，不重复建立外壳。
- 应用外壳仅包含通栏顶部栏与一条业务侧栏。侧栏展开显示完整菜单，收起显示模块图标，使用侧栏边缘圆形箭头按钮切换，点击模块图标可访问子菜单；参考截图中的浏览器边栏不属于产品界面。尺寸及窄屏行为见 [统一原型工作区](docs/decisions/prototype-workspace.md)。

### 3.1 统一业务页头

商品、销售、财务、团队管理的标准业务页头共用 [page-header.css](prototypes/_shared/styles/page-header.css)，不包含上方 64px 的应用顶部栏，也不包含浏览器地址栏或侧边栏。正常桌面、单行标题及说明时，可见外框高 **127px**（`20 + 20 + 12 + 56 + 18 + 1`），其中包含 1px 底部分隔线；这条统一规格优先于各模块此前的页头间距。

| 部位 | 统一规格 |
| --- | --- |
| 外边界与留白 | 上 20px、下 18px、左右 36px；底部分隔线 1px，背景使用 `--surface` |
| 面包屑 | 单行高 20px，字号 12px / 20px、字距 `+0.01em`；到标题区间距 12px；返回按钮不额外撑高行，点击热区扩展至至少 36px 高 |
| 标题与说明 | 标题 `24px / 32px`、字重 `600`、字距 `-0.015em`；说明 `13px / 20px`、字重 `400`，两者间距 `4px`；标题文案区最小高 `56px` |
| 页面操作 | 桌面靠右，按钮底边与标题文案区底边对齐；同排间距沿用现有按钮组，不垂直居中 |
| 窄屏 | 视口 ≤800px 时左右 16px，标题 `22px / 30px`；标题区最小高 `54px`；说明或操作换行时自然增高 |
| 长内容与附加区 | 标题、说明、面包屑和按钮允许换行，不设置会裁切内容的固定高度；商品新增步骤条作为附加区排列，距标准标题行 16px |

公共类为 `erp-page-header`、`erp-page-crumb`、`erp-page-headline`、`erp-page-description`，模块复用现有 DOM、按钮及交互。仅含返回导航的商品详情继续采用已有紧凑导航，详情标题仍在业务面板内；客户版和历史独立原型不套用标准业务页头。

### 3.2 统一面包屑

工作区内页面共用 [breadcrumb.css](prototypes/_shared/styles/breadcrumb.css)，业务模块使用 [breadcrumb.js](prototypes/_shared/scripts/breadcrumb.js) 生成一致结构。欢迎与设计资料使用相同语义和样式；本节优先于各模块此前分散的面包屑实现。

- **层级**：列表为「模块 › 列表」，新增、编辑、详情为「模块 › 所属列表 › 当前页」。模块没有独立落地页时只显示文字；可返回的列表父级显示文字按钮。名称与侧栏一致，不把「报价单列表」写成「报价管理」，模板始终归于「销售管理 › 报价模板」。
- **当前项**：最后一项使用 `aria-current="page"`，正文色、字重 600，不可点击且不加入 Tab 顺序。其余非交互项使用辅助文字色；可点击父级使用业务操作色，悬停下划线，不使用填充底色或额外边框；键盘焦点统一为 2px 操作色描边、偏移 3px。
- **分隔与排版**：统一右向细箭头，使用 CSS 绘制且不参与读屏；不添加模块前缀图标，不混用斜线或文字箭头。字号 `12px`、行高 `20px`、字距 `+0.01em`，普通/可点击项字重 `400`，同行项间距 `8px`；换行间距 `4px`。返回按钮视觉行高 `20px`，点击热区扩展至 `36px`，不撑高页头。长路径自然换行，不横向撑开页面。
- **返回行为**：复用各模块已有导航与草稿检查，不直接覆盖页面或 Hash。取消离开保留内容与地址，确认后才返回；报价模板返回时保留个人 / 公共范围。面包屑表达页面层级，不记录进入页面的浏览历史，代理名单进入销售员后仍显示销售员所属层级，另行保留原有返回代理入口。
- **语义与实现**：使用 `nav[aria-label="面包屑"] > ol > li`，分隔符不作为独立导航项。渲染器转义标签文本；父级 `control` 仅传现有按钮生成器的可信 HTML，不传用户原文。渲染器只生成标记，点击、权限与未保存提醒继续由原模块处理。

| 页面状态 | 面包屑示例 |
| --- | --- |
| 欢迎 / 设计资料 | 工作区 › 欢迎 / 工作区 › 设计资料 |
| 商品列表与详情 | 商品管理 › 商品档案 / 商品管理 › 商品档案 › 商品详情 |
| 商品新增与业务演示 | 商品管理 › 商品档案 › 新增商品 / 商品管理 › 商品档案 › 单据选品演示 |
| 报价列表与修改 | 销售管理 › 报价单列表 / 销售管理 › 报价单列表 › 修改报价单 |
| 模板列表与详情 | 销售管理 › 报价模板 / 销售管理 › 报价模板 › 模板详情 |
| 档案新增、编辑、详情 | 团队管理 › 销售档案 › 新增销售员 / 团队管理 › 代理档案 › 编辑代理 / 团队管理 › 代理档案 › 代理详情 |
| 代理本人列表 | 团队管理 › 我的销售 |
| 订单列表、新建、详情 | 销售管理 › 订单列表 / 销售管理 › 订单列表 › 新建订单 / 订单详情 |
| 财务审核与配置 | 财务管理 › 收款审核 / 收款账户 / 成本项配置 |
| 财务闭环 | 财务管理 › 公司账户 / 付款管理 / 资金流水 / 销售提成 / 代理佣金 / 销售薪资 / 代理发放；详情增加对应当前页 |
| 采购 | 采购管理 › 采购单 / 供应商；详情增加采购单详情 |

客户版预览与截图沿用独立的返回工具栏；历史独立原型不批量迁移面包屑。

### 3.3 统一页内页签（Tabs）

所有业务页面内部的同级视图切换与状态页签（如商品档案状态、报价模板范围、订单详情分区、付款管理业务分组及后续新增页面）统一采用 **Ant Design `Tabs` 默认底线风格**；本节优先于各模块此前分散的软底色块或旧版底线写法。

- **结构与底线**：通栏 `1px solid var(--border)` 底部分隔线，页签水平排列，桌面项间距 `24px`（窄屏 `16px`），单个页签不设外框、圆角或背景填充。
- **文字与选中态**：字号 `13px / 20px`，常规高度约 `40px`（上下内边距 `10px`～`12px`、左右 `0`）；未选中用 `--text-secondary`、字重 `400`，悬停转为 `--action`；选中项使用 `--action` 文字、字重 `600`，底部紧贴 `2px` 平直 `--action` 指示线（不得叠加普通按钮圆角导致底线两端上翘）。
- **数量徽标**：需展示计数时统一在文案右侧（间距 `6px`）使用无边框轻量胶囊徽标（`tabular-nums`，字号 `11px / 16px`，字重 `600`，字距 `+0.01em`，高 `18px`，圆角 `999px`）；未选中用 `--surface-muted` 底＋`--text-secondary` 字，选中用 `--action` 淡混色底（约 `12%`）＋`--action` 字。不再使用纯裸数字或括号 `(3)` 拼接。
- **放置位置**：面板外页签（如付款管理、订单详情）置于页面背景之上，底部距下方内容 `16px`～`20px`；面板内页签（如商品档案、报价模板）置于业务面板顶部并左右留白 `16px`～`22px`，以自身 `1px` 底线自然衔接下方筛选区或正文。
- **语义与响应式**：使用 `role="tablist"`、`role="tab"` 与 `aria-selected`，支持键盘方向键切换与可见焦点；窄屏（`≤800px`）按业务需要换行或容器内横向滚动，不撑宽整页；深浅主题统一随公共 Token 切换。

### 3.4 统一列表条件筛选

所有业务列表页（商品、报价、订单、问题订单、采购、供应商、财务与团队管理）的条件筛选区统一以订单列表为基准，共用 [filters.css](prototypes/_shared/styles/filters.css) 的 `.erp-filters`、`.erp-filter-actions` 与 `.erp-filter-btn`；本节优先于各模块此前分散的筛选栏写法。

- **网格与宽度**：采用等宽 CSS Grid 布局（`padding: 20px 22px`，`gap: 14px 16px`，底部对齐），桌面宽屏（`>1560px`）5 列、中等桌面（`≤1560px`）4 列、较窄桌面（`≤1240px`）3 列；窄屏（`≤800px`）2 列（`padding: 16px; gap: 12px`），日期区间与操作按钮组各自跨整行。所有输入框、下拉框及日期区间在同一列表页内严格等宽，不按字段类型设置不同 `max-width`。
- **标签与控件**：每个条件均使用上置标签（`12px/18px`、`font-weight: 500`、`--text-secondary`、距控件 `5px`）；输入框、下拉框与日期区间统一高 `36px`、圆角 `8px`、`1px solid var(--border)`、内边距 `7px 11px`、字号 `13px/20px`；日期区间保留上方标题（不再隐藏）。
- **查询与重置**：所有列表筛选区统一以 `<form class="erp-filters" data-filter>` 呈现，末尾配备 `.erp-filter-actions` 按钮组，包含主按钮「查询」（`type="submit"`，`--action` 底、`--surface` 字）和次按钮「重置」（`type="button"`，`--surface` 底、`--border` 边框），统一通过点击「查询」或回车提交筛选、点击「重置」清空筛选条件。

### 3.5 统一业务数据表格与列表行高

所有主业务列表页（商品、报价、订单、问题订单、采购、供应商、财务与团队管理）的常规数据表格共用 [table.css](prototypes/_shared/styles/table.css)；本节优先于各模块此前分散的单元格内边距与表头字重写法，参考 Apple 桌面应用的排版层级、空间对齐与克制分隔原则。

- **表头基准**：统一高 `40px`（`padding: 11px 16px`，首尾列外侧 `22px` 与上方筛选区及面板标题垂直对齐），文字 `12px/18px`、字重 `500`、字距 `0.01em`、`--text-secondary` 文字与 `--surface-muted` 背景，上下 `1px solid var(--border)` 明确区分表头与数据区。
- **数据行自适应两档（不设裁切内容的死高度）**：统一单元格 `padding: 13px 16px`（首尾列外侧 `22px`）、正文 `13px/20px`，垂直居中，按内容形态自然形成清晰的两档节奏：
  - **单行列表**（如报价单、报价模板、商品分类、计量单位、账户、成本项、资金流水）：纯文字及状态胶囊（统一整数 `20px` 高：`12px/16px`、`padding: 2px 8px`）单行自然行高为整数 `47px`；含行内描边按钮（如「转为订单」，紧凑高 `28px`）时自然行高为 `55px`，同行文字链接与按钮垂直居中对齐，兼顾桌面扫读密度与操作舒适度。
  - **双行 / 带图复合列表**（如订单列表、采购单、团队档案、商品档案、公司账户、代理佣金）：单元格内副行（`small`）统一 `12px/18px`、`--text-secondary`、距主行 `2px` 紧耦合，行内文字链接不继承 `30–36px` 按钮最小高度，双行自然行高为整数 `67px`（含进度条等三层信息时随内容自然增高至 `75px`，商品档案含 `42 × 42px` 缩略图约 `69px`）。
- **分隔线与悬停反馈**：数据行间使用柔和的 `1px solid color-mix(in srgb, var(--border) 78%, transparent)`，末行无底边；行悬停采用 `color-mix(in srgb, var(--text) 3.2%, var(--surface))` 与 `120ms ease-out` 过渡（尊重 `prefers-reduced-motion: reduce`）。
- **窄屏与特殊例外**：视口 `≤800px` 时收紧为表头 `10px 12px`、数据行 `11px 12px`、首尾列 `16px`（与窄屏筛选区左边缘对齐）。弹窗内子表采用紧凑档（表头 `36px`、`padding: 9px 12px`，首尾 `16px`）；**公共选品 SKU 表**继续保持固定表头 `40px`、行高 `76px`（防无图或加载失败跳动）；**采购选订单弹窗表**（`.fn-po-picker-table`）、**报价／订单编辑页 Grid 明细**及**客户版预览**保留各自既有规则，后续特殊场景按需补充例外。

### 3.6 统一字体与排版规范

全站业务页面（含应用外壳、商品、报价、订单、采购、财务与团队管理）统一遵循本节字体规范，结合 Apple macOS HIG 桌面排版原则与中文 ERP 高密度扫读需求制定；正式 React 前端（Ant Design v6）的字体与排版 Token 亦以此为对齐基准。对外独立布局的客户版报价单保留其单据出版物排版（最终总金额可使用 `700` 字重）。

#### 字体族与渲染基线

- **主字体（`--font-sans`）**：`-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "PingFang TC", "Microsoft YaHei", system-ui, sans-serif`。纯系统字体栈，不引入外部 WebFont 或 `@font-face`，覆盖 macOS / Windows 简繁体显示。
- **等宽字体（`--font-mono`）**：`ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace`。**仅用于编码类字段**（SKU 编码、订单号、报价单号、采购单号、流水号），便于逐位核对。
- **数字排版**：金额、数量、比例、统计数值使用 `--font-sans` 配合 `font-variant-numeric: tabular-nums`，不使用等宽字体替代金额字体。
- **渲染属性**：全局启用 `-webkit-font-smoothing: antialiased` 与 `font-optical-sizing: auto`（macOS 在 `≥20px` 自动切换为 SF Pro Display，`<20px` 保持 SF Pro Text）。

#### 字重体系（严格 3 档）

为匹配 PingFang SC 原生字重、避免伪粗体与跨平台渲染漂移，ERP 内部界面统一收敛为 **3 档主力字重**，不再使用 `550 / 570 / 590 / 630 / 650 / 750` 等非标准中间值：

| 字重 Token | 值 | 适用场景 |
| --- | --- | --- |
| `--font-weight-regular` | `400` | 表格正文、输入框内容、页头说明、副行、面包屑普通/可点击项、子菜单默认态、Tabs 未选中项 |
| `--font-weight-medium` | `500` | 表头、表单/筛选标签、次按钮、行内操作按钮与文字链接、侧栏一级菜单、状态胶囊 |
| `--font-weight-semibold` | `600` | 页面主标题 `h1`、区块/弹窗标题 `h2`、分组标题 `h3`、主按钮、当前选中态（侧栏/Tabs/面包屑当前项）、表格主名称与关键金额、统计大数、品牌标识 |

#### 字号、行高与字距阶梯

遵循「大字紧行高与微负字距、正文归零、小字微正字距」原则，兼顾中文方块字观感与普通 1080p 屏幕清晰度（中文常规可读文本不低于 `12px`）：

| 层级 | Token | 字号 / 行高 | 字重 | 字距（Tracking） | 典型场景 |
| --- | --- | --- | --- | --- | --- |
| 页面主标题 | `--text-title-lg` | 桌面 `24px / 32px`<br>窄屏 `22px / 30px` | `600` | `-0.015em` | 标准业务页头 `h1` |
| 统计 / 汇总大数 | `--text-kpi` | 桌面 `24px / 28px`<br>窄屏 `20px / 24px` | `600` | `-0.02em` | 统计卡片大数、报价总额（长金额降级 `18px`，配合 `tabular-nums`） |
| 区块 / 弹窗标题 | `--text-title-md` | `16px / 24px` | `600` | `-0.01em` | 面板标题 `h2`、弹窗标题、详情区块标题 |
| 分组标题 / 主名称 | `--text-title-sm` | `14px / 20px` | `600` | `0` | 表单分组 `h3`、表格主名称（商品/客户名）、金额重点列、明细小计行 |
| 业务基准正文 | `--text-body` | `13px / 20px` | `400` / `500` | `0` | 表格正文、表单输入、按钮、侧栏导航、Tabs、页头说明（欢迎页等阅读型页面正文可保留 `14px / 1.6`） |
| 辅助 / 表头 / 标签 | `--text-caption` | `12px / 18px` | `400` / `500` | `+0.01em` | 表头、表单/筛选标签、表格副行、状态胶囊、分页、报错提示、编码（`--font-mono`）；面包屑行高 `20px` |
| 计数徽标 | `--text-micro` | `11px / 16px` | `600` | `+0.01em` | **仅限纯数字或极短计数徽标**（如 Tabs 数量胶囊），禁止用于普通中文说明 |

#### 关键业务部位排版落点

| 部位 | 字号 / 行高 | 字重 / 字距 | 关键间距与尺寸 |
| --- | --- | --- | --- |
| 侧栏导航 | `13px / 20px` | 一级 `500`，子级 `400`，当前选中 `600` | 项高 `40px`–`44px`，图标与文字间距 `10px`，子项间距 `4px` |
| 业务页头 | 标题 `24px / 32px`（窄屏 `22px / 30px`）；说明 `13px / 20px` | 标题 `600`、`-0.015em`；说明 `400` | 面包屑距标题 `12px`，标题距说明 `4px`，页头留白 `20px 36px 18px` |
| 面包屑 | `12px / 20px` | 普通/可点击 `400`，当前项 `600`；`+0.01em` | 同行项间距 `8px`，换行 `4px`，点击热区 `≥36px` |
| 数据列表 — 表头 | `12px / 18px` | `500`、`+0.01em` | 高 `40px`，内边距 `11px 16px`（首尾列 `22px`） |
| 数据列表 — 正文 | 主行 `13px / 20px`；主名称/重点金额 `14px / 20px`；副行/编码 `12px / 18px` | 主行/副行 `400`，主名称/重点金额 `600` | 内边距 `13px 16px`（首尾列 `22px`），主副行间距 `2px` |
| 常规按钮 | `13px / 20px` | 次按钮 `500`，主按钮 `600` | 最小高 `36px`，圆角 `8px`，内边距 `7px 14px`，图文间距 `6px`–`7px`，同组间距 `8px`–`10px` |
| 表格内操作 | 文字链接 `13px / 20px`；行内描边按钮 `12px / 18px` | `500` | 描边按钮高 `28px`（`padding: 4px 10px`）；文字链接无额外最小高度，同排间距 `12px` |
| 表单与筛选 | 标签 `12px / 18px`；输入/下拉 `13px / 20px`；错误提示 `12px / 18px` | 标签 `500`、`+0.01em`；输入/报错 `400` | 标签与控件间距 `5px`，控件高 `36px`（`padding: 7px 11px`），筛选网格间距 `14px 16px` |
| 页内页签（Tabs） | 文案 `13px / 20px`；徽标 `11px / 16px` | 未选 `400`，选中 `600`；徽标 `600`、`+0.01em` | 高 `40px`，桌面项间距 `24px`（窄屏 `16px`），文案与徽标间距 `6px` |

### 3.7 统一确认与警告弹窗（Alert Dialog）

所有业务模块的轻量确认、未保存离开拦截、数据覆盖提示与危险操作二次确认统一遵循本节规范；参考 Apple macOS 警报面板的克制、清晰与层次感，兼顾中文 ERP 高效扫读与 Ant Design v6 正式前端的落地一致性。本节优先于各模块此前直接复用大型业务弹窗（如订单 `680px` `.od-guard`）的做法。

#### 组件边界与选型

| 形态 | 适用场景 | 原型 / 正式前端对应 |
| --- | --- | --- |
| 确认与警告弹窗（本节规范） | 未保存草稿离开拦截、删除/作废/取消等不可逆操作、模板覆盖等需立即决断的模态提示 | 原型：原生 `<dialog role="alertdialog">`；正式前端：Ant Design `Modal.confirm`（通过 `App.useApp()` 调用） |
| 页面内嵌提示（Inline Alert） | 页面或区块内的非阻断状态说明（如订单已取消横幅、页面级校验报错），不带遮罩 | 原型：页内 `[role="alert"]` 横幅；正式前端：Ant Design `Alert` |
| 常规业务弹窗（Dialog） | 表单录入、收款审核、选品等含复杂输入或列表的弹窗 | 沿用第 4 节及各模块业务规格（`520px` / `680px` / `1200px`），不套用本节紧凑布局 |

> [!NOTE]
> **克制原则**：仅对真正不可逆、会造成数据/草稿丢失或影响财务状态的操作弹出确认框；可轻松撤销的常规操作不额外加确认步骤，避免用户形成盲点确认的习惯。

#### 视觉结构、尺寸与材质

- **尺寸与圆角**：桌面固定紧凑宽 `416px`（与 Ant Design `Modal.confirm` 默认宽度一致），窄屏（`≤800px`）宽 `min(416px, calc(100vw - 32px))`；圆角统一采用全站面板圆角 **`12px`**（`--radius-panel`），与业务卡片及常规弹窗保持同一套几何语言。整体内边距 `22px 24px 20px`（窄屏 `20px 18px 18px`）。
- **克制排版结构**：不设生硬的头尾 `1px` 分隔线，也不使用高饱和的独立方块图标徽章。采用「标题行左侧 `18px` 无底色线性语义图标（与标题间距 `8px`）+ 下方正文说明」的紧凑单栏排版，正文与图标左边缘齐平（不留大块左侧空列），保持与全站蓝灰工作台一致的冷静、利落观感。
- **同源材质与层次**：
  - 遮罩层（Scrim）：与项目其余业务弹窗保持同源的干净半透明暗幕 `light-dark(rgb(16 32 57 / 42%), rgb(4 10 20 / 60%))`，**不对背景叠加模糊滤镜**，避免与常规业务弹窗产生材质割裂。
  - 弹窗本体：实体 `--surface` 背景、`1px solid var(--border)` 清晰细边，配合克制的柔和投影 `0 12px 36px light-dark(rgb(16 32 57 / 14%), rgb(0 0 0 / 42%))`。

#### 语义分级与色彩

图标形态与低饱和语义色共同表达风险，不单靠颜色区分，也不使用刺眼的高饱和色块：

| 级别 | 典型场景 | 标题左侧图标（`18px` 无底色线性图标） | 确认按钮样式 |
| --- | --- | --- | --- |
| 警告（Warning） | 未保存草稿离开、模板替换当前内容、停用档案 | `--warning`（警示三角/感叹图标） | 常规主按钮（`--action` 底、`--surface` 字）；丢弃未保存内容时使用柔红危险按钮 |
| 危险（Danger） | 永久删除、取消订单、作废收款、不可逆状态变更 | `--danger`（危险警示图标） | 克制柔红危险按钮：`color-mix(in srgb, var(--danger) 10%, var(--surface))` 柔底、`--danger` 文字与 `color-mix(in srgb, var(--danger) 28%, var(--border))` 描边（hover 柔底加深至 `16%`），既清晰警示又融入蓝灰主调 |
| 提示（Info） | 常规二次确认、启用档案、状态流转确认 | `--action`（信息图标） | 常规主按钮（`--action` 底、`--surface` 字） |

#### 排版、文案与操作按钮

- **标题**：`16px / 24px`（`--text-title-md`）、字重 `600`、字距 `-0.01em`、`--text`。直陈核心问题或动作，控制在 1 行内（如「放弃未保存的内容？」「确认取消该订单？」），不使用「提示」「警告」等泛化标题。
- **正文说明**：`13px / 20px`（`--text-body`）、字重 `400`、`--text-secondary`，距标题 `8px`；简洁说明**具体后果与保留项**（建议 1–3 行），关键对象名、单号或金额可用 `font-weight: 500` + `--text` 轻度强调。
- **操作栏**：位于文案下方 `20px`，右对齐，按钮间距 `8px`–`10px`，复用标准 `36px` 高、`8px` 圆角按钮（内边距 `7px 14px`）。**次操作 / 安全项在左，确认 / 执行项在右**；常规确认弹窗默认不重复放置右上角「×」（已有明确需求规定的除外，如模板替换弹窗保留既有口径）。
- **动词明确**：避免笼统的「确定 / 取消」或「是 / 否」，按钮文案应直接说明点击结果，例如「继续填写 / 放弃并离开」「暂不删除 / 确认删除」「取消 / 确认替换」。

#### 动效、交互与可访问性

- **克制动效**：遵循无回弹的临界阻尼手感——入场采用极轻的微缩放淡入（`scale(0.98) → scale(1)` + `opacity: 0 → 1`，`150ms cubic-bezier(0.2, 0.8, 0.2, 1)`）；按钮按下即时反馈（`:active { transform: scale(0.98); transition: transform 80ms ease-out; }`）。检测到 `prefers-reduced-motion: reduce` 时移除缩放，退化为静态切换。
- **语义与焦点保护**：容器声明 `role="alertdialog"`、`aria-modal="true"`，并分别通过 `aria-labelledby`、`aria-describedby` 关联标题与正文。**破坏性或丢弃草稿类弹窗打开时，默认焦点落在安全按钮（如「继续填写」「取消」）**，防止误触回车造成数据丢失；普通信息确认可聚焦主按钮。
- **退出与恢复**：按 `Esc` 等价于点击安全取消按钮（不触发破坏性动作）；点击遮罩外部默认不自动关闭确认弹窗，避免误触丢失上下文。关闭后必须将焦点恢复到打开弹窗前的触发控件。

## 4. 组件

| 组件 | 默认约定 |
| --- | --- |
| Button | 常规最小高 `36px`、圆角 `8px`；主要操作清晰，普通行操作用蓝色文字，删除用红色文字 |
| Input / Select | 常规外框高 `36px`、边框 `1px`、圆角 `8px`；标签与控件间距 `5px` |
| 日期／时间区间 | 沿用 [Ant Design RangePicker](https://ant.design/components/date-picker/#rangepicker)：一个 `36px` 高、`8px` 圆角的边框中显示起止日期与箭头，支持输入和清空。桌面相邻双月、范围连续高亮、两端选中色；窄屏单月联动。默认 `YYYY-MM-DD`，时间精度由具体需求决定，不拆成两个独立日期框。原型复用 `_shared` 下的 `date-range.js`／`date-range.css`，支持键盘选日、Esc、焦点恢复及错误反馈。 |
| Form | 每项有可访问名称；数量精度、币种、校验错误显示在对应字段附近 |
| Table / Pagination | 统一遵循 [3.5 统一业务数据表格与列表行高](#35-统一业务数据表格与列表行高)（表头 `40px`，单行约 `47–48px`，双行／带图约 `67–70px`）；编码、状态、金额及操作可辨，金额与表头默认右对齐，报价编辑明细沿用第 3 节的左对齐例外，分页保留当前筛选上下文 |
| 订单／报价商品缩略图 | 优先 SKU 自身主图，缺失或加载失败时回退同一资料／快照中的商品主图，仍无图则显示固定占位；不回查当前主档替换历史图。两处选品缩略图 `48 × 48px`、正常行高 `76px`，共用 `product-selection.css`；订单编辑图片桌面使用 `120px` 宽、跨商品信息与行备注的等高区域，原图在框内等比居中，窄屏为 `72px` 方框；报价编辑图片在商品项容器宽 `>1100px` 时宽 `96px`、高至少 `96px` 并跨两行伸展，容器宽 `≤1100px` 时宽 `64px`；订单详情、报价详情与报价模板详情商品明细均为 `48px`。图片保持比例，不因有图、缺图或加载失败改变选品行高。 |
| Dialog / Alert Dialog | 常规业务表单弹窗默认宽 `520px`，正文超高时内部滚动，具体业务弹窗按页面规格；轻量确认、未保存离开拦截与警告提示统一遵循 [3.7 统一确认与警告弹窗（Alert Dialog）](#37-统一确认与警告弹窗alert-dialog)（紧凑宽 `416px`，正式前端对应 Ant Design `Modal.confirm`） |
| Drawer | 适合保留列表上下文的并行查看；进入与退出方向一致，关闭后回到触发位置 |
| Tabs / Breadcrumb | 页内页签统一采用 [3.3 统一页内页签（Tabs）](#33-统一页内页签tabs)（Ant Design `Tabs` 底线风＋轻量数字徽标）；面包屑遵循 [3.2 统一面包屑](#32-统一面包屑) |
| Dropdown / Popover | 与触发器保持空间关联，支持键盘关闭和焦点恢复 |
| Tag / Feedback | 状态同时使用文字与颜色，重要结果不只靠颜色或短暂提示表达；页面内嵌横幅提示对应 Ant Design `Alert`，不与模态确认弹窗混用 |

## 5. 业务页面

- 列表、详情、新增与编辑复用同一组字段含义和状态名称，保留返回路径和未保存提醒。
- 商品规格组合、SKU 数量精度、参考价格与人工库存遵循商品需求，不增加自动库存逻辑。
- 报价的新增、复制、套用模板和修改共用编辑流程，行级与整单优惠分开表达。
- 客户版为连续长页，识别信息在顶部一次展示，备注与汇总位于商品之后，不强行分页为 A4。
- 新增业务页面在对应需求和流程明确后再建立原型；订单、采购与财务使用现有工作区，官网及系统配套按实际确认范围继续设计。

## 6. 反馈与动效

- 悬停、按下、聚焦、禁用、加载、空、错误和成功状态都应有清晰反馈；不增加人为等待。
- 动画用于解释来源、层级与变化，主要使用 `transform`、`opacity`，避免无目的循环效果。
- 手势操作应跟随指针，运动可打断、可反向，结束后保持方向和速度的连续性；仅在任务需要时实现弹簧与惯性。
- 半透明材质用于导航、浮层等层级表达，保证文字对比度，提供不支持模糊时的实体背景。
- 检测 `prefers-reduced-motion`、`prefers-reduced-transparency` 和 `prefers-contrast`，使用静态或更清晰的替代样式。

## 7. 可访问性与验收

- 使用原生链接、按钮、表单和语义化区域；键盘可达，焦点可见，状态不单靠颜色。
- 弹窗管理初始焦点、焦点范围、Esc 关闭及关闭后的焦点恢复；图标按钮有可访问名称。
- 对照原型时使用相同视口、缩放、主题和相近数据，核对控件外框、对齐、换行与状态。
- 改动公共 Token 时检查所有实际引用页面，历史原型是否迁移到新规范另行记录，不能默认已统一。

## 附录 原型 UI 实施规范

以下约定依据 2026-12-04 的工作区代码整理，覆盖公共外壳与 `_shared/`、新增报价单、订单列表／新建订单、财务收款审核和团队销售档案。商品 V8、报价旧列表／详情／模板、客户版及 `history/` 原型沿用各自的适用规范。新增报价单明细以本附录和现行报价需求为准，已被替代的图片尺寸、列宽及历史验证不再适用。

原型开发须遵守[硬性禁止项与现有例外](#7-硬性禁止项与现有例外)。下列选择器、示例数据和组件使用情况描述采样范围内的实现，不据此扩大业务要求或推断正式前端的完成状态。

### 1. 技术栈、目录与组件引入

| 层级 | 实际路径与约定 |
| --- | --- |
| 入口与外壳 | [prototypes/index.html](prototypes/index.html)、[prototypes/styles.css](prototypes/styles.css)、[prototypes/app.js](prototypes/app.js)；原生 HTML、普通 CSS、JavaScript IIFE、字符串模板与 DOM 事件委托，无构建步骤。 |
| 公共基础层 | [tokens.css](prototypes/_shared/styles/tokens.css)、[base.css](prototypes/_shared/styles/base.css)；没有独立 `components/` 组件库目录，没有 Tailwind、CSS Modules、Sass 或 React／Ant Design 运行依赖。 |
| 公共 UI | `_shared/styles/` 下的 `page-header.css`、`breadcrumb.css`、`date-range.css`、`product-selection.css`、`tabs.css`、`filters.css`、`table.css`、`alert-dialog.css`；`_shared/scripts/` 下的同名业务工具 `breadcrumb.js`、`date-range.js`、`product-selection.js`、`alert-dialog.js`，分别暴露 `window.ERPBreadcrumb`、`window.ERPDateRange`、`window.ERPProductSelection`、`window.ERPAlertDialog`。页头、页签、筛选区与表格仅有 CSS，不存在 `page-header.js`／`tabs.js`／`filters.js`／`table.js`。 |
| 新增报价单 | [quotation/app.js](prototypes/sales-management/quotation/app.js) 中的报价编辑渲染与 [quotation/styles.css](prototypes/sales-management/quotation/styles.css)；根节点 `#erp-quote-prototype`，类前缀 `qt-`，动作 `data-act`，字段绑定 `data-bind`。 |
| 订单与财务 | [order/app.js](prototypes/sales-management/order/app.js)、[order/styles.css](prototypes/sales-management/order/styles.css)、同目录 `model.js`、`mock-data.js`；共用 `#erp-order-prototype`，类前缀 `od-`，动作 `data-od`。 |
| 财务闭环与最小采购 | [closure/app.js](prototypes/finance-management/closure/app.js)、同目录 `model.js`、`mock-data.js`、`styles.css`，采购审批付款另用 `procurement-model.js`／`procurement.js`；复用订单根节点与 `od-` 基础样式，局部类 `fn-`，动作 `data-fn`，由订单模块注入现有工具。 |
| 团队档案 | [people/app.js](prototypes/team-management/people/app.js)、[people/styles.css](prototypes/team-management/people/styles.css)、同目录 `model.js`、`mock-data.js`；根节点 `#erp-team-prototype`，类前缀 `tm-`，动作 `data-action`。 |

- CSS 按入口现有顺序加载：`tokens.css` → `base.css` → 各模块样式 → `breadcrumb.css` → `page-header.css` → `product-selection.css` → `date-range.css` → `tabs.css` → `filters.css` → `table.css` → `alert-dialog.css` → 外壳 `styles.css`。公共页头、面包屑、页签、列表筛选、数据表格、确认与警告弹窗等后置规则负责覆盖模块旧声明。脚本使用 `defer`，公共工具先于使用它的模块，`model.js`／`mock-data.js` 先于模块 `app.js`，外壳路由脚本最后加载；沿用入口现有 `?v=…` 资源版本参数。
- 基础控件是原生 `button/input/select/textarea/table/dialog`；各模块已有 `button`／`btn`、`field`、`panel`、`table`、`empty` 模板函数，继续在对应模块内复用，不把它们描述成已安装的第三方组件库。日期区间仿 Ant Design RangePicker 交互，实际实现为公共原生组件。
- 图标：外壳采用入口内的 SVG `symbol` 与 `<use href="#app-icon-…">`，`.app-icon` 为 `20 × 20px`、描边 `1.7`。报价采用 `i[data-lucide]`，入口从 `https://unpkg.com/lucide@1.17.0/dist/umd/lucide.js` 异步加载，`lucide.createIcons({attrs:{width:16,height:16}})`；`iconText` 保留字符回退。订单／团队主要使用文字按钮，公共选品占位图和日历使用内联 SVG，不要求给每个按钮添加图标。

### 2. 色彩系统与主题

公共值均在 `tokens.css` 中用 `light-dark(浅色值, 深色值)` 定义；业务页面通过 `var(...)` 引用。

| CSS 变量 | 浅色 | 深色 | 当前用途 |
| --- | --- | --- | --- |
| `--brand` | `#1d7559` | `#78d6af` | 品牌图标、欢迎页强调 |
| `--action` | `#2057c9` | `#a6c4ff` | 订单／团队主按钮、业务链接、焦点 |
| `--background` | `#f5f7fb` | `#101827` | 页面、工作区背景 |
| `--surface` | `#ffffff` | `#172133` | 面板、输入、弹窗背景 |
| `--surface-muted` | `#f7f9fd` | `#1b293d` | 表头、只读控件、次级区域 |
| `--border` | `#dee6f0` | `#314057` | 面板、表格、输入与分隔线 |
| `--text` | `#14243d` | `#ebf2fd` | 正文、当前面包屑 |
| `--text-secondary` | `#53647b` | `#a8b8cf` | 标签、表头、说明、时间、禁用文字 |
| `--success` | `#17674e` | `#8de3bd` | 成功、启用、生效 |
| `--warning` | `#885721` | `#f8d09a` | 待审核、待完结、警示 |
| `--danger` | `#ac283c` | `#ffadba` | 错误、驳回、危险操作 |
| `--material` | `rgb(255 255 255 / 85%)` | `rgb(23 33 51 / 90%)` | 已定义的材质 Token；采样业务面板实际使用 `--surface`，不自动增加毛玻璃 |

- 外壳选中底色 `--app-selected:light-dark(#eaf1ff,#223a61)`，用于 `.app-menu a[aria-current="page"]` 和折叠菜单选中项；团队淡蓝底 `--tm-tint:color-mix(in srgb,var(--action) 7%,var(--surface))`。
- 订单状态组合为 `.od-badge.od-success`／`.od-warning`／`.od-rejected`：文字分别引用成功／警告／错误色，底色分别为该色与 `--surface` 混合 `9% / 9% / 7%`。普通 `.od-badge` 用 `--action` 的 `8%` 混色；团队 `.tm-badge.tm-on` 用成功色 `9%` 混色，`.tm-off` 使用辅助文字与次级背景。保留状态文字，不仅用颜色表达。
- 新增报价保留根节点内的局部变量：`--page/--paper/--soft/--ink/--line` 分别映射公共背景／面板／次级面／正文／边框；`--muted/--blue/--green/--amber/--red` 的浅深值分别与公共辅助文字／操作／成功／警告／错误相同。**报价主按钮使用 `--cta:light-dark(#245bd1,#285cc9)`，白字 `#fff`，不是订单／团队的 `--action` 组合。** `--blue-soft` 为 `#eaf1ff/#223a61`，`--green-soft` 为 `#e8f6ef/#1b3a33`，`--amber-soft` 为 `#fff4e5/#453421`，`--red-soft` 为 `#fff0f2/#502a38`；用于当前报价提示与交互状态，不能把这些局部变量当成全局 Token。
- 主题由 `:root {color-scheme:light dark}` 和 `:root[data-theme="light"/"dark"]` 控制；`prototypes/app.js` 监听系统主题并切换根节点 `dataset.theme`。手动选择仅保留当前页面会话，刷新恢复跟随系统；不重绘业务表单。订单／团队引用公共 Token，报价设置 `color-scheme:inherit`。

### 3. 排版、字体与数字

> [!NOTE]
> 现行统一字体与排版规范以正文 [3.6 统一字体与排版规范](#36-统一字体与排版规范) 为准。本节保留 2026-12-04 采样时的原型代码现状，供后续原型统一步骤核对差异，不再作为新页面或正式前端的字号、字重目标值。

- 公共 `--font-sans`：`-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "PingFang TC", "Microsoft YaHei", sans-serif`；没有下载字体或 `@font-face`。报价根节点仍显式使用 `-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`（待按 3.6 节统一）。
- `base.css`：全局 `box-sizing:border-box`，`body` 为 `0.875rem/1.55 var(--font-sans)`；订单／团队根为 `14px/1.55 var(--font-sans)`。`button/input/select/textarea` 先继承字体，再由模块规则设置字号。

| 场景与实际选择器 | 字号／行高／字重 |
| --- | --- |
| 标准页头 `.erp-page-headline h1` | `29px/38px`，字距 `-.025em`；≤800px 为 `26px/34px`；未另设统一的显式标题字重 |
| `.erp-page-description` | `13px/20px`，辅助文字色，标题下间距 `5px` |
| 区块与弹窗 `h2` | `19px/1.35`；团队列表 `.tm-list-title h2` 为 `16px`；订单／团队空状态 `h2` 为 `17px` |
| 三级标题 `h3` | 公共基础为 `0.9375rem`（默认约 `15px`），报价模块显式为 `15px`；行高沿用所在容器 |
| 普通表单／表格 | `13px`；订单／团队输入和按钮行高 `20px`，报价按钮行高 `1.35` |
| 辅助文字／普通表头 | `12px`；订单／团队 `th` 字重 `500`；`.erp-page-crumb` 为 `12px/20px`，当前项字重 `600` |
| 表单标签 | `.od-field > span`、`.tm-field label`／首个 `span` 字重 `550`；辅助说明字重 `400` |
| 订单统计 `.od-stat strong` | `25px`、字重 `600`，≤800px 为 `20px`；`.tm-rate` 为 `24px`、字重 `600` |
| 报价汇总 `.qt-total dd` | `24px/1.15`、字距 `-.03em`，继承 `.qt-totals dd` 的 `600`；`small` 币种符号为 `.85em`，长金额 `.qt-long-money` 为 `18px` |
| 数字与编号 | `.numeric`、`.od-number`、`.tm-number`、`.qt-number` 使用 `font-variant-numeric:tabular-nums`；订单金额单元格 `14px`、字重 `550`，团队数字单元格 `15px`、字重 `550`；报价 `.qt-mono` 为 `12px/1.55 ui-monospace, SFMono-Regular, Consolas, monospace`，字距 `.012em` |

金额对齐按场景保留：订单 `.od-number`、`.od-line-subtotal` 和团队 `.tm-number` 右对齐；订单新建 `.od-line-price input` 与参考价左对齐。**新增报价的七列表头、单价、数量输入、优惠、成交额及原价全部左对齐**，`.qt-number` 仅表示等宽数字，不等于右对齐。报价成交额／原价保留单行，单价允许在所属列内换行。

### 4. 间距、栅格与响应式

公共步长是 `--space-1…--space-6:4/8/12/16/24/32px`。当前模块大多直接写 `px`，没有 `p-4`、`gap-6` 等工具类，也没有强制把所有尺寸换算成这六档；标签间距 `5px`、订单操作间距 `10px`、面板留白 `22px` 均是真实例外。

| 区域／选择器 | 当前参数 |
| --- | --- |
| 应用外壳 | `--app-header-height:64px`，`--app-sidebar-width:224px`，`--app-sidebar-collapsed-width:64px`；`.app-workspace` 固定定位，从顶部栏下方和侧栏右侧开始，自身 `overflow:auto` |
| 标准页头 | `.erp-page-header:has(.erp-page-headline)` 内边距 `22px 36px 18px`、底边 `1px`；面包屑到标题区 `16px`，标题行 `min-height:63px`，操作与文字底边对齐，`gap:12px`、可换行；正常桌面总高 `140px`，不固定高度裁切长内容 |
| 订单／团队正文 | `.od-work`、`.tm-content` 为 `padding:22px 36px 28px`；面板下间距 `16px` |
| 面板留白 | 订单 `.od-panel-head:20px 22px`、`.od-panel-body:0 22px 22px`；团队编辑 `.tm-editor .tm-panel:22px 24px 24px`，`.tm-metadata:24px`；报价 `.qt-pad:22px`，`.qt-stack:gap 16px` |
| 表单与详情 | 订单 `.od-grid:repeat(2,minmax(0,1fr))`、`gap:20px 24px`，`.od-wide` 跨整行，编辑最大宽 `1760px`；团队 `.tm-form-grid` 两列、`gap:24px`，编辑最大宽 `1120px`，`.tm-detail-grid` 两列、列隙 `16px`，基本资料字段四列 |
| 筛选与操作 | `.od-filters`／`.tm-filters` 为可换行 Flex，`padding:20px 22px`、`gap:16px`、底部对齐；`.od-actions:gap 10px`，`.tm-actions:gap 8px`，`.tm-row-actions:gap 14px`；两种字段标签与控件均相隔 `5px` |
| 报价编辑外层 | `.qt-editor:grid-template-columns:minmax(0,1fr) 400px;gap:16px`；`.qt-summary:position:sticky;top:16px`；`.qt-work` 上下 `22px/28px`，`.qt-gutter` 左右 `clamp(14px,3.2cqw,36px)`；`.qt-fields` 两列、`gap:13px`，`.qt-customer-grid` 四列 |

新增报价明细的现行网格必须按代码保留：

- `.qt-edit-lines` 定义 `--qt-line-columns:2% 35% 5% 13% 30% 10% 5%` 和 `container:quote-lines / inline-size`，依次对应序号、商品信息、单价、数量、优惠、金额、操作。`.qt-edit-head`／`.qt-edit-line` 共用该变量；没有额外列间隙，内容区常规右内边距 `12px`，序号和单价为 `4px`，操作为 `0`。商品行内边距 `16px`、行间距 `12px`，公共表头上下内边距 `10px`、字体 `12px/18px`。
- `.qt-edit-info` 内部为 `96px minmax(0,1fr)`、`gap:12px`；图片跨两行，最小高 `96px`，规格只占名称文字区域。`.qt-inline-field` 为 `64px minmax(0,1fr)`、`gap:12px`，左侧标签行高 `36px`。
- `.qt-edit-line-note` 跨父网格 `3 / 6`，使用 `grid-template-columns:subgrid;column-gap:0`；`.qt-edit-note` 在子网格 `2 / -1`。因此备注输入左边缘对齐数量组合框、右边缘对齐优惠内容区，不能退回历史版的备注宽度。备注初始高和最小高均 `36px`，保留多行及纵向调整。
- 订单 `.od-edit-list` 使用独立 `--od-order-columns:120px minmax(190px,1.15fr) minmax(230px,1.35fr) 132px minmax(180px,1fr) minmax(120px,.7fr) 56px`，`container:order-lines / inline-size`；表头与商品行复用该列定义，列隙 `16px`，商品行上下内边距 `16px`、行间距 `8px`。不能用报价比例替换订单列定义。

断点按 **视口 Media Query** 和 **内容容器 Query** 分开使用：

| 规则 | 真实行为 |
| --- | --- |
| 视口 `≤1100px` | 团队详情面板改单列、基本资料由四列变两列，筛选移除最大宽限制 |
| 视口 `≤1000px` | 订单 `.od-metadata` 由四列变两列 |
| 视口 `≤800px` | 标准页头左右 `16px`、标题区最小高 `59px`；外壳改覆盖菜单，宽 `min(260px,calc(100vw - 48px))`，正文左边缘为 `0`。订单正文 `18px 16px 24px`、统计四列变两列、表单双列变单列；团队正文 `16px 16px 24px`、表单和详情字段单列、表单间距 `20px`；选品筛选改单列 |
| 视口 `≤600px` | 日期区间铺满可用宽度，日历从相邻双月变为单月；浮层左右至少留 `16px` |
| 视口 `≤480px` | 外壳品牌 `16px`，隐藏用户名区域，主题按钮为 `36 × 36px` 图标按钮并保留可访问名称 |
| 报价内容容器 `≤1080px / ≤880px / ≤400px` | 编辑外层改一列且汇总取消 sticky／客户资料四列改两列／表单和资料改一列；`≤680px` 时 `.qt-pad` 为 `14px`。标准页头标题仍由后加载的 `page-header.css` 决定，不能把模块旧 `h1:24px` 声明当成最终页头规格 |
| `quote-lines ≤1100px / ≤520px` | 隐藏公共表头，恢复 `.qt-edit-label`；中宽网格为 `24px 64px minmax(0,1fr) minmax(0,1fr) 64px`，最窄为 `24px 64px minmax(0,1fr) 64px`、列隙 `8px`、内边距 `12px`；规格和行备注重排，备注独占一行 |
| `order-lines ≥1240px / ≤1239px / ≤520px` | 宽时逐项标签仅供读屏；中宽隐藏公共表头并使用 `96px minmax(0,1fr) minmax(0,1fr) 56px`，图片区 `96px`；最窄为等宽两列、图片 `72px`、内边距 `16px` |

### 5. 圆角、边框、阴影与焦点

| 对象 | 当前参数 |
| --- | --- |
| 卡片 | `.od-panel/.tm-panel/.qt-panel` 圆角 `12px`、边框 `1px solid` 主题边框色、实体主题背景；订单／团队普通面板没有阴影。公共 `--radius-panel:12px`；欢迎页 `.welcome-card` 是 `16px` 的例外 |
| 控件 | 公共 `--radius-control:8px`；`.od-btn/.tm-button/.qt-btn` 及普通输入框圆角 `8px`、边框 `1px`。团队按钮使用圆角变量，其他采样控件保留现有字面值 |
| 小元素 | `.od-badge/.tm-badge` 圆角 `5px`；`.erp-product-thumb` 圆角 `7px`；侧栏圆形收起按钮为 `50%` |
| 公共面板阴影 | `--shadow-panel:0 8px 32px light-dark(rgb(29 29 31 / 4%),rgb(0 0 0 / 12%))`，用于欢迎卡片和团队 Toast |
| 模态阴影／遮罩 | 订单和团队弹窗 `0 24px 80px #0003`；遮罩分别为 `#10203970`、`#0005`。报价普通弹窗 `0 18px 60px var(--shadow)`，局部 `--shadow:light-dark(#253e6d14,#0006)`，遮罩 `#101b32a8` |
| 浮层阴影 | `.app-menu-popover:0 8px 24px #0002`、圆角 `10px`；`.erp-range-popup:0 10px 36px #10203926`、圆角 `12px` |
| 焦点 | 全局 `:focus-visible` 为 `3px solid var(--action)`、偏移 `4px`；报价模块为 `2px`、偏移 `2px`；公共面包屑为 `2px`、偏移 `3px`。`.od-price-entry` 与 `.qt-quantity-control` 用 `:focus-within` 的 `2px` 外框和 `2px` 偏移替代内部 input 描边；`.erp-range-control` 用操作色边框及 `0 0 0 2px color-mix(in srgb,var(--action) 14%,transparent)` |

### 6. 核心组件与交互模式

#### 表单、输入与错误反馈

- 订单／团队普通输入：最小高 `36px`，`padding:7px 11px`，`13px/20px`，宽 `100%`、`min-width:0`。订单 `field()` 输出 `<label class="od-field"><span>标签</span><input …>…</label>`；团队 `field()` 输出 `.tm-field` 包裹的 `label[for="tm-…"]`、同 ID 的控件和帮助文字。标签在上，间隔 `5px`。团队 `input:read-only`、订单 `input[readonly]`／禁用下拉使用次级背景和辅助文字。
- 报价 `field()` 输出 `.qt-field`，必填星号为 `.qt-required`；普通单行输入 `height:36px;padding:6px 9px;font-size:13px`，普通多行文本初始高／最小高 `75px`。规格与行备注采用前述 `.qt-inline-field` 横向标签，不套用普通上标签布局。
- 报价数量用 `.qt-quantity-control` 的单一 `36px` 外框，右侧 `.qt-quantity-unit` 后缀为 `padding:6px 8px`、左分隔线 `1px`，单位点击仍聚焦数量输入；精度放在 `title` 和 `aria-describedby` 关联的 `.qt-sr-only`，桌面交易标签 `.qt-edit-label` 保留读屏语义。报价单价只读，不引入订单的人工改单价输入。
- 订单成交价用 `.od-price-entry` 单一 `36px` 外框；`.od-price-prefix` 最小宽 `46px`、右分隔线 `1px`；内部 input 高 `34px`、无独立边框，`.od-price-clear` 宽 `28px`，空值隐藏。只读与错误通过 `:has([readonly])`、`:has([aria-invalid=true])` 同步整个组合框。订单数量与单位用 `.od-quantity-entry` 的 `minmax(0,1fr) 48px` 两列相接。
- 字段错误同时标记 `aria-invalid="true"` 和错误文字：订单 `.od-error` 为 `12px`／`--danger`，ID `od-error-字段名`；团队 `.tm-field-error` 为 `12px`、上边距 `1px`，ID `tm-字段名-error`；报价 `.qt-inline-error` 为 `12px`、上边距 `5px`，ID `qt-err-…`，空时 `display:none`。输入通过 `aria-describedby` 关联帮助／错误，订单和团队保存校验失败后聚焦首个错误字段。
- 页面错误：团队 `.tm-feedback.tm-error[role="alert"]` 最大宽 `1120px`，`padding:16px 20px`、圆角 `8px`，错误色边框混色 `35%`、背景混色 `5%`；报价 `.qt-banner.qt-error[role="alert"]` 使用 `--red-soft/--red`；订单弹窗 `.od-dialog-error[role="alert"]` 用 `13px` 错误文字，字段错误再关联输入。失败保留草稿。
- 日期区间复用 `ERPDateRange.render(label,start,end)`／`validate(root,true)`，`.erp-range-control` 单一边框、`36px` 高；格式 `YYYY-MM-DD`。日历 `.erp-range-popup` 宽 `600px`，最大宽／高均留视口边距 `32px`；箭头键选日、Esc 撤销未完成选择并恢复焦点。`erp:date-range` 只通知所属模块，订单仍点击查询，报价原有日期筛选仍立即生效；报价编辑的单个 `datetime-local` 不改为区间。

#### 按钮层级与操作位置

| 模块 | 次按钮 | 主按钮 | 文字／危险操作 |
| --- | --- | --- | --- |
| 订单／财务 | `.od-btn`：最小高 `36px`、`padding:7px 14px`、主题面板底、正文色 | `.od-btn.od-primary`：`--action` 背景与边框、`--surface` 文字、字重 `600`；hover `brightness(.95)` | `.od-btn.od-link`：透明、无边框、`padding:4px 0`、操作色，hover 下划线；危险操作叠加 `.od-danger` 错误色，不存在统一红底危险按钮 |
| 团队 | `.tm-button`：最小高 `36px`、`padding:7px 14px`、`13px/20px` | `.tm-button.tm-primary`：同样使用 `--action`／`--surface`、字重 `600`，hover `brightness(.95)` | `.tm-button.tm-text`：无边框／内边距、最小高 `30px`、操作色；叠加 `.tm-danger` 表示停用／解除 |
| 新增报价 | `.qt-btn`：最小高 `36px`、`padding:5px 11px`、图文间距 `7px` | `.qt-btn.qt-primary`：白字／`--cta`、透明边框、水平内边距 `14px`、`0 2px 4px var(--shadow)`；hover `brightness(1.1)` | `.qt-link` 为文字操作，可叠 `.qt-danger`；`.qt-btn.qt-danger` 为 `--red/--red-soft`。当前明细替换／移除用 `.qt-btn.qt-icon-btn`，`32 × 32px`；`.qt-edit-actions` 移除项按 `data-act="remove-line"` 显示错误色 |

- 三模块禁用按钮均使用原生 `disabled`、`opacity:.48`、`cursor:not-allowed`；不只改变颜色。无文字图标按钮使用 `aria-label`，报价 `button()` 同时生成 `data-tooltip`，外壳样式在 hover／键盘焦点显示提示。
- 新增报价「取消／预览客户版／保存报价单」位于页头右侧；团队编辑 `.tm-savebar` 使用 `position:sticky;bottom:0;z-index:1`，左右分布状态和操作，桌面 `padding:16px 24px`、`margin:24px -36px -28px`，窄屏 `12px 16px`、`margin:20px -16px -24px`。不把某一页的操作位置强制套用到其他页。

#### 表格、空状态、分页与加载

- 订单／团队使用原生表格：`width:100%;border-collapse:collapse;text-align:left;font-size:13px`；表头 `12px/500`、辅助文字色、次级背景、`padding:12px 16px`、上下 `1px` 边框；数据单元格 `padding:17px 16px`、底边 `1px`、垂直居中、默认不换行。末行移除底边。订单 hover 为 `--surface-muted`，团队 hover 为 `color-mix(in srgb,var(--surface-muted) 45%,var(--surface))`。
- `.od-tablewrap/.tm-tablewrap` 自身 `overflow-x:auto;overscroll-behavior-x:contain`，订单／团队 `table()` 增加 `role="region"`、`aria-label`、`tabindex="0"`，`th` 使用 `scope="col"`；不让宽表撑开工作区。
- 报价／订单选品共用 `.erp-sku-table`：最小宽 `1060px`、固定表布局；表头高 `40px`、`padding:10px 12px`、`500 12px/18px`；数据行高 `76px`、`padding:12px`、`13px/20px`，辅助 `.erp-sku-meta:12px/18px`。第 1／2／3／4／5／7 列宽 `54/76/200/140/110/220px`，第 6 列使用余量。长内容单行省略，勾选框 `17px`；缩略图 `.erp-product-thumb:48 × 48px`，`object-fit:contain`，无图／加载失败显示占位。编辑页商品明细采用 Grid，不伪装成普通表格复用这些行高。
- 分页 `.od-pagination/.tm-pagination` 位于表格下方，左右分布总数和翻页操作，可换行，`gap:12px;padding:16px 22px;border-top:1px solid var(--border)`，文字 `12px`；当前订单和团队每页 **6 条仅用于演示**，边界页禁用相应按钮，不作为正式系统固定页大小。选品长结果在弹窗正文滚动，不增加分页。
- 空状态：订单 `.od-empty` 最小高 `240px`、`padding:40px 22px`、`gap:10px`；团队 `.tm-empty` 最小高 `280px`、`padding:64px 20px`、`gap:12px`，附 `32px` 的 `.tm-empty-symbol`；报价新增空明细 `.qt-empty` 为 `padding:38px 15px;gap:8px`，图标容器 `40px`、圆角 `10px`。分别提供首次创建、筛选无结果／重置和加载失败／重试文案。
- **现有采样没有 Skeleton／Spinner 组件。** 订单／团队加载使用 `role="status"`、`aria-busy="true"` 和文字占位；订单提交临时禁用可操作控件、设置 `aria-busy` 并追加 `.od-notice[role="status"]`；团队保存用禁用 `fieldset` 和「保存中…」文字。报价当前模拟保存同步执行，没有相同的异步提交加载层，不把订单模式写成报价已实现的能力。

#### 弹窗、浮层与反馈

> [!NOTE]
> 轻量确认与警告弹窗（如未保存离开拦截、删除/作废二次确认）的现行统一规范以正文 [3.7 统一确认与警告弹窗（Alert Dialog）](#37-统一确认与警告弹窗alert-dialog) 为准。本节保留 2026-12-04 采样时的原型现状，供后续同步原型时核对差异。

| 对象 | 尺寸与操作栏 |
| --- | --- |
| 团队 `dialog` | 宽 `min(520px,calc(100vw - 32px))`、最大高 `calc(100dvh - 40px)`、圆角 `12px`；`.tm-modal-head:20px 24px 16px`，正文 `24px`、内部滚动且最大高 `calc(100dvh - 220px)`；`.tm-modal-footer:16px 24px`，按钮靠右、间距 `8px`；≤800px 三段内边距均 `16px` |
| 订单普通 `dialog`／`.od-guard` | 宽 `min(680px,calc(100vw - 32px))`、最大高 `calc(100dvh - 48px)`、圆角 `14px`；`.od-dialog-head:18px 22px`，正文 `22px`，`.od-dialog-footer:16px 22px`、右对齐、间距 `10px`。普通弹窗未统一设置独立正文最大高度，不宣称所有弹窗均固定头尾 |
| 报价普通 `.qt-dialog` | 默认 `--dialog-width:520px`，实际宽 `min(var(--dialog-width,520px),calc(100% - 28px))`、最大高 `min(86vh,800px)`、圆角 `13px`；`dialogContent()` 设置宽度变量。打开时 Flex 纵向布局，头尾 `13px 17px`、正文 `17px;overflow:auto`；通用确认操作通过 `dialogButtons()` 置于底栏右侧 |
| 两处选品弹窗 | 订单 `dialog[data-kind="sku"]`、报价 `.qt-dialog[data-kind="picker"]`：宽 `min(1200px,calc(100vw - 32px))`、最大高 `min(800px,calc(100dvh - 48px))`、圆角 `14px`；Flex 纵向，头尾不收缩、正文内部滚动。头部 `18px 22px`，正文 `22px`（≤800px 为 `16px`），底栏 `16px 22px`，左侧已选计数、右侧取消与添加；未选时确认禁用 |

- 模态均调用原生 `showModal()`／`close()` 并使用 `aria-labelledby`。团队保存 `modalReturn`、报价保存 `dialogReturnFocus`、订单保存 `trigger`；关闭后恢复发起控件焦点。订单弹窗显式处理 Tab 循环，其他弹窗使用原生模态限制；Esc 走各模块关闭逻辑，订单脏弹窗还要放弃确认。当前没有业务 Drawer 组件；窄屏覆盖侧栏由 `.app-mobile-menu` 和遮罩实现，不写成已存在的通用抽屉库。
- Toast 不统一位置或颜色：`.od-toast` 顶部 `80px` 居中，正文色背景／面板色文字、圆角 `8px`、`padding:12px 20px`、`z-index:200`；`.tm-toast` 同样顶部 `80px` 居中，面板背景／成功色文字、圆角 `10px`、同样内边距、`z-index:10`；两者 `4500ms` 后隐藏。报价 `.qt-toast` 右下 `18px`、圆角 `8px`、`padding:10px 14px`、`z-index:2`。入口三者均有 `role="status"`。
- 页头／面包屑复用 `ERPBreadcrumb(items)`、`.erp-page-header/.erp-page-headline/.erp-page-description`。面包屑为 `nav[aria-label="面包屑"] > ol > li`，末项 `aria-current="page"`、字重 `600`、不可点击；分隔符用 CSS `5 × 5px` 细箭头，项间 `8px`、换行 `4px`，父级按钮点击热区通过伪元素扩为 `36px` 高。
- 导航沿用 `window.ERPModules` 的 `navigate/leave/isDirty` 与 `erp:section`；菜单／历史切换先完成草稿确认，取消保留 Hash 和输入。窄屏菜单打开由 `inert` 限制背景交互并处理 Tab／Esc／焦点恢复。全局 `prefers-reduced-motion:reduce` 关闭动画、过渡和流畅滚动，不为本节追加新动画。

### 7. 硬性禁止项与现有例外

1. **禁止跨模块泄漏样式或复制应用外壳。** 业务选择器限定在对应根节点；公共规则只放现有 `_shared/` 或外壳中。新页接入现有挂载点与导航，不用 iframe 装载业务模块，不复制顶部栏／侧栏；订单 `.od-proof-frame` 的 PDF 凭证预览不属于业务模块嵌套。
2. **禁止用新固定背景色绕开公共主题。** 页面、面板、表头、输入与弹窗复用公共背景／边框 Token；报价现有局部映射和 `--cta` 保留。项目并没有“禁止所有 hex”的现行约束：Token 定义、报价局部状态色、遮罩／阴影、日历选中态和团队下拉箭头 SVG 都有固定值，不因文档整理批量改色。
3. **禁止绕开共用交互。** 日期区间不拆回两个独立边框；面包屑不另写斜线／重复图标／直接覆盖 Hash；页内页签统一遵循 [3.3 统一页内页签（Tabs）](#33-统一页内页签tabs)，不再混用软底色块与底线样式，也不得给底线页签叠加普通按钮圆角边框；选品复用现有筛选和缩略图回退。调整报价明细不能采用历史记录中的旧比例、旧图片尺寸或丢掉当前备注 `subgrid` 对齐；保留单据各自的金额对齐、精度、草稿和查询生效方式。
4. **禁止移除键盘与状态语义。** 不用纯样式代替 `disabled/readonly/aria-invalid/aria-describedby`；不能只用颜色表示错误或状态；不把加载失败渲染成空列表。仅当组合框已有 `:focus-within` 可见焦点时保留内部 input 的 `outline:0`，不能全局清除焦点；图标按钮保留可访问名称。
5. **禁止静默丢弃草稿或提前改变导航。** 继续调用模块 `leave()`／`isDirty()`，确认后才切换页面和地址；模拟失败保留输入，不因换主题重绘。敏感字段按已有权限分支裁剪，不能靠隐藏 CSS 或禁用输入宣称实现正式授权；模拟保存不描述成真实持久化。
6. **禁止将动态值未经转义插入 HTML。** 沿用模块 `safe()`／`escape()`；公共 `ERPBreadcrumb` 的 `label` 自动转义，`control` 只接收已有模板函数生成的可信按钮 HTML。模块 helper 中有些参数本来就是 HTML 片段，不能把用户原文直接当该片段传入。
7. **不新增脱离本仓库的样式体系或假组件。** 本次现状没有 Tailwind、React／Ant Design 运行时、Skeleton／Spinner 或业务 Drawer；不编造相关类名、组件路径或已实现状态，不为纯规范整理新增依赖和空目录。
8. **不存在“禁止所有行内 style”的约定。** `prototypes/app.js`／`date-range.js` 用 `.style.left/top` 定位浮层，`product-selection.js` 用行内尺寸定位演示图片切片，订单进度用计算后的 `style="width:…%"`，报价 `dialogContent()` 用 `style.setProperty('--dialog-width',…)`，当前页面也有少量静态行内间距。保留这些现用实现；复用组件时从对应样式文件读取固定结构，不虚构全仓行内样式禁令。
