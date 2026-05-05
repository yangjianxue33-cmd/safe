# CLAUDE.md — 双重预防机制安全管理软件开发规范

## 项目背景

这是一套基于双重预防机制（危险源辨识 + 风险管控）的安全生产管理软件，纯前端技术栈，离线运行。领域知识参照 GB/T 33000 和 GB6441 标准。

## 技术栈（固定版本，不可变更）

| 库 | 版本 | 用途 |
|---|---|---|
| Bootstrap CSS + JS | 5.3.3 | UI 框架 |
| Bootstrap Icons | 1.11.3 | 图标 |
| Dexie.js | 3.2.7 | IndexedDB 封装 |
| Day.js | 1.11.12 | 日期处理 |
| Chart.js | 4.4.3 | 图表可视化 |

所有 CDN 来自 `cdn.jsdelivr.net`，版本号固定，在 `index.html` 底部按顺序加载。不使用 npm/构建工具/打包器。

## 文件组织

```
safe/
├── index.html          # SPA 外壳：固定顶部导航 + 左侧侧边栏 + 右侧内容区
├── css/style.css       # 全局样式，按功能区段注释分隔
├── js/
│   ├── utils.js        # 全局工具函数和常量（LEC计算、编号生成、风险等级等）
│   ├── db.js           # Dexie 数据库定义、Schema、种子数据
│   ├── router.js       # HashRouter 类 + 全局 router 实例
│   ├── hazard.js       # 风险点/危险源业务逻辑（Phase 1）
│   ├── risk.js         # 风险评估/管控业务逻辑（Phase 2，待创建）
│   ├── inspection.js   # 隐患排查业务逻辑（Phase 3，待创建）
│   ├── dashboard.js    # 统计看板逻辑（Phase 4，待创建）
│   └── app.js          # 应用入口：IIFE 包裹，路由注册，页面加载，启动
└── pages/              # HTML 片段（无 <html>/<body>，通过 fetch() 注入）
    ├── dashboard-home.html    # 首页仪表盘
    ├── hazard-points.html     # 风险点管理
    ├── hazard-sources.html    # 危险源辨识
    └── ...（其余模块按 Phase 增量创建）
```

**原则：**
- `js/` 中每个领域一个 JS 文件，所有函数挂全局 window，供页面 `onclick` 内联调用
- `pages/` 中的 HTML 文件是**片段**，不含 `<html>`/`<body>`，通过 `fetch()` 加载
- `app.js` 是唯一 IIFE 封闭的文件，其余 JS 共享全局作用域
- CSS 单文件，按 `/* ===== 区块名 ===== */` 分隔

## 命名规范

### 文件
- 小写 + 连字符：`hazard-points.html`、`risk-assess.html`
- JS 文件简短：`utils.js`、`db.js`、`app.js`

### 函数
- **初始化函数**：每个页面有 `init<PageName>()`，如 `initHazardPoints()`，页面加载后由路由处理器调用
- **CRUD**：`load<Entity>()`、`save<Entity>(event)`、`edit<Entity>(id)`、`add<Entity>()`、`delete<Entity>(id, name)`
- **筛选/搜索**：`search<Entity>()`、`filter<Entity>()`
- **分页**：`go<Entity>Page(page)`、`render<Entity>Table()`、`render<Entity>Pagination()`
- 所有异步函数用 `async/await`，不用 Promise.then()

### 变量
- camelCase：`pointsPage`、`sourcesFilter`、`pageCache`
- 常量用大写下划线：`ACCIDENT_TYPES`、`RISK_LEVELS`
- 不用 `var`

### HTML ID
- 输入字段：`entityField` 格式，如 `pointName`、`sourceAccidentType`
- 容器：简短描述名，如 `#mainContent`、`#statCards`

### CSS 类
- kebab-case：`page-section`、`search-bar`、`stat-card`、`empty-state`
- 风险等级变体：`.badge-risk-red`、`.stat-card.red`、`tr.risk-red`

