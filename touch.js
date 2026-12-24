'use strict';
// Touch feedback for phones and tablets. A small town grows from the finger: lit streets and windows
// at night, inked streets with white houses by day. Dragging lays a road behind the finger.
(() => {
  if (!matchMedia('(pointer:coarse)').matches && !('ontouchstart' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement, canvas = document.createElement('canvas'), ink = canvas.getContext('2d');
  if (!ink) return;
  canvas.className = 'touch-town';
  canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);
  const LIFE = 1150, FADE = 600, rand = (a,b) => a + Math.random() * (b - a);
  let W = 0, H = 0, streets = [], homes = [], hearts = [], embers = [], running = false;
  const fingers = new Map();
  // A soft glow drawn once and stamped, because blurred shadows are slow on phones.
  const glow = document.createElement('canvas'); glow.width = glow.height = 128;
  { const g = glow.getContext('2d'), s = g.createRadialGradient(64,64,0,64,64,64);
    s.addColorStop(0,'rgba(255,214,130,.95)'); s.addColorStop(.22,'rgba(255,170,64,.42)'); s.addColorStop(1,'rgba(255,140,40,0)');
    g.fillStyle = s; g.fillRect(0,0,128,128); }
  function size() {
    const scale = Math.min(2,devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    ink.setTransform(scale,0,0,scale,0,0);
  }
  function home(x,y,turn,born) {
    if (homes.length > 260) return;
    const tree = Math.random() < .2;
    homes.push({x,y,turn,born,tree,w:rand(7,11),h:rand(6,9),warm:Math.random(),roof:Math.random() < .22});
  }
  function street(x,y,turn,length,born,wide) {
    const x2 = x + Math.cos(turn) * length, y2 = y + Math.sin(turn) * length, grow = calm.matches ? 1 : length * 4.4;
    streets.push({x,y,x2,y2,born,grow,wide});
    for (let d = 11; d < length - 3; d += 14) for (const side of [-1,1]) {
      if (Math.random() < .2) continue;
      const off = side * (wide ? 13 : 11);
      home(x + Math.cos(turn) * d - Math.sin(turn) * off,y + Math.sin(turn) * d + Math.cos(turn) * off,turn,born + grow * d / length + 90);
    }
    return [x2,y2,born + grow];
  }
  function town(x,y,now) {
    if (streets.length > 150) return;
    const face = rand(0,Math.PI / 2), arms = 4;
    hearts.push({x,y,born:now});
    for (let a = 0; a < arms; a++) {
      let turn = face + a * Math.PI * 2 / arms + rand(-.12,.12), px = x + Math.cos(turn) * 15, py = y + Math.sin(turn) * 15, t = now + (calm.matches ? 0 : 60);
      const steps = 2 + (Math.random() < .55);
      for (let k = 0; k < steps; k++) {
        [px,py,t] = street(px,py,turn,rand(26,38),t,true);
        for (const side of [-1,1]) if (Math.random() < .5) {
          const [sx,sy,st] = street(px,py,turn + side * Math.PI / 2 + rand(-.1,.1),rand(22,32),t,false);
          if (Math.random() < .35) street(sx,sy,turn + rand(-.1,.1),rand(18,26),st,false);
        }
        turn += rand(-.24,.24);
      }
    }
    if (!calm.matches) for (let k = 0; k < 9; k++) embers.push({x,y,vx:rand(-46,46),vy:rand(-120,-30),born:now,size:rand(5,12)});
  }
  const shown = (born,now) => now < born ? 0 : Math.max(0,Math.min(1,1 - (now - born - LIFE) / FADE));
  const pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t,3) * Math.cos(t * 5);
  function draw(now) {
    const day = root.classList.contains('day');
    ink.clearRect(0,0,W,H);
    streets = streets.filter(s => now < s.born + LIFE + FADE);
    homes = homes.filter(h => now < h.born + LIFE + FADE);
    hearts = hearts.filter(h => now < h.born + LIFE + FADE);
    embers = embers.filter(e => now < e.born + 1100);
    ink.lineCap = 'round';
    const line = (s,color,width,strength) => {
      const a = shown(s.born,now); if (!a) return;
      const p = Math.max(0,Math.min(1,(now - s.born) / s.grow));
      ink.globalAlpha = a * strength; ink.strokeStyle = color; ink.lineWidth = width;
      ink.beginPath(); ink.moveTo(s.x,s.y); ink.lineTo(s.x + (s.x2 - s.x) * p,s.y + (s.y2 - s.y) * p); ink.stroke();
    };
    if (day) {
      streets.forEach(s => line(s,'#6d3513',s.wide ? 9 : 7,.85));
      streets.forEach(s => line(s,'#fff6e2',s.wide ? 6.6 : 4.8,1));
    } else {
      ink.globalCompositeOperation = 'lighter';
      for (const h of hearts) {
        const a = shown(h.born,now), p = calm.matches ? 1 : Math.max(0,Math.min(1,(now - h.born) / 420)), r = 40 + 105 * p;
        ink.globalAlpha = a * .62; ink.drawImage(glow,h.x - r,h.y - r,r * 2,r * 2);
      }
      streets.forEach(s => line(s,'#ff9a2e',s.wide ? 8 : 6,.2));
      streets.forEach(s => line(s,'#ffcf74',s.wide ? 2.2 : 1.4,.95));
    }
    for (const h of homes) {
      const a = shown(h.born,now); if (!a) continue;
      const p = calm.matches ? 1 : pop((now - h.born) / 330);
      ink.save(); ink.translate(h.x,h.y); ink.globalAlpha = a;
      if (day) {
        ink.rotate(h.turn); ink.scale(p,p);
        if (h.tree) {
          ink.fillStyle = '#8fae6b'; ink.strokeStyle = '#4b6a35'; ink.lineWidth = .8;
          ink.beginPath(); ink.arc(0,0,h.w * .42,0,7); ink.fill(); ink.stroke();
        } else {
          ink.globalAlpha = a * .3; ink.fillStyle = '#6d3513'; ink.fillRect(-h.w / 2 + 2.4,-h.h / 2 + 2.8,h.w,h.h);
          ink.globalAlpha = a; ink.fillStyle = h.roof ? '#f0803a' : '#fffdf8'; ink.strokeStyle = '#6d3513'; ink.lineWidth = 1;
          ink.fillRect(-h.w / 2,-h.h / 2,h.w,h.h); ink.strokeRect(-h.w / 2,-h.h / 2,h.w,h.h);
        }
      } else if (!h.tree) {
        const flick = calm.matches ? 1 : .86 + .14 * Math.sin(now / 90 + h.warm * 40), r = 13 * p;
        ink.globalAlpha = a * .5 * flick; ink.drawImage(glow,-r,-r,r * 2,r * 2);
        ink.rotate(h.turn); ink.scale(p,p); ink.globalAlpha = a * flick;
        ink.fillStyle = h.warm < .75 ? '#ffdf9a' : '#ff9d4a'; ink.fillRect(-h.w * .3,-h.h * .3,h.w * .6,h.h * .6);
      }
      ink.restore();
    }
    for (const h of hearts) {
      const a = shown(h.born,now), p = calm.matches ? 1 : pop((now - h.born) / 380);
      ink.globalAlpha = a; ink.lineWidth = 1.6;
      ink.strokeStyle = day ? '#6d3513' : '#ffe2a6'; ink.fillStyle = day ? '#e8691b' : '#fff1cd';
      ink.beginPath(); ink.arc(h.x,h.y,6.5 * p,0,7); ink.fill();
      ink.beginPath(); ink.arc(h.x,h.y,12.5 * p,0,7); ink.stroke();
      const q = Math.max(0,(now - h.born) / 620);
      if (q < 1 && !calm.matches) { ink.globalAlpha = (1 - q) * .8; ink.beginPath(); ink.arc(h.x,h.y,14 + q * 92,0,7); ink.stroke(); }
    }
    if (!day) for (const e of embers) {
      const t = Math.max(0,(now - e.born) / 1000), s = e.size * (1 - t / 1.1);
      if (s <= 0) continue;
      ink.globalAlpha = .9 * (1 - t / 1.1); ink.drawImage(glow,e.x + e.vx * t - s,e.y + e.vy * t + 46 * t * t - s,s * 2,s * 2);
    }
    ink.globalCompositeOperation = 'source-over'; ink.globalAlpha = 1;
    running = Boolean(streets.length || homes.length || hearts.length || embers.length);
    canvas.classList.toggle('on',running);
    if (running) requestAnimationFrame(draw);
  }
  const wake = () => { if (!running) { running = true; canvas.classList.add('on'); requestAnimationFrame(draw); } };
  addEventListener('touchstart',e => {
    if (W !== innerWidth || H !== innerHeight) size();
    const now = performance.now();
    for (const t of e.changedTouches) {
      if (fingers.size > 2) break;
      fingers.set(t.identifier,{x:t.clientX,y:t.clientY,gone:0});
      town(t.clientX,t.clientY,now);
    }
    wake();
  },{passive:true});
  addEventListener('touchmove',e => {
    const now = performance.now();
    for (const t of e.changedTouches) {
      const f = fingers.get(t.identifier); if (!f) continue;
      const dx = t.clientX - f.x, dy = t.clientY - f.y, far = Math.hypot(dx,dy);
      if (far < 24) continue;
      const turn = Math.atan2(dy,dx);
      if (streets.length < 190) {
        street(f.x,f.y,turn,far,now,true);
        f.gone += far;
        if (f.gone > 74) { f.gone = 0; const side = Math.random() < .5 ? -1 : 1; street(t.clientX,t.clientY,turn + side * Math.PI / 2,rand(22,36),now + 60,false); }
      }
      f.x = t.clientX; f.y = t.clientY;
    }
    wake();
  },{passive:true});
  const lift = e => { for (const t of e.changedTouches) fingers.delete(t.identifier); };
  addEventListener('touchend',lift,{passive:true});
  addEventListener('touchcancel',lift,{passive:true});
  size();
})();
