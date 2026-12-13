// orrismusic.com: the example issue's pager. Progressive: without this file the pages still swipe. No analytics, no requests.
document.documentElement.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The cover is page one of the example issue; Turn the page and the arrows page through it.
document.querySelectorAll('[data-pager]').forEach((pager) => {
  const track = pager.querySelector('.pager-track');
  const pages = [...track.children];
  const folio = pager.querySelector('[data-folio]');
  const prev = pager.querySelector('[data-prev]');
  const next = pager.querySelector('[data-next]');
  const turn = document.querySelector('[data-turn]');
  const total = String(pages.length - 1).padStart(2, '0');
  const names = pages.map((_, i) => (i === 0 ? 'Cover' : `${String(i).padStart(2, '0')} / ${total}`));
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
    if (turn) turn.firstChild.textContent = index === pages.length - 1 ? 'Back to the cover ' : index === 0 ? 'Open the example issue ' : 'Next page ';
  };
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  if (turn) turn.addEventListener('click', (e) => { e.preventDefault(); show(index === pages.length - 1 ? 0 : index + 1); });
  track.addEventListener('scroll', () => { const i = current(); if (i !== index) { index = i; update(); } }, { passive: true });
  pager.tabIndex = 0;
  pager.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
  });
  update();
});
