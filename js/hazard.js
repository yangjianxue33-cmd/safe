/* ===== 风险点管理 ===== */

// 当前分页状态
let pointsPage = 1;
const pointsPageSize = 15;
let pointsFilter = { area: '', type: '', keyword: '' };

async function loadPoints() {
  let collection = db.hazardPoints.orderBy('id');

  // 筛选
  if (pointsFilter.area || pointsFilter.type || pointsFilter.keyword) {
    collection = collection.filter(p => {
      let match = true;
      if (pointsFilter.area) match = match && p.area === pointsFilter.area;
      if (pointsFilter.type) match = match && p.type === pointsFilter.type;
      if (pointsFilter.keyword) {
        const kw = pointsFilter.keyword.toLowerCase();
        match = match && (
          (p.name && p.name.toLowerCase().includes(kw)) ||
          (p.code && p.code.toLowerCase().includes(kw))
        );
      }
      return match;
    });
  }

  const all = await collection.toArray();
  const total = all.length;
  const totalPages = Math.ceil(total / pointsPageSize);
  const start = (pointsPage - 1) * pointsPageSize;
  const data = all.slice(start, start + pointsPageSize);

  renderPointsTable(data);
  renderPointsPagination(totalPages);
}

function renderPointsTable(data) {
  const tbody = document.querySelector('#pointsTable tbody');
  if (!tbody) return;

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">暂无数据</td></tr>';
    return;
  }

  const typeMap = { '设备设施': 'bi-gear', '作业活动': 'bi-person-walking', '场所环境': 'bi-building' };

  tbody.innerHTML = data.map(p => `
    <tr>
      <td><span class="badge bg-secondary">${escapeHtml(p.code)}</span></td>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.area)}</td>
      <td><i class="bi ${typeMap[p.type] || 'bi-dot'} me-1"></i>${escapeHtml(p.type)}</td>
      <td>${escapeHtml(p.department || '-')}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editPoint(${p.id})" title="编辑">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deletePoint(${p.id}, '${escapeHtml(p.name)}')" title="删除">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderPointsPagination(totalPages) {
  const pagination = document.getElementById('pointsPagination');
  if (!pagination) return;
  if (totalPages <= 1) {
    pagination.innerHTML = '';
    return;
  }
  let html = '';
  html += `<li class="page-item ${pointsPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goPointsPage(${pointsPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === pointsPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goPointsPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${pointsPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goPointsPage(${pointsPage + 1})">下一页</a></li>`;
  pagination.innerHTML = html;
}

function goPointsPage(page) {
  pointsPage = page;
  loadPoints();
}

function searchPoints() {
  pointsFilter.keyword = document.getElementById('pointsKeyword')?.value || '';
  pointsPage = 1;
  loadPoints();
}

function filterPoints() {
  pointsFilter.area = document.getElementById('filterArea')?.value || '';
  pointsFilter.type = document.getElementById('filterType')?.value || '';
  pointsFilter.keyword = document.getElementById('pointsKeyword')?.value || '';
  pointsPage = 1;
  loadPoints();
}

async function savePoint(event) {
  event.preventDefault();
  const id = document.getElementById('pointId').value;
  const data = {
    code: document.getElementById('pointCode').value,
    name: document.getElementById('pointName').value,
    area: document.getElementById('pointArea').value,
    type: document.getElementById('pointType').value,
    department: document.getElementById('pointDepartment').value
  };

  if (id) {
    await db.hazardPoints.update(parseInt(id), data);
  } else {
    data.code = await genCode('FX', 'hazardPoints');
    await db.hazardPoints.add(data);
  }

  closeModal('pointModal');
  loadPoints();
}

async function editPoint(id) {
  const p = await db.hazardPoints.get(id);
  if (!p) return;

  document.getElementById('pointModalTitle').textContent = '编辑风险点';
  document.getElementById('pointId').value = p.id;
  document.getElementById('pointCode').value = p.code;
  document.getElementById('pointName').value = p.name;
  document.getElementById('pointArea').value = p.area;
  document.getElementById('pointType').value = p.type;
  document.getElementById('pointDepartment').value = p.department || '';
  openModal('pointModal');
}

function addPoint() {
  document.getElementById('pointModalTitle').textContent = '新增风险点';
  document.getElementById('pointId').value = '';
  document.getElementById('pointCode').value = '(自动生成)';
  document.getElementById('pointName').value = '';
  document.getElementById('pointArea').value = '';
  document.getElementById('pointType').value = '';
  document.getElementById('pointDepartment').value = '';
  openModal('pointModal');
}

async function deletePoint(id, name) {
  if (!confirm(`确定删除风险点"${name}"吗？关联的危险源数据也会受到影响。`)) return;

  // 检查关联危险源
  const sources = await db.hazardSources.where({ pointId: id }).toArray();
  if (sources.length > 0) {
    if (!confirm(`该风险点下有 ${sources.length} 个危险源，删除后不可恢复。继续？`)) return;
    await db.hazardSources.where({ pointId: id }).delete();
  }

  await db.hazardPoints.delete(id);
  loadPoints();
}

// 初始化风险点页面
async function initHazardPoints() {
  // 加载筛选下拉框数据
  const points = await db.hazardPoints.toArray();
  const areas = [...new Set(points.map(p => p.area).filter(Boolean))];
  renderSelect('filterArea', areas.map(a => ({ value: a, label: a })));
  renderSelect('filterType', ['设备设施', '作业活动', '场所环境'].map(t => ({ value: t, label: t })));

  // 加载部门选项
  const depts = await db.departments.toArray();
  renderSelect('pointDepartment', depts.map(d => ({ value: d.name, label: d.name })), '', '请选择部门');

  loadPoints();
}

/* ===== 危险源辨识 ===== */

let sourcesPage = 1;
const sourcesPageSize = 15;
let sourcesFilter = { pointId: '', accidentType: '', keyword: '' };

async function loadSources() {
  let collection = db.hazardSources.orderBy('id');

  if (sourcesFilter.pointId || sourcesFilter.accidentType || sourcesFilter.keyword) {
    collection = collection.filter(s => {
      let match = true;
      if (sourcesFilter.pointId) match = match && s.pointId === parseInt(sourcesFilter.pointId);
      if (sourcesFilter.accidentType) match = match && s.accidentType === sourcesFilter.accidentType;
      if (sourcesFilter.keyword) {
        const kw = sourcesFilter.keyword.toLowerCase();
        match = match && (
          (s.name && s.name.toLowerCase().includes(kw)) ||
          (s.code && s.code.toLowerCase().includes(kw))
        );
      }
      return match;
    });
  }

  const all = await collection.toArray();
  const total = all.length;
  const totalPages = Math.ceil(total / sourcesPageSize);
  const start = (sourcesPage - 1) * sourcesPageSize;
  const data = all.slice(start, start + sourcesPageSize);

  // 补充风险点名称
  const points = await db.hazardPoints.toArray();
  const pointMap = {};
  points.forEach(p => { pointMap[p.id] = p; });

  // 补充最新评估结果
  const enriched = await Promise.all(data.map(async s => {
    const assessments = await db.riskAssessments.where({ sourceId: s.id }).toArray();
    const latestAssess = assessments.length > 0 ? assessments[assessments.length - 1] : null;
    return {
      ...s,
      pointName: pointMap[s.pointId]?.name || '-',
      riskLevel: latestAssess ? latestAssess.riskLevel : (s.riskLevel || ''),
      dValue: latestAssess ? latestAssess.dValue : null
    };
  }));

  renderSourcesTable(enriched);
  renderSourcesPagination(totalPages);
}

function renderSourcesTable(data) {
  const tbody = document.querySelector('#sourcesTable tbody');
  if (!tbody) return;

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">暂无数据</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(s => `
    <tr>
      <td><span class="badge bg-secondary">${escapeHtml(s.code)}</span></td>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.pointName)}</td>
      <td>${escapeHtml(s.accidentType)}</td>
      <td>${riskBadge(s.riskLevel)}</td>
      <td>${s.dValue !== null ? s.dValue : '-'}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editSource(${s.id})" title="编辑">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteSource(${s.id}, '${escapeHtml(s.name)}')" title="删除">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderSourcesPagination(totalPages) {
  const pagination = document.getElementById('sourcesPagination');
  if (!pagination) return;
  if (totalPages <= 1) {
    pagination.innerHTML = '';
    return;
  }
  let html = '';
  html += `<li class="page-item ${sourcesPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goSourcesPage(${sourcesPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === sourcesPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goSourcesPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${sourcesPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goSourcesPage(${sourcesPage + 1})">下一页</a></li>`;
  pagination.innerHTML = html;
}

