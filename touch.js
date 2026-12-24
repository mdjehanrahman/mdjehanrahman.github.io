'use strict';
// Touch feedback for phones and tablets. A quick tap lights a few tiny windows around the fingertip
// (small houses by day) for under half a second. Scrolling and dragging draw nothing.
(() => {
  if (!matchMedia('(pointer:coarse)').matches && !('ontouchstart' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement, canvas = document.createElement('canvas'), ink = canvas.getContext('2d');
  if (!ink) return;
  const SIZE = 84, MID = SIZE / 2, LIFE = 420, scale = Math.min(3,devicePixelRatio || 1);
  canvas.className = 'tap';
  canvas.setAttribute('aria-hidden','true');
  canvas.width = canvas.height = Math.round(SIZE * scale);
  ink.scale(scale,scale);
  document.body.append(canvas);
  let born = 0, face = 0, frame = 0, press = null;
  function draw(now) {
    const t = Math.max(0,Math.min(1,(now - born) / LIFE)), day = root.classList.contains('day');
    ink.clearRect(0,0,SIZE,SIZE);
    if (t >= 1) { canvas.classList.remove('on'); frame = 0; return; }
    const out = calm.matches ? 1 : 1 - Math.pow(1 - t,3), fade = t < .45 ? 1 : 1 - (t - .45) / .55;
    if (!day) {
      const glow = ink.createRadialGradient(MID,MID,0,MID,MID,34);
      glow.addColorStop(0,'rgba(255,196,96,.34)'); glow.addColorStop(1,'rgba(255,170,64,0)');
      ink.globalAlpha = fade; ink.fillStyle = glow; ink.fillRect(0,0,SIZE,SIZE);
    }
    ink.globalAlpha = fade * .7; ink.lineWidth = 1.3; ink.strokeStyle = day ? '#6d3513' : '#ffd98a';
    ink.beginPath(); ink.arc(MID,MID,8 + out * 12,0,7); ink.stroke();
    for (let k = 0; k < 6; k++) {
      const a = face + k * Math.PI / 3, far = 12 + out * 18, s = (k % 2 ? 4.2 : 5.4) * (calm.matches ? 1 : Math.min(1,t * 5));
      ink.save(); ink.translate(MID + Math.cos(a) * far,MID + Math.sin(a) * far); ink.rotate(a);
      ink.globalAlpha = fade; ink.fillStyle = day ? (k % 3 ? '#fffdf8' : '#e8691b') : (k % 3 ? '#ffdf9a' : '#ff9d4a');
      ink.fillRect(-s / 2,-s / 2,s,s);
      if (day) { ink.lineWidth = .9; ink.strokeRect(-s / 2,-s / 2,s,s); }
      ink.restore();
    }
    ink.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  }
  addEventListener('touchstart',e => {
    const t = e.touches[0];
    press = e.touches.length === 1 ? {id:t.identifier,x:t.clientX,y:t.clientY,at:performance.now()} : null;
  },{passive:true});
  // As soon as the finger travels it is a scroll, so the tap is dropped.
  addEventListener('touchmove',e => {
    const t = e.changedTouches[0];
    if (press && Math.hypot(t.clientX - press.x,t.clientY - press.y) > 8) press = null;
  },{passive:true});
  addEventListener('scroll',() => { press = null; },{passive:true});
  addEventListener('touchcancel',() => { press = null; },{passive:true});
  addEventListener('touchend',() => {
    const p = press; press = null;
    if (!p || performance.now() - p.at > 400) return;
    born = performance.now(); face = Math.random() * 1.05;
    canvas.style.transform = 'translate3d(' + (p.x - MID).toFixed(1) + 'px,' + (p.y - MID).toFixed(1) + 'px,0)';
    canvas.classList.add('on');
    if (!frame) frame = requestAnimationFrame(draw);
  },{passive:true});
})();
