# 项目结构规划原始建议

归档日期：2026-12-11。本文仅保存修订过程、旧方案及历史检查，**不作为现行需求、实施指令或本轮验收证明**。旧记录中“本次／当前／已通过”等均指原记录时点，可能已被后续规则替代。

现行入口见[产品概览](../product/overview.md)；全部归档见[归档索引](README.md)。旧结构建议中的 AGENTS／DESIGN 样例同样只供追溯，不得当作现行工作指令。

## 记录 1：原始文件全文

来源：[现行文件](../decisions/project-structure-proposal.md)。以下为整理前保留内容，仅作历史追溯。

<!-- archive-record:project-structure-proposal.md:1 -->
## mini-erp-design 项目结构规划

### 一、项目定位

建议将 `mini-erp-design` 定位为一个独立的 **ERP
产品设计中心**，负责产品需求、业务流程、UI 设计规范和可交互 HTML 原型。

项目采用独立 Git 仓库，与 `mini-erp-api`（后端）和
`mini-erp-web`（前端）分开维护。

设计项目不绑定某一种 AI 编程工具，Codex、DeepSeek Harness
等工具可以共用同一套设计文档和项目级 Agent Skills。

### 二、推荐目录结构

``` text
mini-erp-design/
├── .agents/
│   └── skills/                         # 通用 AI 技能目录
│       ├── apple-design/
│       │   └── SKILL.md
│       ├── emil-design-eng/             # 可选
│       ├── learn-taste/                 # 可选
│       └── animate/                     # 可选
│
├── AGENTS.md                            # AI 工作规范
├── DESIGN.md                            # ERP 统一设计系统
├── README.md                            # 项目说明
├── .gitignore
│
├── docs/                                # 产品设计文档
│   ├── product/                         # 产品总体说明
│   │   ├── overview.md
│   │   ├── information-architecture.md
│   │   └── terminology.md
│   │
│   ├── requirements/                    # 业务需求
│   │   ├── product-management/
│   │   ├── sales-management/
│   │   └── system-management/
│   │
│   ├── workflows/                       # 业务流程
│   └── decisions/                       # 设计决策记录
│
├── prototypes/                          # 可交互 HTML 原型
│   ├── index.html                       # 原型导航入口
│   │
│   ├── _shared/                         # 原型公共资源
│   │   ├── styles/
│   │   │   ├── tokens.css
│   │   │   ├── base.css
│   │   │   └── components.css
│   │   └── scripts/
│   │       ├── mock-data.js
│   │       └── prototype-utils.js
│   │
│   ├── product-management/              # 商品管理
│   │   ├── category/                    # 商品分类
│   │   ├── product/                     # 商品档案
│   │   └── unit/                        # 商品单位
│   │
│   ├── sales-management/                # 销售管理
│   │   ├── quotation/                   # 报价管理
│   │   └── order/                       # 订单管理
│   │
│   └── system-management/                # 系统管理
│
└── assets/                              # 公共设计资源
    ├── images/
    ├── icons/
    ├── fonts/
    └── screenshots/
```

> 说明：上述目录是建议的组织方式。暂时没有对应内容的目录可以先不创建，后续有实际需求时再增加。

### 三、核心文件职责

  ------------------------------------------------------------------------------------------------
  文件                                主要职责
  ----------------------------------- ------------------------------------------------------------
  `AGENTS.md`                         告诉 AI
                                      如何工作、如何使用技能、如何组织文件，以及哪些内容可以修改

  `DESIGN.md`                         规定 ERP 的视觉风格、设计 Token、布局、组件和交互规范

  `README.md`                         介绍项目用途、目录结构、原型运行方式和协作约定

  `.agents/skills/`                   存放可由不同 AI Agent 读取的专业技能
  ------------------------------------------------------------------------------------------------

这几个部分的定位不同：

-   `AGENTS.md`：项目级 AI 工作说明。
-   `DESIGN.md`：项目统一设计标准。
-   `.agents/skills/`：AI 执行特定设计任务时参考的专业方法和规则。
-   `README.md`：供开发者和协作者了解项目。

项目自身的 `DESIGN.md` 应优先于第三方 Skill 中与项目规范冲突的建议。

### 四、原型目录组织方式

