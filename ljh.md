# Safe 项目代码问题报告

## 一、代码复用问题

### 1. 分页函数重复（7处）
几乎完全相同的分页渲染逻辑分散在各处：

| 文件 | 函数名 |
|------|--------|
| js/risk.js:117-131 | renderAssessPagination |
| js/risk.js:370-384 | renderControlPagination |
| js/hazard.js:68-85 | renderPointsPagination |
| js/hazard.js:263-280 | renderSourcesPagination |
| js/inspection.js:66-80 | renderPlanPagination |
| js/inspection.js:230-244 | renderRecordPagination |
| js/inspection.js:566-580 | renderAlertPagination |

**建议**：提取为 `renderPagination(containerId, currentPage, totalPages, goFn)` 通用函数到 `utils.js`。

### 2. 状态/类型映射表重复
`statusMap`、`typeMap`、`freqMap` 等在多个文件中重复定义：

- `risk.js:334-342` — statusMap, typeMap
- `risk.js:194-199` — statusMap
- `inspection.js:34-39` — freqMap, statusMap
- `inspection.js:194-199` — statusMap
- `inspection.js:536-541` — typeMap

**建议**：统一提取到 `utils.js` 作为常量。

### 3. 筛选逻辑重复
每个模块都有结构完全相同的 `searchX/filterX` 函数（读取 DOM → 重置页码 → 重新加载）。

### 4. 编号生成重复
`genInspectionCode()` (utils.js:73-80) 与 `genCode()` (utils.js:67-70) 逻辑几乎相同。

---

## 二、代码质量问题

### 1. 硬编码字符串（Magic Strings）
- `js/utils.js:36-39` — `calcRiskLevel` 内联阈值，未使用 `RISK_LEVELS` 常量
- `js/utils.js:45-52,57-64` — `riskBadge` 和 `getControlLevel` 重复映射 `RISK_LEVELS` 已定义的值
- `js/inspection.js:354` — `'重大隐患'` 硬编码
- `js/utils.js:113` — Toast 颜色映射内联

### 2. 嵌套条件语句可扁平化
多处 `match = match && condition` 链式判断：

- `js/hazard.js:12-26`
- `js/hazard.js:192-205`
- `js/risk.js:294-307`
- `js/inspection.js:10-18,165-177`

**建议**：使用 `Array.every()` 或早期返回。

### 3. 表单字段逐个读取
`saveMeasure` (risk.js:447-456) 读取 9 个 DOM 字段，`saveRecord` (inspection.js:328-341) 读取 11 个。

**建议**：实现 `serializeForm(formId)` 工具函数。

### 4. 风险点选择逻辑重复
`editSource` (hazard.js:337-346) 和 `initHazardSources` (hazard.js:373-387) 中风险点下拉框填充逻辑完全相同。

---

## 三、效率问题

### 1. N+1 查询模式（严重）
- `js/risk.js:43-60` (`loadAssessList`) — `Promise.all` 内逐个查询每个危险源的评估记录，100 个危险源 = 101 次数据库查询
- `js/hazard.js:219-228` (`loadSources`) — 同样的 N+1 模式

**建议**：先批量查出所有相关评估记录，再用内存关联。

### 2. 重复数据库查询
- `js/risk.js:37-38` — 获取 `hazardSources` 和 `hazardPoints`，随后 65-67 行又重复查询
- `js/hazard.js:214-216` — 获取所有 `hazardPoints`，随后 373 行 `initHazardSources` 又获取一次
- `js/hazard.js:338-343` — 每次编辑危险源都重新加载风险点列表

### 3. 内存泄漏风险
`js/router.js:6` — HashRouter 构造函数中 `window.addEventListener('hashchange', ...)` 无清理方法，监听器随应用生命周期持续存在。

### 4. 图表实例未在切页时销毁
`js/dashboard.js` 有 `destroyCharts()` 正确清理，但其他页面切换时无对应清理逻辑。

---

## 四、优先级建议

| 优先级 | 问题 |
|--------|------|
| 高 | N+1 查询（loadAssessList、loadSources） |
| 高 | 分页函数重复（7处） |
| 中 | 硬编码字符串未使用常量 |
| 中 | Router 监听器无清理 |
| 低 | 表单序列化工具 |
| 低 | 状态映射表统一常量 |
