/* ===== 排查计划 ===== */

let planPage = 1;
const planPageSize = 15;
let planFilter = { status: '', keyword: '' };

async function loadPlans() {
  let collection = db.inspectionPlans.orderBy('id');
  if (planFilter.status || planFilter.keyword) {
    collection = collection.filter(p => {
      let match = true;
      if (planFilter.status) match = match && p.status === planFilter.status;
      if (planFilter.keyword) {
        const kw = planFilter.keyword.toLowerCase();
        match = match && (p.name && p.name.toLowerCase().includes(kw));
      }
      return match;
    });
  }

  const all = await collection.toArray();
  const total = all.length;
  const totalPages = Math.ceil(total / planPageSize);
  const start = (planPage - 1) * planPageSize;
  const data = all.slice(start, start + planPageSize);

  renderPlanTable(data);
  renderPlanPagination(totalPages);
}

function renderPlanTable(data) {
  const tbody = document.querySelector('#planTable tbody');
  if (!tbody) return;
  const freqMap = { daily: '每日', weekly: '每周', monthly: '每月', quarterly: '每季', yearly: '每年' };
  const statusMap = {
    active: '<span class="badge bg-success">进行中</span>',
    done: '<span class="badge bg-secondary">已完成</span>',
    overdue: '<span class="badge bg-danger">已过期</span>'
  };

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">暂无排查计划</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(p => `
    <tr class="${p.status === 'overdue' ? 'table-danger' : ''}">
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.scope || '-')}</td>
      <td>${freqMap[p.frequency] || p.frequency}</td>
      <td>${escapeHtml(p.inspector || '-')}</td>
      <td>${formatDate(p.planDate)}</td>
      <td>${statusMap[p.status] || '-'}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editPlan(${p.id})" title="编辑">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deletePlan(${p.id})" title="删除">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderPlanPagination(totalPages) {
  const p = document.getElementById('planPagination');
  if (!p) return;
  if (totalPages <= 1) { p.innerHTML = ''; return; }
  let html = '';
  html += `<li class="page-item ${planPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goPlanPage(${planPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === planPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goPlanPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${planPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goPlanPage(${planPage + 1})">下一页</a></li>`;
  p.innerHTML = html;
}

function goPlanPage(page) { planPage = page; loadPlans(); }
function searchPlans() {
  planFilter.keyword = document.getElementById('planKeyword')?.value || '';
  planPage = 1; loadPlans();
}
function filterPlans() {
  planFilter.status = document.getElementById('filterPlanStatus')?.value || '';
  planFilter.keyword = document.getElementById('planKeyword')?.value || '';
  planPage = 1; loadPlans();
}

function addPlan() {
  document.getElementById('planModalTitle').textContent = '新增排查计划';
  document.getElementById('planId').value = '';
  document.getElementById('planName').value = '';
  document.getElementById('planScope').value = '';
  document.getElementById('planFrequency').value = '';
  document.getElementById('planInspector').value = '';
  document.getElementById('planDate').value = now();
  document.getElementById('planStatus').value = 'active';
  openModal('planModal');
}

async function editPlan(id) {
  const p = await db.inspectionPlans.get(id);
  if (!p) return;
  document.getElementById('planModalTitle').textContent = '编辑排查计划';
  document.getElementById('planId').value = p.id;
  document.getElementById('planName').value = p.name;
  document.getElementById('planScope').value = p.scope || '';
  document.getElementById('planFrequency').value = p.frequency || '';
  document.getElementById('planInspector').value = p.inspector || '';
  document.getElementById('planDate').value = p.planDate || '';
  document.getElementById('planStatus').value = p.status || 'active';
  openModal('planModal');
}

async function savePlan(event) {
  event.preventDefault();
  const id = document.getElementById('planId').value;
  const data = {
    name: document.getElementById('planName').value,
    scope: document.getElementById('planScope').value,
    frequency: document.getElementById('planFrequency').value,
    inspector: document.getElementById('planInspector').value,
    planDate: document.getElementById('planDate').value,
    status: document.getElementById('planStatus').value
  };

  if (id) {
    await db.inspectionPlans.update(parseInt(id), data);
  } else {
    await db.inspectionPlans.add(data);
  }
  closeModal('planModal');
  loadPlans();
}

