
  /* ==========================================================================
     23. INPUT → OUTPUT — split compare
     Input (left) / Output (right). The input photo was perspective-aligned to
     the output on the four corners of the laptop screen before embedding; to
     fine-tune, change IO_OFFSET (in % of the image box).
     ========================================================================== */
  const IO_OFFSET = { x: 0, y: 0 };
  const ioSec = $('#io'), panel = $('.io__panel'), ioStage = $('.io__stage'), ioIn = $('.io__in'), knob = $('.io__knob');
  const tagIn = $('.io__tag--in'), tagOut = $('.io__tag--out');
  const IO = { sx: REDUCE ? 50 : 0, glided: false };
  if (IO_OFFSET.x || IO_OFFSET.y) ioIn.style.translate = IO_OFFSET.x + '% ' + IO_OFFSET.y + '%';
  function setSplit(p) {
    IO.sx = clamp(p, 0, 100);
    ioStage.style.setProperty('--sx', IO.sx + '%');
    knob.setAttribute('aria-valuenow', Math.round(IO.sx));
    // the label of the bigger side reads strongest
    tagIn.style.opacity = (0.35 + 0.65 * clamp((IO.sx - 30) / 40, 0, 1)).toFixed(2);
    tagOut.style.opacity = (0.35 + 0.65 * clamp((70 - IO.sx) / 40, 0, 1)).toFixed(2);
  }
  setSplit(IO.sx);
  const pctAt = clientX => { const r = ioStage.getBoundingClientRect(); return (clientX - r.left) / r.width * 100; };
  // Mouse/pen: press anywhere to jump, keep dragging. Touch: horizontal drag or tap (vertical swipes still scroll).
  panel.addEventListener('pointerdown', e => {
    if (IO.glide) IO.glide.kill();
    const id = e.pointerId, sx0 = e.clientX, sy0 = e.clientY, touch = e.pointerType === 'touch';
    let drag = !touch || !!e.target.closest('.io__knob');
    if (drag) { setSplit(pctAt(e.clientX)); try { panel.setPointerCapture(id); } catch (err) {} }
    const mv = ev => {
      if (!drag) {
        const dx = ev.clientX - sx0, dy = ev.clientY - sy0;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { drag = true; try { panel.setPointerCapture(id); } catch (err) {} }
        else return;
      }
      setSplit(pctAt(ev.clientX));
    };
    const up = ev => {
      if (touch && !drag && ev.type === 'pointerup' && Math.hypot(ev.clientX - sx0, ev.clientY - sy0) < 8) setSplit(pctAt(ev.clientX));
      panel.removeEventListener('pointermove', mv); panel.removeEventListener('pointerup', up); panel.removeEventListener('pointercancel', up);
    };
    panel.addEventListener('pointermove', mv); panel.addEventListener('pointerup', up); panel.addEventListener('pointercancel', up);
  });
  knob.addEventListener('keydown', e => {
    const m = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -5, ArrowUp: 5, PageDown: -20, PageUp: 20, Home: -100, End: 100 }[e.key];
    if (m === undefined) return; e.preventDefault(); if (IO.glide) IO.glide.kill(); setSplit(IO.sx + m);
  });
  knob.addEventListener('click', e => e.preventDefault());
  function ioGlide() {
    if (IO.glided || REDUCE) return; IO.glided = true;
    const o = { v: IO.sx };
    IO.glide = gsap.to(o, { v: 50, duration: 1.5, ease: 'power3.inOut', delay: 0.15, onUpdate: () => setSplit(o.v) });
  }

  /* ==========================================================================
     24. AD PREVIEW — editing suite: monitor, filmstrip, formats, transport
     ========================================================================== */
  const mView = $('.mon__view'), mClip = $('.mon__clip'), mPow = $('.mon__pow'), mLine = $('.mon__line'), mFmt = $('.mon__fmt');
  const sTrack = $('.strip__track'), sScroll = $('.strip__scroll'), sPop = $('.strip__pop'), sPopImg = $('.strip__img'), sPopTc = $('.strip__pop .tc');
  const tcC = $('.tc__c'), tcD = $('.tc__d'), playBtn = $('.ad-play'), playT = $('.ad-play__t');
  const NFR = 14;
  const hms = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return [h, m, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };
  const adDur = () => adv.duration || 30.16;
  // Filmstrip: 14 real frames from the reel (one WebP sprite)
  const stripURL = asset('strip');
  for (let i = 0; i < NFR; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fr';
    b.style.backgroundImage = 'url(' + stripURL + ')';
    b.style.backgroundPosition = (i / (NFR - 1) * 100) + '% 0';
    b.dataset.i = i;
    b.setAttribute('aria-label', 'Jump to ' + hms(i * 30.16 / NFR));
    sTrack.appendChild(b);
  }
  const head = document.createElement('i'); head.className = 'strip__head'; head.setAttribute('aria-hidden', 'true'); sTrack.appendChild(head);
  sPopImg.style.backgroundImage = 'url(' + stripURL + ')';
  const frames = $$('.fr', sTrack);
  frames.forEach(b => {
    const i = +b.dataset.i;
    b.addEventListener('click', () => { ensureSrc(adv); const go = () => { adv.currentTime = i * adDur() / NFR + 0.05; adPlay(true); adUI(); }; adv.readyState >= 1 ? go() : adv.addEventListener('loadedmetadata', go, { once: true }); SND.tick(); });
    b.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      sPopImg.style.backgroundPosition = (i / (NFR - 1) * 100) + '% 0';
      sPopTc.textContent = hms(i * adDur() / NFR);
      const sr = $('.strip').getBoundingClientRect(), br = b.getBoundingClientRect();
      sPop.style.left = clamp(br.left - sr.left + br.width / 2 - 120, 0, sr.width - 240) + 'px';
      sPop.classList.add('on');
    });
  });
  sTrack.addEventListener('pointerleave', () => sPop.classList.remove('on'));
  adv.addEventListener('loadedmetadata', () => { tcD.textContent = hms(adv.duration); frames.forEach(b => b.setAttribute('aria-label', 'Jump to ' + hms(+b.dataset.i * adv.duration / NFR))); });
  let lastTc = '';
  function adUI() {
    const p = clamp((adv.currentTime || 0) / adDur(), 0, 1);
    head.style.left = (4 + p * (sTrack.scrollWidth - 8)).toFixed(1) + 'px';
    const t = hms(adv.currentTime); if (t !== lastTc) { lastTc = t; tcC.textContent = t; }
  }
  gsap.ticker.add(() => { if (vidVis.adv) adUI(); });
  // Transport
  function adPlay(on) {
    ensureSrc(adv);
    adv._userPaused = !on;
    if (on) adv.play().catch(() => {}); else adv.pause();
  }
  function syncPlayBtn() { const on = !adv.paused; playBtn.setAttribute('aria-pressed', String(on)); playT.textContent = on ? 'Pause' : 'Play'; }
  adv.addEventListener('play', syncPlayBtn); adv.addEventListener('pause', syncPlayBtn);
  playBtn.addEventListener('click', () => { adPlay(adv.paused); SND.tick(); });
  $('.ad-restart').addEventListener('click', () => { ensureSrc(adv); const go = () => { adv.currentTime = 0; adPlay(true); adUI(); }; adv.readyState >= 1 ? go() : adv.addEventListener('loadedmetadata', go, { once: true }); FX.burst(fxAd); SND.tick(); });
  // Formats: the same video, re-cropped. The picture area morphs (clip-path), crop marks follow.
  const FMT = { '16:9': 16 / 9, '1:1': 1, '9:16': 9 / 16 };
  let adFmt = '16:9';
  const fmtState = { cx: 0 };
  const fmtCx = f => { const W = mView.clientWidth, H = mView.clientHeight; return Math.max(0, (W - Math.min(W, H * FMT[f])) / 2); };
  const applyCx = () => mView.style.setProperty('--cx', fmtState.cx.toFixed(1) + 'px');
  function setFmt(f, instant) {
    adFmt = f; mFmt.textContent = f;
    $$('.fmt button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fmt === f)));
    gsap.to(fmtState, { cx: fmtCx(f), duration: instant || REDUCE ? 0 : 0.85, ease: 'expo.inOut', onUpdate: applyCx, overwrite: true });
  }
  $$('.fmt button').forEach(b => b.addEventListener('click', () => { setFmt(b.dataset.fmt); SND.tick(); }));

  const fxAd = FX.create(mPow, adv);

  /* ---------- 25. Poster preview: glossy tilt ---------- */
  const pst = $('#poster'), card = $('.pst__card'), paper = $('.pst__paper');
  if (FINE && !REDUCE) {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' }), ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
    gsap.set(card, { transformPerspective: 1100 });
    $('.pst__stage').addEventListener('pointermove', e => {
      const r = paper.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      rx(clamp(-py * 12, -6, 6)); ry(clamp(px * 12, -6, 6));
      paper.style.setProperty('--gx', (50 - px * 90).toFixed(1) + '%'); paper.style.setProperty('--gy', (50 - py * 90).toFixed(1) + '%');
    });
    $('.pst__stage').addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  /* ---------- 26. Content preview: full brightness, Ken Burns, one light sweep ---------- */
  const cntFrame = $('.cnt__frame'), cntImg = $('.cnt__frame img'), cntSweep = $('.cnt__sweep');

  /* ==========================================================================
     27. SELECTED WORK — horizontal gallery, odometer, progress, FLIP lightbox
     ========================================================================== */
  const wk = $('#work'), track = $('.wk__track'), tiles = $$('.tile'), odo = $('.wk__odo .strip'), wkBar = $('.wk__bar i'), wkCount = $('.wk__count');
  const PROJ = [
    { n: '01', name: 'Prana Roots', rgb: [190, 162, 148] },
    { n: '02', name: 'The Yarn Nest', rgb: [202, 145, 118] },
    { n: '03', name: 'The Death of Boring Advertising — FIFO (in-house)', rgb: [48, 44, 33] },
    { n: '04', name: 'Equity Asset', rgb: [70, 70, 57] },
    { n: '05', name: 'Order of N', rgb: [17, 18, 53] }
  ];
  PROJ.forEach(p => { p.tint = 'rgb(' + p.rgb.map(v => Math.round(v * 0.17 + 10 * 0.83)).join(',') + ')'; });
  const loadWork = () => tiles.forEach(t => loadImg($('img', t)));
  tiles.forEach(t => {
    const inner = $('.tile__i', t), img = $('img', t);
    t.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch' || t._fx || !FX.ok || !img.complete || !img.naturalWidth) return;
      t._fx = FX.create(inner, img); if (t._fx) t._fx.hovT = 1;
    });
  });

  /* Lightbox with FLIP from the tile; cycles through all five */
  const lb = $('.lb'), lbImg = $('.lb__img'), lbBg = $('.lb__bg'), lbUI = $('.lb__ui'), lbCap = $('.lb__cap'), lbCount = $('.lb__count');
  let lbI = 0, lbBusy = false;
  function lbTarget(iw, ih) {
    const mob = isMob(), padX = mob ? 16 : 90, top = mob ? 76 : 84, bot = mob ? 150 : 96;
    const Wd = innerWidth - padX * 2, Hd = innerHeight - top - bot, s = Math.min(Wd / iw, Hd / ih);
    const w = iw * s, h = ih * s; return { x: (innerWidth - w) / 2, y: top + (Hd - h) / 2, w, h };
  }
  function tileGeo(i, F) {
    const t = tiles[i], inner = $('.tile__i', t), clip = $('.tile__m', t).getBoundingClientRect(), ir = inner.getBoundingClientRect();
    const img = $('img', t), iw = img.naturalWidth, ih = img.naturalHeight;
    const sc = Math.max(ir.width / iw, ir.height / ih), w = iw * sc, h = ih * sc;
    const V = { x: ir.left + (ir.width - w) / 2, y: ir.top + (ir.height - h) / 2, w, h };
    const s = V.w / F.w;
    const inset = 'inset(' + [(clip.top - V.y) / s, (V.x + V.w - clip.right) / s, (V.y + V.h - clip.bottom) / s, (clip.left - V.x) / s].map(v => Math.max(0, v).toFixed(1) + 'px').join(' ') + ')';
    return { x: V.x, y: V.y, scale: s, clipPath: inset };
  }
  function lbFill(i) {
    const p = PROJ[i];
    lbCap.innerHTML = '<b>' + p.n + '</b>' + p.name + ' — AI Poster';
    lbCount.textContent = p.n + ' / 05';
    lbImg.alt = $('img', tiles[i]).alt;
  }
  function lbOpen(i) {
    if (lbBusy || LBOX.open) return;
    const timg = $('img', tiles[i]); loadImg(timg);
    if (!timg.naturalWidth) { timg.addEventListener('load', () => lbOpen(i), { once: true }); return; }
    lbBusy = true; LBOX.open = true; lbI = i;
    lbImg.src = timg.src; lbFill(i);
    const F = lbTarget(timg.naturalWidth, timg.naturalHeight);
    gsap.set(lbImg, { width: F.w, height: F.h, opacity: 1 });
    lb.hidden = false; if (lenis) lenis.stop(); updateTone();
    timg.style.visibility = 'hidden';
    const done = () => { lbBusy = false; $('.lb__close').focus(); };
    if (REDUCE) { gsap.set(lbImg, { x: F.x, y: F.y, scale: 1, clipPath: 'none' }); gsap.fromTo([lbBg, lbImg, lbUI], { opacity: 0 }, { opacity: 1, duration: 0.3, onComplete: done }); return; }
    const from = tileGeo(i, F);
    gsap.fromTo(lbBg, { opacity: 0 }, { opacity: 1, duration: 0.5 });
    gsap.fromTo(lbUI, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.35 });
    gsap.fromTo(lbImg, from, { x: F.x, y: F.y, scale: 1, clipPath: 'inset(0px 0px 0px 0px)', duration: 0.85, ease: 'expo.inOut', onComplete: done });
    SND.tick();
  }
  function lbClose() {
    if (lbBusy || !LBOX.open) return;
    lbBusy = true;
    const i = lbI;
    const finish = () => {
      lb.hidden = true; LBOX.open = false; lbBusy = false;
      tiles.forEach(t => { $('img', t).style.visibility = ''; });
      if (lenis) lenis.start(); updateTone();
      $('.tile__btn', tiles[i]).focus({ preventScroll: true });
    };
    revealTile(i);
    requestAnimationFrame(() => {
      const F = { w: parseFloat(lbImg.style.width), h: parseFloat(lbImg.style.height) };
      const r = tiles[i].getBoundingClientRect();
      const onScreen = r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
      gsap.to(lbUI, { opacity: 0, duration: 0.2 });
      if (REDUCE || !onScreen) { gsap.to([lbBg, lbImg], { opacity: 0, duration: 0.3, onComplete: finish }); return; }
      tiles.forEach((t, j) => { $('img', t).style.visibility = j === i ? 'hidden' : ''; });
      gsap.to(lbBg, { opacity: 0, duration: 0.6, delay: 0.15 });
      gsap.to(lbImg, Object.assign({}, tileGeo(i, F), { duration: 0.75, ease: 'expo.inOut', onComplete: finish }));
    });
  }
  function revealTile(i) { wkReveal(i); }
  function lbGo(d) {
    if (lbBusy || !LBOX.open) return;
    const n = (lbI + d + PROJ.length) % PROJ.length, timg = $('img', tiles[n]); loadImg(timg);
    lbBusy = true;
    gsap.to(lbImg, { opacity: 0, x: '-=' + (d * 40), duration: 0.22, ease: 'power2.in', onComplete: () => {
      const go = () => {
        lbI = n; lbImg.src = timg.src; lbFill(n);
        const F = lbTarget(timg.naturalWidth, timg.naturalHeight);
        gsap.set(lbImg, { width: F.w, height: F.h, y: F.y, scale: 1, clipPath: 'inset(0px 0px 0px 0px)' });
        gsap.fromTo(lbImg, { x: F.x + d * 40, opacity: 0 }, { x: F.x, opacity: 1, duration: 0.4, ease: 'expo.out', onComplete: () => { lbBusy = false; } });
        SND.tick();
      };
      if (timg.naturalWidth) go(); else timg.addEventListener('load', go, { once: true });
    } });
  }
  tiles.forEach((t, i) => $('.tile__btn', t).addEventListener('click', () => lbOpen(i)));
  $('.lb__close').addEventListener('click', lbClose);
  $('.lb__prev').addEventListener('click', () => lbGo(-1));
  $('.lb__next').addEventListener('click', () => lbGo(1));
  lbBg.addEventListener('click', lbClose);
  document.addEventListener('keydown', e => {
    if (!LBOX.open) return;
    if (e.key === 'Escape') { e.preventDefault(); lbClose(); }
    else if (e.key === 'ArrowRight') lbGo(1);
    else if (e.key === 'ArrowLeft') lbGo(-1);
    else if (e.key === 'Tab') {
      const f = $$('button', lb), j = f.indexOf(document.activeElement);
      if (e.shiftKey && j <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && j === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  let swX = null;
  lb.addEventListener('pointerdown', e => { swX = e.clientX; });
  lb.addEventListener('pointerup', e => { if (swX === null) return; const dx = e.clientX - swX; swX = null; if (Math.abs(dx) > 50 && !e.target.closest('button')) lbGo(dx < 0 ? 1 : -1); });
  addEventListener('resize', () => {
    if (!LBOX.open || lbBusy) return;
    const timg = $('img', tiles[lbI]); const F = lbTarget(timg.naturalWidth, timg.naturalHeight);
    gsap.set(lbImg, { width: F.w, height: F.h, x: F.x, y: F.y });
  });

  /* ---------- 28. Text scramble on mono labels ---------- */
  const GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>—';
  function scramble(el) {
    if (el._scr || REDUCE) return; el._scr = 1;
    const nodes = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) nodes.push(n);
    const orig = nodes.map(x => x.nodeValue), t0 = performance.now(), dur = 420;
    const f = now => {
      const p = Math.min(1, (now - t0) / dur);
      nodes.forEach((x, i) => {
        const s = orig[i], rev = Math.floor(p * s.length * 1.1); let o = '';
        for (let k = 0; k < s.length; k++) { const ch = s[k]; o += (k < rev || !/[A-Za-z0-9]/.test(ch)) ? ch : GLY[(Math.random() * GLY.length) | 0]; }
        x.nodeValue = o;
      });
      if (p < 1) requestAnimationFrame(f); else nodes.forEach((x, i) => { x.nodeValue = orig[i]; });
    };
    requestAnimationFrame(f);
  }
  if ('IntersectionObserver' in window) {
    const scrIO = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) { scramble(e.target); scrIO.unobserve(e.target); } }), { threshold: 0.25 });
    $$('main .lbl, footer .lbl').forEach(el => { if (!el.closest('.hero') && !el.classList.contains('np') && !el.closest('.lb') && !el.closest('.mon')) scrIO.observe(el); });
  }

  /* ---------- 29. Block-letter shutters: the logo's F, i, F, O blocks sweep across ---------- */
  const shut = $('.shut'), shG = $$('.sh-g', shut);
  function shutter() {
    if (REDUCE) return;
    shut.style.setProperty('--shut', getComputedStyle(doc).getPropertyValue('--fg').trim() || '#F5F5F0');
    SND.tick();
    gsap.timeline()
      .set(shut, { visibility: 'visible' })
      .fromTo(shG, { y: 1000 }, { y: 0, duration: 0.42, ease: 'power4.out', stagger: 0.05 })
      .to(shG, { y: -1000, duration: 0.42, ease: 'power4.in', stagger: 0.05 }, '+=0.06')
      .set(shut, { visibility: 'hidden' });
  }

  /* ---------- 30. Kinetic stickers: spin with scroll speed ---------- */
  const stickers = $$('.sticker svg').map(el => ({ el, r: Math.random() * 360, vis: false }));
  if ('IntersectionObserver' in window) stickers.forEach(s => new IntersectionObserver(en => { s.vis = en[0].isIntersecting; }).observe(s.el));
  if (!REDUCE) gsap.ticker.add(() => {
    const v = scrollVel();
    stickers.forEach(s => { if (!s.vis) return; s.r += (0.12 + Math.min(Math.abs(v) * 0.32, 9)) * (v < -0.3 ? -1 : 1) * gsap.ticker.deltaRatio(60); s.el.style.transform = 'rotate(' + s.r.toFixed(2) + 'deg)'; });
  });

  /* ---------- 32. Lime dot guide: hero → marquee, drops into the split handle, becomes the process dot ---------- */
  const guide = $('.guide'), gIn = $('i', guide);
  const LEGS = [];
  function centerOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }
  function nearestMqDot() {
    let best = null, bd = 1e9; const tx = innerWidth * 0.32;
    $$('.mq__dot').forEach(d => { const r = d.getBoundingClientRect(); const dd = Math.abs(r.left + r.width / 2 - tx); if (dd < bd && r.right > 0 && r.left < innerWidth) { bd = dd; best = d; } });
    return best;
  }
  const easeOutBounce = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
  let gRoll = 0, gPrev = null;
  function guideFrame() {
    let leg = null;
    for (const L of LEGS) { const p = L.st.progress; if (p > 0.001 && p < 0.999) { leg = L; break; } }
    LEGS.forEach(L => { if (L.hide) { const p = L.st.progress; L.hide.style.opacity = (p > 0.001 && p < 0.999) ? 0 : ''; } });
    if (!leg) { if (guide.style.opacity !== '0') guide.style.opacity = 0; gPrev = null; return; }
    const p = leg.st.progress, b = leg.to();
    if (!b) return;
    let x, y, size;
    if (leg.type === 'roll') {
      const a = leg.from(); const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      x = lerp(a.x, b.x, e); y = lerp(a.y, b.y, e) - Math.sin(Math.PI * e) * Math.min(220, Math.abs(b.y - a.y) * 0.5 + 60);
      size = lerp(leg.fromSize(), b.w, e);
    } else {
      x = b.x; y = lerp(-40, b.y, easeOutBounce(p)); size = b.w;
    }
    if (gPrev) gRoll += (x - gPrev) / Math.max(6, size / 2) * 57.3;
    gPrev = x;
    guide.style.opacity = 1;
    guide.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (size / 24).toFixed(3) + ')';
    gIn.style.transform = 'rotate(' + gRoll.toFixed(1) + 'deg)';
  }
