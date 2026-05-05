/* ===== 统计分析看板 ===== */

let chartInstances = {};

function destroyCharts() {
  Object.values(chartInstances).forEach(c => c.destroy());
  chartInstances = {};
}

async function initDashboard() {
  destroyCharts();

  // 概要统计
  const pointsCount = await db.hazardPoints.count();
  const sourcesCount = await db.hazardSources.count();
  const assessments = await db.riskAssessments.toArray();
  const records = await db.inspectionRecords.toArray();
  const measures = await db.controlMeasures.toArray();

  // 风险等级分布
  const riskDist = { '重大风险': 0, '较大风险': 0, '一般风险': 0, '低风险': 0 };
  const sources = await db.hazardSources.toArray();
  for (const s of sources) {
    const sourceAssess = assessments.filter(a => a.sourceId === s.id);
    if (sourceAssess.length > 0) {
      const latest = sourceAssess[sourceAssess.length - 1];
      if (riskDist.hasOwnProperty(latest.riskLevel)) riskDist[latest.riskLevel]++;
    }
  }

  document.getElementById('dashPoints').textContent = pointsCount;
  document.getElementById('dashSources').textContent = sourcesCount;
  document.getElementById('dashRed').textContent = riskDist['重大风险'];
  document.getElementById('dashOrange').textContent = riskDist['较大风险'];
  document.getElementById('dashYellow').textContent = riskDist['一般风险'];
  document.getElementById('dashBlue').textContent = riskDist['低风险'];

  // 隐患状态分布
  const inspectionStatus = { pending: 0, rectifying: 0, pending_check: 0, done: 0 };
  records.forEach(r => {
    const s = r.rectificationStatus || 'pending';
    if (inspectionStatus.hasOwnProperty(s)) inspectionStatus[s]++;
  });
  const totalInspections = records.length;
  const closedRate = totalInspections > 0 ? Math.round(inspectionStatus.done / totalInspections * 100) : 0;
  document.getElementById('dashInspections').textContent = totalInspections;
  document.getElementById('dashClosedRate').textContent = closedRate + '%';

  // 措施落实率
  const doneMeasures = measures.filter(m => m.status === 'done').length;
  const measureRate = measures.length > 0 ? Math.round(doneMeasures / measures.length * 100) : 0;
  document.getElementById('dashMeasures').textContent = measures.length;
  document.getElementById('dashMeasureRate').textContent = measureRate + '%';

  // 风险分布饼图
  const pieCtx = document.getElementById('dashRiskPie').getContext('2d');
  chartInstances.riskPie = new Chart(pieCtx, {
    type: 'doughnut',
    data: {
      labels: ['重大风险', '较大风险', '一般风险', '低风险'],
      datasets: [{
        data: [riskDist['重大风险'], riskDist['较大风险'], riskDist['一般风险'], riskDist['低风险']],
        backgroundColor: ['#dc3545', '#fd7e14', '#ffc107', '#0d6efd']
      }]
    },
    options: { plugins: { legend: { position: 'bottom' } } }
  });

  // 隐患状态饼图
  const statusCtx = document.getElementById('dashStatusPie').getContext('2d');
  chartInstances.statusPie = new Chart(statusCtx, {
    type: 'pie',
    data: {
      labels: ['待整改', '整改中', '待验收', '已闭环'],
      datasets: [{
        data: [inspectionStatus.pending, inspectionStatus.rectifying, inspectionStatus.pending_check, inspectionStatus.done],
        backgroundColor: ['#6c757d', '#ffc107', '#17a2b8', '#28a745']
      }]
    },
    options: { plugins: { legend: { position: 'bottom' } } }
  });

  // 隐患月度趋势（最近12个月）
  const monthlyData = {};
  for (let i = 11; i >= 0; i--) {
    const month = dayjs().subtract(i, 'month').format('YYYY-MM');
    monthlyData[month] = 0;
  }
  records.forEach(r => {
    if (r.findDate) {
      const month = dayjs(r.findDate).format('YYYY-MM');
      if (monthlyData.hasOwnProperty(month)) monthlyData[month]++;
    }
  });

  const trendCtx = document.getElementById('dashTrendChart').getContext('2d');
  chartInstances.trend = new Chart(trendCtx, {
    type: 'line',
    data: {
      labels: Object.keys(monthlyData),
      datasets: [{
        label: '隐患数量',
        data: Object.values(monthlyData),
        borderColor: '#0d6efd',
        backgroundColor: 'rgba(13,110,253,0.1)',
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });

  // 措施层级统计
  const levelMap = { '公司级': 0, '部门级': 0, '班组级': 0, '岗位级': 0 };
  measures.forEach(m => {
    if (levelMap.hasOwnProperty(m.level)) levelMap[m.level]++;
  });
  const levelCtx = document.getElementById('dashLevelChart').getContext('2d');
  chartInstances.levelChart = new Chart(levelCtx, {
    type: 'bar',
    data: {
      labels: Object.keys(levelMap),
      datasets: [{
        label: '措施数量',
        data: Object.values(levelMap),
        backgroundColor: ['#dc3545', '#fd7e14', '#ffc107', '#0d6efd']
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });

  // 事故类型TOP10
  const accidentCount = {};
  sources.forEach(s => {
    if (s.accidentType) {
      accidentCount[s.accidentType] = (accidentCount[s.accidentType] || 0) + 1;
    }
  });
  const sorted = Object.entries(accidentCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const accidentCtx = document.getElementById('dashAccidentChart').getContext('2d');
  chartInstances.accidentChart = new Chart(accidentCtx, {
    type: 'bar',
    data: {
      labels: sorted.map(e => e[0]),
      datasets: [{
        label: '危险源数量',
        data: sorted.map(e => e[1]),
        backgroundColor: '#0d6efd'
      }]
    },
    options: {
      indexAxis: 'y',
      plugins: { legend: { display: false } }
    }
  });
}
