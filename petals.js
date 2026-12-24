'use strict';
// By day, krishnachura and sonalu petals drift down the page and the mouse is the wind that moves them.
// A click or tap throws up a small puff of petals. At night a tap on a touch screen throws golden sparks.
// Scrolling with a finger never sets anything off.
(() => {
  const root = document.documentElement, canvas = document.createElement('canvas'), ink = canvas.getContext('2d');
  if (!ink) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a,b) => a + Math.random() * (b - a);
  canvas.className = 'petals';
  canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);
  let W = 0, H = 0, drift = [], puffs = [], rings = [], last = 0, frame = 0, top = scrollY;
  let day = root.classList.contains('day');
  const wind = {x:-999,y:-999,vx:0,vy:0,at:0};

  // Each petal is drawn once, large, and then stamped.
  const petals = [['#ef4a1c','#a8230c'],['#f8742a','#bb3a10'],['#ffc929','#cf8a0a'],['#e2331f','#8d150d'],['#ffdc63','#d99a14']].map(([fill,dark]) => {
    const c = document.createElement('canvas'), p = c.getContext('2d');
    c.width = c.height = 72; p.translate(36,36);
    const tone = p.createLinearGradient(0,-28,0,28);
    tone.addColorStop(0,fill); tone.addColorStop(1,dark);
    p.fillStyle = tone;
    p.beginPath(); p.moveTo(0,29); p.bezierCurveTo(-9,16,-25,6,-20,-13); p.bezierCurveTo(-16,-27,-6,-26,0,-20); p.bezierCurveTo(6,-26,17,-26,20,-12); p.bezierCurveTo(24,6,9,16,0,29); p.fill();
    p.strokeStyle = '#ffffff70'; p.lineWidth = 1.6; p.lineCap = 'round';
    for (const s of [-1,0,1]) { p.beginPath(); p.moveTo(0,20); p.quadraticCurveTo(s * 7,2,s * 11,-13); p.stroke(); }
    return c;
  });
  const shade = petals.map(c => {
    const d = document.createElement('canvas'), p = d.getContext('2d');
    d.width = d.height = 72; p.drawImage(c,0,0);
    p.globalCompositeOperation = 'source-in'; p.fillStyle = '#5b2f14'; p.fillRect(0,0,72,72);
    return d;
  });
  const spark = document.createElement('canvas'); spark.width = spark.height = 64;
  { const g = spark.getContext('2d'), s = g.createRadialGradient(32,32,0,32,32,32);
    s.addColorStop(0,'rgba(255,250,232,1)'); s.addColorStop(.2,'rgba(255,214,122,.9)'); s.addColorStop(.5,'rgba(255,160,54,.25)'); s.addColorStop(1,'rgba(255,140,40,0)');
    g.fillStyle = s; g.fillRect(0,0,64,64); }

  const petal = (x,y) => ({x,y,vx:0,vy:0,fall:rand(17,34),size:W < 700 ? rand(12,19) : 14 + Math.pow(Math.random(),1.6) * 17,kind:Math.floor(Math.random() * petals.length),
    turn:rand(0,6.28),spin:rand(-.7,.7),flip:rand(0,6.28),beat:rand(1,2.1),sway:rand(8,20),phase:rand(0,6.28)});
  function size() {
    const scale = Math.min(2,devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    ink.setTransform(scale,0,0,scale,0,0);
    const count = calm.matches ? 0 : W < 700 ? 5 : Math.min(24,Math.round(W / 85));
    while (drift.length < count) drift.push(petal(rand(0,W),rand(-40,H)));
    drift.length = count;
  }
  function stamp(p,alpha) {
    const wide = .3 + .7 * Math.abs(Math.cos(p.flip)), full = p.size * 1.3;
    for (const over of [false,true]) {
      ink.save();
      ink.translate(p.x + (over ? 0 : p.size * .2),p.y + (over ? 0 : p.size * .36));
      ink.rotate(p.turn); ink.scale(wide,1);
      ink.globalAlpha = over ? alpha : alpha * .17;
      ink.drawImage((over ? petals : shade)[p.kind],-full / 2,-full / 2,full,full);
      ink.restore();
    }
  }
  function draw(now) {
    const dt = Math.min(.04,(now - last) / 1000 || .016); last = now;
    ink.clearRect(0,0,W,H);
    const gust = Math.exp(-(now - wind.at) / 140);
    if (day) for (const p of drift) {
      const dx = p.x - wind.x, dy = p.y - wind.y, far = dx * dx + dy * dy;
      if (gust > .05 && far < 62500) {
        const near = (1 - Math.sqrt(far) / 250) * gust * dt;
        p.vx += wind.vx * near * 7; p.vy += wind.vy * near * 7;
        p.spin += (wind.vx - wind.vy) * near * .02;
      }
      const slow = Math.exp(-dt * 1.5);
      p.vx *= slow; p.vy *= slow; p.spin = Math.max(-7,Math.min(7,p.spin * Math.exp(-dt * .8) + (p.sway > 14 ? .004 : -.004)));
      p.x += (p.vx + Math.sin(now / 1100 + p.phase) * p.sway + 7) * dt;
      p.y += (p.vy + p.fall) * dt;
      p.turn += p.spin * dt; p.flip += p.beat * dt * (1 + Math.hypot(p.vx,p.vy) / 160);
      if (p.y > H + 30) { p.y = -24; p.x = rand(-20,W); p.vy = 0; }
      if (p.y < -60) p.y = -50;
      if (p.x > W + 30) p.x = -24; else if (p.x < -30) p.x = W + 24;
      stamp(p,.95);
    }
    rings = rings.filter(r => now - r.born < 520);
    for (const r of rings) {
      const t = Math.max(0,(now - r.born) / 520), out = 1 - Math.pow(1 - t,3);
      ink.globalAlpha = (1 - t) * .85; ink.lineWidth = 2.4 * (1 - t) + .4;
      ink.strokeStyle = day ? '#d9481a' : '#ffd98a';
      ink.beginPath(); ink.arc(r.x,r.y,16 + out * 44,0,7); ink.stroke();
    }
    puffs = puffs.filter(p => now - p.born < p.life);
    for (const p of puffs) {
      const t = Math.max(0,(now - p.born) / p.life), slow = Math.exp(-dt * 3.4);
      p.vx *= slow; p.vy = p.vy * slow + 120 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const alpha = t < .5 ? 1 : (1 - t) * 2;
      if (p.gold) {
        const s = p.size * (1 - t * .6);
        ink.globalAlpha = alpha; ink.drawImage(spark,p.x - s,p.y - s,s * 2,s * 2);
      } else { p.turn += p.spin * dt; p.flip += 5 * dt; stamp(p,alpha); }
    }
    ink.globalAlpha = 1;
    const busy = !document.hidden && ((day && drift.length) || puffs.length || rings.length);
    canvas.classList.toggle('on',Boolean(busy));
    frame = busy ? requestAnimationFrame(draw) : 0;
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  function puff(x,y,finger) {
    const now = performance.now(), count = finger ? 9 : 7;
    // The ring is only for fingers, which hide what is right under them.
    if (finger) rings.push({x,y,born:now});
    if (rings.length > 4) rings.shift();
    for (let k = 0; k < count && puffs.length < 45; k++) {
      const a = k / count * 6.28 + rand(-.25,.25), v = calm.matches ? 150 : rand(190,300);
      puffs.push(Object.assign(petal(x + Math.cos(a) * 12,y + Math.sin(a) * 12),{gold:!day,vx:Math.cos(a) * v,vy:Math.sin(a) * v - 40,
        spin:rand(-5,5),size:day ? rand(14,20) : rand(8,15),born:now,life:rand(620,900)}));
    }
    canvas.classList.add('on');
    wake();
  }

  addEventListener('pointermove',e => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now(), gap = Math.max(8,now - wind.at) / 1000;
    if (now - wind.at < 200) {
      wind.vx = wind.vx * .6 + Math.max(-900,Math.min(900,(e.clientX - wind.x) / gap)) * .4;
      wind.vy = wind.vy * .6 + Math.max(-900,Math.min(900,(e.clientY - wind.y) / gap)) * .4;
    } else wind.vx = wind.vy = 0;
    wind.x = e.clientX; wind.y = e.clientY; wind.at = now;
  },{passive:true});
  addEventListener('pointerdown',e => { if (day && e.pointerType === 'mouse' && e.button === 0) puff(e.clientX,e.clientY); },{passive:true});

  // Touch: wait a moment to see whether the finger is tapping or scrolling.
  let press = null, timer = 0;
  const drop = () => { clearTimeout(timer); press = null; };
  addEventListener('touchstart',e => {
    drop();
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    press = {x:t.clientX,y:t.clientY};
    timer = setTimeout(() => { if (press) { puff(press.x,press.y,true); press = null; } },110);
  },{passive:true});
  addEventListener('touchmove',e => {
    const t = e.changedTouches[0];
    if (press && Math.hypot(t.clientX - press.x,t.clientY - press.y) > 7) drop();
  },{passive:true});
  addEventListener('touchcancel',drop,{passive:true});
  addEventListener('touchend',() => { const p = press; drop(); if (p) puff(p.x,p.y,true); },{passive:true});

  addEventListener('scroll',() => {
    const by = Math.max(-120,Math.min(120,scrollY - top)); top = scrollY;
    for (const p of drift) { p.y -= by * .3; if (p.y < -40) p.y += H + 60; }
  },{passive:true});
  addEventListener('resize',() => { if (innerWidth !== W || Math.abs(innerHeight - H) > 140) size(); },{passive:true});
  calm.addEventListener('change',() => { size(); wake(); });
  document.addEventListener('visibilitychange',() => { if (!document.hidden) wake(); });
  new MutationObserver(() => {
    const next = root.classList.contains('day');
    if (next !== day) { day = next; puffs = []; rings = []; wake(); }
  }).observe(root,{attributes:true,attributeFilter:['class']});
  size();
  wake();
})();
