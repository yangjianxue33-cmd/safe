# 双重预防机制安全管理软件 — 需求与技术实现方案

---

## 一、项目概述

### 1.1 项目背景

双重预防机制（危险源辨识 + 风险管控）是国家安全生产领域的核心制度要求。《安全生产法》明确要求生产经营单位构建安全风险分级管控和隐患排查治理双重预防机制。当前许多企业仍依赖纸质台账或 Excel 进行管理，存在数据分散、更新不及时、闭环跟踪困难等问题。

本软件基于纯 HTML 技术，提供一套轻量级、可离线运行的双重预防数字化管理工具，帮助企业实现风险分级管控和隐患排查治理的全流程闭环管理。

### 1.2 项目目标

- **危险源辨识**：支持风险点排查、危险源识别、风险等级评定
- **风险管控**：制定管控措施，明确责任人和管控层级
- **隐患排查**：制定排查计划，登记隐患，跟踪整改，形成闭环
- **统计分析**：通过可视化看板展示风险分布、隐患趋势
- **轻量部署**：纯前端技术栈，无需服务端，浏览器直接运行

### 1.3 适用范围

适用于工贸企业、建筑施工单位、化工企业等需要进行双重预防机制建设的生产经营单位，特别适合中小型企业快速部署使用。

---

## 二、需求分析

### 2.1 功能需求

#### 2.1.1 风险点管理（基础台账）

**描述**：建立企业风险点基础台账，是双重预防机制的数据底座。

- 风险点的新增、编辑、删除、查询
- 风险点属性：名称、所属区域/车间、类型（设备设施/作业活动/场所环境）、责任部门、责任人
- 风险点编号自动生成（如 FX-001）
- 按区域、类型筛选和搜索
- 关联危险源列表快捷查看

#### 2.1.2 危险源辨识模块

**描述**：对每个风险点下的危险源进行全面辨识。

- 危险源新增、编辑、删除
- 危险源属性：名称、所属风险点、可能导致的事故类型（物体打击、触电、高处坠落、火灾、中毒窒息等 20 类 GB6441 标准）、触发因素描述、现有管控措施
- 危险源编号自动生成（如 WXY-001）
- 支持批量导入/导出
- 危险源与风险点之间的层级树展示

**事故类型参照 GB6441 分类**：
1. 物体打击 2. 车辆伤害 3. 机械伤害 4. 起重伤害 5. 触电 6. 淹溺 7. 灼烫
8. 火灾 9. 高处坠落 10. 坍塌 11. 冒顶片帮 12. 透水 13. 爆破伤害
14. 火药爆炸 15. 瓦斯爆炸 16. 锅炉爆炸 17. 容器爆炸 18. 其他爆炸
19. 中毒和窒息 20. 其他伤害

#### 2.1.3 风险评估模块

**描述**：采用 LEC 评价法对危险源进行风险等级评估。

- **LEC 评估模型**：
  - L（事故发生的可能性）：0.1～10 分
  - E（人员暴露于危险环境的频繁程度）：0.5～10 分
  - C（发生事故可能产生的后果）：1～100 分
  - D（风险值）= L × E × C

- **风险等级判定**：

  | D 值范围     | 风险等级 | 颜色标识 |
  |-------------|---------|---------|
  | D ≥ 320     | 重大风险 | 红色    |
  | 160 ≤ D < 320 | 较大风险 | 橙色  |
  | 70 ≤ D < 160  | 一般风险 | 黄色  |
  | D < 70       | 低风险   | 蓝色  |

- 风险评估历史记录（支持多次评估，记录评估时间和评估人）
- 风险等级自动计算并着色显示
- 评估表单引导式填写（L、E、C 每项有详细打分说明）

#### 2.1.4 风险管控模块

**描述**：根据风险评估结果制定分级管控措施。

