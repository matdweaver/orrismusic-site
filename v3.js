// orrismusic.com v3: the Apple TV clips and the waitlist. Progressive: without this file the clips are
// stills with captions and the form opens an email. No analytics; the only request is the waitlist's own.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Apple TV: one large clip, the three names choose it. Plays only while on screen, never under
  // reduced motion (the poster frame stays), and loads nothing until it first plays (preload="none").
  document.querySelectorAll('[data-tvm]').forEach((tvm) => {
    const tabs = [...tvm.querySelectorAll('[role=tab]')];
    const clip = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
    let active = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    let visible = false;
    const sync = () => {
      tabs.forEach((t) => {
        const v = clip(t).querySelector('video');
        if (t === active && visible && !still.matches && !document.hidden) v.play().catch(() => {});
        else v.pause();
      });
    };
    const choose = (tab, focus) => {
      if (tab === active) return;
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        clip(t).classList.toggle('on', on);
      });
      clip(active).querySelector('video').pause();
      active = tab;
      const v = clip(tab).querySelector('video');
      if (v.readyState > 0) v.currentTime = 0;
      if (focus) tab.focus();
      sync();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => choose(t));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        choose(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
    tvm.querySelectorAll('.tvm-clip').forEach((f) => f.setAttribute('role', 'tabpanel'));
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.35 })
      .observe(tvm.querySelector('.tvm-stage'));
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
  });

  // ---- Waitlist. The provider's URL is the one attribute on <html>; until it's set, submit opens a
  // prefilled email to support@ and the after-submit line shows.
  const endpoint = document.documentElement.dataset.waitlistEndpoint || '';
  const looksLikeEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  document.querySelectorAll('[data-waitlist]').forEach((form) => {
    const input = form.querySelector('input[type=email]');
    const msg = form.querySelector('.wl-msg');
    const say = (key, error) => {
      msg.textContent = msg.dataset[key];
      form.classList.toggle('wl-error', !!error);
      input.setAttribute('aria-invalid', String(!!error));
    };
    input.addEventListener('input', () => { if (form.classList.contains('wl-error')) { msg.textContent = ''; form.classList.remove('wl-error'); input.removeAttribute('aria-invalid'); } });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      if (!looksLikeEmail(email)) { say('invalid', true); input.focus(); return; }
      if (!endpoint) {
        location.href = 'mailto:support@orrismusic.com?subject=Waitlist&body=' + encodeURIComponent(email);
        form.classList.add('wl-done'); say('done');
        return;
      }
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
        form.classList.add('wl-done'); say('done');
      } catch {
        say('failed', true);
      } finally {
        button.disabled = false;
      }
    });
  });
})();

// Album pass: chapter grounds and reveals. Neither runs under reduced motion: each chapter then paints its
// own ground and everything is simply there. Both start after load, once the browser has put a refreshed
// page back where it was, so a mid-page refresh starts on the right ground and nothing already on screen
// replays.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const middle = { rootMargin: '-50% 0px -50% 0px' };
  const start = () => {
    if (still.matches || !('IntersectionObserver' in window)) return;
    const chapters = [...document.querySelectorAll('[data-tone]')];
    const centre = innerHeight / 2;
    const here = chapters.find((c) => { const r = c.getBoundingClientRect(); return r.top <= centre && r.bottom > centre; }) || chapters[0];
    root.classList.add('tone-now');               // no easing for the first ground
    root.style.setProperty('--tone', here.dataset.tone);
    root.classList.add('js-tone');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('tone-now')));
    const tones = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) root.style.setProperty('--tone', e.target.dataset.tone); }), middle);
    chapters.forEach((c) => tones.observe(c));

    const items = [...document.querySelectorAll('.rv')];
    items.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); });
    root.classList.add('rv-armed');
    const reveal = new IntersectionObserver((es) => {
      let n = 0;
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = `${0.12 * n++}s`;
        e.target.classList.add('in');
        reveal.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.filter((el) => !el.classList.contains('in')).forEach((el) => reveal.observe(el));
  };
  // scroll restoration lands by the load event; one frame later the position is settled
  const go = () => requestAnimationFrame(start);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });

  // Single loops outside the stage (the TV listening screen): play only while in view, never under
  // reduced motion, and load nothing until they first play.
  document.querySelectorAll('video[data-inview]').forEach((v) => {
    let seen = false;
    const sync = () => { if (seen && !still.matches && !document.hidden) v.play().catch(() => {}); else v.pause(); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(v);
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
  });
})();

// Ask Orris heading (owner 2026-12-13: "we can use them all"): a calm crossfade through the ways of
// asking, about four seconds each, only while in view. Reduced motion keeps the first.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-rotate] .rot').forEach((rot) => {
    const ways = [...rot.children];
    let i = 0, timer = null;
    const step = () => { ways[i].classList.remove('on'); i = (i + 1) % ways.length; ways[i].classList.add('on'); };
    const run = (on) => {
      if (on && !timer && !still.matches && !document.hidden) timer = setInterval(step, 4000);
      if (!on && timer) { clearInterval(timer); timer = null; }
    };
    let seen = false;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(seen); }, { threshold: 0.6 }).observe(rot);
    document.addEventListener('visibilitychange', () => run(seen && !document.hidden));
    still.addEventListener('change', () => run(seen));
  });
})();

// Warm the loops (owner 2026-12-13: "caching the animated pieces … so on one load without scrolling there's
// no delay. Especially the tv pieces"). Every loop is preload="none", so a clip used to start fetching only
// when it was scrolled to and asked to play. Once the page has loaded and gone idle, fetch them all (about
// 1.8 MB, the TV clips first) so each is ready by the time it comes into view. Not under reduced motion,
// where only the posters show, nor when the visitor has asked to save data. The film keeps its own loader.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  const loops = [...document.querySelectorAll('[data-tvm] video, video[data-inview], .ask-film video')];
  const warm = () => loops.forEach((v, i) => setTimeout(() => {
    if (v.readyState > 0 || v.preload === 'auto') return;
    v.preload = 'auto';
    v.load();
  }, i * 250));
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 2000 }) : setTimeout(warm, 600));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
})();