function goSourcesPage(page) {
  sourcesPage = page;
  loadSources();
}

function searchSources() {
  sourcesFilter.keyword = document.getElementById('sourcesKeyword')?.value || '';
  sourcesPage = 1;
  loadSources();
}

function filterSources() {
  sourcesFilter.pointId = document.getElementById('filterSourcePoint')?.value || '';
  sourcesFilter.accidentType = document.getElementById('filterAccidentType')?.value || '';
  sourcesFilter.keyword = document.getElementById('sourcesKeyword')?.value || '';
  sourcesPage = 1;
  loadSources();
}

async function saveSource(event) {
  event.preventDefault();
  const id = document.getElementById('sourceId').value;
  const data = {
    code: document.getElementById('sourceCode').value,
    name: document.getElementById('sourceName').value,
    pointId: parseInt(document.getElementById('sourcePointId').value),
    accidentType: document.getElementById('sourceAccidentType').value,
    trigger: document.getElementById('sourceTrigger').value,
    existingMeasure: document.getElementById('sourceExistingMeasure').value
  };

  if (id) {
    await db.hazardSources.update(parseInt(id), data);
  } else {
    data.code = await genCode('WXY', 'hazardSources');
    data.riskLevel = '';
    await db.hazardSources.add(data);
  }

  closeModal('sourceModal');
  loadSources();
}