目前项目采用 HTML、CSS、JavaScript
制作可交互原型。建议按业务模块组织，每个独立原型放在自己的目录中。

例如报价管理原型：

``` text
prototypes/
└── sales-management/
    └── quotation/
        ├── index.html
        ├── styles.css
        ├── app.js
        └── mock-data.js
```

文件职责：

-   `index.html`：原型页面结构。
-   `styles.css`：当前原型特有的样式。
-   `app.js`：页面交互逻辑。
-   `mock-data.js`：原型展示所需的模拟数据。

公共样式和通用脚本放在 `prototypes/_shared/`
中，避免不同原型重复实现相同的基础组件。

原型用于验证业务流程、页面布局和交互体验，不应直接承担正式业务功能。除非有明确需要，原型阶段不连接真实数据库，也不实现正式
Java API。

### 五、三个项目的职责边界

#### 1. mini-erp-design：产品设计中心

负责：

-   产品需求和功能说明。
-   业务流程及信息架构。
-   UI 设计规范和 Design Tokens。
-   可交互 HTML 原型。
-   设计决策和设计资源。
-   项目级 AI Skills。

#### 2. mini-erp-api：后端项目

负责：

-   Java / Spring Boot 后端开发。
-   PostgreSQL 数据库设计和维护。
-   SQL 脚本及数据库迁移。
-   API 接口设计与实现。
-   业务逻辑和权限控制。
-   后端架构文档。

建议继续将数据库 SQL 文档保留在：

``` text
mini-erp-api/docs/sql/
```

数据库结构的正式定义以该后端项目中的
SQL、迁移脚本和实际数据库实现为准，避免在设计项目中维护另一份容易过期的数据库定义。

#### 3. mini-erp-web：前端项目

负责：

-   正式业务页面开发。
-   UI 组件和前端基础设施。
-   前端路由和状态管理。
-   表单、表格、弹窗、抽屉等组件实现。
-   与后端 API 对接。
-   前端业务交互和页面验收。

### 六、推荐开发流程

``` text
业务需求
   |
   v
mini-erp-design
   |
   +-- 梳理需求和业务流程
   |
   +-- 使用 Apple Design 等 Skill 辅助设计
   |
   +-- 制作可交互 HTML 原型
   |
   v
确认原型、字段、交互和业务规则
   |
   +-------------------------+
   |                         |
   v                         v
mini-erp-api             mini-erp-web
   |                         |
   +-- 数据库设计             +-- 根据确认原型还原页面
   +-- API 开发               +-- 正式组件开发
   +-- 业务逻辑               +-- 接口对接
   |                         |
   +------------+------------+
                |
                v
           前后端联调
                |
                v
             验收交付
```

重要约定：

1.  新功能优先在设计项目中完成需求梳理和原型验证。
2.  原型确认后，再进入正式前后端开发。
3.  正式页面应尽量遵循已确认的原型和 `DESIGN.md`。
4.  如果开发过程中需要调整交互或视觉方案，应同步更新设计文档或原型。
5.  不要让 AI 在实现正式页面时未经确认就重新设计已经定稿的界面。


### 八、AGENTS.md 建议内容

可以先在项目根目录建立以下基础规则，再根据实际开发情况逐步完善：

``` markdown
# Mini ERP Design Agent Instructions

## 项目定位

本项目是 Mini ERP 的产品设计与交互原型项目。
负责产品需求、业务流程、UI 设计规范和可交互 HTML 原型。
本项目不承载正式的前端业务代码或后端业务代码。

## 开始任务前

- 阅读本文件和 DESIGN.md。
- 查看相关业务需求文档及现有原型。
- 优先沿用已有设计规范、公共样式和组件。
- 修改现有原型前，先理解其当前交互和业务规则。

## UI 设计与 Skills

- 设计新页面或优化界面时，根据任务需要使用相关 Skill。
- 涉及 Apple 风格的界面质感、动效和交互时，可使用 apple-design。
- 第三方 Skill 的建议不得覆盖项目 DESIGN.md 中明确规定的规范。
- 不要为了使用动画而添加不必要的动效。

## 原型开发规范

- 使用 HTML、CSS、JavaScript 实现可交互原型。
- 使用模拟数据展示业务场景。
- 原型应能清晰展示页面状态、操作流程和反馈。
- 公共样式和脚本优先复用 prototypes/_shared/。
- 按业务模块组织原型目录。
- 新增原型后更新 prototypes/index.html 导航入口。

## 修改约束

- 不得擅自修改已经确认的设计方案。
- 不得擅自改变业务规则、字段含义和操作流程。
- 不得将原型中的模拟逻辑误当成正式业务实现。
- 如果需求与现有规范冲突，先说明冲突及影响。
- 不要修改 mini-erp-api 或 mini-erp-web 中的文件，除非任务明确要求跨项目操作。
```

