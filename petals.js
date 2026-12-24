'use strict';
// By day, autumn leaves fall across the page and the mouse is the wind that moves them. A click or tap
// throws up a small puff of leaves. With reduced motion on, fewer leaves fall, and slowly. At night a tap on a touch screen throws golden sparks.
// Leaves pass behind the writing, pictures and buttons. Only one or two come in front.
// Scrolling with a finger never sets anything off.
(() => {
  const root = document.documentElement, canvas = document.createElement('canvas'), ink = canvas.getContext('2d');
  if (!ink) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a,b) => a + Math.random() * (b - a);
  canvas.className = 'petals';
  canvas.setAttribute('aria-hidden','true');
  const behind = canvas.cloneNode(), far = behind.getContext('2d');
  behind.classList.add('behind');
  document.body.append(behind,canvas);
  let W = 0, H = 0, drift = [], puffs = [], rings = [], last = 0, frame = 0, top = scrollY;
  let day = root.classList.contains('day'), falling = !root.classList.contains('no-leaves'), shownAs = falling ? 1 : 0;
  const wind = {x:-999,y:-999,vx:0,vy:0,at:0};

  // Each leaf is drawn once, large, and then stamped. Half-width along the blade, from stem to tip.
  const blades = {
    mango: t => .135 * Math.pow(Math.sin(Math.PI * Math.pow(t,.92)),.85),
    birch: t => .245 * Math.pow(Math.sin(Math.PI * Math.pow(t,.62)),1.15) * (1 + .055 * ((t * 15) % 1)),
    banyan: t => .235 * Math.pow(Math.sin(Math.PI * Math.pow(t,.8)),.8),
    oak: t => .24 * Math.pow(Math.sin(Math.PI * Math.pow(t,1.15)),.7) * (1 + .3 * Math.cos(t * 31))
  };
  const lobes = [[.05,.2],[.27,.29],[.25,.2],[.45,.08],[.38,.03],[.43,-.13],[.29,-.09],[.26,-.15],[.13,-.02],[.2,-.28],[.115,-.25],[0,-.46]];
  function leaf(kind,light,mid,dark,back) {
    const S = 168, c = document.createElement('canvas'), p = c.getContext('2d');
    c.width = c.height = S; p.translate(S / 2,S / 2); p.scale(S,S); p.lineCap = p.lineJoin = 'round';
    const bend = t => .035 * Math.sin(Math.PI * t), at = t => .3 - .74 * t, maple = kind === 'maple', edge = [];
    if (maple) { for (const [x,y] of lobes) edge.push([x,y]); for (let n = lobes.length - 2; n >= 0; n--) edge.push([-lobes[n][0] * .97,lobes[n][1] + .008]); edge.push([0,.24]); }
    else {
      for (let n = 0; n <= 60; n++) edge.push([bend(n / 60) + blades[kind](n / 60),at(n / 60)]);
      for (let n = 60; n >= 0; n--) edge.push([bend(n / 60) - blades[kind](n / 60) * .94,at(n / 60) + .006]);
    }
    p.strokeStyle = dark; p.lineWidth = .02;
    p.beginPath(); p.moveTo(0,maple ? .22 : .3); p.quadraticCurveTo(.012,.38,-.035,.46); p.stroke();
    p.beginPath(); edge.forEach(([x,y],n) => n ? p.lineTo(x,y) : p.moveTo(x,y)); p.closePath();
    const tone = p.createRadialGradient(.02,.02,.02,0,0,.48);
    tone.addColorStop(0,light); tone.addColorStop(.55,mid); tone.addColorStop(1,dark);
    p.fillStyle = tone; p.fill();
    p.save(); p.clip();
    // One half sits in shade, and a few age spots keep it from looking printed.
    p.fillStyle = 'rgba(60,20,0,.15)'; p.fillRect(-.5,-.5,.5,1);
    p.fillStyle = 'rgba(80,30,5,.22)';
    for (const [x,y,q] of [[.09,-.06,.013],[-.08,.08,.017],[.05,.13,.01],[-.05,-.17,.012]]) { p.beginPath(); p.arc(x,y,q,0,7); p.fill(); }
    p.strokeStyle = 'rgba(255,240,205,.62)'; p.lineWidth = .009;
    if (maple) for (const [x,y] of [[.42,-.12],[-.41,-.12],[.25,.27],[-.24,.27],[.19,-.26],[-.18,-.26]]) { p.beginPath(); p.moveTo(0,.2); p.quadraticCurveTo(x * .35,y * .4 + .05,x,y); p.stroke(); }
    else for (let n = 1; n < 8; n++) for (const side of [-1,1]) {
      const t = n / 8.6 + (side > 0 ? .02 : 0), w = blades[kind](Math.min(1,t + .1)) * .93;
      p.beginPath(); p.moveTo(bend(t),at(t)); p.quadraticCurveTo(bend(t) + side * w * .55,at(t) - .03,bend(t) + side * w,at(t) - .1); p.stroke();
    }
    p.lineWidth = .015; p.beginPath();
    if (maple) { p.moveTo(0,.24); p.lineTo(0,-.42); } else for (let n = 0; n <= 20; n++) p.lineTo(bend(n / 20),at(n / 20));
    p.stroke();
    if (back) { p.fillStyle = 'rgba(255,232,190,.34)'; p.fillRect(-.5,-.5,1,1); }
    p.restore();
    return c;
  }
  const looks = [['maple','#ff9a3d','#e2521b','#a42a10'],['birch','#ffdb62','#f2ac22','#b9740e'],['oak','#d98a45','#a9572a','#6b3014'],
    ['mango','#c9c153','#93962f','#5d661f'],['banyan','#ffab4a','#dd6a1c','#96370f'],['maple','#ffcf55','#f0982a','#b4590f'],
    ['birch','#f0764a','#c23a22','#7e1c14'],['mango','#eba04c','#b8622a','#733213'],['oak','#f2b548','#cf7c1d','#8a4710'],['banyan','#d8cf62','#a9a035','#6c6b1e']];
  const petals = looks.map(l => leaf(...l)), backs = looks.map(l => leaf(...l,true));
  const shade = petals.map(c => {
    const d = document.createElement('canvas'), p = d.getContext('2d');
    d.width = d.height = c.width; p.drawImage(c,0,0);
    p.globalCompositeOperation = 'source-in'; p.fillStyle = '#5b2f14'; p.fillRect(0,0,c.width,c.width);
    return d;
  });
  const spark = document.createElement('canvas'); spark.width = spark.height = 64;
  { const g = spark.getContext('2d'), s = g.createRadialGradient(32,32,0,32,32,32);
    s.addColorStop(0,'rgba(255,250,232,1)'); s.addColorStop(.2,'rgba(255,214,122,.9)'); s.addColorStop(.5,'rgba(255,160,54,.25)'); s.addColorStop(1,'rgba(255,140,40,0)');
    g.fillStyle = s; g.fillRect(0,0,64,64); }

  // near: 0 is far away (small, slow), 1 is close to the eye.
  const petal = (x,y) => {
    const near = Math.pow(Math.random(),1.5), phone = W < 700;
    return {x,y,vx:0,vy:0,fall:22 + near * 24,size:(phone ? 22 : 29) + near * (phone ? 14 : 31),kind:Math.floor(Math.random() * petals.length),
      turn:rand(0,6.28),spin:rand(-.25,.25),flip:rand(0,6.28),beat:rand(.5,1.15),sway:rand(26,52),phase:rand(0,6.28),pace:rand(.8,1.35)};
  };
  function size() {
    const scale = Math.min(2,devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    for (const [c,to] of [[canvas,ink],[behind,far]]) {
      c.width = Math.round(W * scale); c.height = Math.round(H * scale);
      to.setTransform(scale,0,0,scale,0,0);
    }
const count = W < 700 ? (calm.matches ? 3 : 4) : calm.matches ? 6 : Math.max(8,Math.min(11,Math.round(W / 170))), front = W < 700 || calm.matches ? 1 : 2;
    while (drift.length < count) drift.push(petal(rand(0,W),rand(-40,H)));
    drift.length = count;
    drift.forEach((p,n) => { p.front = n < front; });
  }
  function stamp(p,alpha,rock = 0,to = ink) {
    const face = Math.cos(p.flip), wide = .34 + .66 * Math.abs(face), full = p.size * (to === far ? 1.15 : 1);
    for (const over of [false,true]) {
      to.save();
      to.translate(p.x + (over ? 0 : p.size * .16),p.y + (over ? 0 : p.size * .34));
      to.rotate(p.turn + rock); to.scale(wide,1);
      to.globalAlpha = over ? alpha : alpha * .16;
      to.drawImage((over ? face < 0 ? backs : petals : shade)[p.kind],-full / 2,-full / 2,full,full);
      to.restore();
    }
  }
  function draw(now) {
    const dt = Math.min(.04,(now - last) / 1000 || .016); last = now;
    ink.clearRect(0,0,W,H); far.clearRect(0,0,W,H);
    const gust = Math.exp(-(now - wind.at) / 140);
    const pace = calm.matches ? .5 : 1;
    // Leaves fade away when they are stopped.
    shownAs = Math.max(0,Math.min(1,shownAs + (falling ? dt * 4 : -dt * 2)));
    if (day && shownAs) for (const p of drift) {
      if (p.wait > now) continue;
      const dx = p.x - wind.x, dy = p.y - wind.y, gap = dx * dx + dy * dy;
      if (gust > .05 && gap < 62500) {
        const near = (1 - Math.sqrt(gap) / 250) * gust * dt;
        p.vx += wind.vx * near * 9; p.vy += wind.vy * near * 9;
        p.spin += (wind.vx - wind.vy) * near * .02;
      }
      const slow = Math.exp(-dt * 1.5);
      p.vx *= slow; p.vy *= slow; p.spin = Math.max(-6,Math.min(6,p.spin * Math.exp(-dt * .8) + (p.sway > 39 ? .0015 : -.0015)));
      // A leaf swings from side to side like a pendulum and drops fastest in the middle of each swing.
      p.phase += dt * p.pace * pace;
      const swing = Math.cos(p.phase);
      p.x += (p.vx + (swing * p.sway + 6) * pace) * dt;
      p.y += (p.vy + p.fall * (.55 + .75 * swing * swing) * pace) * dt;
      p.turn += p.spin * dt * (pace < 1 && !p.vx ? .5 : 1); p.flip += p.beat * dt * (pace + Math.hypot(p.vx,p.vy) / 130);
      if (p.y > H + 40) { p.y = -40; p.x = rand(-20,W); p.vy = 0; }
      if (p.y < -170) p.y = -160;
      // Blown off the side: it is gone, and a new one starts from the top.
      if (p.x > W + 60 || p.x < -60) { p.x = rand(0,W); p.y = rand(-160,-40); p.vx = p.vy = 0; }
      if (p.front) stamp(p,.95 * shownAs,Math.sin(p.phase) * .55); else stamp(p,.6 * shownAs,Math.sin(p.phase) * .55,far);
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
    const busy = !document.hidden && ((day && drift.length && (falling || shownAs)) || puffs.length || rings.length);
    canvas.classList.toggle('on',Boolean(busy));
    behind.classList.toggle('on',Boolean(busy && day));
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
        spin:rand(-5,5),size:day ? rand(17,25) : rand(8,15),born:now,life:rand(620,900)}));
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
  addEventListener('pointerdown',e => { if (day && falling && e.pointerType === 'mouse' && e.button === 0) puff(e.clientX,e.clientY); },{passive:true});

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
    for (const p of drift) { p.y -= by * .3; if (p.y < -40 && by > 0) p.y += H + 60; }
  },{passive:true});
  addEventListener('resize',() => { if (innerWidth !== W || Math.abs(innerHeight - H) > 140) size(); },{passive:true});
  calm.addEventListener('change',() => { size(); wake(); });
  document.addEventListener('visibilitychange',() => { if (!document.hidden) wake(); });
  new MutationObserver(() => {
    const next = root.classList.contains('day'), fall = !root.classList.contains('no-leaves');
    if (fall !== falling) {
      falling = fall;
      // A fresh start comes down from the top, a few leaves at a time.
      if (fall) { shownAs = 1; const now = performance.now(); drift.forEach((p,n) => { p.x = rand(0,W); p.y = -30; p.vx = p.vy = 0; p.wait = now + n * rand(350,900); }); }
      wake();
    }
    if (next !== day) { day = next; puffs = []; rings = []; wake(); }
  }).observe(root,{attributes:true,attributeFilter:['class']});
  size();
  wake();
})();
