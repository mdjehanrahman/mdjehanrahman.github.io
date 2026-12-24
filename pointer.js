'use strict';
// The pointer carries a soft light, and corner brackets frame whatever can be opened, as in a drawing program.
(() => {
  const fine = matchMedia('(pointer:fine) and (hover:hover)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const frame = document.querySelector('.halo'), lamp = document.querySelector('.lantern');
  if (!frame || !lamp || !fine.matches) return;
  const TARGET = 'a,button,summary,[role=button]';
  let x = -500, y = -500, lx = x, ly = y, target = null, box = null, running = false;
  function measure() {
    if (!target || !target.isConnected) return null;
    const pic = target.matches('.project') ? target.querySelector('.cover') : target.matches('.post-card') ? target.querySelector('.post-thumb') || target : target;
    const r = pic.getBoundingClientRect();
    if (!r.width) return null;
    const pad = Math.min(8,Math.max(5,r.height * .12));
    return [r.left - pad,r.top - pad,r.width + pad * 2,r.height + pad * 2];
  }
  function step() {
    const pull = calm.matches ? 1 : .22;
    lx += (x - lx) * (calm.matches ? 1 : .14); ly += (y - ly) * (calm.matches ? 1 : .14);
    lamp.style.transform = 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0)';
    const goal = measure();
    if (goal) {
      // The frame starts at the pointer and opens around the target.
      if (!box) box = [x - 6,y - 6,12,12];
      let far = 0;
      box = box.map((v,i) => { far = Math.max(far,Math.abs(goal[i] - v)); return v + (goal[i] - v) * pull; });
      if (far < .4) box = goal;
      frame.style.transform = 'translate3d(' + box[0].toFixed(1) + 'px,' + box[1].toFixed(1) + 'px,0)';
      frame.style.width = box[2].toFixed(1) + 'px';
      frame.style.height = box[3].toFixed(1) + 'px';
    }
    const moving = Math.abs(x - lx) + Math.abs(y - ly) > .5 || (goal && box !== goal && box.some((v,i) => Math.abs(goal[i] - v) > .4));
    running = Boolean(moving || goal);
    if (running) requestAnimationFrame(step);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(step); } };
  addEventListener('pointermove',e => {
    if (e.pointerType !== 'mouse') return;
    if (x < -400) { lx = e.clientX; ly = e.clientY; }
    x = e.clientX; y = e.clientY;
    const next = e.target.closest ? e.target.closest(TARGET) : null;
    if (next !== target) {
      target = next && !next.disabled ? next : null;
      if (!target) box = null;
      frame.classList.toggle('shown',Boolean(target));
    }
    lamp.classList.add('shown');
    wake();
  },{passive:true});
  addEventListener('pointerdown',() => frame.classList.add('press'),{passive:true});
  addEventListener('pointerup',() => frame.classList.remove('press'),{passive:true});
  const leave = () => { target = box = null; frame.classList.remove('shown'); lamp.classList.remove('shown'); };
  document.documentElement.addEventListener('pointerleave',leave);
  addEventListener('blur',leave);
  addEventListener('click',() => setTimeout(() => { if (target && !target.isConnected || document.querySelector('dialog[open]')) leave(); },30));
})();
