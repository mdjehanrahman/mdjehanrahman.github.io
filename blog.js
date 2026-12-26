'use strict';
// Posts are the issues that the site's owner writes in this GitHub repository.
// GitHub returns them as clean HTML. Issues written by anyone else never appear here.
(() => {
  const OWNER = 'mdjehanrahman', REPO = 'mdjehanrahman.github.io';
  const API = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/issues?state=open&per_page=100&sort=created&creator=' + OWNER;
  const KEEP = 5 * 60 * 1000;
  const one = (query,parent = document) => parent.querySelector(query);
  const root = document.documentElement;
  const page = one('#blog-page'), latest = one('#latest-posts');

  function el(tag,name,text) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function safe(html) {
    // GitHub already cleans the HTML. This pass repairs picture links that would expire.
    const doc = new DOMParser().parseFromString(html || '','text/html');
    doc.querySelectorAll('script,style,iframe,form,object,embed,link,meta').forEach(n => n.remove());
    const lasting = url => {
      const hit = /private-user-images\.githubusercontent\.com\/.*?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/.exec(url || '');
      return hit ? 'https://github.com/user-attachments/assets/' + hit[1] : url;
    };
    doc.querySelectorAll('img,video,source').forEach(n => {
      if (n.src) n.setAttribute('src',lasting(n.getAttribute('src')));
      if (n.tagName === 'IMG') { n.loading = 'lazy'; n.decoding = 'async'; }
      if (n.tagName === 'VIDEO') n.controls = true;
    });
    doc.querySelectorAll('a').forEach(a => {
      a.setAttribute('href',lasting(a.getAttribute('href') || '#'));
      if (/^https?:/.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      const only = a.children.length === 1 && a.firstElementChild.tagName === 'IMG' && !a.textContent.trim();
      if (only) a.replaceWith(a.firstElementChild);
    });
    return doc.body;
  }
  function shape(issue) {
    const body = safe(issue.body_html), image = one('img',body);
    const text = [...body.querySelectorAll('p')].map(p => p.textContent.trim()).filter(Boolean).join(' ') || body.textContent.trim();
    const words = body.textContent.trim().split(/\s+/).filter(Boolean).length;
    return {id:issue.number,title:issue.title,date:issue.created_at,labels:(issue.labels || []).map(l => l.name),
      html:issue.body_html,cover:image ? image.getAttribute('src') : '',alt:image ? image.alt : '',
      excerpt:text.length > 190 ? text.slice(0,190).replace(/\s+\S*$/,'') + '…' : text,minutes:Math.max(1,Math.round(words / 200))};
  }
  async function load() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem('posts')); } catch { /* No saved copy. */ }
    if (saved && Date.now() - saved.time < KEEP && !location.search.includes('fresh')) return saved.posts;
    try {
      const answer = await fetch(API,{headers:{Accept:'application/vnd.github.full+json'}});
      if (!answer.ok) throw new Error(answer.status);
      const posts = (await answer.json()).filter(i => !i.pull_request && i.user && i.user.login.toLowerCase() === OWNER).map(shape);
      try { localStorage.setItem('posts',JSON.stringify({time:Date.now(),posts})); } catch { /* Too large to save. */ }
      return posts;
    } catch (error) {
      if (saved) return saved.posts;
      throw error;
    }
  }
  const when = date => new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  function facts(post) {
    const row = el('p','post-facts'), time = el('time','',when(post.date));
    time.dateTime = post.date;
    row.append(time,el('span','',post.minutes + ' min read'));
    return row;
  }
  function card(post,level) {
    const link = el('a','post-card' + (post.cover ? ' has-cover' : ''));
    link.href = 'blog.html?post=' + post.id;
    if (post.cover) {
      const cover = el('div','post-cover'), frame = el('div','post-thumb'), img = el('img');
      img.src = post.cover; img.alt = ''; img.loading = 'lazy';
      frame.append(img); cover.append(frame); link.append(cover);
    }
    const words = el('div','post-words');
    words.append(facts(post),el(level,'',post.title),el('p','',post.excerpt));
    link.append(words);
    return link;
  }
  function note(place,title,text,link) {
    const box = el('div','post-note');
    box.append(el('h3','',title),el('p','',text));
    if (link) { const a = el('a','btn secondary',link[0]); a.href = link[1]; box.append(a); }
    place.replaceChildren(box);
  }
  const failed = place => note(place,'The posts didn’t load','Check your connection and reload the page. The posts can also be read on GitHub.',['Read on GitHub','https://github.com/' + OWNER + '/' + REPO + '/issues']);
  const ready = () => document.dispatchEvent(new Event('posts-ready'));

  if (latest) {
    const fill = () => load().then(posts => {
      if (!posts.length) return note(latest,'The first post is on its way','New writing will appear here.');
      latest.replaceChildren(...posts.slice(0,3).map(p => card(p,'h3')));
      ready();
    }).catch(() => failed(latest));
    new IntersectionObserver((seen,watch) => { if (seen.some(e => e.isIntersecting)) { watch.disconnect(); fill(); } },{rootMargin:'700px'}).observe(latest);
  }
  if (!page) return;

  // The home page has its own menu and theme code. This is the short version for the blog.
  root.classList.add('ready');
  const mode = one('.mode'), menu = one('#navigation'), burger = one('#burger');
  function theme(day) {
    root.classList.toggle('day',day);
    const label = day ? 'Switch to dark mode' : 'Switch to light mode';
    mode.setAttribute('aria-label',label); mode.title = label;
    one('meta[name="theme-color"]').content = day ? '#ffffff' : '#080807';
  }
  theme(root.classList.contains('day'));
  mode.addEventListener('click',() => {
    const day = !root.classList.contains('day');
    theme(day);
    try { localStorage.setItem('view',day ? 'light' : 'dark'); } catch { /* The choice lasts for this visit. */ }
  });
  function open(state) {
    menu.classList.toggle('open',state);
    burger.setAttribute('aria-expanded',String(state));
    burger.setAttribute('aria-label',state ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click',() => open(!menu.classList.contains('open')));
  document.addEventListener('click',e => { if (!e.target.closest('#burger,#navigation')) open(false); });
  document.addEventListener('keydown',e => { if (e.key === 'Escape') open(false); });

  const list = one('#post-list'), article = one('#post');
  if (!list) return;
  const wanted = Number(new URLSearchParams(location.search).get('post'));
  let current = [];
  document.addEventListener('post-sent',e => {
    current = [shape(e.detail),...current];
    try { localStorage.setItem('posts',JSON.stringify({time:Date.now(),posts:current})); } catch { /* Too large to save. */ }
    list.replaceChildren(...current.map(p => card(p,'h2')));
    ready();
  });
  load().then(posts => {
    current = posts;
    if (!wanted) {
      if (!posts.length) return note(list,'The first post is on its way','New writing will appear here. Until then, the projects and papers are on the home page.',['See the projects','index.html#research']);
      const topics = [...new Set(posts.flatMap(p => p.labels))];
      const show = topic => {
        list.replaceChildren(...posts.filter(p => !topic || p.labels.includes(topic)).map(p => card(p,'h2')));
        ready();
      };
      if (topics.length > 1) {
        const bar = one('#topics');
        ['',...topics].forEach(topic => {
          const b = el('button','',topic || 'All posts');
          b.type = 'button'; b.setAttribute('aria-pressed',String(!topic));
          b.addEventListener('click',() => { [...bar.children].forEach(x => x.setAttribute('aria-pressed',String(x === b))); show(topic); });
          bar.append(b);
        });
        bar.hidden = false;
      }
      return show('');
    }
    one('.blog-hero').hidden = true;
    list.hidden = true;
    article.hidden = false;
    const n = posts.findIndex(p => p.id === wanted), post = posts[n];
    if (!post) return note(article,'This post isn’t here any more','It may have been taken down. Every current post is on the blog page.',['See all posts','blog.html']);
    document.title = post.title + ', Muhammad Jehan Rahman';
    const head = el('header','post-head'), body = el('div','post-body');
    const back = el('a','post-back','All posts');
    back.href = 'blog.html';
    head.append(back,el('h1','',post.title),facts(post));
    body.append(...safe(post.html).childNodes);
    const next = el('nav','post-next');
    next.setAttribute('aria-label','More posts');
    [[posts[n + 1],'Older post'],[posts[n - 1],'Newer post']].forEach(([p,label]) => {
      if (!p) return;
      const a = el('a');
      a.href = 'blog.html?post=' + p.id;
      a.append(el('span','',label),el('strong','',p.title));
      next.append(a);
    });
    article.replaceChildren(head,body,next);
  }).catch(() => { list.hidden = false; article.hidden = true; failed(list); });
})();
