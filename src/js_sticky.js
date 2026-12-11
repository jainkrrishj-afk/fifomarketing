
  /* ==========================================================================
     STICKY SCROLL SECTIONS — "How it works" and "Selected work"
     No ScrollTrigger pins here. Each section is a tall wrapper with a
     position: sticky stage inside; one scroll handler reads
        progress = clamp(-wrapper.top / (wrapper.height - innerHeight), 0, 1)
     and writes transforms directly. Mobile (< 768px) uses plain layout.
     ========================================================================== */
  const MOB = () => matchMedia('(max-width: 767px)').matches;
  const stickyP = el => {
    const d = el.offsetHeight - innerHeight;
    return d > 0 ? clamp(-el.getBoundingClientRect().top / d, 0, 1) : 0;
  };

  /* ---------- How it works ---------- */
  const procSec = $('.proc'), pSteps = $$('.step'), pDot = $('.proc__dot'), pFill = $('.proc__fill'), pLine = $('.proc__line'), pTrack = $('.proc__steps');
  let procLast = -1;
  function procLayout() {
    // Mobile: the line runs from the first step's marker to the last one's
    if (MOB()) pLine.style.height = pSteps[3].offsetTop + 'px';
    else pLine.style.height = '';
    procLast = -1;
  }
  function procUpdate() {
    const mob = MOB();
    let p;
    if (REDUCE) p = 1;
    else if (mob) {
      const r = pTrack.getBoundingClientRect(), L = Math.max(1, pLine.offsetHeight);
      p = clamp((innerHeight * 0.62 - r.top) / L, 0, 1);
    } else p = stickyP(procSec);
    if (p > 0.995) p = 1;                       // land exactly on the last step
    if (Math.abs(p - procLast) < 0.0004) return;
    procLast = p;
    if (mob) {
      const L = pLine.offsetHeight;
      pFill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      pDot.style.transform = 'translate(-50%,-50%) translate3d(0,' + (p * L).toFixed(1) + 'px,0)';
      pSteps.forEach(s => s.classList.toggle('is-on', p * L >= s.offsetTop - 1));
    } else {
      // The line spans marker 01 → marker 04, so the circle reaches step i exactly at progress i/3
      const L = pLine.offsetWidth;
      pFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      pDot.style.transform = 'translate(-50%,-50%) translate3d(' + (p * L).toFixed(1) + 'px,0,0)';
      pSteps.forEach((s, i) => s.classList.toggle('is-on', p >= i / 3 - 0.002));
    }
  }

  /* ---------- Selected work ---------- */
  const wkPrev = $('.wk__prev'), wkNext = $('.wk__next');
  const WK = { dist: 0, cur: 0, tint: -1 };
  // Wrapper height = horizontal travel + one screen, so the track always reaches its end
  function wkLayout() {
    const flat = MOB() || REDUCE;
    wk.classList.toggle('wk--flat', REDUCE && !MOB());
    if (flat) { wk.style.height = ''; track.style.transform = ''; WK.dist = 0; }
    else {
      WK.dist = Math.max(0, track.scrollWidth - innerWidth);
      wk.style.height = (track.scrollWidth - innerWidth + innerHeight) + 'px';
    }
    procLayout();
    stickyTick();
  }
  function wkTint(i) {
    if (i === WK.tint) return; WK.tint = i;
    const c = i < 0 ? '#0A0A0A' : PROJ[i].tint;
    if (window.gsap) gsap.to(wk, { backgroundColor: c, duration: 0.8, overwrite: 'auto' }); else wk.style.backgroundColor = c;
  }
  function wkUpdate() {
    const flat = MOB() || REDUCE;
    let p;
    if (flat) p = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth);
    else {
      p = stickyP(wk);
      track.style.transform = 'translate3d(' + (-p * WK.dist).toFixed(1) + 'px,0,0)';
    }
    let cur = Math.min(5, Math.floor(p * 5) + 1);
    if (flat) {
      // swipe row: the tile whose snap point is nearest the row's scrollLeft (05 once the row is at its end)
      const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0, sl = track.scrollLeft;
      let best = 0, bd = 1e9;
      tiles.forEach((t, i) => { const d = Math.abs(t.offsetLeft - pad - sl); if (d < bd) { bd = d; best = i; } });
      cur = (sl >= track.scrollWidth - track.clientWidth - 2 && sl > 0) ? 5 : best + 1;
    }
    if (cur - 1 !== WK.cur || !wkCount.dataset.set) {
      WK.cur = cur - 1; wkCount.dataset.set = '1';
      wkCount.textContent = '0' + cur + ' / 05';
      odo.style.transform = 'translateY(' + (-(cur - 1)) + 'em)';
      SND.tick();
    }
    wkBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    wkPrev.disabled = WK.cur === 0; wkNext.disabled = WK.cur === 4;
    // reveal tiles as they enter; subtle tint while the gallery is on screen
    const r = wk.getBoundingClientRect();
    const onScreen = r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3;
    if (onScreen) tiles.forEach(t => { if (!t.classList.contains('in') && t.getBoundingClientRect().left < innerWidth * 1.02) t.classList.add('in'); });
    wkTint(!flat && r.top <= 1 && r.bottom >= innerHeight - 1 ? WK.cur : -1);
  }
  // Page position at which project k is on screen (and the counter reads k+1)
  function wkScrollFor(k) {
    const t = tiles[k];
    let p = WK.dist ? (t.offsetLeft + t.offsetWidth / 2 - innerWidth / 2) / WK.dist : 0;
    p = clamp(p, k / 5 + 0.002, (k + 1) / 5 - 0.002);
    return wk.getBoundingClientRect().top + window.scrollY + p * (wk.offsetHeight - innerHeight);
  }
  function wkGo(k, instant) {
    k = clamp(k, 0, 4);
    if (MOB() || REDUCE) {
      const left = tiles[k].offsetLeft - parseFloat(getComputedStyle(track).paddingLeft);
      track.scrollTo({ left, behavior: instant || REDUCE ? 'auto' : 'smooth' });
      return;
    }
    const y = wkScrollFor(k);
    if (instant) { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); stickyTick(); }
    else goTo(y);
  }
  function wkReveal(i) { wkGo(i, true); }
  wkPrev.addEventListener('click', () => { wkGo(WK.cur - 1); });
  wkNext.addEventListener('click', () => { wkGo(WK.cur + 1); });
  track.addEventListener('scroll', () => { if (MOB() || REDUCE) stickyTick(); }, { passive: true });
  wk.classList.add('prep');

  /* ---------- One rAF-throttled tick for both sections ---------- */
  let stickyQueued = false;
  function stickyTick() {
    if (stickyQueued) return; stickyQueued = true;
    requestAnimationFrame(() => { stickyQueued = false; try { procUpdate(); wkUpdate(); } catch (err) { console.error('[FIFO] sticky', err); } });
  }
  addEventListener('scroll', stickyTick, { passive: true });
  if (lenis) lenis.on('scroll', stickyTick);
  addEventListener('resize', () => { wkLayout(); });
  // Re-measure once every poster has decoded, and after fonts
  Promise.all(tiles.map(t => { const img = $('img', t); loadImg(img); return (img.decode ? img.decode() : Promise.resolve()).catch(() => {}); }))
    .then(() => { wkLayout(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { wkLayout(); });