## CSS 主题体系

```css
:root {
  --risk-red: #dc3545;     --risk-red-bg: #fde8ea;
  --risk-orange: #fd7e14;  --risk-orange-bg: #fff3e8;
  --risk-yellow: #ffc107;  --risk-yellow-bg: #fff8e1;
  --risk-blue: #0d6efd;    --risk-blue-bg: #e8f0fe;
  --sidebar-width: 220px;
  --navbar-height: 56px;
}
```

- 风险标签：`.badge-risk-red`（红底白字）、`.badge-risk-orange`（橙底白字）、`.badge-risk-yellow`（黄底黑字）、`.badge-risk-blue`（蓝底白字）
- 表格行高亮：`tr.risk-red { background: var(--risk-red-bg); }` 等
- 统计卡片：`.stat-card.red .value { color: var(--risk-red); }` 等

## 页面结构模板

有内容的页面（已实现）遵循以下结构：

```html
<div class="page-header">
  <h5><i class="bi bi-ICON me-2"></i>页面标题</h5>
  <button class="btn btn-primary btn-sm" onclick="addX()">
    <i class="bi bi-plus-lg"></i> 新增
  </button>
</div>

<div class="page-section">
  <div class="search-bar">
    <input type="text" id="XKeyword" class="form-control form-control-sm"
           placeholder="搜索..." oninput="searchX()">
    <select id="filterY" class="form-select form-select-sm" onchange="filterX()">
      <option value="">全部</option>
    </select>
  </div>

  <div class="table-container">
    <table id="XTable" class="table table-hover">
      <thead>...</thead>
      <tbody></tbody>
    </table>
  </div>

  <nav><ul id="XPagination" class="pagination pagination-sm justify-content-end"></ul></nav>
</div>

<!-- Modal 表单 -->
<div class="modal fade" id="XModal" tabindex="-1">
  <div class="modal-dialog">
    <div class="modal-content">
      <div class="modal-header">
        <h6 class="modal-title" id="XModalTitle">新增</h6>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <form onsubmit="saveX(event)">
        <div class="modal-body">
          <input type="hidden" id="XId">
          <!-- 字段：label.required + input.form-control -->
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">取消</button>
          <button type="submit" class="btn btn-primary btn-sm">保存</button>
        </div>
      </form>
    </div>
  </div>
</div>
```

骨架页面（待实现）结构：

```html
<div class="page-header">
  <h5><i class="bi bi-ICON me-2"></i>模块名</h5>
  <span class="text-muted small">此模块将在 Phase N 实现完整功能</span>
</div>
<div class="page-section">
  <div class="empty-state">
    <i class="bi bi-ICON"></i>
    <p>模块描述</p>
    <p class="small">功能包括：...</p>
  </div>
</div>
```

## JS 编码规范

### 工具函数 (utils.js)

所有通用工具函数放此处，纯函数优先：

```javascript
// 风险计算（核心算法，不可修改）
function calcRiskLevel(L, E, C) {
  const D = L * E * C;
  if (D >= 320)       return { D, level: '重大风险', color: 'red' };
  else if (D >= 160)  return { D, level: '较大风险', color: 'orange' };
  else if (D >= 70)   return { D, level: '一般风险', color: 'yellow' };
  return { D, level: '低风险', color: 'blue' };
}

function riskBadge(level)    // 返回风险等级标签 HTML
function formatDate(date)    // YYYY-MM-DD 格式化
function escapeHtml(str)     // HTML 转义（渲染用户数据前必须调用）
function renderSelect(id, options, selected, placeholder)  // 填充 select
```

### 数据库层 (db.js)

