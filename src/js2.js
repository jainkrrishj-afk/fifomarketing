
  /* ==========================================================================
     21. SHOWREEL — the brand film as a physical screen.
     Pinned for 2 viewports: expand (0–50%), hold (50–85%), ease out (85–100%)
     while the next section's black slides up over it. 3D tilt, glare and a
     floor shadow give the frame weight.
     ========================================================================== */
  const film = $('#film'), adv = $('#adv');
  const media = $('.reel__media'), screen = $('.reel__screen'), veil = $('.reel__veil'), rhead = $('.reel__head');
  const groundEl = $('.ground'), glare = $('.glare'), reelCover = $('.reel__cover'), reelHold = $('.reel__hold');
  const R = { p: 0, start: null, fx: 0, fy: 0, fw: 0, fh: 0, vis: false, hover: false, tiltX: 0, tiltY: 0 };

  // Final frame: never crops the logo cube.
  //  - normal screens: fills the viewport (16:9 film, object-fit cover; the cube sits centre-frame)
  //  - tall screens (< 1.3:1): full-width 16:9 with equal margins top and bottom
  //  - very wide screens (> 1.95:1): full-height 16:9, centred, equal margins left and right
  function reelGeo() {
    if (isMob()) { media.removeAttribute('style'); return; }
    const W = reel.clientWidth, H = reel.clientHeight, ar = W / H;
    let fw = W, fh = H;
    if (ar < 1.3) fh = Math.round(W * 9 / 16);
    else if (ar > 1.95) fw = Math.round(H * 16 / 9);
    R.fw = fw; R.fh = fh; R.fx = Math.round((W - fw) / 2); R.fy = Math.round((H - fh) / 2);
    Object.assign(media.style, { left: R.fx + 'px', top: R.fy + 'px', width: fw + 'px', height: fh + 'px' });
    // Start frame: two grid columns, under the title
    const rr = reel.getBoundingClientRect(), g = $('.gl', reel).getBoundingClientRect();
    const headB = rhead.offsetTop + rhead.offsetHeight, grid = g.width;
    const room = H - headB - 70 - 110;
    let w = Math.max(240, Math.min(grid * (W < 1100 ? 0.56 : 0.5), room * (fw / fh)));
    const s = w / fw, h = fh * s;
    const x = g.left - rr.left + (grid - w) / 2, y = headB + 70 + Math.max(0, (room - h) * 0.5);
    R.start = { x: x - R.fx, y: y - R.fy, s };
  }

  // Ground shadow, pointer tilt and glare (desktop); all settle to exactly zero at full screen
  function reelFrame() {
    if (isMob() || !R.start) return;
    const s = gsap.getProperty(media, 'scale') || 1;
    const x = R.fx + gsap.getProperty(media, 'x'), y = R.fy + gsap.getProperty(media, 'y'), w = R.fw * s, h = R.fh * s;
    groundEl.style.transform = 'translate(' + (x + w / 2).toFixed(1) + 'px,' + (y + h + 10).toFixed(1) + 'px) scale(' + (w * 1.08 / 100).toFixed(3) + ',' + clamp(w / 640, 0.5, 1.6).toFixed(3) + ')';
    groundEl.style.opacity = clamp(1 - R.p * 2.4, 0, 1).toFixed(2);
    if (REDUCE) return;
    const calm = clamp((0.42 - R.p) / 0.3, 0, 1);
    let tx = 0, ty = 0;
    if (R.hover && FINE && calm > 0) {
      const mr = media.getBoundingClientRect();
      tx = clamp(((mouse.y - mr.top) / mr.height - 0.5) * -12, -6, 6) * calm;
      ty = clamp(((mouse.x - mr.left) / mr.width - 0.5) * 12, -6, 6) * calm;
    }
    R.tiltX += (tx - R.tiltX) * 0.1; R.tiltY += (ty - R.tiltY) * 0.1;
    if (calm === 0 && Math.abs(R.tiltX) + Math.abs(R.tiltY) < 0.02) R.tiltX = R.tiltY = 0;
    gsap.set(screen, { rotationX: R.tiltX, rotationY: R.tiltY, transformPerspective: 900 });
    glare.style.transform = 'translate(' + (R.tiltY * 4).toFixed(1) + '%,' + (-R.tiltX * 4).toFixed(1) + '%)';
  }
  media.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') R.hover = true; });
  media.addEventListener('pointerleave', () => { R.hover = false; });
  if ('IntersectionObserver' in window) new IntersectionObserver(en => { R.vis = en[0].isIntersecting; }, { rootMargin: '10% 0px' }).observe(reel);
  gsap.ticker.add(() => { if (R.vis) reelFrame(); });

  /* ---------- 22. Videos: lazy source, play only on screen, sound toggles ---------- */
  const NP = { film: $('[data-np="film"]'), adv: $('[data-np="adv"]') };
  const vidVis = { film: false, adv: false };
  function ensureSrc(v) { if (!v.dataset.loaded) { v.dataset.loaded = '1'; v.muted = true; v.src = asset(v.id); } }
  film.poster = asset('filmp'); adv.poster = asset('adp');
  function syncPlay(v) {
    if (!v.dataset.loaded) return;
    if (vidVis[v.id] && v.paused && !v._userPaused) v.play().catch(() => {});
    else if (!vidVis[v.id] && !v.paused) v.pause();
  }
  [film, adv].forEach(v => {
    const host = v.id === 'film' ? reel : $('.mon__view');
    if ('IntersectionObserver' in window) new IntersectionObserver(en => { vidVis[v.id] = en[0].isIntersecting; syncPlay(v); NP[v.id].classList.toggle('on', vidVis[v.id] && !v.paused); }, { threshold: 0.15 }).observe(host);
    v.addEventListener('playing', () => NP[v.id].classList.toggle('on', vidVis[v.id]));
    v.addEventListener('pause', () => NP[v.id].classList.remove('on'));
  });
  function setSound(v, on) {
    ensureSrc(v);
    v.muted = !on;
    if (on) { v._userPaused = false; v.play().catch(() => {}); }
    $$('.snd[data-for="' + v.id + '"]').forEach(b => { b.setAttribute('aria-pressed', String(on)); b.querySelector('.snd__t').textContent = on ? 'Sound on' : 'Sound off'; });
  }
  $$('.snd').forEach(b => b.addEventListener('click', () => {
    const v = document.getElementById(b.dataset.for);
    const on = v.muted;
    [film, adv].forEach(o => { if (o !== v && !o.muted) setSound(o, false); });
    setSound(v, on);
    SND.tick();
  }));
  media.addEventListener('click', () => $('.snd[data-for="film"]').click());

  const fxFilm = FX.create(screen, film, glare);