- 管控措施新增、编辑、删除
- 措施属性：措施内容、措施类型（工程技术措施/管理措施/教育培训/个体防护/应急处置）、实施责任人、计划完成日期、实际完成日期、状态（待实施/实施中/已完成）
- 管控层级自动匹配风险等级（重大风险→公司级，较大风险→部门级，一般风险→班组级，低风险→岗位级）
- 管控措施落实状态跟踪
- 措施到期提醒

#### 2.1.5 隐患排查治理模块

**描述**：建立隐患排查、登记、整改、验收的全流程闭环。

- **排查计划**：
  - 制定排查计划（排查范围、排查频次、排查人员、计划日期）
  - 排查频次选项：每日/每周/每月/每季/每年
  - 计划状态：进行中/已完成/已过期

- **隐患登记**：
  - 隐患属性：编号、标题、发现日期、所属区域、隐患类型（基础管理类/现场管理类）、隐患等级（一般隐患/重大隐患）、隐患描述、发现人、关联危险源（可选）、整改责任人
  - 新增时可关联排查计划
  - 隐患编号自动生成（如 YH-20260501-001）

- **整改跟踪**：
  - 填写整改措施、整改责任人、计划完成期限
  - 整改状态流转：待整改 → 整改中 → 待验收 → 已验收（闭环）
  - 超期自动标记预警
  - 整改前后照片对比（支持 base64 图片存储）

- **验收闭环**：
  - 验收人、验收日期、验收结论（合格/不合格）
  - 不合格隐患退回至"整改中"状态，重新整改
  - 验收意见备注

#### 2.1.6 预警与通知模块

**描述**：对风险管控和隐患排查中的异常状态进行主动预警。

- 隐患超期未整改预警（标红）
- 隐患到期前 3 天提醒（标黄）
- 管控措施到期未落实预警
- 首页仪表盘顶部预警横幅
- 预警信息列表（可筛选、可标记已读）

#### 2.1.7 统计分析看板

**描述**：以可视化方式展示双重预防机制运行状态。

- **风险分布看板**：
  - 四色风险分布图（红/橙/黄/蓝柱状图或饼图）
  - 按区域统计风险数量
  - 按事故类型统计危险源数量

- **隐患趋势看板**：
  - 隐患数量月度趋势折线图
  - 隐患状态分布（待整改/整改中/待验收/已验收）饼图
  - 隐患按时整改率仪表盘

- **管控措施看板**：
  - 措施落实率统计
  - 按管控层级统计措施完成情况

- **数据汇总**：
  - 风险点总数、危险源总数、隐患总数、闭环率等关键指标卡片

#### 2.1.8 系统管理

**描述**：基础配置和权限管理。

- 企业基本信息设置（名称、logo）
- 部门/组织架构配置
- 用户管理（账号、角色：管理员/安全员/普通用户）
- 基础数据字典维护（事故类型、隐患类型、区域名称等）
- 数据导出（Excel 格式）
- 数据备份与还原（JSON 文件导入导出）
- 隐私模式：纯本地存储，数据不上传任何服务器

### 2.2 非功能需求

| 需求项       | 描述                                                       |
|-------------|-----------------------------------------------------------|
| **技术栈**   | 纯前端 HTML5 + CSS3 + JavaScript，无需任何后端服务或数据库 |
| **离线运行** | 所有数据和功能完全在浏览器本地运行，不依赖网络               |
| **数据持久化**| 使用 IndexedDB 存储业务数据，localStorage 存储用户配置       |
| **响应式**   | 适配 PC（1920×1080）、笔记本（1366×768）、平板（iPad）       |
| **浏览器兼容**| 支持 Chrome、Edge、Firefox 最新版本                         |
| **数据导出** | 支持导出 Excel（.xlsx）和 PDF 报表                          |
| **数据安全** | 纯本地存储，无需网络权限；提供数据备份还原机制               |
| **性能**     | 页面加载 < 2s，列表数据 >1000 条时支持分页加载               |

---

## 三、技术实现方案

### 3.1 技术选型