- 数据库名固定为 `'SafeDB'`，Dexie 实例名为 `db`
- Schema 用 Dexie 单版本（version 1），新增表需递增版本号
- 主键统一用 `++id`（自增数字），外键以 `Id` 结尾
- 启动时通过 `initDefaultData()` 检查空表并填充种子数据
- 字段名 camelCase：`findDate`、`planDate`、`rectificationStatus`
- 关联删除在应用层处理（如 `deletePoint()` 同时删除关联的危险源）

### 页面加载 (app.js)

- `loadPage()` 通过 `fetch()` 获取 HTML 片段，缓存在 `pageCache` 对象中
- `setContent()` 处理 innerHTML 不执行 `<script>` 的问题：手动 `createElement('script')` 替换
- 路由处理器模式：`loadPage()` → 检查 `typeof initFn === 'function'` → 调用

### 分页

- 客户端分页：`.toArray()` 获取全量数据，内存切片
- 每页 15 条（`pageSize = 15`）
- 分页状态用模块级 `let` 变量管理（`XPage`、`XFilter`）

### HTML 渲染
- 用模板字面量直接拼接 HTML，`.map().join('')` 渲染列表
- 用户输入数据渲染前**必须**调用 `escapeHtml()`
- `<tbody>` 通过 `innerHTML` 一次性替换

### 表单处理
- 用表单 `onsubmit` + `event.preventDefault()`
- 数据通过 `document.getElementById().value` 逐字段读取
- 隐藏 `<input type="hidden" id="XId">` 区分新增/编辑
- 只读字段（自动生成编号）加 `readonly` 属性

### 错误处理
- `fetch()` 失败时显示 `.empty-state` 空状态提示
- 删除操作前用 `confirm()` 确认
- 表单验证依赖 HTML5 `required` 属性

## 领域术语（中文，不可直译）

| 中文 | 含义 | 分级/选项 |
|------|------|----------|
| 风险点 | 风险管理的物理/活动单元 | 类型：设备设施/作业活动/场所环境 |
| 危险源 | 可能造成事故的根源 | 事故类型参照 GB6441 20类 |
| LEC 评估 | 风险评价方法 | L可能性/E暴露/C后果 → D=L×E×C |
| 风险等级 | 四级 | 重大风险(红) / 较大风险(橙) / 一般风险(黄) / 低风险(蓝) |
| 管控层级 | 组织管理级别 | 公司级 / 部门级 / 班组级 / 岗位级 |
| 隐患 | 排查发现的安全问题 | 一般隐患 / 重大隐患 |
| 整改状态 | 隐患治理流程 | 待整改 / 整改中 / 待验收 / 已闭环 |
| 措施类型 | 管控措施分类 | 工程技术/管理/教育培训/个体防护/应急处置 |

## 分阶段开发

| Phase | 模块 | 涉及文件 |
|-------|------|---------|
| Phase 1 ✅ | 基础框架 + 风险点 + 危险源 | index.html, style.css, utils.js, db.js, router.js, app.js, hazard.js, dashboard-home.html, hazard-points.html, hazard-sources.html |
| Phase 2 ⏳ | 风险评估 + 风险管控 | risk.js, risk-assess.html, risk-control.html |
| Phase 3 ⏳ | 隐患排查 + 预警 | inspection.js, inspection-plan.html, inspection-record.html, alerts.html |
| Phase 4 ⏳ | 统计分析 + 设置 | dashboard.js, dashboard.html, settings.html |

## 开发约束

- ❌ 不使用任何后端/服务端语言
- ❌ 不引入新的 CDN 库（除非方案明确需要且已在 plan.md 中记录）
- ❌ 不使用 npm/构建工具/TypeScript/ES 模块
- ❌ 不改动现有 LEC 阈值（320/160/70）和四色体系
- ❌ 不可破坏已有模块功能
- ✅ UI 文本全部使用简体中文
- ✅ 数据完全存储在 IndexedDB，不发起任何网络请求（CDN 除外）
- ✅ 编号格式：风险点 `FX-001`，危险源 `WXY-001`，隐患 `YH-YYYYMMDD-001`
