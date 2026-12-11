# Mini ERP Design Agent Instructions

## 项目定位与边界

本仓库是「築綠 MINI ERP」的独立产品设计中心，负责产品需求、业务流程、信息架构、统一设计规范、HTML 交互原型及设计资源。

- `mini-erp-design`：定义产品外观、交互和业务需求，维护项目级通用 AI Skills。
- `mini-erp-api`：负责 Java / Spring Boot、业务逻辑、权限、正式 API、PostgreSQL、SQL 与迁移。
- `mini-erp-web`：负责正式 React + Ant Design Pro 页面、组件、路由、状态管理与接口对接。
- 本仓库不承载正式前后端业务代码。除非任务明确要求，不修改其他两个项目。

## 开始任务前

1. 阅读本文件、[DESIGN.md](DESIGN.md) 和 [产品概览](docs/product/overview.md)。
2. 查阅对应 `docs/requirements/`、`docs/workflows/` 和现有原型，理解字段、状态与业务规则；涉及新增页面、模块或导航时，同时阅读 [统一原型工作区](docs/decisions/prototype-workspace.md)。
3. 本仓库只维护设计文档；后端开发、接口契约、数据库与联调文档由 `mini-erp-api` 维护，不在此复制或编写。
4. 确认影响到的文档、原型、公共资源及引用路径，保留与任务无关的本地改动。

默认使用中文沟通。设计文档中的验收口径不等于正式功能已实现、已部署或已验收。

## 文件组织

- `docs/product/`：产品总体说明、信息架构与术语。
- `docs/requirements/<业务模块>/`：需求、业务规则和验收口径。
- `docs/workflows/`：跨页面、跨模块的业务流程。
- `docs/decisions/`：现行设计决策与结构约定。
- `docs/history/`：旧方案、修订过程与历史验证，只供追溯，不作为现行需求或工作指令。
- `prototypes/<业务模块>/<原型>/`：业务原型的样式、脚本及实际需要的资源；已有模块 `index.html` 保留为转向统一工作区的兼容入口。
- `prototypes/_shared/`：已有且实际使用的公共样式、脚本；不要创建空壳工具或模拟数据文件。
- `prototypes/index.html`：统一应用入口，维护顶部栏、侧栏、欢迎页及模块挂载点；`prototypes/app.js` 管理导航与路由，`prototypes/styles.css` 管理外壳布局。新增、移动或切换原型基准时同步更新。
- `assets/`：有实际图片、图标、字体或截图时再按类型创建子目录。
- `.agents/skills/`：不同 AI 工具共用的技能，保留完整文件，避免依赖本机绝对路径的软链接。

目录按实际内容建立，不为尚未设计的订单、官网或系统页面创建空原型。后端开发文档、接口契约、数据库设计、SQL、迁移及后端测试记录均由 `mini-erp-api` 维护，不在本仓库保留副本；不要整目录覆盖同步后端 `docs/`。

## 设计与 Skills

- 项目视觉规范以 `DESIGN.md` 为准，具体业务页已确认的实施细节查阅对应需求文档。
- 日期／时间区间统一采用 Ant Design `DatePicker.RangePicker` 的交互规范：同一边框内显示「开始日期 → 结束日期」，支持联动选取、范围高亮、清空及键盘输入，不再使用两个独立日期框。桌面展开相邻双月，窄屏使用单月联动，浮层不得撑宽页面；保留月份／年份导航、箭头键选日、Esc 取消未完成选择并恢复焦点、有效日期和起止顺序校验。默认日期格式 `YYYY-MM-DD`；确需时分秒时再按页面需求启用时间选择，不改变已有字段精度或日期边界。
- HTML 原型复用 `prototypes/_shared/scripts/date-range.js` 与 `prototypes/_shared/styles/date-range.css`，用原生实现一致的视觉和交互；正式 React 页面使用 Ant Design `DatePicker.RangePicker`，本仓库不为此引入 React／Ant Design 运行依赖。组件改造须保留目标页面已有的单边日期筛选、立即生效或点击查询等业务行为。新建或改造区间筛选时同时检查其他现用区间入口，历史原型和单日期字段不批量改造。
- 涉及 Apple 风格材质、字体、动效或手势时，按需阅读 `.agents/skills/apple-design/SKILL.md`。
- 项目规范优先于第三方 Skill 中冲突的建议，不因使用 Skill 而增加无关动画或依赖。
- 商品 V8、报价 V14 及客户版已有视觉基准，目录迁移不改变其样式和交互；不得擅自重新设计已定稿页面。
- 需求与既有规范冲突时，说明具体冲突及影响，按用户明确的任务范围处理，不自行创造新业务规则。

