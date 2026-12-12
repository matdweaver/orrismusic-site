// orrismusic.com: the example issue's small interactions. Progressive: without this file every
// section still reads (pages stack, card notes hidden behind a button, first Ask answer shown).
// No analytics, no requests.
document.documentElement.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 02 · the pager
document.querySelectorAll('[data-pager]').forEach((pager) => {
  const track = pager.querySelector('.pager-track');
  const pages = [...track.children];
  const folio = pager.querySelector('[data-folio]');
  const prev = pager.querySelector('[data-prev]');
  const next = pager.querySelector('[data-next]');
  const names = pages.map((p, i) => (i === 0 ? 'Contents' : i === pages.length - 1 ? 'End' : `${String(i).padStart(2, '0')} / ${String(pages.length - 2).padStart(2, '0')}`));
  let index = 0;
  const current = () => Math.round(track.scrollLeft / (pages[1].offsetLeft - pages[0].offsetLeft || 1));
  const show = (i) => {
    index = Math.max(0, Math.min(pages.length - 1, i));
    track.scrollTo({ left: pages[index].offsetLeft - pages[0].offsetLeft, behavior: still ? 'auto' : 'smooth' });
    update();
  };
  const update = () => {
    folio.textContent = names[index];
    prev.disabled = index === 0;
    next.disabled = index === pages.length - 1;
  };
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  track.addEventListener('scroll', () => { const i = current(); if (i !== index) { index = i; update(); } }, { passive: true });
  pager.tabIndex = 0;
  pager.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
  });
  update();
});

// 03 · the record card turns over
document.querySelectorAll('[data-card]').forEach((card) => {
  card.addEventListener('click', () => card.setAttribute('aria-expanded', card.getAttribute('aria-expanded') !== 'true'));
});

// 05 · Ask chips set a pre-written example answer; nothing is sent
document.querySelectorAll('[data-ask]').forEach((ask) => {
  const chips = ask.querySelectorAll('[data-chip]');
  const answers = ask.querySelectorAll('[data-answer]');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-selected', c === chip));
    answers.forEach((a) => { a.hidden = a.dataset.answer !== chip.dataset.chip; });
  }));
});

// 06 · the phone's screen steps with the beat in view (one step, no glide)
const beats = document.querySelectorAll('[data-beat]');
const screens = document.querySelectorAll('[data-scr]');
if (beats.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const n = e.target.dataset.beat;
      beats.forEach((b) => b.classList.toggle('on', b === e.target));
      screens.forEach((s) => { s.hidden = s.dataset.scr !== n; });
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  beats.forEach((b) => io.observe(b));
  beats[0].classList.add('on');
}

// 08 · what's yours / what's Orris's
document.querySelectorAll('[data-toggles]').forEach((group) => {
  const page = document.querySelector('[data-recpage]');
  group.querySelectorAll('[data-show]').forEach((btn) => btn.addEventListener('click', () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    group.querySelectorAll('[data-show]').forEach((b) => b.setAttribute('aria-pressed', b === btn && on));
    page.classList.remove('show-yours', 'show-orris');
    if (on) page.classList.add(`show-${btn.dataset.show}`);
  }));
});

// 07 · visualizer clips play only when pressed (no autoplay; nothing moves on its own)
document.querySelectorAll('[data-video]').forEach((fig) => {
  const video = fig.querySelector('video');
  const btn = fig.querySelector('.viz-play');
  const label = btn.getAttribute('aria-label');
  btn.addEventListener('click', () => {
    if (video.paused) { video.play(); btn.textContent = '❚❚'; btn.setAttribute('aria-label', label.replace('Play', 'Pause')); }
    else { video.pause(); btn.textContent = '▶'; btn.setAttribute('aria-label', label); }
  });
});