async function deletePlan(id) {
  if (!confirm('确定删除该排查计划吗？')) return;
  await db.inspectionPlans.delete(id);
  loadPlans();
}

async function initInspectionPlan() {
  renderSelect('filterPlanStatus', [
    { value: 'active', label: '进行中' },
    { value: 'done', label: '已完成' },
    { value: 'overdue', label: '已过期' }
  ], '', '全部状态');
  loadPlans();
}

/* ===== 隐患台账 ===== */

let recordPage = 1;
const recordPageSize = 15;
let recordFilter = { status: '', level: '', keyword: '' };

async function loadRecords() {
  let collection = db.inspectionRecords.orderBy('id');

  if (recordFilter.status || recordFilter.level || recordFilter.keyword) {
    collection = collection.filter(r => {
      let match = true;
      if (recordFilter.status) match = match && r.rectificationStatus === recordFilter.status;
      if (recordFilter.level) match = match && r.level === recordFilter.level;
      if (recordFilter.keyword) {
        const kw = recordFilter.keyword.toLowerCase();
        match = match && (
          (r.title && r.title.toLowerCase().includes(kw)) ||
          (r.code && r.code.toLowerCase().includes(kw))
        );
      }
      return match;
    });
  }

  const all = await collection.toArray();
  const total = all.length;
  const totalPages = Math.ceil(total / recordPageSize);
  const start = (recordPage - 1) * recordPageSize;
  const data = all.slice(start, start + recordPageSize);

  renderRecordTable(data);
  renderRecordPagination(totalPages);
}

function renderRecordTable(data) {
  const tbody = document.querySelector('#recordTable tbody');
  if (!tbody) return;

  const statusMap = {
    'pending': '<span class="badge bg-secondary">待整改</span>',
    'rectifying': '<span class="badge bg-warning text-dark">整改中</span>',
    'pending_check': '<span class="badge bg-info">待验收</span>',
    'done': '<span class="badge bg-success">已闭环</span>'
  };

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">暂无隐患记录</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(r => `
    <tr class="${r.rectificationStatus === 'pending' && dayjs(r.findDate).isBefore(dayjs().subtract(7, 'day')) ? 'table-danger' : ''}">
      <td><span class="badge bg-secondary">${escapeHtml(r.code || '-')}</span></td>
      <td>${escapeHtml(r.title)}</td>
      <td>${formatDate(r.findDate)}</td>
      <td>${escapeHtml(r.area || '-')}</td>
      <td>${riskBadge(r.level)}</td>
      <td>${statusMap[r.rectificationStatus] || '-'}</td>
      <td>${escapeHtml(r.rectificationPerson || '-')}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editRecord(${r.id})" title="编辑">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-info me-1" onclick="openRectify(${r.id})" title="整改/验收">
          <i class="bi bi-check2-square"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteRecord(${r.id})" title="删除">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function renderRecordPagination(totalPages) {
  const p = document.getElementById('recordPagination');
  if (!p) return;
  if (totalPages <= 1) { p.innerHTML = ''; return; }
  let html = '';
  html += `<li class="page-item ${recordPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goRecordPage(${recordPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === recordPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goRecordPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${recordPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goRecordPage(${recordPage + 1})">下一页</a></li>`;
  p.innerHTML = html;
}

function goRecordPage(page) { recordPage = page; loadRecords(); }
function searchRecords() {
  recordFilter.keyword = document.getElementById('recordKeyword')?.value || '';
  recordPage = 1; loadRecords();
}
function filterRecords() {
  recordFilter.status = document.getElementById('filterRecordStatus')?.value || '';
  recordFilter.level = document.getElementById('filterRecordLevel')?.value || '';
  recordFilter.keyword = document.getElementById('recordKeyword')?.value || '';
  recordPage = 1; loadRecords();
}

