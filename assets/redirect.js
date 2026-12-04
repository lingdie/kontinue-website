const root = document.documentElement;
let target = root.dataset.target;
if (root.hasAttribute('data-entry')) {
  try {
    const lang = localStorage.getItem('kontinue:language') === 'en' ? 'en' : 'zh';
    const preferred = localStorage.getItem('kontinue:version');
    const version = root.dataset.versions.split(' ').includes(preferred) ? preferred : 'dev';
    target = '/' + lang + '/' + version + '/';
  } catch { /* Use the default edition. */ }
}
location.replace(target + location.search + location.hash);
