// Runs before the first paint: sets the saved theme and language on <html>.
(function () {
  const root = document.documentElement;
  let theme = null;
  let lang = null;
  try {
    theme = localStorage.getItem('claude-wrapped:theme');
    lang = localStorage.getItem('claude-wrapped:lang');
  } catch {
    // Storage can be blocked; the defaults below apply.
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  root.dataset.theme = theme;
  root.lang = lang === 'pl' ? 'pl' : 'en';
})();
