'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const zh = document.body.dataset.lang === 'zh';
const searchDialog = $('.search-dialog');
const searchInput = $('.search-field input');
const side = $('.sidebar');
const popovers = $$('[data-popover]');
const storage = {
  get(key) { try { return localStorage.getItem('kontinue:' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('kontinue:' + key, value); } catch { /* Optional preference. */ } },
};

function syncSwitchLinks() {
  const reading = $('.outline a[aria-current="location"]');
  // Shareable links keep their explicit section even when the last heading
  // is too close to the page footer to align with the top of the viewport.
  const hash = location.hash || (window.scrollY > 140 ? reading?.hash : '') || '';
  for (const link of $$('[data-locale], [data-select-version]')) {
    const anchors = link.dataset.anchors?.split(' ');
    link.hash = !anchors || anchors.includes(hash.slice(1)) ? hash : '';
  }
}
syncSwitchLinks();
window.addEventListener('hashchange', syncSwitchLinks);
for (const link of $$('[data-locale], [data-select-version]')) {
  link.addEventListener('click', () => {
    storage.set('language', link.dataset.locale || document.body.dataset.lang);
    storage.set('version', link.dataset.selectVersion || document.body.dataset.version);
  });
}
for (const popover of popovers) {
  popover.addEventListener('toggle', () => {
    if (!popover.open) return;
    syncSwitchLinks();
    for (const other of popovers) if (other !== popover) other.open = false;
  });
  popover.addEventListener('focusout', event => {
    if (event.relatedTarget && !popover.contains(event.relatedTarget)) popover.open = false;
  });
}
document.addEventListener('click', event => {
  for (const popover of popovers) {
    if (!popover.contains(event.target)) popover.open = false;
  }
});

const mobile = matchMedia('(max-width: 800px)');
const menuOpen = () => document.body.classList.contains('menu-open');
function menu(open, restoreFocus = true) {
  document.body.classList.toggle('menu-open', open);
  $('.scrim').hidden = !open;
  $('.surface').inert = open;
  $('[data-menu]').setAttribute('aria-expanded', String(open));
  if (open) {
    side.setAttribute('role', 'dialog');
    side.setAttribute('aria-modal', 'true');
    side.setAttribute('aria-label', zh ? '文档导航' : 'Documentation');
    $('[data-close-menu]', side).focus();
  } else {
    side.removeAttribute('role');
    side.removeAttribute('aria-modal');
    if (restoreFocus) $('[data-menu]').focus();
  }
}
$('[data-menu]').addEventListener('click', () => menu(true));
for (const el of $$('[data-close-menu]')) el.addEventListener('click', () => menu(false));
mobile.addEventListener('change', () => { if (menuOpen()) menu(false, false); });
side.addEventListener('keydown', event => {
  if (event.key !== 'Tab' || !menuOpen()) return;
  const visible = $$('button,a,summary', side).filter(el => el.checkVisibility());
  const first = visible[0], last = visible.at(-1);
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
for (const group of $$('.nav-group')) {
  const active = $('[aria-current="page"]', group);
  if (!active && storage.get('group:' + group.dataset.group) === 'closed') group.open = false;
  group.addEventListener('toggle', () => storage.set('group:' + group.dataset.group, group.open ? 'open' : 'closed'));
}
const themeButton = $('[data-theme]', side);
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
}
setTheme(document.documentElement.dataset.theme === 'dark');
window.addEventListener('storage', event => {
  if (event.key === 'kontinue:theme') setTheme(event.newValue === 'dark');
});
themeButton.addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme !== 'dark');
  storage.set('theme', document.documentElement.dataset.theme);
});

const tabs = $$('[role="tab"]');
function chooseTab(name, focus = false) {
  for (const tab of tabs) {
    const selected = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.hidden = !selected;
    if (selected) {
      $('[data-filename]').textContent = panel.dataset.file;
      const setup = $('[data-sdk-setup]');
      if (setup) setup.hash = name;
      if (focus) tab.focus();
    }
  }
  storage.set('example', name);
}
if (tabs.some(tab => tab.dataset.tab === storage.get('example'))) chooseTab(storage.get('example'));
for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => chooseTab(tab.dataset.tab));
  tab.addEventListener('keydown', event => {
    const targets = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (event.key in targets) { event.preventDefault(); chooseTab(tabs[targets[event.key]].dataset.tab, true); }
  });
}

