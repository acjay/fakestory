// The reader's light or dark choice (see src/theme.ts), applied before the
// page is drawn, so it never flashes the other one. A plain script, not a
// module, so it runs first; the site's policy allows no inline scripts.
try {
  var theme = localStorage.getItem('fakestory-theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
  }
} catch (error) {
  // Storage blocked: follow the system.
}
