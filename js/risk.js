/* ===== LEC 风险评估 ===== */

let assessPage = 1;
const assessPageSize = 15;
let assessFilter = { pointId: '', riskLevel: '', keyword: '' };

// LEC 打分参考表
const L_OPTIONS = [
  { value: 10, label: '10 - 完全可以预料' },
  { value: 6, label: '6 - 相当可能' },
  { value: 3, label: '3 - 可能，但不经常' },
  { value: 1, label: '1 - 可能性小，完全意外' },
  { value: 0.5, label: '0.5 - 很不可能，可以设想' },
  { value: 0.2, label: '0.2 - 极不可能' },
  { value: 0.1, label: '0.1 - 实际不可能' }
];

const E_OPTIONS = [
  { value: 10, label: '10 - 连续暴露' },
  { value: 6, label: '6 - 每天工作时间暴露' },
  { value: 3, label: '3 - 每周一次或偶然暴露' },
  { value: 2, label: '2 - 每月一次暴露' },
  { value: 1, label: '1 - 每年几次暴露' },
  { value: 0.5, label: '0.5 - 非常罕见地暴露' }
];

const C_OPTIONS = [
  { value: 100, label: '100 - 大灾难，10人以上死亡' },
  { value: 40, label: '40 - 灾难，3-9人死亡' },
  { value: 15, label: '15 - 非常严重，1-2人死亡' },
  { value: 7, label: '7 - 严重，重伤' },
  { value: 3, label: '3 - 重大，致残' },
  { value: 1, label: '1 - 引人注目，需要救护' }
];

async function loadAssessList() {
  const sources = await db.hazardSources.toArray();
  const points = await db.hazardPoints.toArray();
  const pointMap = {};
  points.forEach(p => { pointMap[p.id] = p; });

  // 获取每个危险源的最新评估
  const enriched = await Promise.all(sources.map(async s => {
    const assessments = await db.riskAssessments
      .where('sourceId').equals(s.id)
      .reverse()
      .sortBy('assessDate');
    const latest = assessments.length > 0 ? assessments[0] : null;
    return {
      id: s.id,
      code: s.code,
      name: s.name,
      pointName: pointMap[s.pointId]?.name || '-',
      accidentType: s.accidentType,
      riskLevel: latest ? latest.riskLevel : '',
      dValue: latest ? latest.dValue : null,
      assessDate: latest ? latest.assessDate : null,
      assessCount: assessments.length
    };
  }));

  // 筛选
  let filtered = enriched;
  if (assessFilter.pointId) {
    const sourcesWithPoint = await db.hazardSources.where('pointId').equals(parseInt(assessFilter.pointId)).toArray();
    const ids = new Set(sourcesWithPoint.map(s => s.id));
    filtered = filtered.filter(s => ids.has(s.id));
  }
  if (assessFilter.riskLevel) {
    filtered = filtered.filter(s => s.riskLevel === assessFilter.riskLevel);
  }
  if (assessFilter.keyword) {
    const kw = assessFilter.keyword.toLowerCase();
    filtered = filtered.filter(s =>
      (s.name && s.name.toLowerCase().includes(kw)) ||
      (s.code && s.code.toLowerCase().includes(kw))
    );
  }

  const total = filtered.length;
  const totalPages = Math.ceil(total / assessPageSize);
  const start = (assessPage - 1) * assessPageSize;
  const data = filtered.slice(start, start + assessPageSize);

  renderAssessTable(data);
  renderAssessPagination(totalPages);
}

