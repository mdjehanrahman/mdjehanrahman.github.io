'use strict';
// The owner's desk: a message box on the Achievements, Blog, Hobbies and Resources pages. Sending needs a GitHub
// access key that the owner makes once. The key stays in this browser and goes only to api.github.com.
// Visitors who open the desk cannot post, because GitHub refuses every request without that key.
(() => {
  const desk = document.querySelector('#desk');
  if (!desk) return;
  const KIND = desk.dataset.kind, OWNER = 'mdjehanrahman', NAME = 'mdjehanrahman.github.io';
  const API = 'https://api.github.com/repos/' + OWNER + '/' + NAME, SITE = 'https://' + NAME + '/', RAW = 'https://raw.githubusercontent.com/' + OWNER + '/' + NAME + '/main/';
  const MAX = 25 * 1048576;
  const NEWKEY = 'https://github.com/settings/personal-access-tokens/new?name=Website+desk&description=Lets+my+website+publish+posts+and+files&target_name=' + OWNER + '&expires_in=365&issues=write&contents=write';
  const SAY = {
    blog:{title:'New blog post',hint:'Write or paste your post here. The first line becomes the title.',done:'Your post is live.'},
    hobbies:{title:'New hobby post',hint:'Write or paste something here. The first line becomes the title.',done:'It’s on your Hobbies page.'},
    achievements:{title:'New achievement',hint:'What did you achieve? The first line becomes the title.',done:'It’s on your Achievements page.'},
    resources:{title:'New resource',hint:'Describe it: what it is, who it helps, how to use it.',done:'It’s on your Resources page.'}
  }[KIND];
  const TOPICS = ['Remote sensing','App development','Geospatial data science','Book reading','Other'];
  const el = (tag,name,text) => {
    const n = document.createElement(tag);
    if (name) n.className = name;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const icon = d => {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS,'svg'), p = document.createElementNS(NS,'path');
    for (const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) s.setAttribute(k,v);
    s.classList.add('icon'); p.setAttribute('d',d); s.append(p);
    return s;
  };
  const store = (key,value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key,value); return true; } catch { return false; } };
  const recall = key => { try { return localStorage.getItem(key); } catch { return null; } };
  let key = recall('desk-key') || '', files = [], busy = false;

  async function api(path,options = {}) {
    const a = await fetch(path.startsWith('https:') ? path : API + path,{method:options.method || 'GET',cache:'no-store',
      headers:{Accept:options.accept || 'application/vnd.github+json',Authorization:'Bearer ' + key,'X-GitHub-Api-Version':'2022-11-28'},
      body:options.body ? JSON.stringify(options.body) : undefined});
    if (!a.ok) { const e = new Error('GitHub ' + a.status); e.status = a.status; throw e; }
    return a.status === 204 ? null : a.json();
  }
  function why(e) {
    if (e.status === 401) return 'GitHub no longer accepts your key. It may have expired. Disconnect, then connect with a new one.';
    if (e.status === 403 || e.status === 404) return 'Your key isn’t allowed to do this. Make a new one for the ' + NAME + ' repository, with write access to Contents and Issues.';
    if (e.status === 422 || e.status === 413) return 'GitHub didn’t accept this file. It may be too large.';
    return 'It didn’t send. Check your connection and press Send again. Nothing you wrote is lost.';
  }

  /* ---------- Files ---------- */
  const PLAIN = /\.(jpe?g|png|webp|gif|pdf|zip|rar|7z|gz|exe|msi|apk|dmg|docx?|xlsx?|pptx?|csv|txt|mp3|m4a|wav|mp4|epub|gpkg|kmz|tif|tiff)$/i;
  function safeName(name) {
    const clean = name.normalize('NFKD').replace(/[^\w.-]+/g,'-').replace(/^[-_.]+|-+(?=\.)/g,'').slice(-70) || 'file';
    // Web pages and scripts are stored under a neutral ending, so they can be downloaded but never run here.
    return Date.now().toString(36) + '-' + clean + (PLAIN.test(clean) ? '' : '.bin');
  }
  const read = f => new Promise((yes,no) => {
    const r = new FileReader();
    r.onload = () => yes(String(r.result).split(',')[1] || '');
    r.onerror = () => no(new Error('read'));
    r.readAsDataURL(f);
  });
  function blob(content,progress) {
    return new Promise((yes,no) => {
      const x = new XMLHttpRequest();
      x.open('POST',API + '/git/blobs');
      x.setRequestHeader('Accept','application/vnd.github+json');
      x.setRequestHeader('Authorization','Bearer ' + key);
      x.upload.onprogress = e => { if (e.lengthComputable) progress(e.loaded / e.total); };
      x.onload = () => { if (x.status === 201) yes(JSON.parse(x.responseText).sha); else { const e = new Error('GitHub ' + x.status); e.status = x.status; no(e); } };
      x.onerror = () => no(new Error('network'));
      x.send(JSON.stringify({content,encoding:'base64'}));
    });
  }
  async function upload(say) {
    const sent = [];
    for (const [n,f] of files.entries()) {
      const label = 'Uploading ' + f.name + (files.length > 1 ? ' (' + (n + 1) + ' of ' + files.length + ')' : '');
      say(label + '…');
      const sha = await blob(await read(f),part => say(label + ', ' + Math.round(part * 100) + '%'));
      sent.push({sha,name:f.name,size:f.size,path:'files/' + safeName(f.name)});
    }
    return sent;
  }
  // Files and the page's list change together in one commit, so neither can go live without the other.
  async function commit(message,sent,change,removed = []) {
    for (let go = 0; ; go++) {
      const head = (await api('/git/ref/heads/main')).object.sha, base = (await api('/git/commits/' + head)).tree.sha;
      const tree = sent.map(f => ({path:f.path,mode:'100644',type:'blob',sha:f.sha})).concat(removed.map(path => ({path,mode:'100644',type:'blob',sha:null})));
      if (change) {
        let list = [];
        try { list = await api('/contents/' + KIND + '.json?ref=' + head,{accept:'application/vnd.github.raw+json'}); } catch (e) { if (e.status !== 404) throw e; }
        tree.push({path:KIND + '.json',mode:'100644',type:'blob',content:JSON.stringify(change(list),null,1) + '\n'});
      }
      const made = await api('/git/trees',{method:'POST',body:{base_tree:base,tree}});
      const next = await api('/git/commits',{method:'POST',body:{message,tree:made.sha,parents:[head]}});
      try { await api('/git/refs/heads/main',{method:'PATCH',body:{sha:next.sha}}); return; }
      catch (e) { if (go > 1 || ![409,422].includes(e.status)) throw e; }
    }
  }

  /* ---------- Writing ---------- */
  function split(text) {
    const lines = text.replace(/\r/g,'').trim().split('\n'), first = lines[0].replace(/^#+\s*/,'').replace(/\*\*/g,'').trim();
    if (first.length > 140) return [first.slice(0,110).replace(/\s+\S*$/,'') + '…',text.trim()];
    return [first,lines.slice(1).join('\n').trim()];
  }
  function writer() {
    const box = el('form','desk-box'), top = el('div','desk-top'), area = el('textarea'), state = el('p','desk-state'), row = el('div','desk-row');
    box.noValidate = true;
    const off = el('button','desk-link','Disconnect');
    off.type = 'button';
    off.addEventListener('click',() => { key = ''; store('desk-key',null); render(); });
    top.append(el('h2','',SAY.title),off);
    state.setAttribute('role','status');
    let name = null, topic = '';
    if (KIND === 'resources') {
      name = el('input'); name.type = 'text'; name.maxLength = 120; name.placeholder = 'Name of the app, document or data'; name.setAttribute('aria-label','Name'); name.autocomplete = 'off';
    }
    area.placeholder = SAY.hint; area.rows = 3; area.setAttribute('aria-label',KIND === 'resources' ? 'Description' : 'Your writing');
    const chips = el('div','topics');
    if (KIND === 'hobbies') {
      chips.setAttribute('role','group'); chips.setAttribute('aria-label','Hobby');
      TOPICS.forEach(t => {
        const b = el('button','',t); b.type = 'button'; b.setAttribute('aria-pressed','false');
        b.addEventListener('click',() => { topic = topic === t ? '' : t; [...chips.children].forEach(c => c.setAttribute('aria-pressed',String(c.textContent === topic))); });
        chips.append(b);
      });
    }
    const pick = el('input'); pick.type = 'file'; pick.multiple = true; pick.hidden = true;
    const clip = el('button','desk-clip'); clip.type = 'button';
    clip.append(icon('m20.5 11.5-8.6 8.6a5.4 5.4 0 0 1-7.7-7.7l8.9-8.8a3.6 3.6 0 0 1 5.1 5.1l-8.8 8.8a1.8 1.8 0 0 1-2.6-2.6l8-7.9'),el('span','',KIND === 'blog' ? 'Add pictures or files' : 'Add files'));
    clip.addEventListener('click',() => pick.click());
    const send = el('button','desk-send'); send.type = 'submit'; send.setAttribute('aria-label','Send');
    send.append(el('span','','Send'),icon('M21.5 2.5 10.8 13.2M21.5 2.5l-6.8 19-3.9-8.3-8.3-3.9z'));
    const chosen = el('ul','desk-files');
    row.append(clip,pick,el('span','desk-drop',matchMedia('(pointer:coarse)').matches ? '' : 'or drop them anywhere in this box'),send);
    box.append(top,...(name ? [name] : []),...(KIND === 'hobbies' ? [chips] : []),area,chosen,row,state);
    const say = text => { state.textContent = text; };
    function grow() { area.style.height = 'auto'; area.style.height = Math.min(innerHeight * .55,area.scrollHeight + 2) + 'px'; }
    function list() {
      chosen.replaceChildren(...files.map((f,n) => {
        const li = el('li'), x = el('button','','Remove'); x.type = 'button'; x.setAttribute('aria-label','Remove ' + f.name);
        x.addEventListener('click',() => { files.splice(n,1); list(); });
        li.append(el('span','',f.name + ' (' + (f.size / 1048576).toFixed(f.size < 1048576 ? 2 : 1) + ' MB)'),x);
        return li;
      }));
    }
    function take(more) {
      const big = [];
      for (const f of more) { if (f.size > MAX) big.push(f.name); else if (f.size) files.push(f); }
      list(); say('');
      if (name && !name.value && files.length) name.value = files[0].name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ');
      if (big.length) {
        say(big.join(', ') + (big.length > 1 ? ' are' : ' is') + ' larger than 25 MB. ');
        const a = el('a','','Upload it as a large file on GitHub');
        const title = name && name.value || big[0].replace(/\.[^.]+$/,'');
        a.href = 'https://github.com/' + OWNER + '/' + NAME + '/releases/new?target=main&tag=file-' + Date.now().toString(36) + '&title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(area.value.slice(0,3000));
        a.target = '_blank'; a.rel = 'noopener noreferrer';
        state.append(a,'. Drop the file there and press Publish release. It then appears on your Resources page by itself.');
      }
    }
    pick.addEventListener('change',() => { take(pick.files); pick.value = ''; });
    let over = 0;
    box.addEventListener('dragenter',e => { e.preventDefault(); over++; box.classList.add('over'); });
    box.addEventListener('dragover',e => e.preventDefault());
    box.addEventListener('dragleave',() => { if (--over <= 0) { over = 0; box.classList.remove('over'); } });
    box.addEventListener('drop',e => { e.preventDefault(); over = 0; box.classList.remove('over'); take(e.dataTransfer.files); });
    area.addEventListener('paste',e => { if (e.clipboardData.files.length) { e.preventDefault(); take(e.clipboardData.files); } });
    const DRAFT = 'desk-draft-' + KIND;
    area.value = recall(DRAFT) || '';
    area.addEventListener('input',() => { grow(); store(DRAFT,area.value); });
    area.addEventListener('keydown',e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); box.requestSubmit(); } });
    box.addEventListener('submit',async e => {
      e.preventDefault();
      if (busy) return;
      const text = area.value.trim();
      if (name && !name.value.trim()) { say('Give it a name first.'); name.focus(); return; }
      if (name && !files.length) { say('Add a file first.'); clip.focus(); return; }
      if (!text && !files.length) { say('Write something first.'); area.focus(); return; }
      busy = true; box.classList.add('busy'); send.disabled = true;
      try {
        const [title,body] = name ? [name.value.trim(),text] : text ? split(text) : [files[0].name.replace(/\.[^.]+$/,''),''];
        const sent = await upload(say);
        say('Publishing…');
        const link = f => /\.(jpe?g|png|webp|gif)$/i.test(f.path) ? '![' + f.name.replace(/[[\]]/g,'') + '](' + RAW + f.path + ')' : '[' + f.name.replace(/[[\]]/g,'') + '](' + SITE + f.path + ')';
        if (KIND === 'blog') {
          if (sent.length) await commit('Add files for a blog post',sent);
          const pics = sent.filter(f => link(f)[0] === '!'), rest = sent.filter(f => link(f)[0] !== '!');
          const full = [...pics.slice(0,1).map(link),body || (text && !sent.length ? title : ''),...pics.slice(1).map(link),...rest.map(link)].filter(Boolean).join('\n\n');
          const issue = await api('/issues',{method:'POST',accept:'application/vnd.github.full+json',body:{title,body:full}});
          document.dispatchEvent(new CustomEvent('post-sent',{detail:issue}));
        } else {
          const item = {id:Date.now().toString(36),title,text:body,date:new Date().toISOString(),files:sent.map(({name,size,path}) => ({name,size,path}))};
          if (topic) item.topic = topic;
          await commit('Add ' + title.slice(0,60),sent,all => [item,...all]);
          document.dispatchEvent(new CustomEvent('shelf-added',{detail:item}));
        }
        area.value = ''; if (name) name.value = ''; files = []; list(); store(DRAFT,null); grow();
        say(SAY.done + ' Other people see it within a few minutes.');
      } catch (error) { say(why(error)); }
      busy = false; box.classList.remove('busy'); send.disabled = false;
    });
    requestAnimationFrame(grow);
    return box;
  }

  /* ---------- Connecting ---------- */
  function connect() {
    const box = el('form','desk-box connect'), steps = el('ol'), label = el('label','','Your key'), input = el('input'), state = el('p','desk-state'), row = el('div','desk-row');
    box.noValidate = true;
    state.setAttribute('role','status');
    const link = el('a','','Open the key page on GitHub'); link.href = NEWKEY; link.target = '_blank'; link.rel = 'noopener noreferrer';
    const s1 = el('li'); s1.append(link,'. The name and permissions are already filled in.');
    const s2 = el('li'); s2.append('Under Repository access, choose ',el('b','','Only select repositories'),' and pick ',el('b','',NAME),'.');
    const s3 = el('li','','Press Generate token, copy the key and paste it below.');
    steps.append(s1,s2,s3);
    input.type = 'password'; input.id = 'desk-key'; label.htmlFor = 'desk-key'; input.autocomplete = 'off'; input.spellcheck = false;
    const go = el('button','desk-send'); go.type = 'submit'; go.append(el('span','','Connect'));
    row.append(input,go);
    box.append(el('h2','','Connect this browser once'),el('p','','Only Jehan can post here. After this one-time step, the Send button works on every page that has one, in this browser.'),steps,label,row,state,
      el('p','desk-small','The key is like a password for this website. It stays in this browser. Don’t connect on a shared computer.'));
    if (KIND === 'blog') { const a = el('a','','Write a post without a key'); a.href = 'write.html'; const p = el('p','desk-small'); p.append(a,'. You finish it on GitHub.'); box.append(p); }
    box.addEventListener('submit',async e => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) { state.textContent = 'Paste your key first.'; input.focus(); return; }
      state.textContent = 'Checking the key…'; go.disabled = true; key = value;
      try {
        const me = await api('https://api.github.com/user');
        if (me.login.toLowerCase() !== OWNER) throw Object.assign(new Error('other'),{other:true});
        await api('/git/ref/heads/main');
        store('desk-key',key);
        render();
        document.dispatchEvent(new Event('desk-ready'));
      } catch (error) {
        key = '';
        state.textContent = error.other ? 'This key belongs to another GitHub account.' : error.status ? 'GitHub didn’t accept this key. Copy the whole key and try again.' : 'Couldn’t reach GitHub. Check your connection.';
        go.disabled = false;
      }
    });
    return box;
  }
  function render() { desk.replaceChildren(key ? writer() : connect()); }
  function open(jump) {
    desk.hidden = false;
    if (!desk.firstChild) render();
    if (jump) { desk.scrollIntoView({block:'center'}); const first = desk.querySelector('textarea,input'); if (first) first.focus({preventScroll:true}); }
  }
  // A file dropped beside the box must not replace the page.
  ['dragover','drop'].forEach(n => addEventListener(n,e => { if (!desk.hidden) e.preventDefault(); }));
  document.querySelectorAll('.desk-open').forEach(a => a.addEventListener('click',e => { e.preventDefault(); open(true); }));
  if (key) open(false);
  if (location.hash === '#write') open(true);

  // The owner can take an entry down. The first press asks, the second one removes it.
  document.addEventListener('shelf-entry',e => {
    if (!key) return;
    const {item,box} = e.detail, b = el('button','desk-link remove','Remove this');
    b.type = 'button';
    let sure = false;
    b.addEventListener('click',async () => {
      if (!sure) { sure = true; b.textContent = 'Press again to remove it for good'; setTimeout(() => { if (sure) { sure = false; b.textContent = 'Remove this'; } },5000); return; }
      sure = false; b.disabled = true; b.textContent = 'Removing…';
      try {
        await commit('Remove ' + item.title.slice(0,60),[],all => all.filter(i => i.id !== item.id),(item.files || []).map(f => f.path));
        document.dispatchEvent(new CustomEvent('shelf-removed',{detail:item.id}));
      } catch (error) { b.disabled = false; b.textContent = 'It wasn’t removed. Try again'; }
    });
    box.append(b);
  });
})();