async function addRecord() {
  // 加载排查计划
  const plans = await db.inspectionPlans.where('status').equals('active').toArray();
  const planSelect = document.getElementById('recordPlanId');
  planSelect.innerHTML = '<option value="">请选择排查计划(可选)</option>';
  plans.forEach(p => {
    planSelect.innerHTML += `<option value="${p.id}">${p.name} (${formatDate(p.planDate)})</option>`;
  });

  // 加载危险源
  const sources = await db.hazardSources.toArray();
  const sourceSelect = document.getElementById('recordSourceId');
  sourceSelect.innerHTML = '<option value="">关联危险源(可选)</option>';
  sources.forEach(s => {
    sourceSelect.innerHTML += `<option value="${s.id}">${s.code} - ${s.name}</option>`;
  });

  document.getElementById('recordModalTitle').textContent = '新增隐患记录';
  document.getElementById('recordId').value = '';
  document.getElementById('recordCode').value = '(自动生成)';
  document.getElementById('recordTitle').value = '';
  document.getElementById('recordArea').value = '';
  document.getElementById('recordType').value = '';
  document.getElementById('recordLevel').value = '';
  document.getElementById('recordDescription').value = '';
  document.getElementById('recordFinder').value = '';
  document.getElementById('recordRectificationPerson').value = '';
  document.getElementById('recordRectificationStatus').value = 'pending';
  document.getElementById('recordFindDate').value = now();

  openModal('recordModal');
}

async function editRecord(id) {
  const r = await db.inspectionRecords.get(id);
  if (!r) return;

  const plans = await db.inspectionPlans.toArray();
  const planSelect = document.getElementById('recordPlanId');
  planSelect.innerHTML = '<option value="">请选择排查计划(可选)</option>';
  plans.forEach(p => {
    planSelect.innerHTML += `<option value="${p.id}" ${p.id === r.planId ? 'selected' : ''}>${p.name}</option>`;
  });

  const sources = await db.hazardSources.toArray();
  const sourceSelect = document.getElementById('recordSourceId');
  sourceSelect.innerHTML = '<option value="">关联危险源(可选)</option>';
  sources.forEach(s => {
    sourceSelect.innerHTML += `<option value="${s.id}" ${s.id === r.sourceId ? 'selected' : ''}>${s.code} - ${s.name}</option>`;
  });

  document.getElementById('recordModalTitle').textContent = '编辑隐患记录';
  document.getElementById('recordId').value = r.id;
  document.getElementById('recordCode').value = r.code;
  document.getElementById('recordTitle').value = r.title;
  document.getElementById('recordArea').value = r.area || '';
  document.getElementById('recordType').value = r.type || '';
  document.getElementById('recordLevel').value = r.level || '';
  document.getElementById('recordDescription').value = r.description || '';
  document.getElementById('recordFinder').value = r.finder || '';
  document.getElementById('recordRectificationPerson').value = r.rectificationPerson || '';
  document.getElementById('recordRectificationStatus').value = r.rectificationStatus || 'pending';
  document.getElementById('recordFindDate').value = r.findDate || now();

  openModal('recordModal');
}

async function saveRecord(event) {
  event.preventDefault();
  const id = document.getElementById('recordId').value;
  const data = {
    code: document.getElementById('recordCode').value,
    title: document.getElementById('recordTitle').value,
    findDate: document.getElementById('recordFindDate').value,
    area: document.getElementById('recordArea').value,
    type: document.getElementById('recordType').value,
    level: document.getElementById('recordLevel').value,
    description: document.getElementById('recordDescription').value,
    finder: document.getElementById('recordFinder').value,
    sourceId: document.getElementById('recordSourceId').value ? parseInt(document.getElementById('recordSourceId').value) : null,
    rectificationPerson: document.getElementById('recordRectificationPerson').value,
    rectificationStatus: document.getElementById('recordRectificationStatus').value,
    planId: document.getElementById('recordPlanId').value ? parseInt(document.getElementById('recordPlanId').value) : null
  };

  if (id) {
    await db.inspectionRecords.update(parseInt(id), data);
  } else {
    data.code = await genInspectionCode();
    await db.inspectionRecords.add(data);
  }

  closeModal('recordModal');
  loadRecords();

  // 自动生成预警：重大隐患
  if (data.level === '重大隐患') {
    await db.alerts.add({
      type: 'major_hazard',
      title: '重大隐患登记',
      content: `隐患"${data.title}"(${data.code})已登记，请立即处理`,
      relatedId: id ? parseInt(id) : null,
      relatedType: 'inspection_record',
      level: 'danger',
      createdAt: now(),
      isRead: 0
    });
  }
}

