'use strict';
// A night sky for the dark theme. Flakes fall, settle on the page and can be brushed away.
(() => {
  const root = document.documentElement;
  const button = document.querySelector('.snow-switch');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const scale = Math.min(devicePixelRatio || 1,2);
  const make = name => {
    const c = document.createElement('canvas');
    c.className = name;
    c.setAttribute('aria-hidden','true');
    return c;
  };
  const sky = make('sky'), air = make('air');
  document.body.prepend(sky);
  document.body.append(air);
  const skyInk = sky.getContext('2d'), ink = air.getContext('2d');
  let W = 0, H = 0, flakes = [], puffs = [], drifts = [], frame = 0, last = 0, on = false;

  // The same seed gives each edge the same drift on every visit.
  const seeded = n => () => ((n = Math.imul(n ^ n >>> 15,2246822519) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;
  function noise(random) {
    const waves = [[.0062,1],[.0137,.55],[.031,.2],[.09,.045]].map(([f,a]) => [f * (.8 + random() * .4),a,random() * 6.28]);
    return x => waves.reduce((sum,[f,a,p]) => sum + Math.sin(x * f + p) * a,0) / 1.8;
  }

  function paintSky() {
    W = innerWidth; H = innerHeight;
    sky.width = W * scale; sky.height = H * scale;
    air.width = W * scale; air.height = H * scale;
    ink.setTransform(scale,0,0,scale,0,0);
    skyInk.setTransform(scale,0,0,scale,0,0);
    const random = seeded(77), count = Math.round(W * H / 1700);
    for (let i = 0; i < count; i++) {
      // Two thirds of the stars gather along a loose diagonal band.
      let x = random() * W, y = random() * H;
      if (i % 3) y = H * (.95 - x / W * .85) + (random() + random() + random() - 1.5) * H * .75;
      const bright = Math.pow(random(),5);
      skyInk.globalAlpha = .3 + bright * .7;
      skyInk.fillStyle = i % 11 ? '#fbf6ee' : i % 2 ? '#ffd9a8' : '#ffc46b';
      skyInk.beginPath();
      skyInk.arc(x,y,.5 + bright * 1.1,0,7);
      skyInk.fill();
    }
  }
  function flake(anywhere) {
    const depth = Math.random();
    return {x:Math.random() * (W + 80) - 40, y:anywhere ? Math.random() * H : -8, r:.8 + depth * depth * 2.1,
      v:16 + depth * 34, sway:Math.random() * 6.28, wide:6 + Math.random() * 14, a:.35 + depth * .5};
  }

  const STEP = 4, PAD = 8;
  function addDrift(host,kind) {
    const canvas = make('drift ' + kind);
    host.append(canvas);
    drifts.push({host,kind,canvas,ink:canvas.getContext('2d'),seed:drifts.length * 97 + 13,w:0,seen:false,dirty:true});
  }
  function size(d) {
    const w = Math.round(d.canvas.clientWidth), h = Math.round(d.canvas.clientHeight);
    if (!w || (w === d.w && h === d.h)) return;
    d.w = w; d.h = h;
    d.canvas.width = w * scale; d.canvas.height = h * scale;
    d.ink.setTransform(scale,0,0,scale,0,0);
    const random = seeded(d.seed), wave = noise(random), n = Math.ceil(w / STEP) + 1;
    const ground = d.kind === 'ground', open = d.kind !== 'cap', top = h - PAD - 4;
    d.full = new Float32Array(n);
    d.now = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i * STEP, edge = Math.min(x,w - x);
      const body = ground ? .56 + .5 * wave(x * .6) : .6 + .46 * wave(x * 1.5);
      const taper = open ? 1 : Math.sqrt(Math.min(1,Math.max(0,edge - 3) / Math.min(70,w * .16)));
      d.full[i] = Math.max(open ? 6 : 0,Math.min(top,top * body * taper));
      d.now[i] = d.full[i] * (still.matches ? 1 : .62);
    }
    d.grain = Array.from({length:Math.round(w / 5)},() => [random() * w,random(),random()]);
    d.dirty = true;
  }
  function draw(d) {
    const c = d.ink, base = d.h - PAD, n = d.now.length, ground = d.kind === 'ground';
    c.clearRect(0,0,d.w,d.h);
    const y = i => base - d.now[i];
    c.beginPath();
    c.moveTo(0,base + PAD);
    for (let i = 0; i < n - 1; i++) {
      const x = i * STEP;
      c.quadraticCurveTo(x,y(i),x + STEP / 2,(y(i) + y(i + 1)) / 2);
    }
    c.lineTo(d.w,y(n - 1));
    if (d.kind !== 'cap') { c.lineTo(d.w,d.h); c.lineTo(0,d.h); }
    else {
      // The underside follows the rounded corners of the picture.
      c.quadraticCurveTo(d.w,base + 1,d.w - PAD * 2,base + 2);
      c.lineTo(PAD * 2,base + 2);
      c.quadraticCurveTo(0,base + 1,0,base + PAD);
    }
    c.closePath();
    const shade = c.createLinearGradient(0,0,0,d.h);
    shade.addColorStop(0,'#ffffff'); shade.addColorStop(.55,'#f6f2ec'); shade.addColorStop(1,ground ? '#c9c0b2' : '#d8d0c4');
    c.fillStyle = shade;
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#a89b88';
    for (const [x,deep,size] of d.grain) {
      const h = d.now[Math.min(n - 1,Math.round(x / STEP))];
      if (h < 5) continue;
      c.globalAlpha = .1 + deep * .24;
      c.beginPath();
      c.arc(x,base - h + 3 + deep * h,.5 + size * .8,0,7);
      c.fill();
    }
    c.restore();
    d.dirty = false;
  }
  function settle(d) {
    // Snow slides from steep places to lower ones.
    const a = d.now;
    for (let i = 1; i < a.length - 1; i++) {
      const mean = (a[i - 1] + a[i + 1]) / 2;
      if (Math.abs(a[i] - mean) > 1.1) a[i] += (mean - a[i]) * .3;
    }
  }
  function tick(time) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(.05,(time - last) / 1000 || .016);
    last = time;
    ink.clearRect(0,0,W,H);
    const live = [];
    for (const d of drifts) if (d.seen && d.w) {
      d.box = d.canvas.getBoundingClientRect();
      if (d.box.bottom > 0 && d.box.top < H) live.push(d);
    }
    const wind = Math.sin(time / 7000) * 9 + 5;
    ink.fillStyle = '#fff';
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += (wind + Math.sin(time / 1300 + f.sway) * f.wide) * dt;
      let landed = f.y > H + 8;
      for (const d of live) {
        const x = f.x - d.box.left, up = d.box.bottom - PAD - f.y;
        if (x < 0 || x > d.w || up < 0) continue;
        const i = Math.round(x / STEP);
        if (up < d.now[i] && up > d.now[i] - 7) {
          for (let k = -4; k <= 4; k++) if (d.now[i + k] !== undefined)
            d.now[i + k] = Math.min(d.full[i + k],d.now[i + k] + f.r * .5 * (1 - Math.abs(k) / 5));
          d.dirty = landed = true;
          break;
        }
      }
      if (landed || f.x > W + 45 || f.x < -45) Object.assign(f,flake(false));
      ink.globalAlpha = f.a;
      ink.beginPath(); ink.arc(f.x,f.y,f.r,0,7); ink.fill();
    }
    for (const p of puffs) {
      p.t += dt; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ink.globalAlpha = Math.max(0,.9 - p.t * 1.3);
      ink.beginPath(); ink.arc(p.x,p.y,p.r,0,7); ink.fill();
    }
    puffs = puffs.filter(p => p.t < .7);
    for (const d of live) {
      let grew = false;
      for (let i = 0; i < d.now.length; i++) if (d.now[i] < d.full[i] - .05) { d.now[i] += (d.full[i] - d.now[i]) * dt * .035; grew = true; }
      if (grew || d.dirty) { settle(d); draw(d); }
    }
  }
  function brush(e) {
    if (!on || still.matches) return;
    for (const d of drifts) {
      if (!d.seen || !d.box) continue;
      const box = d.canvas.getBoundingClientRect();
      const x = e.clientX - box.left, y = e.clientY - box.top;
      if (x < -10 || x > d.w + 10 || y < -6 || y > d.h + 6) continue;
      const at = Math.round(x / STEP);
      if (y < d.h - PAD - (d.now[at] || 0) - 12) continue;
      let swept = 0;
      for (let k = -7; k <= 7; k++) {
        const i = at + k;
        if (d.now[i] === undefined) continue;
        const take = d.now[i] * .6 * Math.exp(-k * k / 16);
        d.now[i] -= take; swept += take;
      }
      d.dirty = true;
      for (let k = Math.min(9,swept / 5); k > 0 && puffs.length < 160; k--)
        puffs.push({x:e.clientX + Math.random() * 24 - 12,y:e.clientY - Math.random() * 8,r:.8 + Math.random() * 2,t:0,
          vx:(e.movementX || 0) * 9 + Math.random() * 90 - 45,vy:-40 - Math.random() * 90});
    }
  }
  function refresh() {
    on = !root.classList.contains('day') && !root.classList.contains('no-snow');
    root.classList.toggle('snowing',on);
    button.setAttribute('aria-pressed',String(on));
    const label = on ? 'Turn the snow off' : 'Turn on snow and stars';
    button.setAttribute('aria-label',label);
    button.title = label;
    cancelAnimationFrame(frame);
    if (!on) return;
    if (W !== innerWidth || H !== innerHeight) paintSky();
    drifts.forEach(d => { size(d); if (d.w) draw(d); });
    if (still.matches) return;
    if (!flakes.length) flakes = Array.from({length:Math.min(120,Math.round(W * H / 13000) + 20)},() => flake(true));
    last = 0;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  }
  button.addEventListener('click',() => {
    const turnOn = !on;
    root.classList.toggle('no-snow',!turnOn);
    try { localStorage.setItem('snow',turnOn ? 'on' : 'off'); } catch { /* The choice lasts for this visit. */ }
    // Snow needs the night sky, so the light theme changes first.
    if (turnOn && root.classList.contains('day')) document.querySelector('.mode').click();
    refresh();
  });
  const watch = new IntersectionObserver(list => list.forEach(e => {
    const d = drifts.find(x => x.host === e.target);
    d.seen = e.isIntersecting;
    if (on && d.seen) { size(d); if (d.w) draw(d); }
  }),{rootMargin:'120px'});
  function gather() {
    const taken = new Set(drifts.map(d => d.host));
    const find = (query,kind) => document.querySelectorAll(query).forEach(el => {
      if (taken.has(el)) return;
      addDrift(el,kind);
      watch.observe(el);
    });
    find('.project,.lab-stage,.post-cover,.shot.st-martin .frame,.shot.hills .frame','cap');
    find('.hero,.blog-hero','low');
    find('.snowfield','ground');
    if (on) refresh();
  }
  new MutationObserver(() => { if (root.classList.contains('day') === on) refresh(); }).observe(root,{attributes:true,attributeFilter:['class']});
  let wait;
  addEventListener('resize',() => { clearTimeout(wait); wait = setTimeout(refresh,180); },{passive:true});
  addEventListener('pointermove',brush,{passive:true});
  addEventListener('pointerdown',brush,{passive:true});
  document.addEventListener('visibilitychange',refresh);
  document.addEventListener('posts-ready',gather);
  gather();
  refresh();
})();
