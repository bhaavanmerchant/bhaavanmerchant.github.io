(() => {
  'use strict';

  const root = document.documentElement;
  const themeButton = document.getElementById('theme-toggle');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const themeKey = 'bm-portfolio-theme';
  let selectedTheme;
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light') selectedTheme = saved;
  } catch { /* A sandboxed preview may not expose storage. */ }

  function syncTheme() {
    const dark = (selectedTheme ?? (systemTheme.matches ? 'dark' : 'light')) === 'dark';
    root.dataset.mode = dark ? 'dark' : 'light';
    const action = dark ? 'Switch to light mode' : 'Switch to dark mode';
    themeButton.setAttribute('aria-label', action);
    themeButton.title = action;
  }
  syncTheme();
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    selectedTheme = root.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(themeKey, selectedTheme); } catch { /* Session-only mode. */ }
    syncTheme();
  });
  systemTheme.addEventListener?.('change', syncTheme);

  const topics = {
    models: ['Illustration of coding-model training', 'Teaching models to write better code through post-training and evaluation.'],
    experiments: ['Illustration of a controlled experiment', 'Separating real effects from noise in online experiments.'],
    systems: ['Illustration of a data pipeline', 'Building the pipelines behind analytics, feature generation and model serving.']
  };
  const topicControls = document.querySelector('.topic-controls');
  const topicButtons = [...topicControls.querySelectorAll('button')];
  const plots = [...document.querySelectorAll('[data-plot]')];
  const plotTitle = document.getElementById('plot-title');
  const caption = document.getElementById('topic-caption');
  topicButtons.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const topic = button.dataset.topic;
    for (const tab of topicButtons) tab.setAttribute('aria-pressed', String(tab === button));
    // SVG group elements do not expose HTMLElement.hidden.
    for (const plot of plots) plot.toggleAttribute('hidden', plot.dataset.plot !== topic);
    [plotTitle.textContent, caption.textContent] = topics[topic];
  }));
  topicControls.hidden = false;

  const roles = [...document.querySelectorAll('.role')];
  const toggleRoles = document.getElementById('toggle-roles');
  function syncRoleButton() {
    toggleRoles.textContent = roles.every(role => role.open) ? 'Collapse all' : 'Expand all';
  }
  toggleRoles.addEventListener('click', () => {
    const open = !roles.every(role => role.open);
    roles.forEach(role => { role.open = open; });
    syncRoleButton();
  });
  syncRoleButton();
  toggleRoles.hidden = false;

  function revealHash(hash, moveFocus = false) {
    const id = hash.replace(/^#/, '');
    const target = document.getElementById(id);
    const parent = target?.closest('details');
    if (!parent || parent === target) return;
    parent.open = true;
    if (moveFocus) target.focus({ preventScroll: true });
    return target;
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (link) revealHash(link.hash, true);
  });
  function syncFragment() {
    const target = revealHash(location.hash);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
  addEventListener('hashchange', syncFragment);
  syncFragment();

  const printButton = document.getElementById('print-resume');
  let beforePrint;
  addEventListener('beforeprint', () => {
    beforePrint ??= roles.map(role => role.open);
    roles.forEach(role => { role.open = true; });
  });
  addEventListener('afterprint', () => {
    if (!beforePrint) return;
    roles.forEach((role, i) => { role.open = beforePrint[i]; });
    beforePrint = undefined;
    syncRoleButton();
  });
  printButton.addEventListener('click', () => window.print());
  printButton.hidden = false;

  const nav = [...document.querySelectorAll('.header nav a')];
  const sections = nav.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('.header');
  let navFrame;
  function updateNav() {
    navFrame = undefined;
    let current = -1;
    const threshold = header.offsetHeight + Math.min(115, innerHeight * .19);
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= threshold) current = i;
    });
    if (scrollY > 0 && Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2) current = sections.length - 1;
    nav.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleNav() {
    navFrame ??= requestAnimationFrame(updateNav);
  }
  for (const role of roles) role.addEventListener('toggle', () => { syncRoleButton(); scheduleNav(); });
  addEventListener('scroll', scheduleNav, { passive: true });
  addEventListener('resize', scheduleNav);
  updateNav();
})();