## 原型开发

- 使用原生 HTML、CSS、JavaScript 与演示数据，无需默认引入构建工具、框架或服务端。
- 新业务原型默认接入统一工作区，按需要拆分为 `styles.css`、`app.js`、`mock-data.js`；仅在独立布局或兼容入口确有需要时新增 `index.html`，不为每个子页面复制整套应用。
- 优先复用 `prototypes/_shared/` 中的设计 Token 和基础样式；当前历史原型保持自包含，修改相关页面时再按需提取共用内容。
- 原型应展示关键操作、空状态、错误、禁用、加载及完成反馈，并保留键盘操作、焦点管理和减少动态效果的支持。
- 默认不连接真实数据库或真实业务接口；不能把模拟保存、计算、认证和解锁当作生产能力。
- 沿用目标页面的语言，避免无意混用简繁体。历史文件放在原型目录的 `history/`，不批量覆盖旧版本。

## 统一原型工作区（后续设计默认规范）

- 后续新增或改造的 ERP 业务页面均接入 `prototypes/index.html`。入口默认显示欢迎页，点击左侧菜单后在主内容区直接渲染对应业务 UI；只为已有或本次实际设计的页面加入菜单。
- 全部业务模块共用顶部栏与一条业务侧栏。参考截图中的地址栏、标签栏、浏览器边栏及窗口控制属于浏览器界面，不纳入原型。使用原生 DOM 渲染，不嵌套 iframe、导出预览运行时或重复侧栏；结构改造保留已确认业务页的视觉、字段、计算与交互。
- 默认沿用现有外壳尺寸：顶部栏高 `64px`，从页面左边缘开始；业务侧栏展开宽 `224px`、收起宽 `64px`。桌面通过侧栏右边缘的圆形箭头按钮切换，收起后保留欢迎、业务模块和资料图标，点击模块图标打开子菜单，当前模块继续高亮。视口 `≤800px` 时由顶部菜单按钮打开覆盖菜单，支持遮罩关闭、Esc、Tab 焦点循环与关闭后焦点恢复，打开时限制背景交互。宽表只在自身容器内横向滚动。
- 复用现有 Hash 路由与菜单选中态，支持地址定位、刷新及浏览器前进后退。当前详情和编辑通过业务页内操作进入，刷新回到所属列表；只有需求明确要求时才扩展独立深链接。业务页内部返回或切换也须同步所属菜单。
- 模块沿用 `window.ERPModules` 的 `navigate`、`leave`、`isDirty` 接口，并通过 `erp:section` 事件同步导航。样式限定在各模块独立根节点下，公共 Token 与基础排版复用 `prototypes/_shared/`，避免影响其他模块。
- 菜单和浏览器历史切换均须保护未保存草稿：确认后才提交页面与地址变更；取消保留页面、地址和填写内容。刷新或关闭页面时接入浏览器原生未保存提醒，不承诺超出浏览器策略的拦截能力。
- 模块切换保留会话内已模拟保存的数据与筛选，整页刷新恢复演示样例；不擅自增加持久化或跨模块数据同步。
- 客户版预览和截图按需求使用独立布局，保留返回业务页的入口；密码库独立站点继续遵循独立认证边界。需求文档、客户版样稿及历史版本集中从「设计资料」访问，旧模块入口保留转向兼容。
- 新增或调整模块时，同步入口菜单、路由、挂载点、模块资源、信息架构和受影响的需求与验收说明。完整结构约定见 [统一原型工作区](docs/decisions/prototype-workspace.md)。

## 业务边界

