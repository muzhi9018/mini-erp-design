# 築綠 MINI ERP · 产品设计中心

`mini-erp-design` 统一管理 ERP 产品需求、业务流程、信息架构、UI 设计规范和可交互 HTML 原型，供设计、前端、后端与 AI 工具协作使用。

当前已有商品管理 V8、报价管理 V14、团队管理、订单与财务配套、客户版长页及历史原型。页面采用原生 HTML / CSS / JavaScript 与演示数据，无需安装依赖或构建。

## 项目分工

| 项目 | 职责 |
| --- | --- |
| `mini-erp-design` | 需求、流程、设计规范、交互原型、设计资源、通用 AI Skills |
| `mini-erp-api` | Java / Spring Boot、业务逻辑、权限、正式 API、PostgreSQL、SQL 与迁移 |
| `mini-erp-web` | 正式 React + Ant Design Pro 页面、组件、路由、状态管理和 API 对接 |

本仓库只维护产品与交互设计。后端开发、接口契约、数据库设计、SQL、迁移及联调文档由 `mini-erp-api` 维护，不在设计仓库保留副本。

## 目录结构

```text
mini-erp-design/
├── .agents/skills/apple-design/          # 跨 AI 工具共享的设计技能
├── .gitignore
├── AGENTS.md                            # AI 工作方式与修改边界
├── DESIGN.md                            # 统一设计规范
├── README.md
├── skills-lock.json                     # 已安装技能的来源记录
├── tests/                              # 本地生成的 *.test.cjs，Git 忽略
├── docs/
│   ├── product/                         # 产品概览、信息架构、术语
│   ├── requirements/
│   │   ├── product-management/          # 商品需求与验收
│   │   ├── sales-management/            # 报价与订单需求、原型验收
│   │   └── team-management/             # 销售员与代理档案需求
│   ├── workflows/                       # 商品到报价、档案关系、订单到完结流程
│   └── decisions/                       # 结构规划等设计记录
└── prototypes/
    ├── index.html                       # 统一应用外壳、侧栏与模块挂载点
    ├── app.js                           # 菜单、Hash 路由与跨模块离开确认
    ├── styles.css                       # 应用外壳与响应式布局
    ├── _shared/styles/                  # Token、基础排版与统一业务页头与面包屑
    ├── product-management/product/
    │   ├── index.html                   # 旧入口，转到统一工作区
    │   ├── app.js / styles.css          # 商品 V8，含分类和单位
    │   └── history/                     # 原始版本与嵌入式片段
    ├── team-management/people/          # 团队管理：样例、校验、页面和样式
    ├── sales-management/order/           # 订单与财务：样例、金额模型、页面和样式
    └── sales-management/quotation/
        ├── index.html                   # 旧入口，转到统一工作区
        ├── app.js / styles.css          # 报价 V14，含报价单和模板
        ├── customer-preview.html        # 客户版长页
        └── history/                     # 早期嵌入式原型
```

有实际内容时再创建 `assets/images/`、`assets/icons/`、`assets/fonts/`、`assets/screenshots/`，以及其他需求或原型目录。公共脚本和组件样式同样按实际复用需要添加。

## 查看原型

在仓库根目录执行：

```bash
python3 -m http.server 8787 --bind 127.0.0.1
```

