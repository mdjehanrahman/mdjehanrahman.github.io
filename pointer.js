'use strict';
// Corner brackets frame whatever can be opened, as in a drawing program. At night the pointer carries
// a soft light. By day it is the sun: it uncovers the street plan under the color, and pictures cast
// their shadows away from it.
(() => {
  const fine = matchMedia('(pointer:fine) and (hover:hover)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const frame = document.querySelector('.halo'), lamp = document.querySelector('.lantern');
  if (!frame || !lamp || !fine.matches) return;
  const TARGET = 'a,button,summary,[role=button]';
  let x = -500, y = -500, lx = x, ly = y, target = null, box = null, running = false;
  const root = document.documentElement;
  const plan = document.createElement('i');
  plan.className = 'plan';
  plan.setAttribute('aria-hidden','true');
  const solids = [...document.querySelectorAll('.project .cover,.portrait img,.lab-stage canvas:not(.drift),.peek-pic img')];
  const near = new Set();
  const watch = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) near.add(e.target); else { near.delete(e.target); e.target.classList.remove('sunned'); }
  }));
  solids.forEach(el => watch.observe(el));
  let day = root.classList.contains('day'), ground = null;
  new MutationObserver(() => {
    day = root.classList.contains('day');
    if (!day) solids.forEach(el => el.classList.remove('sunned'));
    wake();
  }).observe(root,{attributes:true,attributeFilter:['class']});
  function sunlight() {
    if (ground) {
      const r = ground.getBoundingClientRect(), px = lx - r.left, py = ly - r.top;
      plan.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0)';
      // The drawing stays still on the page while the opening moves over it.
      plan.style.backgroundPosition = (280 - px).toFixed(1) + 'px ' + (280 - py).toFixed(1) + 'px';
    }
    const boxes = [...near].map(el => [el,el.getBoundingClientRect()]);
    for (const [el,b] of boxes) {
      const small = b.width < 200, dx = b.left + b.width / 2 - lx, dy = b.top + b.height / 2 - ly;
      const far = Math.hypot(dx,dy) || 1, long = Math.min(small ? 20 : 46,8 + far * (small ? .035 : .06));
      el.style.setProperty('--sx',(dx / far * long).toFixed(1) + 'px');
      el.style.setProperty('--sy',(dy / far * long).toFixed(1) + 'px');
      el.style.setProperty('--blur',(small ? 12 : 16 + long * .35).toFixed(1) + 'px');
      el.classList.add('sunned');
    }
  }
  function settle(el) {
    const next = el && el.closest ? el.closest('.field,.hero,.blog-hero') : null;
    if (next !== ground) {
      if (ground) ground.classList.remove('planned');
      ground = next;
      if (ground) { ground.append(plan); ground.classList.add('planned'); }
    }
    plan.classList.toggle('shown',Boolean(ground));
    plan.classList.toggle('quiet',Boolean(el && el.closest && el.closest('p,h1,h2,h3,li,a,button,dl,time,details,.role,.paper')));
  }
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
    if (day) sunlight();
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
    if (day) settle(e.target);
    wake();
  },{passive:true});
  addEventListener('scroll',() => {
    if (!day || x < 0) return;
    settle(document.elementFromPoint(x,y));
    wake();
  },{passive:true});
  addEventListener('pointerdown',() => frame.classList.add('press'),{passive:true});
  addEventListener('pointerup',() => frame.classList.remove('press'),{passive:true});
  const leave = () => { target = box = null; frame.classList.remove('shown'); lamp.classList.remove('shown'); plan.classList.remove('shown'); };
  document.documentElement.addEventListener('pointerleave',leave);
  addEventListener('blur',leave);
  addEventListener('click',() => setTimeout(() => { if (target && !target.isConnected || document.querySelector('dialog[open]')) leave(); },30));
})();