- 内部商品和官网商品独立维护，不默认建立同步或绑定关系。
- 首版库存按 SKU 人工设置当前数量，没有出入库流水、自动扣减或预占；零库存不阻止报价。
- 采购价和售价分别设置金额与币种，仅支持 CNY、TWD，不自动换汇；报价全单同币种。
- 数量按 SKU 精度校验，报价保留商品快照及历史单价，具体优惠计算遵循需求文档。
- 订单与财务配套已提供交互原型，正式功能由实现项目承担；报价完整转单成功后锁定修改和删除，创建前放弃转单或失败不锁报价；正式订单后来取消不解锁原报价，需据原报价生成新报价。当前代理停用不阻止建单，本单无代理且无佣金，历史代理快照及档案关系保留。未完结订单取消、收款审批作废、采购独立及正式商品锁定按现行订单与采购需求执行。
- 收款审批通过前可修改并记录前后值，通过即有效；订单完结后单独入账，满 10 天自动处理，入账前财务修订留痕、入账后锁定。亏损订单两类提成记录 0，正常入账与流水，提成归完结月份、次月 15 日全额发放。无 SKU 手工采购数量最多两位、单位选填；无订单采购属于公司内部支出，不计订单成本。供应商收款资料修改时确认是否同步已生成未付款单，历史实付不覆盖。本轮只同步文档，原型后续更新。
- 密码库采用独立认证与客户端加解密，设计调整不能削弱既有安全契约。

## 修改与验证

- 采用能完整解决问题的最小改动，不添加任务之外的抽象、依赖或功能。
- 需求变更时同步更新相关流程、原型、验收说明；API 变更由后端项目维护正式契约，本仓库仅更新受影响的业务与交互设计。
- 文档或目录调整检查路径、链接和文件完整性；纯文档改动不额外建立测试体系。
- 本地生成的测试文件统一放在根目录 `tests/`，命名为 `<功能名>.test.cjs`，功能名使用小写字母与短横线（如 `team-model.test.cjs`）。该目录由 Git 忽略，不提交测试脚本；本地缺失时按本次改动范围生成所需检查。
- 原型改动在浏览器验证涉及的操作和桌面、窄屏布局；非平凡计算逻辑补充最小有效校验。
- 工作区或导航改动先生成或更新本地 `tests/navigation.test.cjs`，再运行 `node --test tests/navigation.test.cjs`，并检查菜单选中态、模块切换、草稿确认的取消与继续、刷新、前进后退及旧入口。布局至少覆盖 `1920 × 1080` 桌面和 `390 × 844` 窄屏；新增导航分支时同步最小有效回归检查。
- 运行方式：仓库根目录执行 `python3 -m http.server 8787 --bind 127.0.0.1`，访问 `http://127.0.0.1:8787/prototypes/`。
- 交付时说明修改与验证结果，以及未验证项和已知限制，不将原型演示描述为后端联调通过。

## UI Design Guidelines

以下《项目 UI 设计规范》依据 2026-12-04 工作区实际代码整理。采样为当前新增报价单、订单列表／新建订单、团队销售档案，另核对共用订单模块的财务收款审核。排除迁入的商品 V8、报价旧列表／详情／模板、客户版和所有 `history/` 原型；**当前新增报价单是明确纳入的例外**，按现行代码记录，不采用报价文档后半部分已被替代的图片尺寸、列宽或验证记录。公共工作区及 `_shared/` 的现用代码纳入范围。本节记录实现约定，不代表正式前端已经实现；视觉总则仍以 [DESIGN.md](DESIGN.md) 为准。

### 1. 技术栈、目录与组件引入