### 九、DESIGN.md 建议内容

`DESIGN.md` 是整个 ERP 设计一致性的核心文件。建议逐步建立以下章节：

``` markdown
# Mini ERP Design System

## 1. Design Principles
- 设计目标
- 视觉原则
- 信息密度
- 操作效率
- 可访问性

## 2. Design Tokens
- 品牌色
- 功能色
- 中性色
- 字体与字号
- 间距
- 圆角
- 边框
- 阴影
- 层级

## 3. Layout
- 页面整体布局
- 侧边栏
- 顶部导航
- 页面标题区域
- 内容区域
- 响应式规则

## 4. Components
- Button
- Input
- Select
- Form
- Table
- Pagination
- Dialog
- Drawer
- Dropdown
- Popover
- Tabs
- Breadcrumb
- Tag

## 5. Business Pages
- 列表页面
- 详情页面
- 新增页面
- 编辑页面
- 报价单页面
- 订单页面

## 6. Interaction
- Hover 状态
- Focus 状态
- Disabled 状态
- Loading 状态
- Empty 状态
- Error 状态
- Success 反馈
- 动画与过渡

## 7. Accessibility
- 键盘操作
- 焦点管理
- 对比度
- 表单提示
```

### 十、Git 管理建议

建议将以下内容纳入 `mini-erp-design` 的 Git 版本管理：

-   `AGENTS.md`
-   `DESIGN.md`
-   `.agents/skills/`
-   `docs/`
-   `prototypes/`
-   `assets/`
-   `README.md`

`.gitignore` 可以从以下基础内容开始：

``` gitignore
.DS_Store
Thumbs.db

# Editor
.vscode/
.idea/

# Temporary files
*.log
*.tmp

# Dependencies and build output (if added later)
node_modules/
dist/
```

提交 Skills
前，检查安装器生成的文件是否为完整文件，以及是否存在指向本机其他目录的软链接。建议将实际需要共享的
Skill 文件纳入 Git。

### 十一、实施顺序

建议按以下顺序落地：

1.  创建独立的 `mini-erp-design` Git 仓库。
2.  将现有 HTML 原型迁移到 `prototypes/`。
3.  保留 `mini-erp-api/docs/sql/` 中的 SQL 文档，不重复迁移数据库定义。
4.  在项目根目录创建 `AGENTS.md`、`DESIGN.md` 和 `README.md`。
5.  将 Apple Design 安装到 `.agents/skills/`。
6.  整理公共 CSS、JavaScript 和设计资源。
7.  建立原型导航入口 `prototypes/index.html`。
8.  分别在 Codex 和 DeepSeek Harness 中验证技能发现、读取和调用情况。

第一阶段建议只安装
`apple-design`，先把项目结构和统一设计规范建立起来。等实际使用后，再根据需要增加
`emil-design-eng`、`learn-taste`、`animate` 等技能。

### 十二、最终项目分工

  ------------------------------------------------------------------------------------
  项目                    定位                    核心内容
  ----------------------- ----------------------- ------------------------------------
  `mini-erp-design`       产品设计中心            需求、流程、设计规范、交互原型、AI
                                                  Skills

  `mini-erp-api`          后端                    Java、Spring
                                                  Boot、PostgreSQL、SQL、API

  `mini-erp-web`          前端                    正式页面、UI
                                                  组件、前端业务逻辑、接口对接
  ------------------------------------------------------------------------------------

**最终原则：设计项目负责定义产品应该是什么样、如何交互；后端项目负责定义数据和业务如何运行；前端项目负责将已确认的设计和业务规则实现为正式产品。**
<!-- /archive-record:project-structure-proposal.md:1 -->