let toastTimer;
function announce(message) {
  $('.toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('.toast').textContent = ''; }, 2000);
}
for (const button of $$('[data-copy]')) {
  button.addEventListener('click', async () => {
    const block = button.closest('.code-block, .example-code');
    const code = $('div[role="tabpanel"]:not([hidden]) code', block) || $('code', block);
    try {
      await navigator.clipboard.writeText(code.textContent);
      announce(zh ? '代码已复制' : 'Code copied');
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      announce(zh ? '已选中代码，请按复制快捷键' : 'Code selected. Use your copy shortcut.');
    }
  });
}

let entries, loading, active = 0;
const editionRoot = '/' + document.body.dataset.lang + '/' + document.body.dataset.version + '/';
const matches = $('#matches'), label = $('[data-result-label]');
function rank(entry, terms) {
  const fields = [entry.title, entry.section, entry.text].map(value => value.toLowerCase());
  if (!terms.every(term => fields.some(field => field.includes(term)))) return 0;
  return terms.reduce((sum, term) => sum + (fields[0] === term ? 24 : 0) +
    (fields[0].includes(term) ? 10 : 0) + (fields[1].includes(term) ? 7 : 0) + (fields[2].includes(term) ? 1 : 0), entry.section ? 0 : 2);
}
function selectResult(index, scroll = false) {
  const options = [...matches.children];
  if (!options.length) { searchInput.removeAttribute('aria-activedescendant'); return; }
  active = (index + options.length) % options.length;
  options.forEach((opt, i) => opt.setAttribute('aria-selected', String(i === active)));
  searchInput.setAttribute('aria-activedescendant', options[active].id);
  if (scroll) options[active].scrollIntoView({ block: 'nearest' });
}
function drawResults() {
  if (!entries) return;
  const query = searchInput.value.trim().toLowerCase();
  const terms = query.split(/\s+/);
  const found = query ? entries.map(entry => ({ entry, score: rank(entry, terms) })).filter(item => item.score)
    .sort((a, b) => b.score - a.score).slice(0, 16).map(item => item.entry) :
    entries.filter(entry => !entry.section && entry.url !== editionRoot).slice(0, 5);
  label.textContent = query ? (found.length ? (zh ? '搜索结果' : 'Search results') : (zh ? '没有找到匹配内容，试试“模板”或 sandboxId。' : 'No matches. Try “template” or sandboxId.')) : (zh ? '常用页面' : 'Popular pages');
  matches.replaceChildren();
  found.forEach((entry, i) => {
    const option = document.createElement('a');
    option.href = entry.url;
    option.setAttribute('role', 'option');
    option.tabIndex = -1;
    option.id = 'result-' + i;
    option.textContent = entry.title + (entry.section ? ' / ' + entry.section : '');
    const preview = document.createElement('small');
    const hit = query ? entry.text.toLowerCase().indexOf(terms[0]) : -1;
    preview.textContent = (hit > 30 ? '…' : '') + entry.text.slice(Math.max(0, hit - 24), Math.max(0, hit - 24) + 140);
    option.append(preview);
    option.addEventListener('pointermove', () => selectResult(i));
    option.addEventListener('click', () => searchDialog.close());
    matches.append(option);
  });
  matches.scrollTop = 0;
  selectResult(0);
}
let searchTrigger;
async function openSearch(trigger) {
  if (searchDialog.open) return;
  searchTrigger = menuOpen() ? $('[data-menu]') : trigger;
  if (menuOpen()) menu(false, false);
  for (const popover of popovers) popover.open = false;
  searchDialog.showModal();
  searchInput.value = '';
  searchInput.focus();
  if (!entries) {
    label.textContent = zh ? '正在读取索引…' : 'Loading index…';
    try {
      loading ??= fetch(editionRoot + 'search.json').then(response => {
        if (!response.ok) throw Error('Search unavailable');
        return response.json();
      });
      entries = await loading;
    } catch {
      loading = null;
      label.textContent = zh ? '暂时无法读取索引。关闭后重新打开即可重试。' : 'Search could not load. Close and reopen to retry.';
      return;
    }
  }
  drawResults();
}
for (const button of $$('[data-search]')) button.addEventListener('click', () => openSearch(button));
$('[data-dismiss]').addEventListener('click', () => searchDialog.close());
searchDialog.addEventListener('close', () => { if (searchTrigger?.isConnected) searchTrigger.focus({ preventScroll: true }); });
searchDialog.addEventListener('click', event => {
  if (event.target !== searchDialog) return;
  const rect = searchDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX >= rect.right || event.clientY < rect.top || event.clientY >= rect.bottom) searchDialog.close();
});
searchInput.addEventListener('input', drawResults);
searchInput.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    selectResult(active + (event.key === 'ArrowDown' ? 1 : -1), true);
  } else if (event.key === 'Enter' && matches.children[active]) {
    event.preventDefault();
    matches.children[active].click();
  }
});
if (!/Mac|iPhone|iPad/i.test(navigator.platform)) $('[data-shortcut]').textContent = 'Ctrl K';
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (searchDialog.open) searchDialog.close();
    else openSearch(document.activeElement);
  } else if (event.key === 'Escape' && !event.isComposing) {
    if (searchDialog.open) {
      event.preventDefault();
      searchDialog.close();
      return;
    }
    if (menuOpen()) menu(false);
    for (const popover of popovers) {
      if (popover.open) { popover.open = false; $('summary', popover).focus(); }
    }
  }
});

