/**
 * Chorus desktop landing 渲染逻辑（S1-1）。
 *
 * 只做壳层展示：读取 server 注入的 `window.__CHORUS_STATE__`、preload 暴露的
 * `window.chorus.desktop`，填充工作区路径 / 端口 / Electron 版本，并给 5 个
 * 导航占位加本地选中态。不发起业务请求（S2 接 daemon 后再扩展）。
 */
(() => {
  const state = window.__CHORUS_STATE__ ?? {};
  const desktop = window.chorus?.desktop ?? null;

  const setText = (selector, value) => {
    if (value === undefined || value === null) return;
    const element = document.querySelector(selector);
    if (element) element.textContent = String(value);
  };

  setText('[data-bind="workspace-path"]', state.workspaceRoot);
  setText('[data-bind="port"]', state.port);
  setText('[data-bind="electron-version"]', desktop?.runtime?.electron ?? 'unknown');
  setText(
    '[data-bind="platform"]',
    `${desktop?.platform ?? state.platform ?? 'unknown'} · preload bridge ${desktop ? 'ok' : 'missing'}`,
  );

  const navItems = Array.from(document.querySelectorAll('[data-nav]'));
  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      navItems.forEach((other) => other.classList.toggle('is-active', other === item));
      setText('[data-testid="shell-status"]', `${item.textContent.trim()} · S2 接入占位`);
    });
  });

  window.__CHORUS_RENDERER_READY__ = true;
  document.documentElement.dataset.shellReady = 'true';
  console.log('[chorus-desktop] renderer ready', {
    appName: state.appName,
    port: state.port,
    wireframe: state.workspaceId,
    preloadBridge: Boolean(desktop),
  });
})();
