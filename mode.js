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

  // Android can enlarge all text for the whole phone, which breaks the small-screen layout.
  // Keep only a quarter of that enlargement. Pinch to zoom still works as usual.
  if (!phone || !/Android/i.test(navigator.userAgent)) return;
  const ruler = document.createElement('div');
  ruler.textContent = 'M';
  ruler.style.cssText = 'position:absolute;visibility:hidden;font:100px/1 serif;-webkit-text-size-adjust:var(--text,100%);text-size-adjust:var(--text,100%)';
  root.append(ruler);
  const measure = () => ruler.getBoundingClientRect().height / 100;
  let now = measure();
  if (now > 1.04) {
    const goal = 1 + (now - 1) / 4;
    let set = 1;
    // Browsers combine the two sizes in different ways, so check the result and correct it.
    for (let i = 0; i < 3 && Math.abs(now - goal) > .02; i++) {
      set *= goal / now;
      root.style.setProperty('--text',(set * 100).toFixed(1) + '%');
      now = measure();
    }
  }
  ruler.remove();
})();
