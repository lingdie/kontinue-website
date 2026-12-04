try {
  if (localStorage.getItem('kontinue:theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* Optional display preference. */ }
