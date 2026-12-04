// Keep Ilograph's own dark-mode renderer for nodes, icons and arrows.
const frame = window.frameElement;
const embedded = frame?.hasAttribute('data-landing-viewer');
const owner = embedded ? window.parent.document.documentElement : document.documentElement;
document.documentElement.toggleAttribute('data-docs-embed', !!embedded);

function syncTheme() {
  const theme = owner.dataset.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (document.body.classList.contains('darkmode') !== (theme === 'dark')) {
    document.getElementById('darkmode').click();
  }
}

function connect() {
  if (!document.body.classList.contains('loaded')) return;
  ready.disconnect();
  syncTheme();
  if (embedded) {
    const observer = new MutationObserver(syncTheme);
    observer.observe(owner, { attributes: true, attributeFilter: ['data-theme'] });
    const link = frame.closest('figure').querySelector('.viewer-open');
    const localeLinks = window.parent.document.querySelectorAll('a[data-locale]');
    const tabs = [...document.querySelectorAll('.perspectiveTab')];
    const views = ['create', 'serve', 'resume', 'suspend', 'template', 'topology', 'restore'];
    const requested = new URL(window.parent.location.href).searchParams.get('view');
    const next = tabs[views.indexOf(requested)];
    if (next && !next.classList.contains('selected')) next.click();
    const syncLink = () => {
      link.href = location.href;
      const selected = views[tabs.findIndex(tab => tab.classList.contains('selected'))];
      for (const item of localeLinks) {
        const url = new URL(item.href);
        if (selected && selected !== 'topology') url.searchParams.set('view', selected);
        else url.searchParams.delete('view');
        item.href = url.href;
      }
    };
    syncLink();
    // The viewer uses the History API for perspective and resource selections.
    const selection = new MutationObserver(() => requestAnimationFrame(syncLink));
    selection.observe(document.querySelector('#topbar #left'), { childList: true, characterData: true, subtree: true });
    window.addEventListener('hashchange', syncLink);
    for (const event of ['focus', 'pointerdown', 'contextmenu', 'click']) link.addEventListener(event, syncLink);
    window.addEventListener('pagehide', event => {
      if (event.persisted) return;
      observer.disconnect();
      selection.disconnect();
      for (const type of ['focus', 'pointerdown', 'contextmenu', 'click']) link.removeEventListener(type, syncLink);
    });
  } else {
    document.getElementById('darkmode').addEventListener('click', event => {
      if (!event.isTrusted) return;
      const theme = document.body.classList.contains('darkmode') ? 'dark' : 'light';
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem('kontinue:theme', theme); } catch { /* Optional display preference. */ }
    });
    window.addEventListener('storage', event => {
      if (event.key === 'kontinue:theme') {
        document.documentElement.dataset.theme = event.newValue === 'dark' ? 'dark' : 'light';
        syncTheme();
      }
    });
  }
}
const ready = new MutationObserver(connect);
ready.observe(document.body, { attributes: true, attributeFilter: ['class'] });
connect();