| 技术领域     | 选型                  | 说明                              |
|-------------|----------------------|-----------------------------------|
| 核心语言     | HTML5 + CSS3 + ES6   | 无需编译，浏览器原生支持             |
| UI 框架     | Bootstrap 5 (CDN)    | 响应式布局、丰富组件、成熟稳定       |
| 图标库      | Bootstrap Icons (CDN)| 配套图标，风格统一                  |
| 数据存储     | IndexedDB (Dexie.js) | 结构化数据存储，支持索引和事务        |
| 图表可视化   | Chart.js (CDN)       | 轻量级 Canvas 图表，支持四色主题     |
| Excel 导出  | SheetJS (CDN)        | 纯前端生成 .xlsx 文件               |
| PDF 导出    | html2pdf.js (CDN)    | 页面直出 PDF                       |
| 日期处理     | Day.js (CDN)         | 轻量日期格式化库                    |
| 路由        | 自实现 Hash Router   | 基于 hashchange 事件，轻量无依赖    |

### 3.2 项目目录结构

```
safe/
├── index.html                  # 主框架页（导航 + 内容区 iframe/hash）
├── css/
│   └── style.css               # 全局自定义样式、四色风险主题
├── js/
│   ├── app.js                  # 应用入口、路由、全局状态
│   ├── db.js                   # Dexie.js 数据库定义与 CRUD 封装
│   ├── router.js               # Hash 路由控制器
│   ├── hazard.js               # 风险点 + 危险源辨识业务逻辑
│   ├── risk.js                 # LEC 风险评估业务逻辑
│   ├── control.js              # 风险管控措施业务逻辑
│   ├── inspection.js           # 隐患排查治理业务逻辑
│   ├── dashboard.js            # 统计图表与看板渲染
│   ├── alert.js                # 预警检测与通知逻辑
│   ├── export.js               # Excel/PDF 导出功能
│   └── utils.js                # 通用工具函数（编号生成、日期格式化等）
├── pages/
│   ├── hazard-points.html      # 风险点管理页
│   ├── hazard-sources.html     # 危险源辨识页
│   ├── risk-assess.html        # 风险评估页
│   ├── risk-control.html       # 风险管控页
│   ├── inspection-plan.html    # 排查计划页
│   ├── inspection-record.html  # 隐患台账页
│   ├── dashboard.html          # 统计分析看板页
│   ├── alerts.html             # 预警中心页
│   └── settings.html           # 系统设置页
└── plan.md                     # 本需求与技术方案文档
```

### 3.3 数据库设计（IndexedDB）

以下为 Dexie.js 定义的数据库 Schema：

```javascript
// 数据库名: SafeDB, 版本: 1
const db = new Dexie('SafeDB');

db.version(1).stores({
  // 风险点
  hazardPoints: '++id, code, name, area, type, department',
  // 危险源
  hazardSources: '++id, code, name, pointId, accidentType, riskLevel',
  // 风险评估记录（LEC）
  riskAssessments: '++id, sourceId, lValue, eValue, cValue, dValue, riskLevel, assessDate',
  // 管控措施
  controlMeasures: '++id, sourceId, content, type, level, responsiblePerson, status, planDate, finishDate',
  // 排查计划
  inspectionPlans: '++id, name, scope, frequency, inspector, planDate, status',
  // 隐患排查记录
  inspectionRecords: '++id, code, title, findDate, area, type, level, description, finder, sourceId, rectificationPerson, status, planId',
  // 整改记录（隐患关联子表）
  rectifications: '++id, recordId, measure, responsiblePerson, planDate, finishDate, inspector, inspectDate, result, remark',
  // 预警记录
  alerts: '++id, type, title, content, relatedId, relatedType, level, createdAt, isRead',
  // 系统配置
  settings: 'key',
  // 部门
  departments: '++id, name, parentId',
  // 用户
  users: '++id, username, role, departmentId'
});
```

### 3.4 核心业务数据模型

#### 风险点（HazardPoint）
```
名称 / 编号 / 区域 / 类型（设备设施|作业活动|场所环境）/ 责任部门 / 责任人 / 备注
```

