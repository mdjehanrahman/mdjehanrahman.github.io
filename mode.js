'use strict';
// Runs before the page is drawn, so the saved light or dark choice never flashes.
try {
  const saved = localStorage.getItem('atlas-theme');
  if (saved === 'dark') document.documentElement.classList.remove('day');
  document.documentElement.classList.toggle('no-snow',localStorage.getItem('snow') === 'off');
} catch { /* Storage can be blocked. The light theme is the default. */ }
