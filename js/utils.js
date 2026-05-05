/* ===== 事故类型列表（GB6441） ===== */
const ACCIDENT_TYPES = [
  '物体打击', '车辆伤害', '机械伤害', '起重伤害', '触电',
  '淹溺', '灼烫', '火灾', '高处坠落', '坍塌',
  '冒顶片帮', '透水', '爆破伤害', '火药爆炸', '瓦斯爆炸',
  '锅炉爆炸', '容器爆炸', '其他爆炸', '中毒和窒息', '其他伤害'
];

/* ===== 风险等级映射 ===== */
const RISK_LEVELS = {
  red:    { name: '重大风险', color: 'red',    minD: 320 },
  orange: { name: '较大风险', color: 'orange', minD: 160 },
  yellow: { name: '一般风险', color: 'yellow', minD: 70 },
  blue:   { name: '低风险',   color: 'blue',   minD: 0 }
};

/* ===== 统一状态/类型映射 ===== */
const STATUS_MAP = {
  plan: { active: '进行中', done: '已完成', overdue: '已过期' },
  record: { pending: '待整改', rectifying: '整改中', pending_check: '待验收', done: '已闭环' },
  control: { pending: '待实施', doing: '实施中', done: '已完成' },
  alert: { measure_overdue: '措施逾期', major_hazard: '重大隐患', pending_check: '待验收', overdue: '超期预警' }
};

const FREQ_MAP = { daily: '每日', weekly: '每周', monthly: '每月', quarterly: '每季', yearly: '每年' };

const TYPE_MAP = {
  engineering: '工程技术', management: '管理措施', training: '教育培训', ppe: '个体防护', emergency: '应急处置'
};

const ALERT_TYPE_MAP = {
  measure_overdue: '措施逾期', major_hazard: '重大隐患', pending_check: '待验收', overdue: '超期预警'
};

/* ===== 日期格式化 ===== */
function formatDate(date) {
  if (!date) return '-';
  return dayjs(date).format('YYYY-MM-DD');
}

function formatDateTime(date) {
  if (!date) return '-';
  return dayjs(date).format('YYYY-MM-DD HH:mm');
}

function now() {
  return dayjs().format('YYYY-MM-DD');
}

/* ===== 风险值计算 ===== */
function calcRiskLevel(L, E, C) {
  const D = L * E * C;
  if (D >= RISK_LEVELS.red.minD)    return { D, level: RISK_LEVELS.red.name, color: RISK_LEVELS.red.color };
  if (D >= RISK_LEVELS.orange.minD) return { D, level: RISK_LEVELS.orange.name, color: RISK_LEVELS.orange.color };
  if (D >= RISK_LEVELS.yellow.minD) return { D, level: RISK_LEVELS.yellow.name, color: RISK_LEVELS.yellow.color };
  return { D, level: RISK_LEVELS.blue.name, color: RISK_LEVELS.blue.color };
}

/* ===== 风险等级标签 HTML ===== */
function riskBadge(level) {
  const map = {
    '重大风险': 'risk-red',
    '较大风险': 'risk-orange',
    '一般风险': 'risk-yellow',
    '低风险': 'risk-blue'
  };
  const cls = map[level] || 'secondary';
  return `<span class="badge badge-${cls}">${level || '-'}</span>`;
}

/* ===== 管控层级自动匹配 ===== */
function getControlLevel(riskLevel) {
  const map = {
    '重大风险': '公司级',
    '较大风险': '部门级',
    '一般风险': '班组级',
    '低风险': '岗位级'
  };
  return map[riskLevel] || '-';
}

/* ===== 编号生成 ===== */
async function genCode(prefix, table) {
  const count = await db[table].count();
  return `${prefix}-${String(count + 1).padStart(3, '0')}`;
}

/* ===== 隐患编号生成 ===== */
async function genInspectionCode() {
  const date = dayjs().format('YYYYMMDD');
  const todayRecords = await db.inspectionRecords
    .where('code')
    .startsWith(`YH-${date}`)
    .count();
  return `YH-${date}-${String(todayRecords + 1).padStart(3, '0')}`;
}

/* ===== 渲染 select 选项 ===== */
function renderSelect(selectId, options, selectedValue, placeholder = '全部') {
  const select = document.getElementById(selectId);
  if (!select) return;
  select.innerHTML = `<option value="">${placeholder}</option>`;
  options.forEach(opt => {
    const val = typeof opt === 'string' ? opt : opt.value;
    const label = typeof opt === 'string' ? opt : opt.label;
    select.innerHTML += `<option value="${val}" ${val === selectedValue ? 'selected' : ''}>${label}</option>`;
  });
}

/* ===== Modal 工具 ===== */
function openModal(id) {
  const modal = new bootstrap.Modal(document.getElementById(id));
  modal.show();
}

function closeModal(id) {
  const el = document.getElementById(id);
  const modal = bootstrap.Modal.getInstance(el);
  if (modal) modal.hide();
}

/* ===== 确认弹窗 ===== */
function confirmAction(msg) {
  return confirm(msg);
}

/* ===== Toast 提示 ===== */
function showToast(message, type = 'success') {
  const colors = { success: '#198754', error: '#dc3545', warning: '#ffc107', info: '#0d6efd' };
  const el = document.getElementById('globalToast');
  if (!el) return;
  el.querySelector('.toast-body').textContent = message;
  el.querySelector('.toast-header').style.borderLeft = `4px solid ${colors[type]}`;
  new bootstrap.Toast(el).show();
}

/* ===== 通用分页渲染 ===== */
function renderPagination(containerId, currentPage, totalPages, goFn) {
  const p = document.getElementById(containerId);
  if (!p) return;
  if (totalPages <= 1) { p.innerHTML = ''; return; }
  let html = '';
  html += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="${goFn}(${currentPage - 1})">上一页</a></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === currentPage ? 'active' : ''}">
      <a class="page-link" href="#" onclick="${goFn}(${i})">${i}</a></li>`;
  }
  html += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
    <a class="page-link" href="#" onclick="${goFn}(${currentPage + 1})">下一页</a></li>`;
  p.innerHTML = html;
}

/* ===== 表单序列化 ===== */
function serializeForm(formId) {
  const form = document.getElementById(formId);
  if (!form) return {};
  const data = {};
  new FormData(form).forEach((value, key) => {
    if (data[key] !== undefined) {
      if (!Array.isArray(data[key])) data[key] = [data[key]];
      data[key].push(value);
    } else {
      data[key] = value;
    }
  });
  return data;
}

/* ===== HTML 转义 ===== */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
