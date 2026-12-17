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

(() => {
  const game = document.getElementById('signal-game');
  if (!game.showModal) return;

  const trigger = document.querySelector('.signal');
  const board = game.querySelector('.game-board');
  const status = game.querySelector('[role="status"]');
  const action = game.querySelector('.primary');

  const stage = game.querySelector('#game-stage');
  // Apply reversible patches to a passing suite so each stage is solvable.
  const levels = [
    { name: 'Training data', patches: [4],
      checks: ['Sources', 'Licence', 'Secrets', 'Parsing', 'Dedup', 'Quality', 'Tokens', 'Splits', 'Leakage'] },
    { name: 'Fine-tuning', patches: [0, 8],
      checks: ['Batch', 'Context', 'Masking', 'Loss', 'Gradient', 'Memory', 'Weights', 'Resume', 'Export'] },
    { name: 'Agent evals', patches: [1, 3, 8],
      checks: ['Search', 'Plan', 'Tools', 'Edits', 'Build', 'Tests', 'Debug', 'Retry', 'Review'] },
    { name: 'Load test', patches: [0, 2, 6, 8],
      checks: ['Queue', 'Cache', 'Batch', 'GPU', 'Tokens', 'Quota', 'Timeout', 'P99', 'Cost'] },
    { name: 'Canary rollout', patches: [0, 1, 4, 5, 6],
      checks: ['Traffic', 'Errors', 'Latency', 'Quality', 'Safety', 'Budget', 'Alerts', 'Fallback', 'Rollback'] }
  ];
  let level = 0;
  let moves;
  let results;
  let solved;

  function flip(index) {
    results.forEach((passed, i) => {
      const dx = Math.abs(i % 3 - index % 3);
      const dy = Math.abs(Math.floor(i / 3) - Math.floor(index / 3));
      if (dx + dy <= 1) results[i] = !passed;
    });
  }

  function render() {
    const passed = results.filter(Boolean).length;
    solved = passed === tiles.length;
    const shipped = solved && level === levels.length - 1;
    stage.textContent = shipped ? 'Agent shipped!' : `${level + 1}/${levels.length} · ${levels[level].name}`;
    tiles.forEach((tile, i) => {
      tile.dataset.result = results[i] ? 'pass' : 'fail';
      tile.setAttribute('aria-label', `${tile.textContent}, ${tile.dataset.result}`);
      tile.disabled = solved;
    });
    const progress = shipped ? 'Live in production' : `${passed}/${tiles.length} passing`;
    status.textContent = `${progress} · ${moves} ${moves === 1 ? 'patch' : 'patches'}`;
    action.textContent = solved ? (shipped ? 'Play again' : 'Next stage') : 'Reset';
    if (solved) action.focus();
  }

  const tiles = levels[0].checks.map((_, i) => {
    const tile = document.createElement('button');
    tile.addEventListener('click', () => {
      flip(i);
      moves++;
      render();
    });
    board.append(tile);
    return tile;
  });

  function startLevel() {
    results = tiles.map(() => true);
    tiles.forEach((tile, i) => { tile.textContent = levels[level].checks[i]; });
    levels[level].patches.forEach(flip);
    moves = 0;
    render();
    tiles[4].focus();
  }

  action.addEventListener('click', () => {
    if (solved) level = (level + 1) % levels.length;
    startLevel();
  });
  trigger.addEventListener('click', () => {
    game.showModal();
    if (!results) startLevel();
    else (solved ? action : tiles[4]).focus();
  });
  trigger.disabled = false;
})();
