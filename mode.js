'use strict';
// Runs before the page is drawn, so the wrong theme never flashes.
// Phones open in the day theme and computers in the night theme. Snow starts on, leaves start off.
(() => {
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const phone = matchMedia('(max-width:760px),(pointer:coarse) and (max-width:1000px)').matches;
  const view = read('view'), root = document.documentElement;
  root.classList.toggle('day',view ? view === 'light' : phone);
  root.classList.toggle('no-snow',read('snowfall') === 'off');
  root.classList.toggle('no-leaves',read('leaf-fall') !== 'on');
})();