#### 危险源（HazardSource）
```
名称 / 编号 / 所属风险点ID / 事故类型 / 触发因素 / 现有措施 / 风险等级（评估后填充）
```

#### 风险评估（RiskAssessment）
```
危险源ID / L值 / E值 / C值 / D值 / 风险等级 / 评估人 / 评估日期 / 备注
```

#### 管控措施（ControlMeasure）
```
危险源ID / 措施内容 / 措施类型 / 管控层级 / 实施责任人 / 计划日期 / 完成日期 / 状态
```

#### 隐患排查记录（InspectionRecord）
```
编号 / 标题 / 发现日期 / 区域 / 类型 / 等级 / 描述 / 发现人 / 关联危险源ID / 整改状态 / 关联排查计划ID
```

### 3.5 路由设计

采用 Hash 路由，index.html 作为主框架加载公共导航，内容区根据 hash 动态加载对应页面：

| Hash 路径                  | 对应页面                        |
|---------------------------|--------------------------------|
| `#/`                      | 首页仪表盘（dashboard.html）     |
| `#/hazard-points`         | 风险点管理（hazard-points.html） |
| `#/hazard-sources`        | 危险源辨识（hazard-sources.html）|
| `#/risk-assess`           | 风险评估（risk-assess.html）     |
| `#/risk-control`          | 风险管控（risk-control.html）    |
| `#/inspection-plan`       | 排查计划（inspection-plan.html） |
| `#/inspection-record`     | 隐患台账（inspection-record.html）|
| `#/alerts`                | 预警中心（alerts.html）          |
| `#/settings`              | 系统设置（settings.html）        |

路由实现：

```javascript
// router.js
class Router {
  constructor() {
    this.routes = {};
    window.addEventListener('hashchange', () => this.resolve());
  }

  register(hash, pageUrl) {
    this.routes[hash] = pageUrl;
  }

  resolve() {
    const hash = location.hash.slice(1) || '/';
    const page = this.routes[hash];
    if (page) {
      document.getElementById('content-frame').src = page;
      this.updateNav(hash);
    }
  }
}
```

### 3.6 UI 设计方案

#### 整体布局（index.html）
```
┌──────────────────────────────────────────────┐
│  顶部导航栏：Logo | 系统名称 | 预警铃铛 | 用户名  │
├──────────┬───────────────────────────────────┤
│ 侧边栏   │                                   │
│          │                                   │
│ ▶ 首页   │       内容区（iframe / div）        │
│ 风险管理  │                                   │
│  ·风险点  │    加载对应的 page/*.html          │
│  ·危险源  │                                   │
│  ·风险评估│                                   │
│  ·风险管控│                                   │
│ 隐患排查  │                                   │
│  ·排查计划│                                   │
│  ·隐患台账│                                   │
│ 预警中心  │                                   │
│ 统计分析  │                                   │
│ 系统设置  │                                   │
│          │                                   │
└──────────┴───────────────────────────────────┘
```

#### 四色风险主题色彩体系
```css
:root {
  --risk-red:    #dc3545;  /* 重大风险 */
  --risk-orange: #fd7e14;  /* 较大风险 */
  --risk-yellow: #ffc107;  /* 一般风险 */
  --risk-blue:   #0d6efd;  /* 低风险 */
}
```

#### 列表页通用布局模式
- 顶部：搜索筛选栏（筛选条件 + 搜索框 + 新增按钮）
- 中部：数据表格（Bootstrap Table 风格，四色标签标识风险等级）
- 底部：分页组件
- 操作列：编辑 / 删除 / 查看详情

### 3.7 关键算法

#### LEC 风险值计算
```javascript
function calcRiskLevel(L, E, C) {
  const D = L * E * C;
  let level, color;
  if (D >= 320)       { level = '重大风险'; color = 'risk-red'; }
  else if (D >= 160)  { level = '较大风险'; color = 'risk-orange'; }
  else if (D >= 70)   { level = '一般风险'; color = 'risk-yellow'; }
  else                { level = '低风险';   color = 'risk-blue'; }
  return { D, level, color };
}
```

