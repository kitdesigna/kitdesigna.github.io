/* =========================================================
   KIT DESIGNA — 3D SHOWROOM (three.js r149), based on the nevio portfolio showroom
   Every jersey is a real 3D "inflated" mesh: front + back are
   displaced by a height map made from the shirt silhouette,
   hung on a black hanger with a black wire hook.
   Textures are embedded (kits-data.js) so it runs on file:// too.
   ========================================================= */
(function () {
  var wrap = document.getElementById('showroom');
  var canvas = document.getElementById('showroomGL');
  if (!wrap || !canvas || !window.THREE || !window.KITS) return;
  var T = THREE, KITS = window.KITS;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  var renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { document.documentElement.classList.add('no-gl'); return; }
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.setClearColor(0x000000, 0);

  var scene = new T.Scene();
  scene.fog = new T.Fog(0x060606, 9, 22);
  var camera = new T.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 1.75, 8.4);

  /* ---------- room ---------- */
  // studio backdrop: soft gradient wall with fine concrete grain, curving into the floor
  var wc = document.createElement('canvas'); wc.width = 1024; wc.height = 512;
  var g = wc.getContext('2d');
  var lg = g.createLinearGradient(0, 0, 0, 512); lg.addColorStop(0, '#060606'); lg.addColorStop(0.6, '#121212'); lg.addColorStop(1, '#080808');
  g.fillStyle = lg; g.fillRect(0, 0, 1024, 512);
  var sp = g.createRadialGradient(512, 150, 10, 512, 220, 420); sp.addColorStop(0, 'rgba(255,255,255,0.16)'); sp.addColorStop(0.45, 'rgba(255,255,255,0.05)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp; g.fillRect(0, 0, 1024, 512);
  for (var bx = 0; bx < 1024; bx += 128) { var bg2 = g.createLinearGradient(bx, 0, bx + 128, 0); bg2.addColorStop(0, 'rgba(0,0,0,0)'); bg2.addColorStop(0.5, 'rgba(255,255,255,0.012)'); bg2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = bg2; g.fillRect(bx, 0, 128, 512); }
  var id = g.getImageData(0, 0, 1024, 512), dd = id.data;
  for (var q = 0; q < dd.length; q += 4) { var nz = (Math.random() - 0.5) * 7; dd[q] += nz; dd[q + 1] += nz; dd[q + 2] += nz; }
  g.putImageData(id, 0, 0);
  var wt = new T.CanvasTexture(wc); wt.encoding = T.sRGBEncoding;
  var wallGeo = (function () {
    var pts = [], R = 1.6, i;
    for (i = 0; i <= 20; i++) { var a = (i / 20) * Math.PI / 2; pts.push([-2.6 + R - Math.cos(a) * R, -0.8 + R - Math.sin(a) * R]); }
    var prof = [[-2.6, 7]].concat(pts).concat([[6, -0.8]]);
    var geo = new T.PlaneGeometry(40, 1, 1, prof.length - 1), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (i = 0; i < pos.count; i++) {
      var row = Math.round((0.5 - pos.getY(i)) * (prof.length - 1)), pr = prof[row];
      pos.setY(i, pr[1]); pos.setZ(i, pr[0]); uv.setY(i, 1 - row / (prof.length - 1));
    }
    geo.computeVertexNormals(); return geo;
  })();
  var wall = new T.Mesh(wallGeo, new T.MeshStandardMaterial({ map: wt, roughness: 0.92, side: T.DoubleSide }));
  // no wall: the liquid silver canvas behind shows through
  // kit-coloured light pool on the backdrop behind the selected jersey
  var gc = document.createElement('canvas'); gc.width = gc.height = 256;
  var gg = gc.getContext('2d'), rg = gg.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(0.35, 'rgba(255,255,255,.32)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  gg.fillStyle = rg; gg.fillRect(0, 0, 256, 256);
  var glowMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), color: 0x9a9a9a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  var glow = new T.Mesh(new T.PlaneGeometry(7.5, 6), glowMat); glow.position.set(0, 1.7, -2.55); glow.renderOrder = -2; glow.visible = false;
  var floorGlow = new T.Mesh(new T.PlaneGeometry(5, 2.6), glowMat.clone()); floorGlow.material.opacity = 0;
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, -0.79, 0.4); floorGlow.renderOrder = -1; scene.add(floorGlow);
  var glowCol = new T.Color(0x9a9a9a), glowT = new T.Color(0x9a9a9a);

  var chrome = new T.MeshStandardMaterial({ color: 0xdfe1ea, roughness: 0.12, metalness: 1 });
  var plastic = new T.MeshStandardMaterial({ color: 0x141418, roughness: 0.35, metalness: 0.1 });
  var wireMat = new T.MeshStandardMaterial({ color: 0x18181c, roughness: 0.32, metalness: 0.55 }); // black hanger wire, like the reels
  var RAIL_Y = 2.75;
  var rail = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 30, 20), chrome);
  rail.rotation.z = Math.PI / 2; rail.position.set(0, RAIL_Y, 0); scene.add(rail);

  /* ---------- jersey geometry from height map ---------- */
  var ASPECT = window.KIT_ASPECT || 1.216, JW = 2.0, JH = JW * ASPECT, DEPTH = 0.3;
  function buildGeometries(hm) {
    var c = document.createElement('canvas'); c.width = hm.width; c.height = hm.height;
    var cx = c.getContext('2d'); cx.drawImage(hm, 0, 0);
    var data = cx.getImageData(0, 0, c.width, c.height).data;
    function H(u, v) { // bilinear sample, v=0 top
      var x = u * (c.width - 1), y = v * (c.height - 1), x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(x0 + 1, c.width - 1), y1 = Math.min(y0 + 1, c.height - 1), fx = x - x0, fy = y - y0;
      var p = function (xx, yy) { return data[(yy * c.width + xx) * 4] / 255; };
      return (p(x0, y0) * (1 - fx) + p(x1, y0) * fx) * (1 - fy) + (p(x0, y1) * (1 - fx) + p(x1, y1) * fx) * fy;
    }
    function make(sign, mirror) {
      var geo = new T.PlaneGeometry(JW, JH, 90, 110), pos = geo.attributes.position, uv = geo.attributes.uv;
      for (var i = 0; i < pos.count; i++) {
        var u = uv.getX(i), v = 1 - uv.getY(i), h = H(u, v);
        var ed = Math.min(u, 1 - u, v, 1 - v); h *= Math.min(1, Math.max(0, (ed - 0.006) / 0.02)); // close the shell at the image border
        var xx = (u - 0.5) * 2;
        // rounded pillow profile; front and back meet exactly at the cut edge (no seam/sliver)
        var hp = Math.pow(Math.max(h - 0.035, 0) / 0.965, 0.6); // reaches 0 right at the cut-out edge, so the shell is closed
        pos.setZ(i, sign * hp * DEPTH - Math.pow(xx, 2) * 0.14);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
      geo.translate(0, -JH / 2, 0);               // top edge (collar) at y = 0
      return geo;
    }
    // alpha mask from the height map, so front + back share exactly the same silhouette (no thin fins/lines)
    var mc = document.createElement('canvas'); mc.width = c.width; mc.height = c.height;
    var mx = mc.getContext('2d'), md = mx.createImageData(c.width, c.height);
    for (var p = 0; p < data.length; p += 4) { var px = (p / 4) % c.width, py = Math.floor(p / 4 / c.width), brd = px < 2 || py < 2 || px > c.width - 3 || py > c.height - 3; var on = (!brd && data[p] > 6) ? 255 : 0; md.data[p] = md.data[p + 1] = md.data[p + 2] = on; md.data[p + 3] = 255; }
    mx.putImageData(md, 0, 0);
    var mask = new T.CanvasTexture(mc); mask.flipY = true;
    return { front: make(1, false), back: make(-1, false), mask: mask };
  }

  function makeHanger() {
    var grp = new T.Group();
    // black plastic shoulders, hidden inside the shirt
    var sh = new T.CatmullRomCurve3([[-0.6, -0.4, 0], [-0.32, -0.24, 0], [0, -0.16, 0], [0.32, -0.24, 0], [0.6, -0.4, 0]].map(function (p) { return new T.Vector3().fromArray(p); }));
    grp.add(new T.Mesh(new T.TubeGeometry(sh, 40, 0.028, 10, false), plastic));
    [-1, 1].forEach(function (s) { var cap = new T.Mesh(new T.SphereGeometry(0.028, 12, 10), plastic); cap.position.set(s * 0.6, -0.4, 0); grp.add(cap); });
    // black wire hook like in the reels: straight up out of the collar, then an open loop around the rail.
    // the shoulders of the hanger are painted into the neck of every texture (build.py hanger_in_neck)
    var O = RAIL_Y_OFFSET;
    var hook = new T.CatmullRomCurve3([
      [0, -0.045, 0.004], [0, 0.06, 0.004], [0, O - 0.1, 0.004], [0.004, O - 0.045, 0.05], [0.018, O + 0.03, 0.072],
      [0.036, O + 0.078, 0.026], [0.054, O + 0.072, -0.042], [0.066, O + 0.015, -0.074], [0.07, O - 0.035, -0.052]
    ].map(function (p) { return new T.Vector3().fromArray(p); }));
    grp.add(new T.Mesh(new T.TubeGeometry(hook, 64, 0.011, 8, false), wireMat));
    var tip = new T.Mesh(new T.SphereGeometry(0.011, 10, 8), wireMat); tip.position.set(0.07, O - 0.035, -0.052); grp.add(tip);
    return grp;
  }
  var RAIL_Y_OFFSET = 0.26;      // hook top sits this much above the shirt collar

  var items = [], loader = new T.TextureLoader();
  var hmImg = new Image();
  hmImg.onload = function () {
    var geos = buildGeometries(hmImg);
    KITS.forEach(function (k, i) {
      var tex = loader.load(k.src); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      var front = new T.Mesh(geos.front, new T.MeshStandardMaterial({ map: tex, alphaMap: geos.mask, transparent: true, alphaTest: 0.5, roughness: 0.82, side: T.DoubleSide }));
      var back = new T.Mesh(geos.back, new T.MeshStandardMaterial({ map: tex, alphaMap: geos.mask, color: 0xd2d2da, transparent: true, alphaTest: 0.5, roughness: 0.9, side: T.DoubleSide }));
      var shirt = new T.Group(); shirt.add(front, back);
      // pivot sits ON the rail (hook top), so swinging/tilting never lifts the hook off it
      var pivot = new T.Group(); pivot.position.y = RAIL_Y;
      var hanger = makeHanger(); hanger.position.y = -RAIL_Y_OFFSET; shirt.position.y = -RAIL_Y_OFFSET;
      pivot.add(shirt, hanger);
      var holder = new T.Group(); holder.add(pivot); scene.add(holder);
      items.push({ holder: holder, pivot: pivot, shirt: shirt, front: front, kit: k, swing: 0, swingV: 0 });
    });
    setSel(0, true);
  };
  hmImg.src = window.KIT_HEIGHT;

  /* ---------- lights ---------- */
  scene.add(new T.HemisphereLight(0xf2f2f2, 0x101010, 0.38));
  var spot = new T.SpotLight(0xffffff, 1.5, 16, 0.42, 0.7, 1.2); spot.position.set(0, 6.8, 5); scene.add(spot); scene.add(spot.target);
  var key = new T.DirectionalLight(0xffffff, 0.55); key.position.set(-3, 3, 7); scene.add(key);
  var rimA = new T.PointLight(0xffffff, 0.8, 12); rimA.position.set(-4.5, 2.5, 1.5); scene.add(rimA);
  var rimB = new T.PointLight(0xdfe3ea, 0.8, 12); rimB.position.set(4.5, 1.5, 1.5); scene.add(rimB);

  /* ---------- selection / UI ---------- */
  var sel = 0, selF = 0, mouse = new T.Vector2(), mouseT = new T.Vector2(), visible = false;
  var nameEl = document.getElementById('srName'), idxEl = document.getElementById('srIdx'), viewA = document.getElementById('srView'), dayEl = document.getElementById('srDay');
  function setSel(i, silent) {
    if (!items.length) return;
    var prev = sel;
    sel = (i + items.length) % items.length;
    if (!silent && prev !== sel) items.forEach(function (it, j) { if (Math.abs(j - sel) < 5) it.swingV += (j < sel ? 1 : -1) * 0.7; });
    var k = items[sel].kit;
    if (nameEl) nameEl.textContent = k.name;
    if (idxEl) idxEl.textContent = ('0' + (sel + 1)).slice(-2) + ' / ' + items.length;
    if (viewA) viewA.setAttribute('href', k.page);
    if (dayEl) dayEl.textContent = 'day ' + k.day;
    var stg = document.querySelector('.kd-showroom__stage'); if (stg) stg.style.setProperty('--kc', k.color);
    wrap.style.setProperty('--kc', k.color);
    try { glowT.set(k.color); } catch (e) {}
    if (!silent && window.KDLiquidTint) window.KDLiquidTint(k.color);
  }
  function open(i) { var k = items[i].kit; if (window.goPage) window.goPage(k.page); else location.href = k.page; }
  var prevB = document.getElementById('srPrev'), nextB = document.getElementById('srNext');
  if (prevB) prevB.addEventListener('click', function () { setSel(sel - 1); });
  if (nextB) nextB.addEventListener('click', function () { setSel(sel + 1); });
  document.addEventListener('keydown', function (e) {
    if (!visible || document.querySelector('.lightbox.is-open')) return;
    if (e.key === 'ArrowRight') setSel(sel + 1); if (e.key === 'ArrowLeft') setSel(sel - 1); if (e.key === 'Enter') open(sel);
  });

  var dragX = null, dragAcc = 0, moved = 0, ray = new T.Raycaster();
  function ndcOf(e) { var r = canvas.getBoundingClientRect(); return new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)); }
  canvas.addEventListener('pointerdown', function (e) { dragX = e.clientX; dragAcc = 0; moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} });
  canvas.addEventListener('pointermove', function (e) {
    var n = ndcOf(e); mouseT.copy(n);
    if (dragX === null) {
      // hover: cursor label
      ray.setFromCamera(n, camera);
      var h = ray.intersectObjects(items.map(function (it) { return it.front; }), false);
      canvas.setAttribute('data-cursor', h.length ? (items.indexOf(items.find(function (it) { return it.front === h[0].object; })) === sel ? 'OPEN' : 'SELECT') : 'DRAG');
      return;
    }
    var d = e.clientX - dragX; dragX = e.clientX; dragAcc += d; moved += Math.abs(d);
    if (dragAcc < -60) { setSel(sel + 1); dragAcc = 0; } else if (dragAcc > 60) { setSel(sel - 1); dragAcc = 0; }
  });
  canvas.addEventListener('pointerup', function (e) {
    if (moved < 6) {
      ray.setFromCamera(ndcOf(e), camera);
      var hits = ray.intersectObjects(items.map(function (it) { return it.front; }), false);
      if (hits.length) {
        var idx = items.findIndex(function (it) { return it.front === hits[0].object; });
        if (idx === sel) open(sel); else if (idx >= 0) setSel(idx);
      }
    }
    dragX = null;
  });
  canvas.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
    e.preventDefault();
    if (canvas._wl) return; canvas._wl = true; setTimeout(function () { canvas._wl = false; }, 260);
    setSel(sel + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });

  var stage = canvas.parentNode;
  function resize() {
    var w = stage.clientWidth, h = stage.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.z = w < 700 ? 11 : 8.4;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(stage); else visible = true;

  var clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) { clock.getDelta(); return; }
    var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    selF += (sel - selF) * (1 - Math.pow(0.0008, dt));
    mouse.lerp(mouseT, 1 - Math.pow(0.01, dt));
    items.forEach(function (it, j) {
      var o = j - selF, a = Math.abs(o), s = Math.sign(o), focus = Math.max(0, 1 - a);
      var tx = a < 1 ? o * 2.25 : s * (2.25 + (a - 1) * 1.05);
      var tz = 0;
      var ry = (1 - focus) * -s * 0.42 + focus * (Math.sin(t * 0.55) * 0.14 + mouse.x * 0.28);
      if (!it.placed) { it.holder.position.x = tx; it.holder.rotation.y = ry; it.placed = true; }
      it.holder.position.x += (tx - it.holder.position.x) * 0.15;
      it.holder.position.z += (tz - it.holder.position.z) * 0.15;
      it.holder.rotation.y += (ry - it.holder.rotation.y) * 0.12;
      it.swingV += -it.swing * 0.08; it.swingV *= 0.93; it.swing += it.swingV * dt * 6;
      it.pivot.rotation.z = it.swing * 0.1;
      it.pivot.rotation.x = focus * mouse.y * 0.06;
      it.holder.visible = a < 9;
    });
    glowCol.lerp(glowT, 1 - Math.pow(0.02, dt)); glow.material.color.copy(glowCol); floorGlow.material.color.copy(glowCol);
    spot.target.position.set(0, 1.2, 0);
    rimA.position.x = -4.5 + mouse.x * 1.5; rimB.position.y = 1.5 + mouse.y * 1.2;
    camera.position.x += (mouse.x * 0.4 - camera.position.x) * 0.05;
    camera.lookAt(0, 1.45, 0);
    renderer.render(scene, camera);
  })();
})();
