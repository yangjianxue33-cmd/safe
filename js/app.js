/* ===== 应用入口 ===== */
(function () {
  const contentArea = document.getElementById('mainContent');

  // innerHTML 不会执行 <script> 标签，需要手动提取并执行
  function setContent(html) {
    contentArea.innerHTML = html;
    const scripts = contentArea.querySelectorAll('script');
    scripts.forEach(oldScript => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach(attr => {
        newScript.setAttribute(attr.name, attr.value);
      });
      newScript.textContent = oldScript.textContent;
      oldScript.replaceWith(newScript);
    });
  }

  // 从内嵌模板加载页面（兼容 file:// 协议）
  function loadPage(pageFile) {
    // 兼容 'pages/xxx.html' 和 'xxx.html' 两种格式
    const key = pageFile.startsWith('pages/') ? pageFile.slice(6) : pageFile;
    const html = PAGE_TEMPLATES[key];
    if (html) {
      setContent(html);
    } else {
      contentArea.innerHTML = `
        <div class="empty-state">
          <i class="bi bi-exclamation-circle"></i>
          <p>页面模板未找到: ${pageFile}</p>
        </div>`;
    }
  }

  // ===== 注册路由 =====
  router.register('/', async () => {
    await loadPage('pages/dashboard-home.html');
    if (typeof initDashboardHome === 'function') initDashboardHome();
  });

  router.register('/hazard-points', async () => {
    await loadPage('pages/hazard-points.html');
    if (typeof initHazardPoints === 'function') initHazardPoints();
  });

  router.register('/hazard-sources', async () => {
    await loadPage('pages/hazard-sources.html');
    if (typeof initHazardSources === 'function') initHazardSources();
  });

  router.register('/risk-assess', async () => {
    await loadPage('pages/risk-assess.html');
    if (typeof initRiskAssess === 'function') initRiskAssess();
  });

  router.register('/risk-control', async () => {
    await loadPage('pages/risk-control.html');
    if (typeof initRiskControl === 'function') initRiskControl();
  });

  router.register('/inspection-plan', async () => {
    await loadPage('pages/inspection-plan.html');
    if (typeof initInspectionPlan === 'function') initInspectionPlan();
  });

  router.register('/inspection-record', async () => {
    await loadPage('pages/inspection-record.html');
    if (typeof initInspectionRecord === 'function') initInspectionRecord();
  });

  router.register('/alerts', async () => {
    await loadPage('pages/alerts.html');
    if (typeof initAlerts === 'function') initAlerts();
  });

  router.register('/dashboard', async () => {
    await loadPage('pages/dashboard.html');
    if (typeof initDashboard === 'function') initDashboard();
  });

  router.register('/settings', async () => {
    await loadPage('pages/settings.html');
    if (typeof initSettings === 'function') initSettings();
  });

  // ===== 预警检测 =====
  async function checkAlerts() {
    const count = await db.alerts.where({ isRead: 0 }).count();
    const badge = document.getElementById('alertCount');
    if (count > 0) {
      badge.style.display = 'inline-block';
      badge.textContent = count;
    } else {
      badge.style.display = 'none';
    }
  }

  // 前置钩子：每次路由切换时刷新预警计数
  router.beforeEach(async () => {
    await checkAlerts();
  });

  // ===== 启动应用 =====
  async function start() {
    await checkAlerts();
    router.resolve();
  }

  start();
})();
