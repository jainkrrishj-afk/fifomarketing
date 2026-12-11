
  /* ==========================================================================
     33. Scroll-driven pieces (built after fonts load; refreshed after load,
     after images decode and on resize so every position is measured right)
     ========================================================================== */
  function buildScroll() {
    const mm = gsap.matchMedia();
    const ENTER = 0.8;

    /* Heading reveals */
    $$('[data-split]').forEach(el => {
      if (el.closest('.reel__head') || el.closest('.wk__intro')) return;
      const st = { trigger: el, start: 'top 95%' };
      if (REDUCE) gsap.from(el, { opacity: 0, duration: 0.5, scrollTrigger: st });
      else gsap.from(el._chars, { yPercent: 118, duration: ENTER, ease: 'expo.out', stagger: 0.016, scrollTrigger: st });
    });
    /* Artboard: hairlines draw in, registration + crop marks appear */
    if (!REDUCE) $$('.gl').forEach(g => {
      const sec = g.parentElement;
      if (sec.classList.contains('hero') || sec.classList.contains('reel')) return;
      const st = { trigger: sec, start: 'top 94%' };
      gsap.from($$('span', g), { scaleY: 0, duration: 0.9, ease: 'power3.inOut', stagger: 0.05, scrollTrigger: st });
      gsap.from($$('.reg,.crop', g), { opacity: 0, scale: 0.4, duration: 0.5, ease: 'back.out(2)', stagger: 0.02, delay: 0.4, scrollTrigger: st });
    });
    /* Giant outline numerals drift slower than the page */
    if (!REDUCE) $$('.bignum').forEach(n => gsap.fromTo(n, { yPercent: -12 }, { yPercent: 32, ease: 'none', scrollTrigger: { trigger: n.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    /* Lazy-start each video as it approaches */
    ScrollTrigger.create({ trigger: '.mq', start: 'top bottom', once: true, onEnter: () => { ensureSrc(film); syncPlay(film); } });
    ScrollTrigger.create({ trigger: '#io', start: 'top bottom', once: true, onEnter: () => { ensureSrc(adv); syncPlay(adv); } });


    /* ---- Showreel: expand (0–.5) · hold (.5–.85) · ease out under the next section (.85–1) ---- */
    const rlines = $$('.gl span, .gl i', reel);
    function reelTheme(p) {
      reel.classList.toggle('is-light', p > 0.25 && p < 0.93);
      updateTone();
    }
    ScrollTrigger.addEventListener('refreshInit', reelGeo);
    reelGeo();
    mm.add({ desk: '(min-width: 768px)', reduce: '(prefers-reduced-motion: reduce)' }, ctx => {
      const { desk, reduce } = ctx.conditions;
      if (!desk) {
        reel.classList.remove('is-light'); R.p = 0;
        if (!reduce) gsap.from(media, { opacity: 0, scale: 0.94, duration: ENTER, ease: 'expo.out', scrollTrigger: { trigger: media, start: 'top 88%', onEnter: () => FX.burst(fxFilm) } });
        return;
      }
      if (reduce) { gsap.set(media, { x: () => R.start.x, y: () => R.start.y, scale: () => R.start.s }); R.p = 0; return; }
      let entered = false;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: () => { R.p = tl.progress(); reelTheme(R.p); },
        scrollTrigger: { trigger: reel, start: 'top top', end: '+=200%', pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onEnter: () => { if (!entered) { entered = true; FX.burst(fxFilm); } } }
      });
      tl.fromTo(media, { x: () => R.start.x, y: () => R.start.y, scale: () => R.start.s },
                       { x: 0, y: 0, scale: 1, ease: 'power2.inOut', duration: 0.5 }, 0)
        .fromTo(veil, { opacity: 0 }, { opacity: 1, ease: 'power1.inOut', duration: 0.18 }, 0.14)
        .to(rlines, { yPercent: i => (i % 2 ? 100 : -100), opacity: 0, ease: 'power2.in', duration: 0.25, stagger: 0.01 }, 0)
        .to(rhead, { yPercent: -40, opacity: 0, ease: 'power2.in', duration: 0.2 }, 0)
        .fromTo(reelHold, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.05 }, 0.5)
        .to(reelHold, { opacity: 0, duration: 0.04 }, 0.84)
        .to({}, { duration: 0.35 }, 0.5)
        .to(media, { x: () => R.fw * 0.05, y: () => R.fh * 0.05, scale: 0.9, ease: 'power2.inOut', duration: 0.15 }, 0.85)
        .fromTo(reelCover, { yPercent: 101 }, { yPercent: 0, ease: 'power2.inOut', duration: 0.15 }, 0.85);
      return () => { reel.classList.remove('is-light'); };
    });
    if (!REDUCE) gsap.from($('.reel__title')._chars, { yPercent: 118, duration: ENTER, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: reel, start: 'top 80%' } });

    /* ---- Input → Output: wire draws, panel opens, divider glides to the middle once ---- */
    const wtl = gsap.timeline({ paused: true });
    gsap.set('.wire__dot', { xPercent: -50, yPercent: -50 });
    wtl.fromTo('.wire__fill', { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power2.inOut' })
       .fromTo('.wire__dot', { x: 0 }, { x: () => $('.wire').clientWidth, duration: 0.8, ease: 'power2.inOut' }, 0)
       .from('.io__panel', { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'power4.inOut' }, 0);
    ioSec._tl = wtl; ioSec.setAttribute('data-play-once', '');
    if (REDUCE) wtl.progress(1); else ScrollTrigger.create({ trigger: ioSec, start: 'top 85%', once: true, onEnter: () => wtl.play() });
    ScrollTrigger.create({ trigger: panel, start: 'top 45%', once: true, onEnter: ioGlide });
    ScrollTrigger.create({ trigger: panel, start: 'top bottom', once: true, onEnter: () => { loadImg($('.io__out')); loadImg(ioIn); } });

    /* ---- Ad suite: monitor powers on, filmstrip slides in frame by frame ---- */
    setFmt('16:9', true);
    const suite = $('.suite');
    const atl = gsap.timeline({ paused: true });
    if (!REDUCE) {
      gsap.set(frames, { opacity: 0, y: 14 });
      atl.fromTo(mLine, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.3, ease: 'power3.out' })
         .fromTo(mPow, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.65, ease: 'expo.out' }, 0.28)
         .to(mLine, { opacity: 0, duration: 0.2 }, 0.42)
         .add(() => FX.burst(fxAd), 0.4)
         .to(frames, { opacity: 1, y: 0, duration: 0.4, ease: 'expo.out', stagger: 0.035 }, 0.55)
         .set(mPow, { clipPath: 'none' });
    } else gsap.set(mPow, { clipPath: 'none' });
    suite._tl = atl; suite.setAttribute('data-play-once', '');
    if (!REDUCE) ScrollTrigger.create({ trigger: '.mon', start: 'top 85%', once: true, onEnter: () => { ensureSrc(adv); atl.play(); } });

    /* ---- Poster: unrolls from the top, outline type drifts ---- */
    if (!REDUCE) {
      const ptl = gsap.timeline({ paused: true });
      ptl.fromTo(card, { scaleY: 0.03 }, { scaleY: 1, duration: 0.8, ease: 'expo.out' })
         .fromTo('.pst__curl', { opacity: 1 }, { opacity: 0, duration: 0.9, ease: 'power2.out' }, 0.1)
         .from('.tape', { opacity: 0, y: -10, duration: 0.35, stagger: 0.08 }, 0.6);
      pst._tl = ptl; pst.setAttribute('data-play-once', '');
      ScrollTrigger.create({ trigger: '.pst__stage', start: 'top 88%', once: true, onEnter: () => ptl.play() });
      gsap.fromTo('.pst__bgtype', { xPercent: 4 }, { xPercent: -42, ease: 'none', scrollTrigger: { trigger: pst, start: 'top bottom', end: 'bottom top', scrub: true } });
    }

    /* ---- Content: gentle Ken Burns (max 1.08) + one light sweep; never darkened ---- */
    if (!REDUCE) {
      gsap.fromTo(cntImg, { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: cntFrame, start: 'top bottom', end: 'bottom top', scrub: true } });
      ScrollTrigger.create({ trigger: cntFrame, start: 'top 65%', once: true, onEnter: () => gsap.fromTo(cntSweep, { xPercent: -110 }, { xPercent: 110, duration: 1.7, ease: 'power2.inOut' }) });
    }

    /* ---- Block-letter shutters: three key transitions ---- */
    ['#previews', '#work', '#contact'].forEach(sel => ScrollTrigger.create({ trigger: sel, start: 'top 60%', once: true, onEnter: shutter }));

    /* ---- Services: real previews follow the pointer with skew/rotation ---- */
    if (FINE && !REDUCE) {
      const list = $('.svc-list'), pv = $('.pv'), strip = $('.pv__strip');
      $$('img', pv).forEach(loadImg);
      gsap.set(pv, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 1 });
      const xTo = gsap.quickTo(pv, 'x', { duration: 0.5, ease: 'power3' }), yTo = gsap.quickTo(pv, 'y', { duration: 0.5, ease: 'power3' });
      let vx = 0, lastX = null, active = false, rot = 0;
      list.addEventListener('pointerenter', e => { active = true; gsap.set(pv, { x: e.clientX + 60, y: e.clientY }); gsap.to(pv, { scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' }); });
      list.addEventListener('pointerleave', () => { active = false; lastX = null; gsap.to(pv, { scale: 0, duration: 0.35, ease: 'power3.inOut', overwrite: 'auto' }); });
      list.addEventListener('pointermove', e => { xTo(e.clientX + 60); yTo(e.clientY); if (lastX !== null) vx += (e.clientX - lastX); lastX = e.clientX; });
      $$('.svc').forEach(row => row.addEventListener('pointerenter', () => gsap.to(strip, { yPercent: -33.3334 * (+row.dataset.i), duration: 0.6, ease: 'expo.out' })));
      gsap.ticker.add(() => { vx *= 0.82; rot += (clamp(vx * 0.9, -16, 16) - rot) * 0.15; if (active || Math.abs(rot) > 0.05) gsap.set(pv, { rotation: rot, skewX: rot * 0.55 }); });
    }

    /* ---- Big CTA scales up; footer wordmark rises ---- */
    if (!REDUCE) {
      gsap.fromTo('.cta__h', { scale: 0.7 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'top 25%', scrub: true } });
      gsap.from($$('.wmk .wr'), { y: 400, duration: 0.9, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.foot__mark', start: 'top 98%' } });
    }

    /* ---- Lime dot guide legs (positions read live every frame) ---- */
    if (!REDUCE) {
      LEGS.push({ type: 'roll', st: ScrollTrigger.create({ trigger: '.mq', start: 'top bottom', end: 'center 55%' }),
        from: () => { const r = $('.hero__cta').getBoundingClientRect(); return { x: r.left + 26, y: r.top + r.height / 2 }; }, fromSize: () => 10,
        to: () => { const d = nearestMqDot(); return d ? centerOf(d) : null; } });
      LEGS.push({ type: 'drop', st: ScrollTrigger.create({ trigger: panel, start: 'top 95%', end: 'top 50%' }),
        to: () => centerOf(knob), hide: knob });
      const proc = $('.proc'), pdot = $('.proc__dot'), ptrack = $('.proc__steps');
      mm.add({ desk: '(min-width: 768px)', mob: '(max-width: 767px)' }, ctx => {
        const st = ctx.conditions.desk
          ? ScrollTrigger.create({ trigger: proc, start: 'top 85%', end: 'top top' })
          : ScrollTrigger.create({ trigger: ptrack, start: 'top 110%', end: 'top 72%' });
        const leg = { type: 'drop', st, to: () => centerOf(pdot), hide: pdot };
        LEGS.push(leg);
        return () => { LEGS.splice(LEGS.indexOf(leg), 1); pdot.style.opacity = ''; };
      });
      gsap.ticker.add(guideFrame);
    }

    ScrollTrigger.refresh();
    onScroll();
  }

  /* ---------- 34. Refresh on load, image decode and resize ---------- */
  let refT;
  const refreshSoon = () => { clearTimeout(refT); refT = setTimeout(() => ScrollTrigger.refresh(), 150); };
  addEventListener('load', refreshSoon);
  $$('img[data-src]').forEach(img => img.addEventListener('load', refreshSoon));
  let rw = innerWidth, rt;
  addEventListener('resize', () => {
    if (innerWidth === rw) return;
    rw = innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => {
      buildHero();
      fitAll();
      if (heroLens.on) { heroLens.build(); heroLens.rest(); heroLens.x = heroLens.tx; heroLens.y = heroLens.ty; heroVar.cache(); }
      setFmt(adFmt, true);
      wkLayout();
      ScrollTrigger.refresh();
      stickyTick();
    }, 180);
  });

  /* ---------- 35. Boot ---------- */
  const fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]) : Promise.resolve();
  fontsReady.then(() => {
    fitAll();
    wkLayout(); stickyTick();
    try { buildScroll(); } catch (err) { console.error('[FIFO] scroll effects', err); try { ScrollTrigger.refresh(); } catch (e) {} }
    preloader(() => {
      heroIntro();
      if (lenis) lenis.start();
    });
  });

  /* ==========================================================================
     CONTROL CHECKLIST — tested in Chromium at 1440×900 and 375×812 before publishing
     ✓ Nav: Showreel, Previews, Work, Services, Process, Contact — each lands at its section top (0px), active link highlighted
     ✓ Logo → top · "Start a project" → Let's collaborate · "Scroll" → Showreel · "Back to top" → 0
     ✓ Mobile menu: opens, each link scrolls and closes it, Esc closes, Close button closes; focus trapped while open
     ✓ WhatsApp (CTA, floating, footer, menu) → wa.me/918529898143 with prefilled message, new tab, rel=noopener
     ✓ Email us / footer / menu → mailto:fifomarketingchennai@gmail.com
     ✓ Phones → tel:+918529898143, tel:+918668161654
     ✓ Instagram, YouTube (footer, menu, showreel) → correct URLs, new tab, rel=noopener
     ✓ Showreel sound toggle + click on the film · Ad sound toggle (only one video unmuted at a time)
     ✓ Ad: Play/Pause, Restart, filmstrip frames (hover preview + jump), 16:9 / 1:1 / 9:16 format morph
     ✓ Split divider: drag (mouse/touch), click/tap to jump, arrow/Home/End keys, auto-glide on first view
     ✓ Work: all five tiles reachable (pin length = track overflow), "0X / 05" + bar, mobile swipe carousel to 05
     ✓ Lightbox: opens from each tile (FLIP), Next/Prev/arrow keys cycle 01→05, swipe, Esc/Close/backdrop return to tile
     ✓ UI sound toggle (nav + menu) · Process line scrubs forward and back · reduced motion: no pins, all steps lit
     ✓ Link audit: 0 dead links, no href="#", every action is a <button>
     ========================================================================== */
})();
</script>
</body>
</html>