const sections = $$('article section[id]');
const outline = $('.mobile-outline');
for (const link of $$('.mobile-outline a')) link.addEventListener('click', () => { outline.open = false; });
if (sections.length) {
  let queued = false;
  function markSection() {
    queued = false;
    const offset = $('.topbar').offsetHeight + 42;
    const section = sections.filter(el => el.getBoundingClientRect().top <= offset).at(-1) || sections[0];
    for (const link of $$('.outline nav a')) {
      if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(markSection); } }, { passive: true });
  markSection();
}

const mapSelect = $('[data-map-select]');
if (mapSelect) {
  const panels = $$('[data-map-panel]');
  function openView(panel) {
    for (const other of panels) other.hidden = other !== panel;
    for (const button of $$('[data-map-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mapView === panel.dataset.mapPanel));
    }
  }
  function selectNode(id) {
    mapSelect.value = id;
    const matches = panels.filter(panel => panel.querySelector('.node[data-id="' + id + '"]'));
    openView(matches.find(panel => !panel.hidden) || matches[0]);
    for (const node of $$('.system-map .node')) node.classList.toggle('selected', node.dataset.id === id);
    for (const detail of $$('[data-node-detail]')) detail.hidden = detail.dataset.nodeDetail !== id;
  }
  for (const button of $$('[data-map-view]')) button.addEventListener('click', () => {
    const panel = panels.find(panel => panel.dataset.mapPanel === button.dataset.mapView);
    openView(panel);
    selectNode(panel.querySelector('.selected')?.dataset.id || panel.dataset.primaryNode);
  });
  mapSelect.addEventListener('change', () => selectNode(mapSelect.value));
  for (const node of $$('.system-map .node')) node.addEventListener('click', () => selectNode(node.dataset.id));
  selectNode(mapSelect.value);
}
const stepSelect = $('[data-step]');
if (stepSelect) {
  const phases = $$('[data-phase]');
  const rows = $$('.request-sequence .message');
  function setStep(index) {
    stepSelect.selectedIndex = index;
    const activePhase = phases.filter(phase => Number(phase.dataset.phase) <= index).at(-1);
    for (const phase of phases) phase.hidden = phase !== activePhase;
    for (const note of $$('[data-note]')) note.hidden = Number(note.dataset.note) !== index;
    rows.forEach((row, i) => row.classList.toggle('selected', i === index));
    $('[data-prev]').disabled = index === 0;
    $('[data-next]').textContent = index === rows.length - 1 ? (zh ? '重播' : 'Replay') : (zh ? '下一步' : 'Next');
  }
  stepSelect.addEventListener('change', () => setStep(stepSelect.selectedIndex));
  $('[data-prev]').addEventListener('click', () => setStep(Math.max(0, stepSelect.selectedIndex - 1)));
  $('[data-next]').addEventListener('click', () => setStep((stepSelect.selectedIndex + 1) % rows.length));
  rows.forEach((row, i) => row.addEventListener('click', () => setStep(i)));
  setStep(0);
}
