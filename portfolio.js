'use strict';
// All data and links are in the document. No network or storage is needed.
(() => {
  const one = (query, parent = document) => parent.querySelector(query);
  const all = (query, parent = document) => [...parent.querySelectorAll(query)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer:fine) and (hover:hover)');
  const root = document.documentElement;
  const menu = one('#navigation');
  const burger = one('#burger');
  const grid = one('#project-grid');
  const papers = all('.paper');
  const filters = all('[data-filter]');
  const map = one('#study-map');
  const detail = one('#study-detail');
  const drawer = one('.detail-body');
  const studies = one('.case-studies');
  const ease = 'cubic-bezier(.19,1,.25,1)';

  function motion(el, frames, duration = 380, delay = 0) {
    if (!el || reduce.matches || !el.animate) return;
    return el.animate(frames, { duration, delay, easing: ease, fill: 'backwards' });
  }
  function reveal(el, delay = 0) {
    motion(el, [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}], 490, delay);
  }

  function toggleMenu(open) {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) all('a', menu).forEach((a,i) => reveal(a,i*35));
  }
  burger.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', () => toggleMenu(false));
  document.addEventListener('click', e => {
    if (menu.classList.contains('open') && !e.target.closest('#burger, #navigation')) toggleMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (menu.classList.contains('open') && !e.target.closest('#burger, #navigation')) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      toggleMenu(false);
      burger.focus();
    }
    if (e.key === 'Tab' && !e.shiftKey && document.activeElement === burger && menu.classList.contains('open')) {
      e.preventDefault();
      one('a',menu).focus();
    }
  });
  const projectsButton = one('.switch');
  projectsButton.addEventListener('click', () => {
    const open = grid.classList.toggle('list');
    projectsButton.setAttribute('aria-expanded', String(open));
    one('span',projectsButton).textContent = open ? 'Featured (3)' : 'All projects (7)';
    one('#study-title').firstChild.textContent = open ? 'All ' : 'Selected ';
    all('.project',grid).forEach((el,i) => reveal(el, i*32));
  });

  function filterPapers(kind) {
    let visible = 0;
    for (const b of filters) b.setAttribute('aria-pressed',String(b.dataset.filter === kind));
    for (const paper of papers) {
      paper.hidden = kind !== 'All' && kind !== paper.dataset.kind;
      if (!paper.hidden) reveal(paper,visible++*28);
    }
    one('#filter-status').textContent = visible === 1 ? 'Showing 1 entry' : 'Showing ' + visible + ' entries';
    schedule();
  }
  filters.forEach(b => b.addEventListener('click', () => filterPapers(b.dataset.filter)));
  all('details').forEach(el => {
    el.addEventListener('toggle', () => {
      if (el.open) reveal(one('.records, .abstract', el));
      schedule();
    });
  });
  all('.copy').forEach(btn => {
    let reset;
    btn.addEventListener('click', async () => {
      const section = btn.closest('.abstract');
      const source = one('.citation',section);
      const label = one('span',btn);
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(source.textContent.trim());
        label.textContent = 'Copied';
        reset = setTimeout(() => {label.textContent = 'Copy citation'}, 2200);
      } catch {
        source.hidden = !source.hidden;
        label.textContent = source.hidden ? 'Copy citation' : 'Hide citation';
        if (!source.hidden) {
          const range = document.createRange();
          range.selectNodeContents(source);
          const selection = getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    });
  });

  const emailButton = one('.email-row button');
  let emailTimer;
  emailButton.addEventListener('click', async () => {
    const address = one('.email-row a');
    const label = one('span',emailButton);
    clearTimeout(emailTimer);
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      label.textContent = 'Copied';
    } catch {
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(address);
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected';
    }
    emailTimer = setTimeout(() => {label.textContent = ''},2600);
  });

  // Scene controls switch only between locally bundled satellite images.
  const switcher = one('.layer-toggle');
  const choices = one('.map-choices');
  const scene = one('.scene');
  const layers = all('.layer', choices);
  const base = one('picture',scene);
  const nightViews = [
    ['sundarbans','Landsat 7 view of tidal channels in the Sundarbans along the Bay of Bengal.'],
    ['night','NASA satellite view of night lights across Bangladesh.'],
    ['char','Sentinel-2 view of river islands on the Jamuna near Kazipur.']
  ];
  function layerMenu(show) {
    choices.hidden = !show;
    switcher.setAttribute('aria-expanded',String(show));
    if (show) {
      reveal(choices);
      one('[aria-pressed="true"]', choices).focus({preventScroll:true});
    }
  }
  switcher.addEventListener('click', () => layerMenu(choices.hidden));
  let request = 0;
  const daylight = [
    ['delta','False-color Landsat view of the Ganges delta, Bangladesh.'],
    ['bengal','Bangladesh and the Himalayas seen from space.'],
    ['floodplain','Satellite view of a river plain in Bangladesh.']
  ];
  let scenes;
  const theme = one('.mode');
  function applyTheme(day) {
    ++request;
    root.classList.toggle('day',day);
    scenes = day ? daylight : nightViews;
    const names=day?['Ganges delta','Bangladesh','River plain']:['Sundarbans','Night lights','Jamuna River'];
    const label=day?'Switch to dark mode':'Switch to light mode';
    theme.setAttribute('aria-label',label);
    theme.title=label;
    one('meta[name="theme-color"]').content=day?'#ffffff':'#06131e';
    one('small',choices).textContent=day?'NASA Earth Observatory':'NASA & Copernicus';
    layers.forEach((el,i)=>{
      el.lastChild.textContent=names[i];
      one('img',el).src=(day?'':'assets/')+scenes[i][0]+'-small.webp';
    });
    const [key,alt]=scenes[Number(scene.dataset.layer)];
    const prefix=(day?'':'assets/')+key;
    one('source',base).srcset=prefix+'-small.webp';
    const img=one('img',base);
    img.alt=alt;
    img.src=prefix+'.webp';
  }
  let dayMode=true;
  try { dayMode=localStorage.getItem('atlas-theme')!=='dark'; } catch {}
  applyTheme(dayMode);
  theme.addEventListener('click',()=>{
    dayMode=!dayMode;
    applyTheme(dayMode);
    motion(base,[{opacity:.38},{opacity:1}],400);
    try {localStorage.setItem('atlas-theme',dayMode?'light':'dark')} catch {}
  });
  layers.forEach((b,n) => b.addEventListener('click', () => {
    layerMenu(false);
    switcher.focus({preventScroll:true});
    const ticket = ++request;
    const [key,alt] = scenes[n];
    const pic = new Image();
    pic.onload = () => {
      if (ticket !== request) return;
      layers.forEach((el,k) => el.setAttribute('aria-pressed',String(n === k)));
      scene.dataset.layer=String(n);
      one('source',base).srcset = (dayMode?'':'assets/')+key+'-small.webp';
      const img = one('img',base);
      img.alt=alt;
      img.src=(dayMode?'':'assets/')+key+'.webp';
      motion(img,[{opacity:.18},{opacity:1}],620);
    };
    pic.src = (dayMode?'':'assets/')+key+(innerWidth<=760?'-small':'')+'.webp';
  }));
  document.addEventListener('click',e => {
    if (!choices.hidden && !e.target.closest('.map-choices,.layer-toggle')) layerMenu(false);
  });
  document.addEventListener('focusin',e => {
    if (!choices.hidden && !e.target.closest('.map-choices,.layer-toggle')) layerMenu(false);
  });
  document.addEventListener('keydown',e => {
    if (!choices.hidden && e.key==='Escape') {
      layerMenu(false);
      switcher.focus();
    }
  });
  // Native dialogs manage focus, Escape, and interactions outside the open study.
  function show(panel) {
    panel.showModal();
    panel.scrollTop = 0;
    motion(panel, [{opacity:0,transform:'translateY(26px) scale(.98)'},{opacity:1,transform:'none'}],400);
  }
  function hide(panel) {
    if (!panel.open) return;
    const transition = motion(panel,[{opacity:1},{opacity:0,transform:'translateY(10px) scale(.99)'}],165);
    if (!transition) panel.close();
    else transition.onfinish = () => panel.close();
  }
  const credits = one('#sources');
  one('.credits-open').addEventListener('click', () => show(credits));
  for (const panel of [map,detail,credits]) {
    one('.dismiss',panel).addEventListener('click', () => hide(panel));
    panel.addEventListener('click', e => { if (e.target === panel) hide(panel); });
    panel.addEventListener('cancel', e => { e.preventDefault(); hide(panel); });
  }
  const points = all('.pin', map);
  const areas = all('.area-list article',map);
  function choosePoint(index) {
    points.forEach((point,n) => {
      point.setAttribute('aria-pressed',String(n === index));
      areas[n].hidden = n !== index;
    });
  }
  points.forEach((el,n) => el.addEventListener('click', () => choosePoint(n)));
  let returnToMap = false;
  const cards = all('.project');
  const topics = all('article', studies);
  function restore() {
    const a = drawer.firstElementChild;
    if (!a) return;
    one('h2',a).removeAttribute('id');
    studies.append(a);
  }
  detail.addEventListener('close',() => {
    if (detail.open) return;
    restore();
    if (returnToMap) {
      returnToMap = false;
      show(map);
    }
  });
  one('.map-open').addEventListener('click', () => show(map));
  one('.return-map').addEventListener('click', () => {
    const n = topics.indexOf(drawer.firstElementChild);
    choosePoint([0,1,2,1,0,0,0][n]);
    returnToMap = true;
    hide(detail);
  });
  all('[data-case]').forEach(link => link.addEventListener('click',e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const topic = topics.find(a => a.id === 'case-' + link.dataset.case);
    if (!topic || !detail.showModal) return;
    e.preventDefault();
    if (map.open) map.close();
    restore();
    drawer.append(topic);
    one('h2',topic).id = 'case-heading';
    show(detail);
  }));
  function openCitation(paper) {
    if (map.open) map.close();
    if (detail.open) detail.close();
    if (paper.hidden) filterPapers('All');
    paper.open = true;
    one('summary',paper).focus({preventScroll:true});
    paper.scrollIntoView({block:'start'});
  }
  all('a[href^="#paper-"]').forEach(a => a.addEventListener('click', e => {
    const paper = papers.find(p => '#' + p.id === a.hash);
    if (paper) {
      e.preventDefault();
      openCitation(paper);
    }
  }));

  const activeLinks = all('a',menu);
  const chapters = all('main > section');
  const progress = one('.progress');
  let ticking = false;
  let active;
  function update() {
    ticking = false;
    const total = Math.max(1,root.scrollHeight - innerHeight);
    const pct = Math.max(0,Math.min(1,scrollY / total));
    const line = Math.min(innerHeight * .35,235);
    let section = chapters[0];
    for (const chapter of chapters) if (chapter.getBoundingClientRect().top <= line) section = chapter;
    if (pct > .997) section = chapters[chapters.length-1];
    if (section !== active) {
      active = section;
      for (const link of activeLinks) {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    progress.style.transform = 'scaleX(' + pct + ')';
  }
  function schedule() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',() => {
    if (innerWidth > 940 && menu.classList.contains('open')) toggleMenu(false);
    schedule();
  },{passive:true});
  window.addEventListener('load',schedule);
  if (typeof detail.showModal === 'function') root.classList.add('ready');
  schedule();

  if ('IntersectionObserver' in window && !reduce.matches) {
    // Nothing depends on these animations for visibility.
    const observer = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) if (isIntersecting) {
        observer.unobserve(target);
        const offset = cards.indexOf(target);
        reveal(target,offset > 0 && innerWidth > 760 ? offset * 60 : 0);
      }
    }, { threshold: .06 });
    all('.section-top, .project:not(.extra), .role, .station, .bio, .credentials, #contact .wrap').forEach(el=>observer.observe(el));
  }

  const halo = one('.halo');
  let cursorFrame;
  function track(e) {
    if (e.pointerType !== 'mouse' || !fine.matches || reduce.matches) return;
    const over = Boolean(e.target.closest('a,button,summary'));
    cancelAnimationFrame(cursorFrame);
    cursorFrame = requestAnimationFrame(() => {
      halo.classList.add('shown');
      halo.classList.remove('out');
      halo.classList.toggle('over',over);
      halo.style.transform = 'translate3d('+(e.clientX-17)+'px,'+(e.clientY-17)+'px,0) scale('+(over?1.22:1)+')';
    });
  }
  if (fine.matches) {
    window.addEventListener('pointermove',track,{passive:true});
    root.addEventListener('pointerleave',() => halo.classList.add('out'));
    window.addEventListener('blur',() => halo.classList.add('out'));
  }
  document.addEventListener('pointerdown',e => {
    if (reduce.matches || e.button !== 0 || !Element.prototype.animate) return;
    const el = e.target.closest('.btn,.filters button,.switch,.dismiss,.map-open,.copy,.return-map');
    if (!el) {
      if (fine.matches) motion(halo,[{opacity:.3,scale:'.6'},{opacity:1,scale:'1'}],320);
      return;
    }
    const wave = document.createElement('span');
    wave.className = 'ripple';
    wave.setAttribute('aria-hidden','true');
    const rect = el.getBoundingClientRect();
    const origin = 'translate('+(e.clientX-rect.x-5)+'px,'+(e.clientY-rect.y-5)+'px) ';
    el.append(wave);
    const anim = wave.animate([{transform:origin+'scale(0)',opacity:.26},{transform:origin+'scale(46)',opacity:0}],{duration:570,easing:'ease-out'});
    anim.onfinish = () => wave.remove();
  }, {passive:true});

  const target = cards.find(el=>el.hash === location.hash);
  if (target && root.classList.contains('ready')) target.click();
  const paper = papers.find(el => '#'+el.id === location.hash);
  if (paper) openCitation(paper);
})();