async function deleteRecord(id) {
  if (!confirm('确定删除该隐患记录吗？')) return;
  await db.rectifications.where('recordId').equals(id).delete();
  await db.inspectionRecords.delete(id);
  loadRecords();
}

/* ===== 整改与验收 ===== */

async function openRectify(recordId) {
  const record = await db.inspectionRecords.get(recordId);
  if (!record) return;

  const rectifications = await db.rectifications.where('recordId').equals(recordId).toArray();
  const latest = rectifications.length > 0 ? rectifications[rectifications.length - 1] : null;

  document.getElementById('rectifyRecordId').value = recordId;
  document.getElementById('rectifyRecordInfo').textContent =
    `${record.code} - ${record.title} (状态: ${record.rectificationStatus})`;

  // 预填
  document.getElementById('rectifyMeasure').value = latest ? latest.measure : '';
  document.getElementById('rectifyPerson').value = latest ? latest.responsiblePerson : (record.rectificationPerson || '');
  document.getElementById('rectifyPlanDate').value = latest ? latest.planDate : '';
  document.getElementById('rectifyStatus').value = record.rectificationStatus;

  // 验收区
  const checkArea = document.getElementById('checkArea');
  if (record.rectificationStatus === 'pending_check') {
    checkArea.classList.remove('d-none');
  } else {
    checkArea.classList.add('d-none');
  }

  // 加载整改历史
  const historyBody = document.getElementById('rectifyHistoryBody');
  if (rectifications.length === 0) {
    historyBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">暂无整改记录</td></tr>';
  } else {
    historyBody.innerHTML = rectifications.map(r => `
      <tr>
        <td>${escapeHtml(r.measure)}</td>
        <td>${escapeHtml(r.responsiblePerson || '-')}</td>
        <td>${formatDate(r.planDate)}</td>
        <td>${formatDate(r.finishDate)}</td>
        <td>${r.result || '-'}</td>
      </tr>
    `).join('');
  }

  openModal('rectifyModal');
}

async function saveRectification(event) {
  event.preventDefault();
  const recordId = parseInt(document.getElementById('rectifyRecordId').value);
  const newStatus = document.getElementById('rectifyStatus').value;
  const measure = document.getElementById('rectifyMeasure').value;
  const person = document.getElementById('rectifyPerson').value;
  const planDate = document.getElementById('rectifyPlanDate').value;
  const finishDate = newStatus === 'pending_check' ? now() : '';

  // 新增整改记录
  await db.rectifications.add({
    recordId,
    measure,
    responsiblePerson: person,
    planDate,
    finishDate,
    inspector: '',
    inspectDate: '',
    result: ''
  });

  // 更新隐患状态
  await db.inspectionRecords.update(recordId, {
    rectificationStatus: newStatus,
    rectificationPerson: person
  });

  // 如果进入待验收，生成提醒
  if (newStatus === 'pending_check') {
    await db.alerts.add({
      type: 'pending_check',
      title: '隐患待验收',
      content: `隐患已整改完成，请及时验收闭环`,
      relatedId: recordId,
      relatedType: 'inspection_record',
      level: 'info',
      createdAt: now(),
      isRead: 0
    });
  }

  closeModal('rectifyModal');
  loadRecords();
}

