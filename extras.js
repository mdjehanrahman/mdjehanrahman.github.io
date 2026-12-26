'use strict';
// Three small things shared by every page: the corner frame that answers a tap, the card that
// opens from the name in the header, and email links that open the mail app on a phone.
(() => {
  const one = (q,p = document) => p.querySelector(q);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer:coarse)');
  const frame = one('.halo');

  // Phones have a mail app, so Gmail's web address becomes a normal email link there.
  if (touch.matches) document.querySelectorAll('a[href^="https://mail.google.com/mail/"]').forEach(a => {
    a.href = 'mailto:jehan.research@gmail.com';
    a.removeAttribute('target');
    a.title = 'Send an email';
  });

  if (frame) {
    const LIVE = 'a,button,summary,[role=button],label,input,textarea,select';
    const STILL = '.paper,.role,.shelf-item,.post-card,figure,.portrait,.peek,.stage,img,h1,h2,h3,li,dl,p';
    let press = null, timer = 0, show = null;
    function around(el) {
      const pic = el.matches('.project') ? one('.cover',el) : el.matches('.post-card') ? one('.post-thumb',el) || el : el;
      const r = pic.getBoundingClientRect(), pad = Math.min(8,Math.max(5,r.height * .12));
      const left = Math.max(5,r.left - pad), top = Math.max(5,r.top - pad);
      return {left,top,width:Math.min(innerWidth - 5,r.right + pad) - left,height:Math.min(innerHeight - 5,r.bottom + pad) - top};
    }
    function answer(p) {
      const el = p.el.closest(LIVE) || p.el.closest(STILL);
      if (!el || !el.isConnected) return;
      const b = around(el);
      if (b.width < 8 || b.height < 8) return;
      // A window that is open sits above the page, so the frame moves into it.
      const host = el.closest('dialog[open]') || document.body;
      if (frame.parentNode !== host) host.append(frame);
      const at = (x,y,w,h,opacity,offset) => ({transform:'translate(' + x + 'px,' + y + 'px)',width:w + 'px',height:h + 'px',opacity,offset});
      if (show) show.cancel();
      const full = (o,when) => at(b.left,b.top,b.width,b.height,o,when);
      show = frame.animate([calm.matches ? full(0,0) : {...at(p.x - 14,p.y - 14,28,28,.3,0),easing:'cubic-bezier(.2,.8,.2,1)'},full(1,.26),full(1,.78),full(0,1)],{duration:820});
    }
    const drop = () => { clearTimeout(timer); press = null; };
    addEventListener('touchstart',e => {
      drop();
      if (e.touches.length !== 1 || !e.target.closest) return;
      const t = e.touches[0];
      press = {x:t.clientX,y:t.clientY,el:e.target};
      timer = setTimeout(() => { if (press) { answer(press); press = null; } },90);
    },{passive:true});
    // A finger that travels is scrolling, and scrolling shows nothing.
    addEventListener('touchmove',e => {
      const t = e.changedTouches[0];
      if (press && Math.hypot(t.clientX - press.x,t.clientY - press.y) > 7) drop();
    },{passive:true});
    addEventListener('touchcancel',drop,{passive:true});
    addEventListener('touchend',() => { const p = press; drop(); if (p) answer(p); },{passive:true});
    addEventListener('scroll',() => { if (show && show.playState === 'running') show.playbackRate = 4; },{passive:true});
  }

  const brand = one('.mast .brand'), card = one('#me-card');
  if (brand && card) {
    let wait = 0;
    const place = () => { card.style.left = Math.max(12,Math.min(innerWidth - card.offsetWidth - 12,brand.getBoundingClientRect().left - 6)) + 'px'; };
    const open = state => {
      clearTimeout(wait);
      if (state === card.classList.contains('open')) return;
      if (state) place();
      card.classList.toggle('open',state);
      brand.setAttribute('aria-expanded',String(state));
    };
    const later = (state,ms) => { clearTimeout(wait); wait = setTimeout(() => open(state),ms); };
    brand.setAttribute('aria-controls','me-card');
    brand.setAttribute('aria-expanded','false');
    for (const el of [brand,card]) {
      el.addEventListener('pointerenter',e => { if (e.pointerType === 'mouse') later(true,110); });
      el.addEventListener('pointerleave',e => { if (e.pointerType === 'mouse') later(false,260); });
    }
    brand.addEventListener('focus',() => { if (brand.matches(':focus-visible')) open(true); });
    document.addEventListener('focusin',e => { if (e.target !== brand && !card.contains(e.target)) open(false); });
    let kind = 'mouse';
    brand.addEventListener('pointerdown',e => { kind = e.pointerType; });
    // On a touch screen the first tap opens the card and the second one goes home.
    brand.addEventListener('click',e => { if (kind !== 'mouse' && !card.classList.contains('open')) { e.preventDefault(); open(true); } else open(false); });
    document.addEventListener('click',e => { if (!e.target.closest('#me-card,.mast .brand')) open(false); });
    document.addEventListener('keydown',e => { if (e.key === 'Escape') open(false); });
    addEventListener('scroll',() => { if (kind !== 'mouse') open(false); },{passive:true});
  }
})();