#### 管控层级自动匹配
```javascript
function getControlLevel(riskLevel) {
  const map = {
    '重大风险': { level: '公司级', label: '公司领导/安全总监' },
    '较大风险': { level: '部门级', label: '部门负责人' },
    '一般风险': { level: '班组级', label: '班组长' },
    '低风险':   { level: '岗位级', label: '岗位员工' }
  };
  return map[riskLevel];
}
```

#### 隐患编号自动生成
```javascript
function genInspectionCode() {
  const date = dayjs().format('YYYYMMDD');
  const seq = getNextSequence('inspection'); // 从 IndexedDB 获取当日序号
  return `YH-${date}-${String(seq).padStart(3, '0')}`;
}
```

---

## 四、实施路线图

### Phase 1：基础框架搭建 + 风险点与危险源管理（预计 3-5 天）

- [ ] 搭建 index.html 主框架（导航 + 路由 + 布局）
- [ ] 配置 Bootstrap 5 + Bootstrap Icons CDN
- [ ] 实现 router.js hash 路由
- [ ] 实现 db.js Dexie 数据库初始化和基础 CRUD
- [ ] 实现风险点管理页（列表 + 新增/编辑表单 + 删除）
- [ ] 实现危险源辨识页（列表 + 关联风险点 + 事故类型选择）
- [ ] 实现全局样式（四色主题、表格、表单）

### Phase 2：风险评估 + 风险管控（预计 3-4 天）

- [ ] 实现 LEC 评估页（评估表单 + 自动计算 + 风险等级判定）
- [ ] 实现风险管控页（管控措施 CRUD + 管控层级自动匹配）
- [ ] 实现措施状态流转（待实施 → 实施中 → 已完成）
- [ ] 实现首页仪表盘关键指标卡片（风险点总数、各级风险数量）

### Phase 3：隐患排查治理（预计 4-5 天）

- [ ] 实现排查计划管理页
- [ ] 实现隐患台账页（登记 + 列表 + 筛选）
- [ ] 实现隐患详情页（整改 + 验收流程闭环）
- [ ] 实现隐患状态流转（待整改 → 整改中 → 待验收 → 已验收）
- [ ] 实现预警检测逻辑 + 预警中心页

### Phase 4：统计看板 + 数据导出 + 系统管理（预计 3-4 天）

- [ ] 实现统计分析看板（Chart.js 图表 + 四色分布）
- [ ] 实现 Excel 导出（SheetJS）
- [ ] 实现 PDF 导出（html2pdf.js）
- [ ] 实现系统设置页（企业信息、部门、用户管理）
- [ ] 实现数据备份与还原
- [ ] 整体测试与优化

---

## 五、风险与应对

| 风险                      | 应对策略                                   |
|--------------------------|------------------------------------------|
| IndexedDB 数据量过大       | 分页加载 + 索引优化 + 定期归档旧数据          |
| 纯前端数据安全性           | 提供一键备份功能，引导用户定期导出备份         |
| 浏览器兼容性差异           | 主测 Chrome/Edge，提供降级样式兼容 Firefox   |
| 缺少后端可能导致数据丢失    | 内置 localStorage 自动备份 + 手动 JSON 导出   |
| 单用户局限性              | 后续可扩展为 Electron 桌面应用 + 本地文件共享  |

---

## 六、后续扩展方向

1. **Electron 封装**：将 HTML 应用打包为桌面应用，支持本地文件系统操作
2. **多人协同**：通过 WebSocket + 轻量后端实现多人数据共享
3. **移动端适配**：优化移动端交互，或封装为 PWA 应用
4. **AI 辅助评估**：接入大模型 API，辅助 LEC 打分和管控措施推荐
5. **合规检查**：内置法律法规库，自动匹配适用的安全标准
6. **物联网集成**：对接现场传感器数据，实现实时风险动态评估