async function submitCheck() {
  const recordId = parseInt(document.getElementById('rectifyRecordId').value);
  const inspector = document.getElementById('checkInspector').value || '管理员';
  const result = document.getElementById('checkResult').value;
  const remark = document.getElementById('checkRemark').value;

  if (!result) return;

  // 更新最新整改记录
  const rectifications = await db.rectifications.where('recordId').equals(recordId).reverse().sortBy('id');
  if (rectifications.length > 0) {
    await db.rectifications.update(rectifications[0].id, {
      inspector,
      inspectDate: now(),
      result: result === 'pass' ? '合格' : '不合格',
      remark
    });
  }

  if (result === 'pass') {
    await db.inspectionRecords.update(recordId, { rectificationStatus: 'done' });
    // 清除相关预警
    await db.alerts.where({ relatedId: recordId, relatedType: 'inspection_record', isRead: 0 }).modify({ isRead: 1 });
  } else {
    // 不合格，退回整改中
    await db.inspectionRecords.update(recordId, { rectificationStatus: 'rectifying' });
  }

  closeModal('rectifyModal');
  loadRecords();
}

function initInspectionRecord() {
  renderSelect('filterRecordStatus', [
    { value: 'pending', label: '待整改' },
    { value: 'rectifying', label: '整改中' },
    { value: 'pending_check', label: '待验收' },
    { value: 'done', label: '已闭环' }
  ], '', '全部状态');
  renderSelect('filterRecordLevel',
    ['一般隐患','重大隐患'].map(t => ({ value: t, label: t })),
    '', '全部等级');
  loadRecords();
}

/* ===== 预警中心 ===== */

let alertPage = 1;
const alertPageSize = 15;

async function loadAlerts() {
  const all = await db.alerts.orderBy('id').reverse().toArray();
  const total = all.length;
  const totalPages = Math.ceil(total / alertPageSize);
  const start = (alertPage - 1) * alertPageSize;
  const data = all.slice(start, start + alertPageSize);

  renderAlertTable(data);
  renderAlertPagination(totalPages);

  // 统计
  const unread = all.filter(a => a.isRead === 0).length;
  document.getElementById('alertStatTotal').textContent = total;
  document.getElementById('alertStatUnread').textContent = unread;
}

function renderAlertTable(data) {
  const tbody = document.querySelector('#alertTable tbody');
  if (!tbody) return;

  const typeMap = {
    'measure_overdue': '措施逾期',
    'major_hazard': '重大隐患',
    'pending_check': '待验收',
    'overdue': '超期预警'
  };

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">暂无预警</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(a => `
    <tr class="${a.isRead === 0 ? 'fw-bold' : ''}">
      <td>
        <span class="badge ${a.level === 'danger' ? 'bg-danger' : a.level === 'warning' ? 'bg-warning text-dark' : 'bg-info'}">
          ${typeMap[a.type] || a.type}
        </span>
      </td>
      <td>${escapeHtml(a.title)}</td>
      <td>${escapeHtml(a.content)}</td>
      <td>${formatDate(a.createdAt)}</td>
      <td>${a.isRead === 0 ? '<span class="badge bg-danger">未读</span>' : '<span class="badge bg-secondary">已读</span>'}</td>
      <td>
        ${a.isRead === 0 ? `<button class="btn btn-sm btn-outline-success" onclick="markRead(${a.id})">标记已读</button>` : ''}
      </td>
    </tr>
  `).join('');
}

function renderAlertPagination(totalPages) {
  const p = document.getElementById('alertPagination');
  if (!p) return;
  if (totalPages <= 1) { p.innerHTML = ''; return; }
  let html = '';
  html += `<li class="page-item ${alertPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goAlertPage(${alertPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === alertPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="goAlertPage(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${alertPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="goAlertPage(${alertPage + 1})">下一页</a></li>`;
  p.innerHTML = html;
}

function goAlertPage(page) { alertPage = page; loadAlerts(); }

async function markRead(id) {
  await db.alerts.update(id, { isRead: 1 });
  loadAlerts();
}

async function markAllRead() {
  await db.alerts.where({ isRead: 0 }).modify({ isRead: 1 });
  loadAlerts();
}

function initAlerts() {
  loadAlerts();
}
