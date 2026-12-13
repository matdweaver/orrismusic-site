// orrismusic.com v3: the Apple TV clips and the waitlist. Progressive: without this file the clips are
// stills with captions and the form opens an email. No analytics; the only request is the waitlist's own.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Apple TV: one large clip, the names choose it. User testing (2026-12-13): no one found the second
  // picture, because the line over the active name read as an underline, not as tabs. So the pictures now
  // take turns: each clip plays once, its name's line fills left to right as it plays, then it cross-fades to
  // the next, round and round. Choosing a name (click or arrow keys) stops the turns there and that clip
  // loops, which is also the way to hold one still in view. Plays only while on screen, never under reduced
  // motion (the poster frame stays, the names stay tabs, nothing advances), and loads nothing until it first
  // plays or the warm-up below fetches it.
  document.querySelectorAll('[data-tvm]').forEach((tvm) => {
    const tabs = [...tvm.querySelectorAll('[role=tab]')];
    const clip = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
    const video = (tab) => clip(tab).querySelector('video');
    const bar = (tab) => tab.querySelector('.tvm-bar');
    let active = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    let visible = false;
    let turns = !still.matches;      // taking turns until the visitor chooses one
    let frame = 0;
    tvm.classList.add('tvm-turns');
    const fill = (tab, p) => bar(tab).style.setProperty('--p', String(p));
    const paint = () => {
      const v = video(active);
      if (turns && v.duration) fill(active, Math.min(1, v.currentTime / v.duration));
      frame = !v.paused && turns ? requestAnimationFrame(paint) : 0;
    };
    const setLoop = () => tabs.forEach((t) => { video(t).loop = !turns; });
    const sync = () => {
      tvm.classList.toggle('tvm-turns', turns);
      tabs.forEach((t) => {
        const v = video(t);
        if (t === active && visible && !still.matches && !document.hidden) v.play().catch(() => {});
        else v.pause();
        if (t !== active) fill(t, 0);
      });
      if (!turns) fill(active, 1);
    };
    const choose = (tab, focus) => {
      if (tab === active) { sync(); return; }
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        clip(t).classList.toggle('on', on);
      });
      video(active).pause();
      active = tab;
      const v = video(tab);
      if (v.readyState > 0) v.currentTime = 0;
      if (focus) tab.focus();
      sync();
    };
    const pick = (tab, focus) => { turns = false; setLoop(); choose(tab, focus); sync(); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        pick(tabs[(i + step + tabs.length) % tabs.length], true);
      });
      const v = video(t);
      v.addEventListener('play', () => { if (!frame) frame = requestAnimationFrame(paint); });
      v.addEventListener('ended', () => { if (turns && t === active) choose(tabs[(i + 1) % tabs.length]); });
    });
    // Chevrons on the picture (owner, 2026-12-13): the other way to say there is more than one. They step
    // through the names exactly as the arrow keys do, so they choose, and stop the turns, the same way.
    const stage = tvm.querySelector('.tvm-stage');
    [['prev', -1, 'Previous picture', 'M15 5l-7 7 7 7'], ['next', 1, 'Next picture', 'M9 5l7 7-7 7']].forEach(([cls, step, label, d]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tvm-chev tvm-${cls}`;
      b.setAttribute('aria-label', label);
      b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      b.addEventListener('click', () => pick(tabs[(tabs.indexOf(active) + step + tabs.length) % tabs.length]));
      stage.appendChild(b);
    });
    setLoop();
    tvm.querySelectorAll('.tvm-clip').forEach((f) => f.setAttribute('role', 'tabpanel'));
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.35 })
      .observe(tvm.querySelector('.tvm-stage'));
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', () => { if (still.matches) { turns = false; setLoop(); } sync(); });
    sync();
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

// Pricing: the Monthly | Yearly switch (owner 2026-12-13). The page reads fine without it; it only appears with script.
(function () {
  var g = document.querySelector('.pr-bill'), s = document.getElementById('pricing');
  if (!g || !s) return;
  g.hidden = false;
  g.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    s.classList.toggle('is-yearly', b.dataset.bill === 'y');
    g.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });
})();

// Pricing's footnotes start folded on a phone held upright (owner 2026-12-13); open everywhere else and without script.
(function () {
  var d = document.querySelector('details.pr-foot');
  if (d && matchMedia('(max-width:599px)').matches) d.open = false;
})();
