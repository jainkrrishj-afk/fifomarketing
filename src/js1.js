<script>
/* ==========================================================================
   FIFO — interaction layer
   Fast, light scrolling. One GSAP pin (showreel); How it works and Selected work
   use CSS sticky driven by a plain scroll handler.
   Every effect is a reaction; every rest state is clean.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 0. Utilities & flags ---------- */
  const doc = document.documentElement;
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE   = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMob  = () => matchMedia('(max-width: 767px)').matches;
  const HAS_GSAP = !!(window.gsap && window.ScrollTrigger);
  const mouse = { x: -9999, y: -9999 };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse.x = e.clientX; mouse.y = e.clientY; } }, { passive: true });

  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ---------- 1. Media files (published next to the page, not embedded) ---------- */
  const MEDIA = {
    film: 'media/brand-film.mp4', adv: 'media/ad-reel.mp4',
    filmp: 'media/brand-film-poster.webp', adp: 'media/ad-reel-poster.webp', strip: 'media/filmstrip.webp',
    out: 'media/output.webp', in: 'media/input.webp', poster: 'media/poster-stop-scrolling.webp', content: 'media/content-many-worlds.webp',
    p1: 'media/prana-roots.webp', p2: 'media/the-yarn-nest.webp', p3: 'media/death-of-boring-advertising.webp', p4: 'media/equity-asset.webp', p5: 'media/order-of-n.webp'
  };
  const asset = name => MEDIA[name] || '';
  // Lazy images: assign src when within ~1.5 screens
  const imgIO = 'IntersectionObserver' in window ? new IntersectionObserver(ents => ents.forEach(en => {
    if (en.isIntersecting) { loadImg(en.target); imgIO.unobserve(en.target); }
  }), { rootMargin: '150% 150%' }) : null;
  function loadImg(img) { if (!img.getAttribute('src')) img.src = asset(img.dataset.src); }
  $$('img[data-src]').forEach(img => imgIO ? imgIO.observe(img) : loadImg(img));

  /* ---------- 2. Live Chennai clock ---------- */
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tick = () => { const t = fmt.format(new Date()); $$('[data-clock]').forEach(el => { el.textContent = t; }); };
  tick(); setInterval(tick, 1000);

  /* ---------- 3. Grain tile (also used as poster paper texture) ---------- */
  let grainURL = '';
  try {
    const c = document.createElement('canvas'); c.width = c.height = 180;
    const x = c.getContext('2d'); const d = x.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255 | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); grainURL = c.toDataURL();
    $('.grain').style.backgroundImage = 'url(' + grainURL + ')';
    $('.pst__tex').style.backgroundImage = 'url(' + grainURL + ')';
    doc.style.setProperty('--grain', 'url(' + grainURL + ')');
  } catch (e) { /* decoration only */ }

  /* ---------- 4. Hairline grids ---------- */
  $$('[data-grid]').forEach(s => {
    const g = document.createElement('div'); g.className = 'gl'; g.setAttribute('aria-hidden', 'true');
    // hairlines + "+" registration marks where they meet the section edges + print crop marks
    g.innerHTML = '<span></span>'.repeat(5) +
      [0, 25, 50, 75, 100].map(x => '<i class="reg" style="left:' + x + '%;top:0"></i><i class="reg" style="left:' + x + '%;top:100%"></i>').join('') +
      '<i class="crop tl"></i><i class="crop tr"></i><i class="crop bl"></i><i class="crop br"></i>';
    s.prepend(g);
  });

  /* ---------- 5. UI sound (Web Audio, off by default) ---------- */
  const SND = {
    on: false, ctx: null, last: 0,
    blip(f, d, g) {
      if (!this.on || !this.ctx) return;
      const t = this.ctx.currentTime; if (t - this.last < 0.035) return; this.last = t;
      const o = this.ctx.createOscillator(), gn = this.ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + d);
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(gn).connect(this.ctx.destination); o.start(t); o.stop(t + d + 0.02);
    },
    hover() { this.blip(2100, 0.03, 0.035); },
    tick() { this.blip(880, 0.07, 0.05); }
  };
  $$('.uisnd').forEach(b => b.addEventListener('click', () => {
    SND.on = !SND.on;
    if (SND.on && !SND.ctx) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { SND.on = false; } }
    $$('.uisnd').forEach(x => { x.setAttribute('aria-pressed', String(SND.on)); x.querySelector('span').textContent = SND.on ? 'UI sound on' : 'UI sound off'; });
    SND.tick();
  }));
  document.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('a,button,[role="slider"]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('a,button,[role="slider"]') === e.target.closest('a,button,[role="slider"]'))) SND.hover(); });

  /* ---------- 6. Tab title ---------- */
  const TITLE = document.title;
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'Come back — fast input awaits.' : TITLE; });

  /* ---------- 7. Theme, active nav, floating button ---------- */
  const themeMeta = $('meta[name="theme-color"]');
  const toneSecs = $$('[data-tone]');
  const navLinks = $$('.nav__links a');
  const hero = $('.hero'), reel = $('#showreel'), fwa = $('.fwa');
  let fwaOn = false, lastNav = '';
  function setTheme(t) {
    if (doc.dataset.theme === t) return;
    doc.dataset.theme = t;
    themeMeta.setAttribute('content', t === 'light' ? '#F5F5F0' : '#0A0A0A');
  }
  function secAt(y) {
    for (const s of toneSecs) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom >= y) return s; }
    return null;
  }
  function fwaShow(on) {
    if (on === fwaOn) return; fwaOn = on;
    if (!window.gsap) { fwa.style.transform = on ? 'none' : 'scale(0)'; return; }
    gsap.to(fwa, { scale: on ? 1 : 0, duration: REDUCE ? 0.01 : (on ? 0.5 : 0.3), ease: on ? 'back.out(2)' : 'power3.in', overwrite: 'auto' });
  }
  function updateTone() {
    const mid = secAt(innerHeight / 2);
    if (mid) setTheme(mid === reel ? (reel.classList.contains('is-light') ? 'light' : 'dark') : mid.dataset.tone);
    const top = secAt(innerHeight * 0.33);
    const id = top ? (top.dataset.nav || '') : '';
    if (id !== lastNav) { lastNav = id; navLinks.forEach(a => a.setAttribute('aria-current', String(a.dataset.sec === id))); if (id) SND.tick(); }
    const midId = mid ? mid.id || mid.tagName : '';
    const pastHero = hero.getBoundingClientRect().bottom < innerHeight * 0.4;
    fwaShow(pastHero && !['showreel', 'contact', 'FOOTER', 'previews'].includes(midId) && !LBOX.open);
  }

  /* ---------- 8. Split text, fit ---------- */
  function split(el) {
    if (el._chars) return el._chars;
    const chars = [];
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'sw';
            Array.from(part).forEach(ch => { const c = document.createElement('span'); c.className = 'sc'; c.textContent = ch; w.appendChild(c); chars.push(c); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('sw')) walk(n);
      });
    };
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    walk(el);
    if (!el.closest('[aria-hidden="true"]') && !el.closest('[aria-label]')) {
      el.setAttribute('aria-label', label);
      $$('.sw', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
    }
    el._chars = chars;
    return chars;
  }
  function fit(el) {
    const inner = el.querySelector('.fit-in'); if (!inner) return;
    el.style.fontSize = '100px';
    const w = inner.offsetWidth, target = el.clientWidth;
    if (w > 0 && target > 0) el.style.fontSize = (100 * target / w * 0.998) + 'px';
    // Showreel title: never taller than ~19% of the screen, so the frame has room
    if (el.classList.contains('reel__title') && !isMob()) {
      const max = innerHeight * 0.165 / 0.84;
      if (parseFloat(el.style.fontSize) > max) el.style.fontSize = max + 'px';
    }
  }

  /* ---------- 9. Hero lines (3 desktop, 4 mobile) ---------- */
  const stage = $('.hero__stage'), heroType = $('.hero__type');
  const LINES = { desk: ['FAST INPUT.', 'FLAWLESS', 'OUTPUT.'], mob: ['FAST', 'INPUT.', 'FLAWLESS', 'OUTPUT.'] };
  let heroMode = '';
  function buildHero() {
    const mode = isMob() ? 'mob' : 'desk';
    if (mode === heroMode) return false;
    heroMode = mode;
    heroType.innerHTML = LINES[mode].map(t => '<div class="hl" data-fit><span class="fit-in">' + t + '</span></div>').join('');
    $$('.fit-in', heroType).forEach(split);
    return true;
  }
  function fitHero() {
    const hls = $$('.hl', heroType);
    hls.forEach(fit);
    const meta = $('.hero__meta').offsetHeight, foot = $('.hero__foot').offsetHeight;
    const cs = getComputedStyle(hero);
    const avail = innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - meta - foot - (isMob() ? 28 : 64);
    const total = heroType.offsetHeight;
    if (total > avail && avail > 120) { const k = avail / total; hls.forEach(h => { h.style.fontSize = (parseFloat(h.style.fontSize) * k) + 'px'; }); }
  }
  function fitAll() { $$('[data-fit]').forEach(el => { if (!heroType.contains(el)) fit(el); }); fitHero(); }

  buildHero();
  $$('[data-split]').forEach(split);
  fitAll();

  /* ---------- 10. Lightbox state is referenced early (updateTone) ---------- */
  const LBOX = { open: false };

  /* ---------- No GSAP? A calm, complete page ---------- */
  if (!HAS_GSAP) {
    const pl = $('.pl'); if (pl) pl.remove();
    $$('img[data-src]').forEach(loadImg);
    ['film', 'adv'].forEach(id => { const v = document.getElementById(id); v.src = asset(id); v.controls = true; });
    $$('.tile__m').forEach(m => { m.style.clipPath = 'none'; });
    $('.ad__frame').style.clipPath = 'none';
    addEventListener('scroll', updateTone, { passive: true });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.config({ nullTargetWarn: false });

  /* ---------- 11. Smooth scroll: light Lenis, driven by GSAP's ticker ---------- */
  let lenis = null;
  if (!REDUCE && window.Lenis) {
    lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1, touchMultiplier: 1.5, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollVel = () => (lenis ? lenis.velocity : 0);
  const expoOut = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

  /* Anything the reader skipped past resolves to its end state */
  function settle() {
    const y = window.scrollY;
    ScrollTrigger.getAll().forEach(st => {
      const a = st.animation;
      if (!a || st.vars.scrub || st.pin || st.vars.containerAnimation) return;
      if (st.start <= y && !a.isActive() && a.progress() < 1) a.progress(1);
    });
    $$('[data-play-once]').forEach(el => { if (el._tl && el.getBoundingClientRect().bottom < innerHeight * 0.3 && el._tl.progress() === 0) el._tl.progress(1); });
  }
  ScrollTrigger.addEventListener('scrollEnd', settle);

  function goTo(target) {
    const done = () => { settle(); updateTone(); };
    if (lenis) lenis.scrollTo(target, { duration: 1.1, easing: expoOut, force: true, onComplete: done });
    else { (typeof target === 'number') ? window.scrollTo({ top: target, behavior: REDUCE ? 'auto' : 'smooth' }) : target.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }); setTimeout(done, 900); }
  }

  /* ---------- 12. Anchor links ---------- */
  let menuOpen = false;
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = document.getElementById(id.slice(1)); if (!t) return;
    e.preventDefault();
    const fromMenu = menuOpen;
    closeMenu(true);
    setTimeout(() => { goTo(id === '#top' ? 0 : t); t.focus({ preventScroll: true }); }, fromMenu ? 340 : 0);
  }));
  $('.totop').addEventListener('click', () => { goTo(0); $('#top').focus({ preventScroll: true }); });

  /* ---------- 13. One scroll handler: nav, progress, tone ---------- */
  const nav = $('.nav'), prog = $('.prog');
  let lastY = 0;
  function onScroll() {
    const y = lenis ? lenis.scroll : window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    if (!menuOpen) {
      if (y > 160 && y > lastY + 2) nav.classList.add('is-hidden');
      else if (y < lastY - 2 || y < 160) nav.classList.remove('is-hidden');
    }
    lastY = y;
    const max = doc.scrollHeight - innerHeight;
    prog.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
    updateTone();
  }
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  ScrollTrigger.addEventListener('refresh', onScroll);

  /* ---------- 14. Mobile menu ---------- */
  const menu = $('#menu'), mBtn = $('.nav__menu');
  function trap(e) {
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key !== 'Tab') return;
    const f = [mBtn].concat($$('a,button', menu)); const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
  function openMenu() {
    menuOpen = true; menu.hidden = false; doc.classList.add('menu-open');
    mBtn.setAttribute('aria-expanded', 'true'); mBtn.querySelector('span').textContent = 'Close';
    if (lenis) lenis.stop();
    gsap.fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: REDUCE ? 0.01 : 0.6, ease: 'power4.inOut' });
    if (!REDUCE) gsap.fromTo($$('.mi', menu), { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.045, delay: 0.2 });
    document.addEventListener('keydown', trap);
    setTimeout(() => { const l = $('.menu__link', menu); if (l) l.focus(); }, 300);
  }
  function closeMenu(keepFocus) {
    if (!menuOpen) return;
    menuOpen = false; doc.classList.remove('menu-open');
    mBtn.setAttribute('aria-expanded', 'false'); mBtn.querySelector('span').textContent = 'Menu';
    document.removeEventListener('keydown', trap);
    gsap.to(menu, { clipPath: 'inset(0% 0% 100% 0%)', duration: REDUCE ? 0.01 : 0.45, ease: 'power4.inOut', onComplete: () => { menu.hidden = true; } });
    if (lenis) lenis.start();
    if (!keepFocus) mBtn.focus();
  }
  mBtn.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));

  /* ---------- 15. Magnetic buttons with elastic snap-back ---------- */
  if (FINE && !REDUCE) {
    $$('[data-magnetic]').forEach(el => {
      const k = parseFloat(el.dataset.magnetic) || 0.3;
      const inner = el.querySelector('.mag-in, :scope > span');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: mx * k, y: my * k, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
        if (inner) gsap.to(inner, { x: mx * k * 0.45, y: my * k * 0.45, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1.1, 0.35)', overwrite: 'auto' });
        if (inner) gsap.to(inner, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1.1, 0.35)', overwrite: 'auto' });
      });
    });
  }

  /* ---------- 16. Inverting lime lens on big type (hero, CTA, footer) ----------
     A pixel-aligned copy of the heading sits inside the circle, counter-moved so
     it lines up exactly; inside the circle the letters read black on lime.     */
  const lenses = [];
  function makeLens(host, kind, resting) {
    const lens = document.createElement('div'); lens.className = 'lens lens--' + kind; lens.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('div'); inner.className = 'lens__inner';
    lens.appendChild(inner); host.appendChild(lens);
    const L = { host, lens, inner, resting, on: false, x: 0, y: 0, tx: 0, ty: 0, size: 0, cloneChars: [] };
    L.build = () => {
      inner.innerHTML = '';
      const c = document.createElement('div'); c.className = 'lens-clone';
      c.style.width = host.offsetWidth + 'px';
      Array.from(host.children).forEach(ch => { if (ch !== lens) c.appendChild(ch.cloneNode(true)); });
      $$('[aria-label]', c).forEach(e => e.removeAttribute('aria-label'));
      inner.appendChild(c);
      L.cloneChars = $$('.sc', c);
      L.size = lens.offsetWidth;
    };
    L.rest = () => { L.tx = host.offsetWidth * (isMob() ? 0.74 : 0.82); L.ty = host.offsetHeight * 0.36; };
    L.local = e => { const r = host.getBoundingClientRect(); const k = r.width / (host.offsetWidth || 1); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
    const zone = resting ? hero : host;
    zone.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || !L.on) return;
      const p = L.local(e);
      L.tx = resting ? clamp(p.x, 0, host.offsetWidth) : p.x;
      L.ty = resting ? clamp(p.y, -L.size * 0.3, host.offsetHeight + L.size * 0.3) : p.y;
    });
    if (resting) zone.addEventListener('pointerleave', () => L.rest());
    else {
      host.addEventListener('pointerenter', e => {
        if (e.pointerType === 'touch') return;
        L.build(); const p = L.local(e); L.x = L.tx = p.x; L.y = L.ty = p.y; L.on = true;
        gsap.to(lens, { clipPath: 'circle(50% at 50% 50%)', duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
      });
      host.addEventListener('pointerleave', () => { gsap.to(lens, { clipPath: 'circle(0% at 50% 50%)', duration: 0.35, ease: 'power3.in', overwrite: 'auto', onComplete: () => { L.on = false; } }); });
    }
    lenses.push(L);
    return L;
  }
  const heroLens = makeLens(stage, 'hero', true);
  if (FINE && !REDUCE) $$('[data-lens]').forEach(h => makeLens(h, h.dataset.lens, false));
  gsap.ticker.add(() => {
    for (const L of lenses) {
      if (!L.on) continue;
      const k = REDUCE ? 1 : 0.09;
      L.x += (L.tx - L.x) * k; L.y += (L.ty - L.y) * k;
      const X = L.x - L.size / 2, Y = L.y - L.size / 2;
      L.lens.style.transform = 'translate3d(' + X + 'px,' + Y + 'px,0)';
      L.inner.style.transform = 'translate3d(' + (-X) + 'px,' + (-Y) + 'px,0)';
    }
  });
  function showHeroLens() {
    heroLens.build(); heroLens.rest(); heroLens.x = heroLens.tx; heroLens.y = heroLens.ty; heroLens.on = true;
    gsap.fromTo(heroLens.lens, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(50% at 50% 50%)', duration: REDUCE ? 0.01 : 0.7, ease: 'expo.out' });
    heroVar.cache();
  }

  /* ---------- 17. Hero letters: variable weight/stretch near the cursor ---------- */
  const heroVar = {
    chars: [], centers: [], f: [], mx: -9999, my: -9999, inside: false, live: false,
    cache() {
      this.chars = $$('.sc', heroType);
      const sr = stage.getBoundingClientRect();
      this.centers = this.chars.map(c => { const r = c.getBoundingClientRect(); return [r.left - sr.left + r.width / 2, r.top - sr.top + r.height / 2]; });
      this.f = this.chars.map(() => 0);
    },
    step() {
      if (!this.chars.length || REDUCE || !FINE) return;
      const sr = stage.getBoundingClientRect();
      const R = Math.max(160, sr.width * 0.16);
      let any = false;
      for (let i = 0; i < this.chars.length; i++) {
        let t = 0;
        if (this.inside) { const dx = this.mx - sr.left - this.centers[i][0], dy = this.my - sr.top - this.centers[i][1]; const d = Math.sqrt(dx * dx + dy * dy); t = Math.max(0, 1 - d / R); t = t * t * (3 - 2 * t); }
        const nf = this.f[i] + (t - this.f[i]) * 0.16;
        if (Math.abs(nf - this.f[i]) < 0.002 && Math.abs(nf - t) < 0.002) continue;
        any = true; this.f[i] = nf;
        const v = '"wght" ' + Math.round(900 - 380 * nf) + ', "wdth" ' + (125 - 34 * nf).toFixed(1);
        this.chars[i].style.fontVariationSettings = v;
        if (heroLens.cloneChars[i]) heroLens.cloneChars[i].style.fontVariationSettings = v;
      }
      this.live = any;
    }
  };
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; heroVar.mx = e.clientX; heroVar.my = e.clientY; heroVar.inside = true; });
  hero.addEventListener('pointerleave', () => { heroVar.inside = false; });
  gsap.ticker.add(() => { if (heroVar.inside || heroVar.live) heroVar.step(); });

  /* ---------- 18. Preloader (≈1.5s) and hero intro ---------- */
  function heroIntro() {
    const lines = $$('.hl .fit-in', heroType);
    const tl = gsap.timeline({ onComplete: showHeroLens });
    if (REDUCE) { tl.from([heroType, '.hero [data-hin]', '.cta-c'], { opacity: 0, duration: 0.5 }); return; }
    lines.forEach((l, i) => tl.from(l._chars, { yPercent: 118, duration: 0.85, ease: 'expo.out', stagger: 0.02 }, i * 0.07));
    tl.from('.hero [data-hin]', { y: 12, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.04 }, 0.2)
      .from('.cta-c', { scale: 0, duration: 0.7, ease: 'expo.out' }, 0.3)
      .from('.hero .gl span', { scaleY: 0, duration: 0.9, ease: 'power3.inOut', stagger: 0.04 }, 0)
      ;
  }
  function preloader(done) {
    const pl = $('.pl');
    if (!pl) { done(); return; }
    if (REDUCE) { gsap.to(pl, { opacity: 0, duration: 0.4, delay: 0.1, onComplete: () => pl.remove() }); done(); return; }
    const svg = $('.pl__logo');
    const k = 846 / svg.getBoundingClientRect().width;
    const vw = innerWidth * k, vh = innerHeight * k;
    const cEl = $('.pl__count'), cnt = { v: 0 };
    const left = ['.pl-f1', '.pl-f2'], right = ['.pl-i', '.pl-o', '.pl-dot'];
    const tl = gsap.timeline({ onComplete: () => pl.remove() });
    gsap.set('.pl-dot', { opacity: 0 });
    tl.to(cnt, { v: 100, duration: 1.0, ease: 'power2.inOut', onUpdate: () => { cEl.textContent = String(Math.round(cnt.v)).padStart(3, '0'); } }, 0)
      .from('.pl__grid span', { scale: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 }, 0)
      .from('.pl-f1', { x: -vw * 0.3, y: -vh * 0.28, opacity: 0, duration: 0.5, ease: 'expo.out' }, 0.04)
      .from('.pl-i',  { x:  vw * 0.3, y: -vh * 0.28, opacity: 0, duration: 0.5, ease: 'expo.out' }, 0.11)
      .from('.pl-f2', { x: -vw * 0.3, y:  vh * 0.28, opacity: 0, duration: 0.5, ease: 'expo.out' }, 0.18)
      .from('.pl-o',  { x:  vw * 0.3, y:  vh * 0.28, opacity: 0, duration: 0.5, ease: 'expo.out' }, 0.25)
      .fromTo('.pl-dot', { y: -vh * 0.6, opacity: 1 }, { y: 0, duration: 0.28, ease: 'power3.in' }, 0.56)
      .to('.pl-dot', { y: -40, duration: 0.1, ease: 'power2.out' }, 0.84)
      .to('.pl-dot', { y: 0, duration: 0.1, ease: 'power2.in' }, 0.94)
      .addLabel('open', 1.04)
      .to('.pl__grid', { opacity: 0, duration: 0.2 }, 'open')
      .to('.pl__l', { xPercent: -100, duration: 0.5, ease: 'power4.inOut' }, 'open')
      .to('.pl__r', { xPercent: 100, duration: 0.5, ease: 'power4.inOut' }, 'open')
      .to(left,  { x: -vw * 0.6, duration: 0.5, ease: 'power4.inOut' }, 'open')
      .to(right, { x:  vw * 0.6, duration: 0.5, ease: 'power4.inOut' }, 'open')
      .to(['.pl__count', '.pl__meta'], { opacity: 0, duration: 0.2 }, 'open')
      .add(done, 'open+=0.06');
  }

  /* ---------- 19. Marquee: velocity-reactive ---------- */
  (function marquee() {
    const track = $('.mq__track'), set = $('.mq__set');
    track.appendChild(set.cloneNode(true));
    let x = 0, dir = -1, half = set.offsetWidth;
    addEventListener('resize', () => { half = set.offsetWidth; });
    if (REDUCE) return;
    gsap.ticker.add(() => {
      const v = scrollVel();
      if (v > 0.4) dir = -1; else if (v < -0.4) dir = 1;
      x += (1.1 + Math.min(Math.abs(v) * 0.5, 16)) * dir * gsap.ticker.deltaRatio(60);
      if (x <= -half) x += half; if (x > 0) x -= half;
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
    });
  })();

  /* ==========================================================================
     20. FX — hand-written WebGL distortion for videos and images.
     RGB split + wave from scroll velocity, liquid ripple with lime chromatic
     edges on hover, a short glitch burst when a video enters view.
     At rest the canvas is hidden and the real <video>/<img> shows: the rest
     state is always the clean original. Off on touch, low power, reduced motion.
     ========================================================================== */
  const FX = (function () {
    let ok = FINE && !REDUCE && (navigator.hardwareConcurrency || 8) >= 4;
    const list = [];
    const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const FS = [
      'precision mediump float;',
      'varying vec2 v;uniform sampler2D t;uniform vec2 res,tres,m;uniform float time,vel,hov,gli;',
      'float h(float n){return fract(sin(n)*43758.5453);}',
      'vec2 cover(vec2 uv){float ra=res.x/res.y,ta=tres.x/tres.y;vec2 s=ra>ta?vec2(1.,ta/ra):vec2(ra/ta,1.);return (uv-.5)*s+.5;}',
      'void main(){',
      ' vec2 uv=v;',
      ' uv.x+=sin(uv.y*18.+time*5.)*.006*vel;',
      ' uv.y+=sin(uv.x*14.+time*4.)*.003*vel;',
      ' vec2 d=uv-m;d.x*=res.x/res.y;float r=length(d);',
      ' float ring=sin(r*55.-time*9.)*exp(-r*7.)*hov;',
      ' uv+=normalize(d+1e-5)*ring*.007;',
      ' float row=floor(uv.y*22.);float g=gli*step(.55,h(row+floor(time*24.)));',
      ' uv.x+=(h(row*3.1+floor(time*30.))-.5)*.12*g;',
      ' float sp=.008*vel+.007*hov*exp(-r*4.)+.02*gli*h(row);',
      ' vec3 c;c.r=texture2D(t,cover(uv+vec2(sp,0.))).r;c.g=texture2D(t,cover(uv)).g;c.b=texture2D(t,cover(uv-vec2(sp,0.))).b;',
      // lime only on the fringes: where the two split samples disagree (edges), not on saturated areas
      ' float e=abs(texture2D(t,cover(uv+vec2(sp,0.))).g-texture2D(t,cover(uv-vec2(sp,0.))).g);',
      ' c+=vec3(.776,1.,0.)*e*1.3*min(1.,hov+vel+gli);',
      ' c*=1.-gli*.2*(.5+.5*sin(uv.y*res.y*1.4));',
      ' gl_FragColor=vec4(c,1.);',
      '}'].join('\n');

    function create(host, src, before) {
      if (!ok) return null;
      const cv = document.createElement('canvas'); cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true');
      let gl;
      try { gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false }); } catch (e) { gl = null; }
      if (!gl) { ok = false; return null; }
      const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { ok = false; return null; }
      gl.useProgram(pr);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const U = {}; ['res', 'tres', 'm', 'time', 'vel', 'hov', 'gli'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
      host.insertBefore(cv, before || null);
      const o = { cv, gl, U, src, host, isVideo: src.tagName === 'VIDEO', hov: 0, hovT: 0, mx: 0.5, my: 0.5, gli: 0, vis: false, shown: false, uploaded: false, w: 0, h: 0, frame: 0 };
      host.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') o.hovT = 1; });
      host.addEventListener('pointerleave', () => { o.hovT = 0; });
      host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); o.mx = (e.clientX - r.left) / r.width; o.my = 1 - (e.clientY - r.top) / r.height; });
      if ('IntersectionObserver' in window) new IntersectionObserver(en => { o.vis = en[0].isIntersecting; }).observe(host);
      else o.vis = true;
      list.push(o);
      return o;
    }
    function burst(o) { if (!o) return; o.gli = 1; gsap.to(o, { gli: 0, duration: 0.55, ease: 'power2.out', overwrite: 'auto' }); }
    let velS = 0;
    function frame(time) {
      if (!list.length) return;
      velS += (Math.min(1, Math.abs(scrollVel()) / 32) - velS) * 0.15;
      for (const o of list) {
        if (!o.vis) { if (o.shown) { o.cv.style.opacity = 0; o.shown = false; } continue; }
        o.hov += (o.hovT - o.hov) * 0.08;
        const act = velS + o.hov + o.gli;
        if (act < 0.004) { if (o.shown) { o.cv.style.opacity = 0; o.shown = false; } continue; }
        const s = o.src;
        const sw = o.isVideo ? s.videoWidth : s.naturalWidth, shh = o.isVideo ? s.videoHeight : s.naturalHeight;
        if (!sw || (o.isVideo && s.readyState < 2)) continue;
        const gl = o.gl;
        if ((o.frame++ & 15) === 0) {
          const r = o.host.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
          const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
          if (w !== o.w || h !== o.h) { o.w = o.cv.width = w; o.h = o.cv.height = h; }
        }
        if (o.isVideo || !o.uploaded) { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); o.uploaded = true; } catch (e) { continue; } }
        gl.viewport(0, 0, o.w, o.h);
        gl.uniform2f(o.U.res, o.w, o.h); gl.uniform2f(o.U.tres, sw, shh); gl.uniform2f(o.U.m, o.mx, o.my);
        gl.uniform1f(o.U.time, time); gl.uniform1f(o.U.vel, velS); gl.uniform1f(o.U.hov, o.hov); gl.uniform1f(o.U.gli, o.gli);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (!o.shown) { o.cv.style.opacity = 1; o.shown = true; }
      }
    }
    gsap.ticker.add(frame);
    return { create, burst, get ok() { return ok; } };
  })();
