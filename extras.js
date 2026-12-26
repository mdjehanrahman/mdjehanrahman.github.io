'use strict';
// Three small things shared by every page: the small dot that answers a tap, the card that
// opens from the name in the header, and email links that open the mail app on a phone.
(() => {
  const one = (q,p = document) => p.querySelector(q);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer:coarse)');

  // Phones have a mail app, so Gmail's web address becomes a normal email link there.
  if (touch.matches) document.querySelectorAll('a[href^="https://mail.google.com/mail/"]').forEach(a => {
    a.href = 'mailto:jehan.research@gmail.com';
    a.removeAttribute('target');
    a.title = 'Send an email';
  });

  // A tap answers with one small soft dot under the finger, and nothing else. Links and
  // buttons also give a very short tick on phones that can vibrate.
  if (touch.matches) {
    const dot = document.createElement('i');
    dot.className = 'tap';
    dot.setAttribute('aria-hidden','true');
    document.body.append(dot);
    let press = null, show = null;
    addEventListener('touchstart',e => {
      const t = e.touches[0];
      press = e.touches.length === 1 && e.target.closest ? {x:t.clientX,y:t.clientY,el:e.target,time:e.timeStamp} : null;
    },{passive:true});
    addEventListener('touchmove',e => {
      const t = e.changedTouches[0];
      if (press && Math.hypot(t.clientX - press.x,t.clientY - press.y) > 8) press = null;
    },{passive:true});
    addEventListener('touchcancel',() => { press = null; },{passive:true});
    addEventListener('touchend',e => {
      const p = press;
      press = null;
      if (!p || e.timeStamp - p.time > 600) return;
      const host = p.el.closest('dialog[open]') || document.body;
      if (dot.parentNode !== host) host.append(dot);
      if (show) show.cancel();
      const at = 'translate(' + (p.x - 13) + 'px,' + (p.y - 13) + 'px) ';
      show = dot.animate([{transform:at + 'scale(' + (calm.matches ? 1 : .45) + ')',opacity:.42},{transform:at + 'scale(1)',opacity:0}],{duration:260,easing:'ease-out'});
      if (navigator.vibrate && p.el.closest('a,button,summary')) navigator.vibrate(7);
    },{passive:true});
  }

  const brand = one('.mast .brand'), card = one('#me-card');
  if (brand && card) {
    let wait = 0;
    const place = () => { card.style.left = Math.max(12,Math.min(document.documentElement.clientWidth - card.offsetWidth - 12,brand.getBoundingClientRect().left - 6)) + 'px'; };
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