| 层级 | 实际路径与约定 |
| --- | --- |
| 入口与外壳 | [prototypes/index.html](prototypes/index.html)、[prototypes/styles.css](prototypes/styles.css)、[prototypes/app.js](prototypes/app.js)；原生 HTML、普通 CSS、JavaScript IIFE、字符串模板与 DOM 事件委托，无构建步骤。 |
| 公共基础层 | [tokens.css](prototypes/_shared/styles/tokens.css)、[base.css](prototypes/_shared/styles/base.css)；没有独立 `components/` 组件库目录，没有 Tailwind、CSS Modules、Sass 或 React／Ant Design 运行依赖。 |
| 公共 UI | `_shared/styles/` 下的 `page-header.css`、`breadcrumb.css`、`date-range.css`、`product-selection.css`；`_shared/scripts/` 下的同名业务工具 `breadcrumb.js`、`date-range.js`、`product-selection.js`，分别暴露 `window.ERPBreadcrumb`、`window.ERPDateRange`、`window.ERPProductSelection`。页头仅有 CSS，不存在 `page-header.js`。 |
| 新增报价单 | [quotation/app.js](prototypes/sales-management/quotation/app.js) 中的报价编辑渲染与 [quotation/styles.css](prototypes/sales-management/quotation/styles.css)；根节点 `#erp-quote-prototype`，类前缀 `qt-`，动作 `data-act`，字段绑定 `data-bind`。 |
| 订单与财务 | [order/app.js](prototypes/sales-management/order/app.js)、[order/styles.css](prototypes/sales-management/order/styles.css)、同目录 `model.js`、`mock-data.js`；共用 `#erp-order-prototype`，类前缀 `od-`，动作 `data-od`。 |
| 财务闭环与最小采购 | [closure/app.js](prototypes/finance-management/closure/app.js)、同目录 `model.js`、`mock-data.js`、`styles.css`，采购审批付款另用 `procurement-model.js`／`procurement.js`；复用订单根节点与 `od-` 基础样式，局部类 `fn-`，动作 `data-fn`，由订单模块注入现有工具。 |
| 团队档案 | [people/app.js](prototypes/team-management/people/app.js)、[people/styles.css](prototypes/team-management/people/styles.css)、同目录 `model.js`、`mock-data.js`；根节点 `#erp-team-prototype`，类前缀 `tm-`，动作 `data-action`。 |

- CSS 按入口现有顺序加载：`tokens.css` → `base.css` → 各模块样式 → `breadcrumb.css` → `page-header.css` → `product-selection.css` → `date-range.css` → 外壳 `styles.css`。公共页头、面包屑等后置规则负责覆盖模块旧声明。脚本使用 `defer`，公共工具先于使用它的模块，`model.js`／`mock-data.js` 先于模块 `app.js`，外壳路由脚本最后加载；沿用入口现有 `?v=…` 资源版本参数。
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

- 公共 `--font-sans`：`-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "PingFang TC", "Microsoft YaHei", sans-serif`；没有下载字体或 `@font-face`。报价根节点仍显式使用 `-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`，不因整理规范替换它。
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
3. **禁止绕开共用交互。** 日期区间不拆回两个独立边框；面包屑不另写斜线／重复图标／直接覆盖 Hash；选品复用现有筛选和缩略图回退。调整报价明细不能采用历史记录中的旧比例、旧图片尺寸或丢掉当前备注 `subgrid` 对齐；保留单据各自的金额对齐、精度、草稿和查询生效方式。
4. **禁止移除键盘与状态语义。** 不用纯样式代替 `disabled/readonly/aria-invalid/aria-describedby`；不能只用颜色表示错误或状态；不把加载失败渲染成空列表。仅当组合框已有 `:focus-within` 可见焦点时保留内部 input 的 `outline:0`，不能全局清除焦点；图标按钮保留可访问名称。
5. **禁止静默丢弃草稿或提前改变导航。** 继续调用模块 `leave()`／`isDirty()`，确认后才切换页面和地址；模拟失败保留输入，不因换主题重绘。敏感字段按已有权限分支裁剪，不能靠隐藏 CSS 或禁用输入宣称实现正式授权；模拟保存不描述成真实持久化。
6. **禁止将动态值未经转义插入 HTML。** 沿用模块 `safe()`／`escape()`；公共 `ERPBreadcrumb` 的 `label` 自动转义，`control` 只接收已有模板函数生成的可信按钮 HTML。模块 helper 中有些参数本来就是 HTML 片段，不能把用户原文直接当该片段传入。
7. **不新增脱离本仓库的样式体系或假组件。** 本次现状没有 Tailwind、React／Ant Design 运行时、Skeleton／Spinner 或业务 Drawer；不编造相关类名、组件路径或已实现状态，不为纯规范整理新增依赖和空目录。
8. **不存在“禁止所有行内 style”的约定。** `prototypes/app.js`／`date-range.js` 用 `.style.left/top` 定位浮层，`product-selection.js` 用行内尺寸定位演示图片切片，订单进度用计算后的 `style="width:…%"`，报价 `dialogContent()` 用 `style.setProperty('--dialog-width',…)`，当前页面也有少量静态行内间距。保留这些现用实现；复用组件时从对应样式文件读取固定结构，不虚构全仓行内样式禁令。