打开 [原型工作区](http://127.0.0.1:8787/prototypes/)。入口默认显示欢迎页，左侧菜单切换业务页面，主内容区直接渲染原型，不嵌套 iframe。也可直接用浏览器打开 `prototypes/index.html`；页面资源使用相对路径及普通脚本，无需构建或通过 `fetch` 加载模块。

| 原型 | 入口 | 内容 |
| --- | --- | --- |
| 商品管理 V8 | [商品档案](prototypes/index.html#product/catalog)、[分类](prototypes/index.html#product/categories)、[单位](prototypes/index.html#product/units) | 商品档案、规格组合、SKU、分类、计量单位、图片与人工库存 |
| 报价管理 V14 | [报价单列表](prototypes/index.html#quotation/list)、[报价模板](prototypes/index.html#quotation/templates) | 报价列表、编辑、模板、客户资料、优惠与客户版预览 |
| 订单与财务 | [订单列表](prototypes/index.html#order/list)、[收款审核](prototypes/index.html#finance/reviews)、[收款账户](prototypes/index.html#finance/accounts)、[成本项配置](prototypes/index.html#finance/cost-items) | 报价转单、SKU／自填／混合建单、多次收款及凭证、审核、成本与财务完结；采购只展示关联 |
| 团队管理 | [销售档案](prototypes/index.html#team/salespeople)、[代理档案](prototypes/index.html#team/agents)、[我的销售](prototypes/index.html#team/my-salespeople) | 档案维护、逐人分配与账号关联；代理本人只读查看自己绑定的销售及两个分配比例 |
| 客户版长页 | [客户版样稿](prototypes/sales-management/quotation/customer-preview.html) | 客户信息、商品明细、备注与金额汇总 |

商品、销售、财务与团队业务页共用统一侧栏。Hash 地址可用于刷新、收藏和浏览器前进后退，刷新恢复对应列表页。详情及编辑暂不提供独立深链接。模块切换保留已模拟保存的数据与筛选，离开未保存的业务草稿或订单／财务弹窗时先确认；整页刷新后恢复样例。商品与团队维持独立样例；订单仅在显式报价转单时承接报价快照并回写转单状态，订单与财务共用一份会话数据。

顶部品牌栏通栏显示，左侧只有业务侧栏。顶部主题按钮可切换深色 / 浅色，默认跟随系统，手动选择保留于当前页面会话，刷新恢复跟随系统；切换不改变业务草稿。桌面菜单通过边缘圆形箭头收起为模块图标，点击模块图标打开子菜单；窄屏由顶部菜单按钮展开覆盖菜单。截图中的浏览器边栏不属于原型。

「设计资料」收录需求、客户版长页样稿和全部历史版本。历史文件保持原样。商品与报价的原目录 `index.html` 转到统一入口，已有链接继续可用。业务页图标沿用现有 Lucide CDN；网络不可用时使用原型自带的字符图标，导航图标为本地 SVG。

本地测试脚本统一放在 `tests/`，命名为 `<功能名>.test.cjs`（小写字母与短横线），该目录由 Git 忽略，克隆仓库后需按验证范围生成。导航检查：`node --test tests/navigation.test.cjs`；运行全部本地测试：`node --test tests/*.test.cjs`。结构、路由和交付检查见 [统一原型工作区](docs/decisions/prototype-workspace.md)。

订单列表样例：`SO-1151201-001` 含待审尾款；`SO-1151201-002` 已收齐，可填写 `2200 CNY` 结算查看 `600 CNY` 利润；`SO-20261201-003` 展示完结锁定；`SO-20261202-004` 展示货到付款及驳回补正。页面底部「原型演示设置」可切换销售、财务、成本维护和未授权身份，或查看空数据、加载、无配置、提交失败、凭证失败及完结冲突。

## 阅读资料

| 资料 | 入口 |
| --- | --- |
| 项目工作约定 | [AGENTS.md](AGENTS.md) |
| 统一设计系统 | [DESIGN.md](DESIGN.md) |
| 产品定位与范围 | [产品概览](docs/product/overview.md) |
| 模块与页面关系 | [信息架构](docs/product/information-architecture.md) |
| 业务术语 | [术语表](docs/product/terminology.md) |
| 商品设计 | [商品管理需求与验收](docs/requirements/product-management/product-management-design.md) |
| 报价设计 | [报价需求与验收](docs/requirements/sales-management/quotation-implementation-plan.md) |
| 订单设计 | [订单首轮需求与交互规划](docs/requirements/sales-management/order-management-plan.md)，含待确认口径及第 14 节原型说明 |
| 销售员与代理设计 | [档案实施方案](docs/requirements/team-management/salesperson-agent-implementation-plan.md)、[UI 与前端实施规范](docs/requirements/team-management/salesperson-agent-ui-spec.md) |
| 业务流程 | [商品到报价](docs/workflows/product-to-quotation.md)、[订单到完结](docs/workflows/order-to-completion.md) |
| 本次结构调整的原始建议 | [项目结构规划](docs/decisions/project-structure-proposal.md) |

## 设计与协作

1. 在本仓库梳理需求、字段、状态、权限与业务流程。
2. 按 `DESIGN.md` 制作或更新原型，并同步导航。
3. 确认原型与业务规则后，由前后端项目分别实现，再联调与验收。
4. 开发中需要调整已确认方案时，同步更新受影响的设计文档和原型。

`DESIGN.md` 约定统一原则与默认值，具体业务页以已确认的实施规格为准。商品 V8、报价 V14 的业务操作色及客户版配色已保留，本次结构调整不重新设计这些页面。

项目不绑定某个 AI 工具。Codex、DeepSeek Harness 等可共同读取 `AGENTS.md`、`DESIGN.md` 和 `.agents/skills/`。当前仅保留已安装的 `apple-design`，其他技能按需增加；第三方技能建议不覆盖项目规范。

历史原型仍为自包含 HTML，本次迁移保留原内容。新原型优先复用 `_shared/styles/`；需要独立交互或数据时，再在对应目录添加 `app.js`、`mock-data.js`。不要整目录镜像后端文档，以免覆盖设计资料或重复维护 SQL。

## 现状与限制

- 当前入口是 `prototypes/index.html`，包含欢迎页与统一业务侧栏；登录、官网及密码库尚无独立原型页面。
- 原型使用演示数据，保存与校验效果不能作为真实业务、认证或加密能力的证明；具体持久化行为以对应原型为准。
- 设计文档中的验收口径不代表正式环境已实现或已验收；开发和部署状态由对应实现项目记录。
- 文件已按新结构迁移，旧 `docs/prototypes/` 和根级业务文档路径不再使用；外部收藏或其他仓库的引用需要改为新路径。
