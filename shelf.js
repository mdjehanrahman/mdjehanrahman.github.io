'use strict';
// Lists what the owner has shared on the Achievements, Hobbies and Resources pages. The entries
// live in one .json file for each page. Large files come from this repository's GitHub releases.
(() => {
  const place = document.querySelector('[data-shelf]');
  if (!place) return;
  const KIND = place.dataset.shelf, REPO = 'mdjehanrahman/mdjehanrahman.github.io';
  const API = 'https://api.github.com/repos/' + REPO, RAW = 'https://raw.githubusercontent.com/' + REPO + '/main/';
  const FRESH = 5 * 60 * 1000, bar = document.querySelector('#topics');
  let items = [], topic = '';
  const el = (tag,name,text) => {
    const n = document.createElement(tag);
    if (name) n.className = name;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const when = d => new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  const weight = n => n >= 1048576 ? (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB' : Math.max(1,Math.round(n / 1024)) + ' KB';
  const ending = name => (/\.([a-z0-9]{1,5})$/i.exec(name) || ['',''])[1].toUpperCase();
  const picture = f => /\.(jpe?g|png|webp|gif)$/i.test(f.path || '');
  const good = f => f && typeof f.name === 'string' && (/^files\/[\w.-]+$/.test(f.path || '') || /^https:\/\/github\.com\/mdjehanrahman\//.test(f.url || ''));
  function words(text) {
    const box = el('div','shelf-text');
    for (const part of String(text || '').split(/\n\s*\n/)) {
      if (!part.trim()) continue;
      const p = el('p');
      part.trim().split(/(https?:\/\/[^\s<>"]+)/).forEach((bit,n) => {
        if (n % 2) { const a = el('a','',bit); a.href = bit; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a); }
        else bit.split('\n').forEach((line,k) => { if (k) p.append(el('br')); p.append(line); });
      });
      box.append(p);
    }
    return box;
  }
  function file(f,isNew) {
    const a = el('a','file');
    // The website needs a minute to publish a new file, so until then it comes from GitHub directly.
    a.href = f.url || (isNew ? RAW : '') + f.path;
    a.download = f.name;
    const name = el('span','file-name');
    name.append(el('b','',f.name),el('small','',weight(f.size || 0)));
    a.append(el('span','file-type',ending(f.name) || 'FILE'),name,el('span','file-get','Download'));
    return a;
  }
  function entry(item) {
    const box = el('article','shelf-item'), isNew = Date.now() - new Date(item.date) < FRESH;
    box.id = 'item-' + item.id;
    const head = el('div','post-facts'), time = el('time','',when(item.date));
    time.dateTime = item.date;
    head.append(time);
    if (item.topic) head.append(el('span','',item.topic));
    box.append(head,el('h2','',item.title));
    if (item.text) box.append(words(item.text));
    const files = (item.files || []).filter(good), pics = files.filter(picture);
    if (pics.length) {
      const row = el('div','shelf-pics' + (pics.length === 1 ? ' single' : ''));
      for (const f of pics) {
        const a = el('a'), img = el('img');
        a.href = (isNew ? RAW : '') + f.path; a.target = '_blank'; a.rel = 'noopener';
        a.setAttribute('aria-label','Open the picture ' + f.name);
        img.alt = item.title; img.loading = 'lazy'; img.decoding = 'async';
        img.addEventListener('error',() => { if (!img.src.startsWith(RAW)) img.src = RAW + f.path; });
        img.src = a.href;
        a.append(img); row.append(a);
      }
      box.append(row);
    }
    if (files.length) {
      const list = el('div','files');
      files.forEach(f => list.append(file(f,isNew)));
      box.append(list);
    }
    if (!item.release) document.dispatchEvent(new CustomEvent('shelf-entry',{detail:{item,box}}));
    return box;
  }
  function draw() {
    const topics = [...new Set(items.map(i => i.topic).filter(Boolean))];
    if (bar) {
      bar.hidden = topics.length < 2;
      bar.replaceChildren(...['',...topics].map(t => {
        const b = el('button','',t || 'Everything');
        b.type = 'button'; b.setAttribute('aria-pressed',String(t === topic));
        b.addEventListener('click',() => { topic = t; draw(); });
        return b;
      }));
    }
    const chosen = items.filter(i => !topic || i.topic === topic);
    if (!chosen.length && KIND === 'achievements') return place.replaceChildren();
    if (!chosen.length) {
      const note = el('div','post-note');
      note.append(el('h2','',KIND === 'hobbies' ? 'The shelf is waiting' : 'Nothing to download yet'),
        el('p','',KIND === 'hobbies' ? 'Notes, pictures and files from my free time will appear here.' : 'Apps, documents and data will appear here, each with a short description.'));
      return place.replaceChildren(note);
    }
    place.replaceChildren(...chosen.map(entry));
  }
  async function load() {
    const key = 'shelf-' + KIND;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* No saved copy. */ }
    if (saved && Date.now() - saved.time < 3 * 60 * 1000) return saved.items;
    let list;
    try {
      const a = await fetch(API + '/contents/' + KIND + '.json?ref=main',{headers:{Accept:'application/vnd.github.raw+json'}});
      if (!a.ok) throw new Error(a.status);
      list = await a.json();
    } catch {
      // GitHub limits how often one visitor may ask. The website's own copy is a few minutes older at most.
      const b = await fetch(KIND + '.json',{cache:'no-cache'});
      if (!b.ok) { if (saved) return saved.items; throw new Error(b.status); }
      list = await b.json();
    }
    if (KIND === 'resources') try {
      const r = await fetch(API + '/releases?per_page=50');
      if (r.ok) for (const rel of await r.json()) if (!rel.draft && rel.assets.length) list.push({id:'r' + rel.id,release:true,title:rel.name || rel.tag_name,
        text:rel.body || '',date:rel.published_at,files:rel.assets.map(x => ({name:x.name,size:x.size,url:x.browser_download_url}))});
    } catch { /* The smaller files still show. */ }
    list.sort((a,b) => new Date(b.date) - new Date(a.date));
    keep(list);
    return list;
  }
  const keep = list => { try { localStorage.setItem('shelf-' + KIND,JSON.stringify({time:Date.now(),items:list})); } catch { /* Too large to save. */ } };
  document.addEventListener('shelf-added',e => { items.unshift(e.detail); topic = ''; keep(items); draw(); });
  document.addEventListener('shelf-removed',e => { items = items.filter(i => i.id !== e.detail); keep(items); draw(); });
  document.addEventListener('desk-ready',() => { if (items.length) draw(); });
  load().then(list => { items = list; draw(); }).catch(() => {
    const note = el('div','post-note');
    note.append(el('h2','','This page didn’t load'),el('p','','Check your connection and reload the page.'));
    place.replaceChildren(note);
  });
})();
