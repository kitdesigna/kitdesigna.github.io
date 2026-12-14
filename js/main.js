/* =========================================================
   KIT DESIGNA — main.js
   loader, lenis, cursor, curtain, hero dust, stream, kit wall,
   process, lightbox, club form
   ========================================================= */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  root.classList.add('kd-js');
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var on = function (el, ev, fn, o) { if (el) el.addEventListener(ev, fn, o || false); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  var isHome = !!$('.kd-hero');

  /* ---------------- lenis ---------------- */
  var lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    if (hasGSAP) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0); }
    else (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }
  window.KD_LENIS = lenis;
  function scrollToEl(el) { if (!el) return; if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4 }); else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }

  /* ---------------- menu ---------------- */
  var burger = $('#burger');
  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    if (burger) { burger.setAttribute('aria-expanded', open ? 'true' : 'false'); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open && hasGSAP && !reduced) gsap.fromTo('.kd-menu__list li', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 1, ease: 'expo.out', delay: 0.15 });
  }
  on(burger, 'click', function () { setMenu(!body.classList.contains('menu-open')); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false); });

  /* ---------------- page curtain + links ---------------- */
  var curtain = $('#curtain');
  function goPage(href) {
    if (!curtain || reduced) { location.href = href; return; }
    curtain.classList.remove('is-off'); curtain.classList.add('is-on');
    setTimeout(function () { location.href = href; }, 450);
  }
  window.goPage = goPage;
  if (curtain) {
    if (isHome) curtain.classList.add('is-off'); // the loader does the home intro
    else requestAnimationFrame(function () { requestAnimationFrame(function () { curtain.classList.add('is-off'); }); });
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted && curtain) { curtain.classList.remove('is-on'); curtain.classList.add('is-off'); } });
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var href = a.getAttribute('href');
    if (href.charAt(0) === '#') {
      e.preventDefault(); if (body.classList.contains('menu-open')) setMenu(false);
      scrollToEl(href === '#top' ? body : $(href)); return;
    }
    if (/^(https?:|mailto:|tel:)/.test(href)) return;
    if (href.indexOf('index.html#') === 0 && isHome) { e.preventDefault(); setMenu(false); scrollToEl($(href.slice(10))); return; }
    e.preventDefault(); if (body.classList.contains('menu-open')) setMenu(false);
    goPage(href);
  });
  // arriving on index.html#kits from a kit page
  if (isHome && location.hash && $(location.hash)) {
    window.addEventListener('load', function () { setTimeout(function () { var el = $(location.hash); if (lenis) lenis.scrollTo(el, { immediate: true }); else el.scrollIntoView(); }, 60); });
  }

  /* ---------------- helpers: split ---------------- */
  function splitChars(el) {
    var t = el.textContent; el.setAttribute('aria-label', t); el.textContent = '';
    t.split('').forEach(function (ch) { var s = d.createElement('span'); s.className = 'char'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch === ' ' ? ' ' : ch; el.appendChild(s); });
    return $$('.char', el);
  }
  function splitWords(el) {
    var t = el.textContent.trim(); el.setAttribute('aria-label', t); el.textContent = '';
    t.split(' ').forEach(function (w, i) { if (i) el.appendChild(d.createTextNode(' ')); var s = d.createElement('span'); s.className = 'word'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; el.appendChild(s); });
    return $$('.word', el);
  }

  /* ---------------- loader + hero intro ---------------- */
  var loader = $('#loader');
  function heroIn() {
    if (!hasGSAP || reduced || !isHome) return;
    var tEl = $('.kd-hero__title') || $('.kd-hero__mega');
    var chars = tEl ? splitChars(tEl) : [];
    var words = $('.kd-hero__tag') ? splitWords($('.kd-hero__tag')) : [];
    var tl = gsap.timeline();
    if ($('.kd-hero__bg img')) tl.from('.kd-hero__bg img', { scale: 1.3, duration: 2.6, ease: 'expo.out' }, 0);
    tl      .from(chars, { yPercent: 110, opacity: 0, rotate: 4, stagger: 0.045, duration: 1.4, ease: 'expo.out' }, 0.15)
      .from('.kd-hero__nav a, .kd-hero__intro', { y: 20, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out' }, 0.7)
      .from(words, { opacity: 0, filter: 'blur(8px)', stagger: 0.12, duration: 1, ease: 'power2.out' }, 1)
      .from('.kd-scroll, .kd-top', { opacity: 0, duration: 1 }, 1.2);
    if ($('.kd-hero__kit')) tl.from('.kd-hero__kit', { yPercent: 12, opacity: 0, scale: .9, duration: 1.8, ease: 'expo.out' }, 0.1);
    // slow drift of the background while scrolling away
    if ($('.kd-hero__bg img')) gsap.to('.kd-hero__bg img', { yPercent: 12, scale: 1.2, ease: 'none', scrollTrigger: { trigger: '.kd-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.kd-hero__inner', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.kd-hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
  function finishLoad() { body.classList.remove('is-loading'); if (loader) loader.remove(); }
  if (loader && hasGSAP && !reduced) {
    gsap.set(['.kd-llogo__kit', '.kd-llogo__des'], { letterSpacing: '0em', marginRight: '0em', opacity: 0 });
    var pct = $('#pct'), pc = { v: 0 };
    // phones get a longer loader: the wipe waits until everything is loaded and the gpu had time to warm up, so nothing stutters after
    var mob = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
    var T = mob ? 2.1 : 1.15, ready = false, waiting = false;
    function go() { ready = true; if (waiting) { waiting = false; tl.play(); } }
    function arm() { setTimeout(go, mob ? 900 : 0); }
    if (document.readyState === 'complete') arm(); else on(window, 'load', arm);
    setTimeout(go, 9000); // never hang on a slow asset
    var tl = gsap.timeline({ onComplete: function () { finishLoad(); } });
    if (pct) tl.to(pc, { v: 100, duration: T, ease: 'power2.inOut', onUpdate: function () { pct.textContent = Math.round(pc.v) + '%'; } }, 0);
    tl.to('.kd-llogo__kit', { opacity: 1, letterSpacing: '.62em', marginRight: '-.62em', duration: 0.7, ease: 'expo.out' }, 0.35)
      .to('.kd-llogo__des', { opacity: 1, letterSpacing: '.34em', marginRight: '-.34em', duration: 0.7, ease: 'expo.out' }, 0.42)
      .addPause(T + 0.15, function () { if (ready) tl.play(); else waiting = true; })
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut', onStart: heroIn }, T + 0.2);
  } else { finishLoad(); }

  /* ---------------- hero dust (floodlight particles) ---------------- */
  var dust = $('#dust');
  if (dust && !reduced) {
    var ctx = dust.getContext('2d'), P = [], W = 0, H = 0, mx = 0, my = 0, visible = true, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var N = innerWidth < 700 ? 60 : 140;
    function size() { W = dust.clientWidth; H = dust.clientHeight; dust.width = W * dpr; dust.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); on(window, 'resize', size);
    for (var i = 0; i < N; i++) P.push({ x: Math.random(), y: Math.random(), z: Math.random(), vx: (Math.random() - 0.5) * 0.00012, vy: -0.00004 - Math.random() * 0.00012, tw: Math.random() * 6.28 });
    on(window, 'pointermove', function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(dust);
    (function draw(t) {
      requestAnimationFrame(draw); if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.x += p.vx; p.y += p.vy; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); } if (p.x < -0.05) p.x = 1.05; if (p.x > 1.05) p.x = -0.05;
        var depth = 0.3 + p.z * 0.7, px = p.x * W + mx * 40 * depth, py = p.y * H + my * 30 * depth;
        var a = (0.25 + 0.55 * Math.abs(Math.sin(t * 0.0008 + p.tw))) * depth, r = 0.6 + p.z * 1.8;
        ctx.beginPath(); ctx.fillStyle = 'rgba(214,188,150,' + a.toFixed(3) + ')'; ctx.arc(px, py, r, 0, 6.283); ctx.fill();
      }
    })(0);
  }

  /* ---------------- hero: small light that stretches with the mouse + parallax ---------------- */
  var hero = $('.kd-hero');
  if (hero && finePointer && !reduced) {
    var hbg = $('.kd-hero__bg img'), hin = $('.kd-hero__inner'), light = $('.kd-hero__light'), hkit = $('.kd-hero__kit img');
    var tx2 = 0, ty2 = 0, lx = 0, ly = 0, px = 0, py = 0, hx = 0, hy = 0, cx2 = 0, cy2 = 0, stretch = 0, ang = 0, started = false;
    on(hero, 'pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx2 = e.clientX - r.left; ty2 = e.clientY - r.top;
      hx = tx2 / r.width - 0.5; hy = ty2 / r.height - 0.5;
      if (!started) { lx = px = tx2; ly = py = ty2; started = true; }
      hero.classList.add('is-lit');
    });
    on(hero, 'pointerleave', function () { hx = hy = 0; hero.classList.remove('is-lit'); });
    (function tick() {
      lx += (tx2 - lx) * 0.1; ly += (ty2 - ly) * 0.1;
      var vx = lx - px, vy = ly - py, sp = Math.sqrt(vx * vx + vy * vy); px = lx; py = ly;
      stretch += (Math.min(sp / 26, 0.9) - stretch) * 0.08;
      if (sp > 0.6) { var na = Math.atan2(vy, vx) * 180 / Math.PI, da = ((na - ang + 540) % 360) - 180; ang += da * 0.15; }
      if (light) light.style.transform = 'translate(' + lx + 'px,' + ly + 'px) rotate(' + ang + 'deg) scale(' + (1 + stretch) + ',' + (1 - stretch * 0.3) + ')';
      cx2 += (hx - cx2) * 0.06; cy2 += (hy - cy2) * 0.06;
      if (hbg) hbg.style.translate = (cx2 * -26) + 'px ' + (cy2 * -18) + 'px';
      if (hin) hin.style.translate = (cx2 * 14) + 'px ' + (cy2 * 10) + 'px';
      if (hkit) { hkit.style.rotate = 'y ' + (cx2 * 18) + 'deg'; hkit.style.translate = (cx2 * 24) + 'px ' + (cy2 * 14) + 'px'; }
      requestAnimationFrame(tick);
    })();
  }

  /* ---------------- wallpaper downloads start right away ---------------- */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download]');
    if (!a || location.protocol === 'file:' || !window.fetch || !window.URL) return;
    e.preventDefault(); e.stopPropagation();
    fetch(a.href).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (blob) {
      var u = URL.createObjectURL(blob), t = d.createElement('a');
      t.href = u; t.download = a.getAttribute('download') || 'kitdesigna-wallpaper.jpg'; d.body.appendChild(t); t.click();
      setTimeout(function () { URL.revokeObjectURL(u); t.remove(); }, 1500);
    }).catch(function () { location.href = a.href; });
  }, true);

  /* ---------------- scroll reveals ---------------- */
  if (hasGSAP && !reduced) {
    $$('.kd-head h2, .kd-vote h2, .kd-rate h2').forEach(function (h) {
      var st = window.SplitText ? new SplitText(h, { type: 'lines', linesClass: 'split-line' }) : null;
      var inner = st ? st.lines.map(function (l) { var w = d.createElement('span'); w.style.display = 'block'; while (l.firstChild) w.appendChild(l.firstChild); l.appendChild(w); return w; }) : [h];
      gsap.from(inner, { yPercent: 105, duration: 1.3, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
    if ($('.kd-phero__title')) gsap.from('.kd-phero__title', { y: 60, opacity: 0, duration: 1.4, ease: 'expo.out', delay: 0.3 });
    $$('.kd-head p, .kd-phero__intro, .kd-spec, .kd-poll, .kd-req, .kd-top5, .kd-queue, .kd-about p, .kd-wpdl').forEach(function (el) {
      gsap.from(el, { y: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
    });
    $$('.kd-fig, .kd-kstage, .kd-showroom__stage').forEach(function (el) {
      gsap.fromTo(el, { clipPath: 'inset(18% 0 0 0)', opacity: 0.2 }, { clipPath: 'inset(0% 0 0 0)', opacity: 1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
      var img = $('img', el);
      if (false && img) gsap.fromTo(img, { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    if ($('.kd-walls__grid')) gsap.from('.kd-wp', { y: 40, opacity: 0, stagger: 0.04, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.kd-walls__grid', start: 'top 85%' } });
  }

  /* ---------------- stream (pinned horizontal) ---------------- */
  var track = $('#track'), pin = $('.kd-stream__pin'), bar = $('#stBar');
  var streamST = null;
  if (track && hasGSAP) {
    var mm = gsap.matchMedia();
    mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', function () {
      var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
      var tw = gsap.to(track, { x: function () { return -dist(); }, ease: 'none' });
      streamST = ScrollTrigger.create({
        trigger: pin, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 1, animation: tw, invalidateOnRefresh: true,
        onUpdate: function (s) { if (bar) bar.style.transform = 'scaleX(' + s.progress + ')'; }
      });
      // parallax inside cards
      $$('.kd-card img', track).forEach(function (img) {
        gsap.fromTo(img, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: img.parentNode, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      });
      return function () { streamST = null; };
    });
  }
  function stepStream(dir) {
    if (streamST) {
      var cards = $$('.kd-card', track), mid = innerWidth / 2, target = null;
      cards.forEach(function (c) { var r = c.getBoundingClientRect(), cxx = r.left + r.width / 2; if (dir > 0 && cxx > mid + 20 && (!target || cxx < target.c)) target = { c: cxx }; if (dir < 0 && cxx < mid - 20 && (!target || cxx > target.c)) target = { c: cxx }; });
      var delta = target ? target.c - mid : dir * innerWidth * 0.4;
      var y = Math.min(Math.max(streamST.scroll() + delta, streamST.start), streamST.end);
      if (lenis) lenis.scrollTo(y, { duration: 1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    } else if (track) track.scrollBy({ left: dir * track.clientWidth * 0.75, behavior: 'smooth' });
  }
  on($('#stPrev'), 'click', function () { stepStream(-1); });
  on($('#stNext'), 'click', function () { stepStream(1); });
  if (track) on(track, 'scroll', function () { if (!streamST && bar) bar.style.transform = 'scaleX(' + (track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth)) + ')'; }, { passive: true });

  /* ---------------- kit wall: drag + tilt + filter ---------------- */
  var ks = $('#kitscroll');
  if (ks) {
    var down = false, sx = 0, sl = 0, moved = 0, vx = 0, lastX = 0, raf;
    on(ks, 'pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = lastX = e.clientX; sl = ks.scrollLeft; cancelAnimationFrame(raf); });
    on(window, 'pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); vx = e.clientX - lastX; lastX = e.clientX; ks.scrollLeft = sl - dx; });
    on(window, 'pointerup', function () { if (!down) return; down = false; (function glide() { vx *= 0.94; ks.scrollLeft -= vx; if (Math.abs(vx) > 0.5) raf = requestAnimationFrame(glide); })(); });
    on(ks, 'click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    on(ks, 'dragstart', function (e) { e.preventDefault(); });
  }
  if (finePointer && !reduced) $$('.kd-kit').forEach(function (k) {
    var img = $('img', k);
    on(k, 'pointermove', function (e) {
      var r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      img.style.transform = 'perspective(700px) rotateY(' + (x * 22) + 'deg) rotateX(' + (-y * 18) + 'deg) translateZ(30px) scale(1.04)';
    });
    on(k, 'pointerleave', function () { img.style.transform = ''; });
  });
  $$('.kd-chip').forEach(function (c) {
    on(c, 'click', function () {
      var f = c.getAttribute('data-filter');
      $$('.kd-chip').forEach(function (x) { x.classList.toggle('is-on', x === c); });
      $$('.kd-kit').forEach(function (k) { k.classList.toggle('is-hidden', f !== 'all' && k.getAttribute('data-league') !== f); });
      if (ks) ks.scrollTo({ left: 0, behavior: 'smooth' });
    });
  });

  /* ---------------- autoplay videos in view ---------------- */
  var autos = $$('video[data-autoplay]');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) e.target.play().catch(function () {}); else e.target.pause(); }); }, { threshold: 0.3 });
    autos.forEach(function (v) { vio.observe(v); });
  }

  /* ---------------- lightbox (images + video) ---------------- */
  var lb = $('#lightbox'), lbImg = $('#lbImg'), lbVid = $('#lbVid'), lbCap = $('#lbCap'), lbList = [], lbI = 0;
  function showLB() {
    var it = lbList[lbI], isV = !!it.video;
    lb.classList.toggle('is-video', isV);
    lbImg.hidden = isV; lbVid.hidden = !isV;
    if (isV) { lbVid.src = it.video; lbVid.play().catch(function () {}); lbCap.textContent = it.cap || ''; }
    else { lbVid.pause(); lbImg.src = it.src; lbImg.alt = it.cap || ''; lbCap.textContent = (it.cap ? it.cap + '  ·  ' : '') + (lbI + 1) + ' / ' + lbList.length; }
    if (hasGSAP && !reduced) gsap.fromTo(isV ? lbVid : lbImg, { opacity: 0, scale: 0.97, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power3.out' });
  }
  function openLB(list, i) { if (!lb) return; lbList = list; lbI = i; showLB(); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); if (lenis) lenis.stop(); }
  function closeLB() { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); lbVid.pause(); lbVid.removeAttribute('src'); lbVid.load(); if (lenis) lenis.start(); }
  function stepLB(dd) { if (lbList[lbI] && lbList[lbI].video) return; lbI = (lbI + dd + lbList.length) % lbList.length; showLB(); }
  window.openLightbox = openLB;
  if (lb) {
    on($('#lbClose'), 'click', closeLB); on($('#lbPrev'), 'click', function () { stepLB(-1); }); on($('#lbNext'), 'click', function () { stepLB(1); });
    on(lb, 'click', function (e) { if (e.target === lb) closeLB(); });
    d.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLB(); if (e.key === 'ArrowRight') stepLB(1); if (e.key === 'ArrowLeft') stepLB(-1);
    });
  }
  var figs = $$('.kd-fig');
  var figList = figs.map(function (f) { var im = $('img', f); return { src: im.currentSrc || im.src, cap: im.alt }; });
  figs.forEach(function (f, i) { on(f, 'click', function () { figList[i].src = $('img', f).currentSrc || $('img', f).src; openLB(figList, i); }); });
  $$('[data-video]').forEach(function (b) { on(b, 'click', function () { openLB([{ video: b.getAttribute('data-video'), cap: b.getAttribute('data-cap') }], 0); }); });

  /* ---------------- wallpapers: two rows first, then load more ---------------- */
  var wg = $('#wallGrid'), wm = $('#wallMore');
  if (wg && wm) {
    var shown = 0, items = $$('.kd-wp', wg);
    var cols = function () { return getComputedStyle(wg).gridTemplateColumns.split(' ').filter(Boolean).length || 2; };
    var apply = function (n) { shown = Math.min(items.length, n); items.forEach(function (it, i) { it.hidden = i >= shown; }); wm.hidden = shown >= items.length; if (hasGSAP) ScrollTrigger.refresh(); };
    apply(cols() * 2);
    on(wm, 'click', function () { var before = shown; apply(shown + cols() * 2); if (hasGSAP && !reduced) gsap.from(items.slice(before, shown), { y: 30, opacity: 0, stagger: 0.04, duration: 0.8, ease: 'expo.out' }); });
    var rt; on(window, 'resize', function () { clearTimeout(rt); rt = setTimeout(function () { var c = cols(); apply(Math.max(c * 2, Math.ceil(shown / c) * c)); }, 200); });
  }

  /* ---------------- footer clock (switzerland) ---------------- */
  var clocks = $$('[data-clock]');
  if (clocks.length) {
    var tick2 = function () {
      var s; try { s = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }).format(new Date()); } catch (e) { s = ''; }
      clocks.forEach(function (c) { c.textContent = s; });
    };
    tick2(); setInterval(tick2, 20000);
  }

  /* ---------------- refresh after fonts / images ---------------- */
  if (hasGSAP) {
    on(window, 'load', function () { ScrollTrigger.refresh(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
