'use strict';
// A small crowd model: each person follows the shortest open route, keeps a little
// distance from others, and waits when an exit is already busy.
(() => {
  const canvas = document.querySelector('#sim');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const pick = id => document.querySelector('#' + id);
  const startButton = pick('sim-start');
  const toggles = [...document.querySelectorAll('[data-exit]')];
  const COLS = 60, ROWS = 40, SIZE = 20, PEOPLE = 320, FAR = 1e9;
  const exits = [
    {name:'A', cells:[[0,18],[0,19],[0,20],[0,21]], open:true},
    {name:'B', cells:[[28,0],[29,0],[30,0],[31,0]], open:true},
    {name:'C', cells:[[59,8],[59,9],[59,10]], open:true},
    {name:'D', cells:[[44,39],[45,39],[46,39]], open:true}
  ];
  // Invented plan: an outer wall, four rows of shops and three cross aisles.
  const solid = new Uint8Array(COLS * ROWS);
  const at = (x,y) => y * COLS + x;
  for (let x = 0; x < COLS; x++) solid[at(x,0)] = solid[at(x,ROWS-1)] = 1;
  for (let y = 0; y < ROWS; y++) solid[at(0,y)] = solid[at(COLS-1,y)] = 1;
  const shops = [];
  const tones = ['#e0bd8b','#ead3ad','#d7ac75','#f3e6cd'];
  [[4,8],[13,17],[22,26],[31,35]].forEach(([y0,y1],row) => {
    [[4,15],[19,27],[32,41],[45,55]].forEach(([x0,x1],block) => {
      for (let x = x0; x < x1; x += 2) {
        const w = Math.min(2, x1 - x);
        shops.push({x, y:y0, w, h:y1-y0, tone:tones[(x + row * 3 + block) % 4]});
      }
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) solid[at(x,y)] = 1;
    });
  });
  for (const e of exits) for (const [x,y] of e.cells) solid[at(x,y)] = 0;

  let field, people, clock, running = false, frame, previous, seed;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function route() {
    // Distance from every walkable cell to the nearest open exit.
    field = new Float64Array(COLS * ROWS).fill(FAR);
    const queue = [];
    for (const e of exits) if (e.open) for (const [x,y] of e.cells) { field[at(x,y)] = 0; queue.push([0,x,y]); }
    while (queue.length) {
      queue.sort((a,b) => b[0] - a[0]);
      const [d,x,y] = queue.pop();
      if (d > field[at(x,y)]) continue;
      for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
        const nx = x + dx, ny = y + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || solid[at(nx,ny)]) continue;
        if (dx && dy && (solid[at(x,ny)] || solid[at(nx,y)])) continue;
        const next = d + Math.hypot(dx,dy);
        if (next < field[at(nx,ny)] - 1e-4) { field[at(nx,ny)] = next; queue.push([next,nx,ny]); }
      }
    }
  }
  function fill() {
    seed = 20262;
    people = [];
    while (people.length < PEOPLE) {
      const x = 1 + random() * (COLS - 2), y = 1 + random() * (ROWS - 2);
      if (solid[at(x|0,y|0)]) continue;
      people.push({x, y, speed:.85 + random() * .4, wait:random() * 9, stuck:0});
    }
    clock = 0;
    for (const e of exits) e.credit = 0;
  }
  function step(dt) {
    clock += dt;
    for (const e of exits) e.credit = Math.min(1.5, e.credit + dt * e.cells.length * .38);
    const grid = new Map();
    for (const p of people) {
      const key = at(p.x|0,p.y|0);
      if (grid.has(key)) grid.get(key).push(p); else grid.set(key,[p]);
    }
    const gone = new Set();
    for (const p of people) {
      if (clock < p.wait) continue;
      const cx = p.x|0, cy = p.y|0;
      let best = field[at(cx,cy)], gx = cx, gy = cy;
      if (best < .5) {
        const e = exits.find(door => door.cells.some(c => c[0] === cx && c[1] === cy));
        if (e && e.open && e.credit >= 1) { e.credit--; gone.add(p); }
        else p.stuck = Math.min(1,p.stuck + dt * .6);
        continue;
      }
      for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || solid[at(nx,ny)]) continue;
        if (dx && dy && (solid[at(cx,ny)] || solid[at(nx,cy)])) continue;
        const crowd = grid.get(at(nx,ny));
        const cost = field[at(nx,ny)] + (crowd ? crowd.length * .13 : 0);
        if (cost < best - .02) { best = cost; gx = nx; gy = ny; }
      }
      let vx = gx + .5 - p.x, vy = gy + .5 - p.y;
      const length = Math.hypot(vx,vy) || 1;
      vx /= length; vy /= length;
      let near = 0;
      for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
        for (const q of grid.get(at(cx+dx,cy+dy)) || []) {
          if (q === p) continue;
          const ox = p.x - q.x, oy = p.y - q.y, d = Math.hypot(ox,oy) || .01;
          if (d < .82) {
            vx += ox / d * (.82 - d) * .9; vy += oy / d * (.82 - d) * .9;
            if (field[at(q.x|0,q.y|0)] <= field[at(cx,cy)]) near++;
          }
        }
      }
      const speed = p.speed * 1.9 * Math.max(.12,1 - near * .2) * dt;
      const norm = Math.max(1,Math.hypot(vx,vy));
      const tx = p.x + vx / norm * speed, ty = p.y + vy / norm * speed;
      const free = (x,y) => x > 0 && y > 0 && x < COLS && y < ROWS && !solid[at(x|0,y|0)];
      if (free(tx,p.y)) p.x = tx;
      if (free(p.x,ty)) p.y = ty;
      p.stuck += ((near > 1 ? 1 : 0) - p.stuck) * Math.min(1,dt * 1.4);
    }
    if (gone.size) people = people.filter(p => !gone.has(p));
    settle();
  }
  // Nobody can stand on anybody else: overlapping people are moved apart.
  function settle() {
    for (let pass = 0; pass < 3; pass++) {
      const grid = new Map();
      for (const p of people) {
        const key = at(p.x|0,p.y|0);
        if (grid.has(key)) grid.get(key).push(p); else grid.set(key,[p]);
      }
      for (const p of people) {
        const cx = p.x|0, cy = p.y|0;
        for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) {
          for (const q of grid.get(at(cx+dx,cy+dy)) || []) {
            if (q === p) continue;
            const ox = p.x - q.x, oy = p.y - q.y, d = Math.hypot(ox,oy) || .01;
            if (d >= .7) continue;
            const push = (.7 - d) * .42 / d;
            shift(p,ox*push,oy*push); shift(q,-ox*push,-oy*push);
          }
        }
      }
    }
  }
  function shift(p,dx,dy) {
    const free = (x,y) => x > 0 && y > 0 && x < COLS && y < ROWS && !solid[at(x|0,y|0)];
    if (free(p.x+dx,p.y)) p.x += dx;
    if (free(p.x,p.y+dy)) p.y += dy;
  }
  const mix = (a,b,t) => 'rgb(' + a.map((v,i) => Math.round(v + (b[i] - v) * t)).join() + ')';
  function draw() {
    const W = COLS * SIZE, H = ROWS * SIZE;
    ctx.fillStyle = '#f4ecdf';
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle = '#5b4a3a22';
    for (const s of shops) ctx.fillRect(s.x*SIZE+5,s.y*SIZE+7,s.w*SIZE,s.h*SIZE);
    for (const s of shops) {
      ctx.fillStyle = '#b98d56';
      ctx.fillRect(s.x*SIZE,s.y*SIZE,s.w*SIZE,s.h*SIZE);
      ctx.fillStyle = s.tone;
      ctx.fillRect(s.x*SIZE+2,s.y*SIZE+2,s.w*SIZE-3,s.h*SIZE-4);
    }
    ctx.fillStyle = '#8d7355';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
      if ((!x || !y || x === COLS-1 || y === ROWS-1) && solid[at(x,y)]) ctx.fillRect(x*SIZE,y*SIZE,SIZE,SIZE);
    for (const p of people) {
      ctx.fillStyle = mix([31,107,116],[222,74,28],p.stuck);
      ctx.beginPath(); ctx.arc(p.x*SIZE,p.y*SIZE,6.2,0,7); ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 24px "Segoe UI",system-ui,sans-serif';
    for (const e of exits) {
      const xs = e.cells.map(c => c[0]), ys = e.cells.map(c => c[1]);
      const x = Math.min(...xs)*SIZE, y = Math.min(...ys)*SIZE;
      const w = (Math.max(...xs)+1)*SIZE - x, h = (Math.max(...ys)+1)*SIZE - y;
      ctx.fillStyle = e.open ? '#f07818' : '#4a4038';
      ctx.fillRect(x,y,w,h);
      const side = x < 40 || x > W-60;
      const lx = side ? (x < 40 ? 22 : W-22) : x-24, ly = side ? y-24 : (y < 40 ? 22 : H-22);
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = '#8d7355'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx,ly,19,0,7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b2119';
      ctx.fillText(e.name,lx,ly+1);
      if (!e.open) {
        ctx.strokeStyle = '#c9302c'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lx-15,ly+15); ctx.lineTo(lx+15,ly-15); ctx.stroke();
      }
    }
  }
  const time = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');
  function read() {
    pick('sim-left').textContent = people.length;
    pick('sim-time').textContent = time(clock);
  }
  const openNames = () => exits.filter(e => e.open).map(e => e.name).join(', ');
  function say(text) { pick('sim-last').textContent = text; }
  function stop() { running = false; cancelAnimationFrame(frame); startButton.textContent = 'Start evacuation'; }
  function reset() { stop(); fill(); route(); draw(); read(); }
  function finish() {
    const names = openNames(), took = clock;
    stop();
    say('Everyone out in ' + time(took) + ' with ' + names + ' open' + (previous ? '. Last run: ' + time(previous.took) + ' with ' + previous.names : ''));
    previous = {took,names};
  }
  function loop() {
    if (!running) return;
    for (let i = 0; i < 4; i++) step(.05);
    draw(); read();
    if (!people.length || clock > 900) return finish();
    frame = requestAnimationFrame(loop);
  }
  startButton.addEventListener('click',() => {
    if (running) { running = false; cancelAnimationFrame(frame); startButton.textContent = 'Continue'; return; }
    if (!people.length) reset();
    if (!clock) say('Open exits: ' + openNames());
    running = true;
    startButton.textContent = 'Pause';
    frame = requestAnimationFrame(loop);
  });
  pick('sim-reset').addEventListener('click',() => { reset(); say('Open exits: ' + openNames()); });
  toggles.forEach((button,i) => button.addEventListener('click',() => {
    const e = exits[i];
    if (e.open && exits.filter(x => x.open).length === 1) { say('Leave at least one exit open.'); return; }
    e.open = !e.open;
    button.setAttribute('aria-pressed',String(e.open));
    route();
    if (!running && !people.length) reset();
    draw();
    say('Open exits: ' + openNames());
  }));
  canvas.addEventListener('click',event => {
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * COLS, y = (event.clientY - box.top) / box.height * ROWS;
    const i = exits.findIndex(e => e.cells.some(c => Math.hypot(c[0]+.5-x,c[1]+.5-y) < 3));
    if (i >= 0) toggles[i].click();
  });
  reset();
})();
