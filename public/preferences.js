// The reader's choices that change how a page looks, applied before it's drawn, so it never
// flashes the other way. A plain script, not a module, so it runs first; the site's policy
// allows no inline scripts.
try {
  // Light or dark (see src/theme.ts).
  var theme = localStorage.getItem('fakestory-theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
  }

  // The background behind the pages, drawn into them, hidden if it's turned off (see src/background.ts).
  if (localStorage.getItem('fakestory-background') === 'off') {
    document.documentElement.dataset.background = 'off';
  }

  // Pitch distances in cents rather than octaves (see src/pitchUnits.ts): the pages have both.
  if (localStorage.getItem('fakestory-pitch-units') === 'cents') {
    document.documentElement.dataset.pitchUnits = 'cents';
  }
} catch (error) {
  // Storage blocked: the defaults.
}
