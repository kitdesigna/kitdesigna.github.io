/* =========================================================
   KIT DESIGNA — liquid.js
   liquid chrome / silver WebGL surface. optional text mask that
   renders a word in chrome, refracted by the liquid underneath.
   usage: KDLiquid(canvas, { text: 'KIT DESIGNA', dim: 0.55 })
   ========================================================= */
(function () {
  'use strict';

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uHover;',
    'uniform sampler2D uText;uniform float uHasText;uniform float uDim;uniform float uScale;uniform float uTextOnly;uniform vec3 uTint;uniform float uTintAmt;',
    // exact small-integer hash: phones round huge floats differently per call, which tore seams into the liquid
    'float m97(float x){return x-97.*floor((x+.5)/97.);}',
    'float hash(vec2 i){i=vec2(m97(i.x),m97(i.y));float h=m97(i.x*i.x*7.+i.x*3.+i.y);h=m97(h*h*5.+h*11.+i.y*i.y);return h/97.;}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}',
    'float field(vec2 p){',
    ' float t=uTime*.06;p*=.75;',
    ' vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-t*.8));',
    ' float h=fbm(p+1.9*q+vec2(t*.4,-t*.3));',
    ' vec2 d=p/.75-uMouse;float m=exp(-dot(d,d)*4.)*uHover;',
    ' return h+m*.12*sin(length(d)*10.-uTime*2.4);',
    '}',
    'vec3 env(vec3 r){',
    ' float a=.5+.5*sin(r.y*7.+r.x*3.5);',
    ' float b=.5+.5*sin(r.x*5.-r.y*2.+1.3);',
    ' float c=pow(a,3.)*1.5+pow(b,7.)*1.1;',
    ' float s=pow(max(0.,dot(r,normalize(vec3(-.35,.55,.75)))),14.)*2.4;',
    ' return vec3(c+s)*vec3(.95,.97,1.);',
    '}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes;',
    ' vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y*uScale;',
    ' float e=1.5/uRes.y*uScale;',
    ' float h=field(p),hx=field(p+vec2(e,0.)),hy=field(p+vec2(0.,e));',
    ' vec3 n=normalize(vec3((h-hx)/e*.9,(h-hy)/e*.9,1.));',
    ' vec3 v=vec3(0.,0.,1.);vec3 r=reflect(-v,n);',
    ' float fres=pow(1.-max(dot(n,v),0.),1.5);',
    ' vec3 col=env(r)*(.6+fres*1.2);',
    ' col*=mix(.3,1.25,smoothstep(.25,.75,h));',
    ' col=col/(1.+col*.35)*1.25;',
    ' col=pow(col,vec3(1.45))*1.35;',
    ' vec3 outCol=col*uDim;',
    ' float lum=dot(outCol,vec3(.333));outCol=mix(outCol,uTint*(lum*2.6+.03),uTintAmt);',
    ' if(uHasText>.5){',
    '  vec2 tuv=vec2(uv.x,1.-uv.y)+n.xy*.018;',
    '  float a=texture2D(uText,tuv).a;',
    '  float ae=texture2D(uText,tuv+vec2(.002,-.003)).a;',
    '  vec3 r2=reflect(-v,normalize(n+vec3(0.,(tuv.y-.5)*1.4,0.)));',
    '  vec3 chrome=env(r2*vec3(1.,-1.,1.))*1.15+vec3(.04,.05,.07);',
    '  chrome=mix(chrome,vec3(1.),smoothstep(.0,.6,a-ae)*.8);',
    '  outCol=mix(outCol,chrome,a);',
    ' }',
    ' if(uTextOnly>.5){vec2 tuv2=vec2(uv.x,1.-uv.y)+n.xy*.018;float a2=texture2D(uText,tuv2).a;gl_FragColor=vec4(outCol*a2,a2);return;}',
    ' gl_FragColor=vec4(outCol,1.);',
    '}'
  ].join('\n');

  function KDLiquid(canvas, opts) {
    opts = opts || {};
    var gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, alpha: !!opts.textOnly });
    if (!gl) { canvas.classList.add('is-off'); return null; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.classList.add('is-off'); return null; }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['uRes', 'uTime', 'uMouse', 'uHover', 'uText', 'uHasText', 'uDim', 'uScale', 'uTextOnly', 'uTint', 'uTintAmt'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    gl.uniform1f(U.uDim, opts.dim == null ? 1 : opts.dim);
    gl.uniform1f(U.uScale, opts.scale || 1.4);
    gl.uniform1f(U.uHasText, 0);
    gl.uniform1f(U.uTextOnly, opts.textOnly ? 1 : 0);
    gl.uniform3f(U.uTint, 1, 1, 1); gl.uniform1f(U.uTintAmt, 0);
    var tint = { amt: 0, target: 0, hold: 0 };
    if (opts.textOnly) gl.clearColor(0, 0, 0, 0);

    var tex = gl.createTexture(), tc = document.createElement('canvas'), tctx = tc.getContext('2d');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uText, 0);

    var mob = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
    var cap = mob ? (opts.text ? 1.25 : 1) : 1.5;
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, cap) * (opts.quality || 1);
    var fps = mob ? 30 : 45, lastW = 0;
    function drawText() {
      if (!opts.text) return;
      tc.width = W; tc.height = H; tctx.clearRect(0, 0, W, H);
      var fam = opts.font || '800 100px "Inter Tight", sans-serif';
      tctx.font = fam; var w100 = tctx.measureText(opts.text).width;
      var size = Math.floor(100 * (W * 0.94) / w100);
      tctx.font = fam.replace('100px', size + 'px');
      tctx.fillStyle = '#fff'; tctx.textAlign = 'center'; tctx.textBaseline = 'alphabetic';
      var base = H * (opts.textY == null ? 0.92 : opts.textY);
      if (opts.tracking) tctx.letterSpacing = opts.tracking;
      tctx.fillText(opts.text, W / 2, base);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
      gl.uniform1f(U.uHasText, 1);
    }
    function resize() {
      var r = canvas.getBoundingClientRect();
      // phones: the url bar changes the height while scrolling. ignore that, only react to real width changes
      if (mob && lastW && Math.abs(r.width - lastW) < 2 && opts.fixed) return;
      lastW = r.width;
      W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
      canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); gl.uniform2f(U.uRes, W, H);
      drawText();
    }
    resize();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);

    var mouse = { x: 0, y: 0, tx: 0, ty: 0, h: 0, th: 0 }, sc = opts.scale || 1.4;
    var host = opts.host || canvas;
    host.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) - r.width / 2) / r.height * sc;
      mouse.ty = -((e.clientY - r.top) - r.height / 2) / r.height * sc;
      mouse.th = 1;
    });
    host.addEventListener('pointerleave', function () { mouse.th = 0; });

    var visible = true, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), last = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(canvas);
    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible || (reduced && last)) return;
      if (opts.when === 'menu' && !document.body.classList.contains('menu-open')) return;
      if (now - last < 1000 / fps - 2) return; // a slow liquid doesn't need more
      last = now;
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08; mouse.h += (mouse.th - mouse.h) * 0.05;
      gl.uniform1f(U.uTime, (now - t0) / 1000 + (opts.seed || 0));
      gl.uniform2f(U.uMouse, mouse.x, mouse.y); gl.uniform1f(U.uHover, mouse.h);
      if (tint.hold > 0) tint.hold -= 1 / fps; else tint.target = 0;
      tint.amt += (tint.target - tint.amt) * (tint.target > tint.amt ? 0.12 : 0.03);
      gl.uniform1f(U.uTintAmt, tint.amt);
      if (opts.textOnly) gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(frame);
    canvas.classList.add('is-on');
    var api = { resize: resize, tint: function (hex, strength) {
      var h = String(hex || '#ffffff').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
      var n = parseInt(h, 16); gl.uniform3f(U.uTint, (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
      tint.target = strength == null ? 0.55 : strength; tint.hold = 0.9; last = 0;
    } };
    canvas.__kdl = api;
    return api;
  }
  window.KDLiquid = KDLiquid;
  window.KDLiquidTint = function (hex) {
    Array.prototype.forEach.call(document.querySelectorAll('canvas[data-liquid-tint]'), function (c) { if (c.__kdl) c.__kdl.tint(hex); });
  };

  // auto-init: <canvas data-liquid data-liquid-text="KIT DESIGNA" data-liquid-dim=".5">
  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('canvas[data-liquid]'), function (c, i) {
      KDLiquid(c, {
        text: c.getAttribute('data-liquid-text') || '',
        dim: c.hasAttribute('data-liquid-dim') ? parseFloat(c.getAttribute('data-liquid-dim')) : 1,
        scale: parseFloat(c.getAttribute('data-liquid-scale') || '1.4'),
        textY: c.hasAttribute('data-liquid-y') ? parseFloat(c.getAttribute('data-liquid-y')) : 0.92,
        host: c.closest('[data-liquid-host]') || c,
        textOnly: c.hasAttribute('data-liquid-textonly'),
        when: c.getAttribute('data-liquid-when') || '',
        quality: parseFloat(c.getAttribute('data-liquid-quality') || '1'),
        fixed: c.hasAttribute('data-liquid-fixed'),
        seed: i * 17.3
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
