/* ===== IndexedDB 数据库（Dexie.js） ===== */
const db = new Dexie('SafeDB');

db.version(1).stores({
  hazardPoints: '++id, code, name, area, type, department',
  hazardSources: '++id, code, name, pointId, accidentType, riskLevel',
  riskAssessments: '++id, sourceId, lValue, eValue, cValue, dValue, riskLevel, assessDate',
  controlMeasures: '++id, sourceId, content, type, level, responsiblePerson, status, planDate, finishDate',
  inspectionPlans: '++id, name, scope, frequency, inspector, planDate, status',
  inspectionRecords: '++id, code, title, findDate, area, type, level, description, finder, sourceId, rectificationPerson, rectificationStatus, planId',
  rectifications: '++id, recordId, measure, responsiblePerson, planDate, finishDate, inspector, inspectDate, result, remark',
  alerts: '++id, type, title, content, relatedId, relatedType, level, createdAt, isRead',
  departments: '++id, name, parentId',
  users: '++id, username, role, departmentId'
});

// 应用启动时初始化默认数据
async function initDefaultData() {
  const deptCount = await db.departments.count();
  if (deptCount === 0) {
    await db.departments.bulkAdd([
      { name: '生产部', parentId: null },
      { name: '设备部', parentId: null },
      { name: '安环部', parentId: null },
      { name: '仓储部', parentId: null }
    ]);
  }

  const userCount = await db.users.count();
  if (userCount === 0) {
    await db.users.add({ username: 'admin', role: '管理员' });
  }

  // 填充一些示例数据
  const pointCount = await db.hazardPoints.count();
  if (pointCount === 0) {
    await db.hazardPoints.bulkAdd([
      { code: 'FX-001', name: '配电房', area: '主厂房', type: '场所环境', department: '设备部' },
      { code: 'FX-002', name: '化学品仓库', area: '仓储区', type: '场所环境', department: '仓储部' },
      { code: 'FX-003', name: '冲压机', area: '生产车间A', type: '设备设施', department: '生产部' },
      { code: 'FX-004', name: '高空平台作业', area: '生产车间B', type: '作业活动', department: '生产部' }
    ]);
  }

  const sourceCount = await db.hazardSources.count();
  if (sourceCount === 0) {
    await db.hazardSources.bulkAdd([
      { code: 'WXY-001', name: '配电柜绝缘损坏', pointId: 1, accidentType: '触电', riskLevel: '' },
      { code: 'WXY-002', name: '易燃化学品泄漏', pointId: 2, accidentType: '火灾', riskLevel: '' },
      { code: 'WXY-003', name: '冲压模具意外闭合', pointId: 3, accidentType: '机械伤害', riskLevel: '' },
      { code: 'WXY-004', name: '高处作业未系安全带', pointId: 4, accidentType: '高处坠落', riskLevel: '' }
    ]);
  }
}

// 数据库就绪后初始化
db.open().then(() => initDefaultData());
