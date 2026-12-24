'use strict';
// Runs before the page is drawn, so a saved light theme never flashes. The night theme is the default.
try {
  document.documentElement.classList.toggle('day',localStorage.getItem('look') === 'light');
  document.documentElement.classList.toggle('no-snow',localStorage.getItem('snow') === 'off');
  document.documentElement.classList.toggle('no-leaves',localStorage.getItem('leaves') === 'off');
} catch { /* Storage can be blocked. The night theme stays. */ }