async function editSource(id) {
  const s = await db.hazardSources.get(id);
  if (!s) return;

  document.getElementById('sourceModalTitle').textContent = '编辑危险源';
  document.getElementById('sourceId').value = s.id;
  document.getElementById('sourceCode').value = s.code;
  document.getElementById('sourceName').value = s.name;
  document.getElementById('sourceAccidentType').value = s.accidentType;
  document.getElementById('sourceTrigger').value = s.trigger || '';
  document.getElementById('sourceExistingMeasure').value = s.existingMeasure || '';

  // 加载风险点选项并设置当前值
  const points = await db.hazardPoints.toArray();
  const pointSelect = document.getElementById('sourcePointId');
  pointSelect.innerHTML = '<option value="">请选择风险点</option>';
  points.forEach(p => {
    pointSelect.innerHTML += `<option value="${p.id}" ${p.id === s.pointId ? 'selected' : ''}>${p.name} (${p.code})</option>`;
  });

  openModal('sourceModal');
}

function addSource() {
  document.getElementById('sourceModalTitle').textContent = '新增危险源';
  document.getElementById('sourceId').value = '';
  document.getElementById('sourceCode').value = '(自动生成)';
  document.getElementById('sourceName').value = '';
  document.getElementById('sourceAccidentType').value = '';
  document.getElementById('sourceTrigger').value = '';
  document.getElementById('sourceExistingMeasure').value = '';
  document.getElementById('sourcePointId').value = '';
  openModal('sourceModal');
}

async function deleteSource(id, name) {
  if (!confirm(`确定删除危险源"${name}"吗？`)) return;

  // 删除关联的评估记录和控制措施
  await db.riskAssessments.where({ sourceId: id }).delete();
  await db.controlMeasures.where({ sourceId: id }).delete();
  await db.hazardSources.delete(id);
  loadSources();
}

// 初始化危险源页面
async function initHazardSources() {
  // 加载风险点筛选
  const points = await db.hazardPoints.toArray();
  const pointOptions = points.map(p => ({ value: String(p.id), label: `${p.name} (${p.code})` }));
  renderSelect('filterSourcePoint', pointOptions);

  // 加载事故类型筛选
  renderSelect('filterAccidentType', ACCIDENT_TYPES.map(t => ({ value: t, label: t })));

  // 加载新增/编辑表单的风险点下拉框
  const sourcePointSelect = document.getElementById('sourcePointId');
  if (sourcePointSelect) {
    sourcePointSelect.innerHTML = '<option value="">请选择风险点</option>';
    points.forEach(p => {
      sourcePointSelect.innerHTML += `<option value="${p.id}">${p.name} (${p.code})</option>`;
    });
  }

  // 加载事故类型下拉框
  const accidentTypeSelect = document.getElementById('sourceAccidentType');
  if (accidentTypeSelect) {
    renderSelect('sourceAccidentType', ACCIDENT_TYPES.map(t => ({ value: t, label: t })), '', '请选择事故类型');
  }

  loadSources();
}