function renderAssessTable(data) {
  const tbody = document.querySelector('#assessTable tbody');
  if (!tbody) return;
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">暂无数据</td></tr>';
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
      <td>${formatDate(s.assessDate)}</td>
      <td>
        <button class="btn btn-sm btn-outline-success me-1" onclick="openAssess(${s.id})" title="评估">
          <i class="bi bi-clipboard-check"></i>
        </button>
        <button class="btn btn-sm btn-outline-info" onclick="viewAssessHistory(${s.id})" title="历史记录">
          <i class="bi bi-clock-history"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderAssessPagination(totalPages) {
  const p = document.getElementById('assessPagination');
  if (!p) return;
  if (totalPages <= 1) { p.innerHTML = ''; return; }
  let html = '';
  html += `<li class="page-item ${assessPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goAssessPage(${assessPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === assessPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goAssessPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${assessPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goAssessPage(${assessPage + 1})">下一页</a></li>`;
  p.innerHTML = html;
}

function goAssessPage(page) { assessPage = page; loadAssessList(); }

function searchAssess() {
  assessFilter.keyword = document.getElementById('assessKeyword')?.value || '';
  assessPage = 1; loadAssessList();
}

function filterAssess() {
  assessFilter.pointId = document.getElementById('filterAssessPoint')?.value || '';
  assessFilter.riskLevel = document.getElementById('filterAssessLevel')?.value || '';
  assessFilter.keyword = document.getElementById('assessKeyword')?.value || '';
  assessPage = 1; loadAssessList();
}

async function openAssess(sourceId) {
  const source = await db.hazardSources.get(sourceId);
  if (!source) return;

  document.getElementById('assessSourceInfo').textContent =
    `${source.code} - ${source.name} (事故类型: ${source.accidentType})`;
  document.getElementById('assessSourceId').value = sourceId;

  // 预填上次评估值
  const lastAssess = await db.riskAssessments
    .where('sourceId').equals(sourceId)
    .reverse()
    .sortBy('assessDate');
  if (lastAssess.length > 0) {
    const last = lastAssess[0];
    document.getElementById('lValue').value = last.lValue;
    document.getElementById('eValue').value = last.eValue;
    document.getElementById('cValue').value = last.cValue;
    updateDValue();
  } else {
    document.getElementById('lValue').value = '';
    document.getElementById('eValue').value = '';
    document.getElementById('cValue').value = '';
    document.getElementById('lDesc').textContent = '';
    document.getElementById('eDesc').textContent = '';
    document.getElementById('cDesc').textContent = '';
    document.getElementById('resultPanel').classList.add('d-none');
  }

  openModal('assessModal');
}

// L/E/C 选择时更新描述和 D 值
function onLChange() {
  const v = parseFloat(document.getElementById('lValue').value);
  const opt = L_OPTIONS.find(o => o.value === v);
  document.getElementById('lDesc').textContent = opt ? opt.label : '';
  updateDValue();
}

function onEChange() {
  const v = parseFloat(document.getElementById('eValue').value);
  const opt = E_OPTIONS.find(o => o.value === v);
  document.getElementById('eDesc').textContent = opt ? opt.label : '';
  updateDValue();
}

function onCChange() {
  const v = parseFloat(document.getElementById('cValue').value);
  const opt = C_OPTIONS.find(o => o.value === v);
  document.getElementById('cDesc').textContent = opt ? opt.label : '';
  updateDValue();
}

function updateDValue() {
  const L = parseFloat(document.getElementById('lValue').value) || 0;
  const E = parseFloat(document.getElementById('eValue').value) || 0;
  const C = parseFloat(document.getElementById('cValue').value) || 0;
  if (L > 0 && E > 0 && C > 0) {
    const result = calcRiskLevel(L, E, C);
    document.getElementById('dValueDisplay').textContent = result.D;
    document.getElementById('riskLevelDisplay').innerHTML = riskBadge(result.level);
    document.getElementById('controlLevelDisplay').textContent = getControlLevel(result.level);
    document.getElementById('resultPanel').classList.remove('d-none');
  }
}

async function saveAssessment(event) {
  event.preventDefault();
  const sourceId = parseInt(document.getElementById('assessSourceId').value);
  const L = parseFloat(document.getElementById('lValue').value);
  const E = parseFloat(document.getElementById('eValue').value);
  const C = parseFloat(document.getElementById('cValue').value);
  const assessor = document.getElementById('assessor').value || '管理员';

  if (!L || !E || !C) return;

  const result = calcRiskLevel(L, E, C);

  await db.riskAssessments.add({
    sourceId, lValue: L, eValue: E, cValue: C,
    dValue: result.D, riskLevel: result.level,
    assessDate: now(), assessor
  });

  // 回写危险源风险等级
  await db.hazardSources.update(sourceId, { riskLevel: result.level });

  closeModal('assessModal');
  loadAssessList();
}

async function viewAssessHistory(sourceId) {
  const source = await db.hazardSources.get(sourceId);
  if (!source) return;

  const assessments = await db.riskAssessments
    .where('sourceId').equals(sourceId)
    .reverse()
    .sortBy('assessDate');

  document.getElementById('historySourceName').textContent = `${source.code} - ${source.name}`;
  const tbody = document.getElementById('historyTableBody');
  if (assessments.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">暂无评估记录</td></tr>';
  } else {
    tbody.innerHTML = assessments.map(a => `
      <tr>
        <td>${formatDate(a.assessDate)}</td>
        <td>${a.lValue}</td>
        <td>${a.eValue}</td>
        <td>${a.cValue}</td>
        <td><strong>${a.dValue}</strong></td>
        <td>${riskBadge(a.riskLevel)}</td>
        <td>${getControlLevel(a.riskLevel)}</td>
        <td>${escapeHtml(a.assessor || '-')}</td>
      </tr>
    `).join('');
  }

  openModal('historyModal');
}

function initRiskAssess() {
  db.hazardPoints.toArray().then(points => {
    const opts = points.map(p => ({ value: String(p.id), label: `${p.name} (${p.code})` }));
    renderSelect('filterAssessPoint', opts, '', '全部风险点');
  });
  renderSelect('filterAssessLevel',
    ['重大风险','较大风险','一般风险','低风险'].map(t => ({ value: t, label: t })),
    '', '全部风险等级');
  renderSelect('lValue', L_OPTIONS, '', '请选择');
  renderSelect('eValue', E_OPTIONS, '', '请选择');
  renderSelect('cValue', C_OPTIONS, '', '请选择');
  loadAssessList();
}

/* ===== 风险管控措施 ===== */

let controlPage = 1;
const controlPageSize = 15;
let controlFilter = { status: '', level: '', keyword: '' };

async function loadControls() {
  let collection = db.controlMeasures.orderBy('id');

  if (controlFilter.status || controlFilter.level || controlFilter.keyword) {
    collection = collection.filter(m => {
      let match = true;
      if (controlFilter.status) match = match && m.status === controlFilter.status;
      if (controlFilter.level) match = match && m.level === controlFilter.level;
      if (controlFilter.keyword) {
        const kw = controlFilter.keyword.toLowerCase();
        match = match && (
          (m.content && m.content.toLowerCase().includes(kw)) ||
          (m.responsiblePerson && m.responsiblePerson.toLowerCase().includes(kw))
        );
      }
      return match;
    });
  }

  const all = await collection.toArray();
  const total = all.length;
  const totalPages = Math.ceil(total / controlPageSize);
  const start = (controlPage - 1) * controlPageSize;
  const data = all.slice(start, start + controlPageSize);

  // 补充危险源信息
  const sources = await db.hazardSources.toArray();
  const sourceMap = {};
  sources.forEach(s => { sourceMap[s.id] = s; });

  const enriched = data.map(m => ({
    ...m,
    sourceName: sourceMap[m.sourceId]?.name || '-',
    sourceCode: sourceMap[m.sourceId]?.code || '-'
  }));

  renderControlTable(enriched);
  renderControlPagination(totalPages);
}

function renderControlTable(data) {
  const tbody = document.querySelector('#controlTable tbody');
  if (!tbody) return;

  const statusMap = {
    'pending': '<span class="badge bg-secondary">待实施</span>',
    'doing': '<span class="badge bg-warning text-dark">实施中</span>',
    'done': '<span class="badge bg-success">已完成</span>'
  };
  const typeMap = {
    'engineering': '工程技术', 'management': '管理措施',
    'training': '教育培训', 'ppe': '个体防护', 'emergency': '应急处置'
  };

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">暂无管控措施</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(m => `
    <tr class="${m.planDate && dayjs(m.planDate).isBefore(dayjs()) && m.status !== 'done' ? 'table-danger' : ''}">
      <td>${escapeHtml(m.sourceCode)}</td>
      <td>${escapeHtml(m.sourceName)}</td>
      <td class="text-wrap" style="max-width:250px">${escapeHtml(m.content)}</td>
      <td>${typeMap[m.type] || m.type || '-'}</td>
      <td><span class="badge bg-light text-dark">${escapeHtml(m.level || '-')}</span></td>
      <td>${escapeHtml(m.responsiblePerson || '-')}</td>
      <td>${statusMap[m.status] || '-'}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editMeasure(${m.id})" title="编辑">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteMeasure(${m.id})" title="删除">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderControlPagination(totalPages) {
  const p = document.getElementById('controlPagination');
  if (!p) return;
  if (totalPages <= 1) { p.innerHTML = ''; return; }
  let html = '';
  html += `<li class="page-item ${controlPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goControlPage(${controlPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === controlPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goControlPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${controlPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goControlPage(${controlPage + 1})">下一页</a></li>`;
  p.innerHTML = html;
}

function goControlPage(page) { controlPage = page; loadControls(); }
function searchControls() {
  controlFilter.keyword = document.getElementById('controlKeyword')?.value || '';
  controlPage = 1; loadControls();
}
function filterControls() {
  controlFilter.status = document.getElementById('filterControlStatus')?.value || '';
  controlFilter.level = document.getElementById('filterControlLevel')?.value || '';
  controlFilter.keyword = document.getElementById('controlKeyword')?.value || '';
  controlPage = 1; loadControls();
}

async function addMeasure() {
  // 加载危险源列表供选择
  const sources = await db.hazardSources.toArray();
  const select = document.getElementById('controlSourceId');
  select.innerHTML = '<option value="">请选择危险源</option>';
  sources.forEach(s => {
    select.innerHTML += `<option value="${s.id}">${s.code} - ${s.name}</option>`;
  });

  document.getElementById('controlModalTitle').textContent = '新增管控措施';
  document.getElementById('controlId').value = '';
  document.getElementById('controlContent').value = '';
  document.getElementById('controlType').value = '';
  document.getElementById('controlLevel').value = '';
  document.getElementById('controlPerson').value = '';
  document.getElementById('controlPlanDate').value = '';
  document.getElementById('controlStatus').value = 'pending';
  document.getElementById('controlFinishDate').value = '';

  openModal('controlModal');
}

async function editMeasure(id) {
  const m = await db.controlMeasures.get(id);
  if (!m) return;

  const sources = await db.hazardSources.toArray();
  const select = document.getElementById('controlSourceId');
  select.innerHTML = '<option value="">请选择危险源</option>';
  sources.forEach(s => {
    select.innerHTML += `<option value="${s.id}" ${s.id === m.sourceId ? 'selected' : ''}>${s.code} - ${s.name}</option>`;
  });

  document.getElementById('controlModalTitle').textContent = '编辑管控措施';
  document.getElementById('controlId').value = m.id;
  document.getElementById('controlContent').value = m.content || '';
  document.getElementById('controlType').value = m.type || '';
  document.getElementById('controlLevel').value = m.level || '';
  document.getElementById('controlPerson').value = m.responsiblePerson || '';
  document.getElementById('controlPlanDate').value = m.planDate || '';
  document.getElementById('controlStatus').value = m.status || 'pending';
  document.getElementById('controlFinishDate').value = m.finishDate || '';

  openModal('controlModal');
}

async function saveMeasure(event) {
  event.preventDefault();
  const id = document.getElementById('controlId').value;
  const data = {
    sourceId: parseInt(document.getElementById('controlSourceId').value),
    content: document.getElementById('controlContent').value,
    type: document.getElementById('controlType').value,
    level: document.getElementById('controlLevel').value,
    responsiblePerson: document.getElementById('controlPerson').value,
    planDate: document.getElementById('controlPlanDate').value,
    status: document.getElementById('controlStatus').value,
    finishDate: document.getElementById('controlFinishDate').value || null
  };

  // 检查逾期：计划日期已过且未完成
  if (data.planDate && dayjs(data.planDate).isBefore(dayjs()) && data.status !== 'done') {
    await db.alerts.add({
      type: 'measure_overdue',
      title: '管控措施逾期',
      content: `措施"${data.content}"计划于${data.planDate}完成，现已逾期`,
      relatedId: id ? parseInt(id) : null,
      relatedType: 'control_measure',
      level: 'warning',
      createdAt: now(),
      isRead: 0
    });
  }

  if (id) {
    await db.controlMeasures.update(parseInt(id), data);
  } else {
    await db.controlMeasures.add(data);
  }

  closeModal('controlModal');
  loadControls();
}

async function deleteMeasure(id) {
  if (!confirm('确定删除该管控措施吗？')) return;
  await db.controlMeasures.delete(id);
  loadControls();
}

function initRiskControl() {
  renderSelect('filterControlStatus', [
    { value: 'pending', label: '待实施' },
    { value: 'doing', label: '实施中' },
    { value: 'done', label: '已完成' }
  ], '', '全部状态');
  renderSelect('filterControlLevel',
    ['公司级','部门级','班组级','岗位级'].map(t => ({ value: t, label: t })),
    '', '全部层级');
  loadControls();
}
