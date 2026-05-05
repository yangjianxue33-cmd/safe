/* ===== Hash 路由 ===== */
class HashRouter {
  constructor() {
    this.routes = {};
    this.beforeHooks = [];
    this._hashChangeHandler = () => this.resolve();
    window.addEventListener('hashchange', this._hashChangeHandler);
  }

  register(hash, handler) {
    this.routes[hash] = handler;
  }

  beforeEach(fn) {
    this.beforeHooks.push(fn);
  }

  async resolve() {
    const hash = location.hash.slice(1) || '/';
    const handler = this.routes[hash] || this.routes['/'];

    // 执行前置钩子
    for (const hook of this.beforeHooks) {
      const result = await hook(hash);
      if (result === false) return;
    }

    // 更新侧边栏激活状态
    document.querySelectorAll('.sidebar .nav-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${hash}`);
    });

    // 执行路由处理
    if (handler) {
      handler(hash);
    }
  }

  navigate(hash) {
    location.hash = hash;
  }

  destroy() {
    window.removeEventListener('hashchange', this._hashChangeHandler);
  }
}

const router = new HashRouter();
