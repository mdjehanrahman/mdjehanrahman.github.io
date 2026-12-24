'use strict';
// The draft stays in this browser. Publishing opens GitHub, where the owner is signed in.
(() => {
  const one = q => document.querySelector(q);
  const title = one('#title'), text = one('#text'), state = one('#state'), count = one('#count');
  const NEW = 'https://github.com/mdjehanrahman/mdjehanrahman.github.io/issues/new';
  try {
    const draft = JSON.parse(localStorage.getItem('draft'));
    if (draft) { title.value = draft.title; text.value = draft.text; state.textContent = 'Your last draft is back.'; }
  } catch { /* No draft yet. */ }
  let timer;
  function changed() {
    const words = text.value.trim().split(/\s+/).filter(Boolean).length;
    count.textContent = words + (words === 1 ? ' word' : ' words');
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { localStorage.setItem('draft',JSON.stringify({title:title.value,text:text.value})); state.textContent = 'Draft saved in this browser.'; }
      catch { state.textContent = 'This browser can’t save drafts. Keep a copy of your text.'; }
    },400);
  }
  [title,text].forEach(box => box.addEventListener('input',changed));
  const marks = {bold:['**','**','bold text'],italic:['*','*','italic text'],heading:['\n## ','\n','Heading'],quote:['\n> ','\n','Quote'],list:['\n- ','\n','First point'],link:['[','](https://)','link text']};
  document.querySelectorAll('[data-mark]').forEach(b => b.addEventListener('click',() => {
    const [before,after,sample] = marks[b.dataset.mark], a = text.selectionStart, z = text.selectionEnd;
    const chosen = text.value.slice(a,z) || sample;
    text.setRangeText(before + chosen + after,a,z,'end');
    text.focus();
    text.setSelectionRange(a + before.length,a + before.length + chosen.length);
    changed();
  }));
  one('#publish').addEventListener('click',async () => {
    if (!title.value.trim() || !text.value.trim()) {
      state.textContent = title.value.trim() ? 'Write something before you publish.' : 'Add a title before you publish.';
      (title.value.trim() ? text : title).focus();
      return;
    }
    const full = NEW + '?title=' + encodeURIComponent(title.value) + '&body=' + encodeURIComponent(text.value);
    if (full.length < 6500) {
      window.open(full,'_blank','noopener');
      state.textContent = 'GitHub is open in a new tab. Press the green Create button there and the post goes live.';
      return;
    }
    // A long post doesn't fit in a link, so it travels on the clipboard.
    try {
      await navigator.clipboard.writeText(text.value);
      state.textContent = 'Your text is copied. In the GitHub tab, press Ctrl+V in the big box, then the green Create button.';
    } catch {
      text.focus(); text.select();
      state.textContent = 'Press Ctrl+C now to copy your text, then paste it into the big box on GitHub.';
    }
    window.open(NEW + '?title=' + encodeURIComponent(title.value),'_blank','noopener');
  });
  one('#clear').addEventListener('click',() => {
    if (!confirm('Clear this draft? Posts you have already published stay on the blog.')) return;
    title.value = text.value = '';
    try { localStorage.removeItem('draft'); } catch { /* Nothing was saved. */ }
    clearTimeout(timer);
    count.textContent = '0 words'; state.textContent = 'The draft is cleared.'; title.focus();
  });
  changed();
})();
