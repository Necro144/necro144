/* Morph gallery: photos dissolve into each other through drifting noise.
   Plain JS + WebGL. Without WebGL (or with reduced motion) it cross-fades.
   Markup: <div class="morph" data-morph><div class="morph-stage"><img ...>...</div></div> */
(function () {
  'use strict';
  var root = document.querySelector('[data-morph]');
  if (!root) return;
  var stage = root.querySelector('.morph-stage');
  var imgs = Array.prototype.slice.call(stage.querySelectorAll('img'));
  if (imgs.length < 2) return;

  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var index = 0, busy = false, queued = null, timer = null, visible = true, held = false;

  root.classList.add('is-live');
  stage.tabIndex = 0;
  stage.setAttribute('aria-roledescription', 'carousel');
  stage.setAttribute('aria-label', 'Photo samples. Use left and right arrow keys.');
  imgs.forEach(function (im, i) { im.loading = 'eager'; im.classList.toggle('on', i === 0); });

  function button(cls, label, text, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.textContent = text;
    b.addEventListener('click', fn);
    return b;
  }
  stage.appendChild(button('morph-arrow morph-prev', 'Previous photo', '‹', function () { go(index - 1); }));
  stage.appendChild(button('morph-arrow morph-next', 'Next photo', '›', function () { go(index + 1); }));

  var thumbs = document.createElement('div');
  thumbs.className = 'morph-thumbs';
  var dots = imgs.map(function (im, i) {
    var b = button('morph-thumb', 'Show photo ' + (i + 1) + ': ' + im.alt, '', function () { go(i); });
    var t = document.createElement('img');
    t.src = im.getAttribute('src'); t.alt = ''; t.width = 60; t.height = 90;
    b.appendChild(t); thumbs.appendChild(b);
    return b;
  });
  root.appendChild(thumbs);
  function mark() { dots.forEach(function (d, i) { d.setAttribute('aria-current', i === index ? 'true' : 'false'); }); }
  mark();

  /* ---- WebGL dissolve ---- */
  var canvas = document.createElement('canvas');
  var gl = still ? null : canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  var uProgress, uAspect, textures = [];

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  function setup() {
    var vs = shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}');
    var fs = shader(gl.FRAGMENT_SHADER, [
      'precision mediump float;varying vec2 uv;uniform sampler2D a,b;uniform float t;uniform vec2 ra,rb;uniform float box;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}',
      'float fbm(vec2 p){return .55*n(p)+.3*n(p*2.3)+.15*n(p*5.1);}',
      /* object-fit: cover */
      'vec2 cover(vec2 c,float img){vec2 s=img>box?vec2(box/img,1.):vec2(1.,img/box);return (c-.5)*s+.5;}',
      'void main(){float noise=fbm(uv*vec2(3.,5.)+vec2(0.,t*1.4));',
      'float m=smoothstep(noise-.12,noise+.12,t*1.3-.15);',
      'vec2 d=vec2(noise-.5)*.14;',
      'vec4 from=texture2D(a,cover(uv+d*t,ra.x));vec4 to=texture2D(b,cover(uv-d*(1.-t),rb.x));',
      'float edge=m*(1.-m)*4.;',
      'gl_FragColor=mix(from,to,m)+vec4(.83,.69,.42,0.)*edge*.22;}'
    ].join('\n'));
    if (!vs || !fs) return false;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'a'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'b'), 1);
    uProgress = gl.getUniformLocation(prog, 't');
    uAspect = { a: gl.getUniformLocation(prog, 'ra'), b: gl.getUniformLocation(prog, 'rb'), box: gl.getUniformLocation(prog, 'box') };
    return true;
  }
  if (gl && setup()) {
    canvas.className = 'morph-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.insertBefore(canvas, stage.querySelector('.morph-arrow'));
    canvas.addEventListener('webglcontextlost', function () { gl = null; canvas.remove(); busy = false; });
  } else gl = null;

  function texture(i) {
    if (textures[i]) return textures[i];
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imgs[i]);
    textures[i] = t;
    return t;
  }

  function show(i) {
    imgs.forEach(function (im, k) { im.classList.toggle('on', k === i); });
  }

  function morph(from, to) {
    var w = Math.round(stage.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    var h = Math.round(stage.clientHeight * Math.min(window.devicePixelRatio || 1, 2));
    canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); var ta = texture(from); gl.bindTexture(gl.TEXTURE_2D, ta);
    gl.activeTexture(gl.TEXTURE1); var tb = texture(to); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tb);
    gl.uniform2f(uAspect.a, imgs[from].naturalWidth / imgs[from].naturalHeight, 0);
    gl.uniform2f(uAspect.b, imgs[to].naturalWidth / imgs[to].naturalHeight, 0);
    gl.uniform1f(uAspect.box, w / h);
    var start = null, over = false;
    function finish() { if (over) return; over = true; clearTimeout(guard); done(to); }
    var guard = setTimeout(finish, 1800); /* if the browser pauses animation frames */
    function frame(now) {
      if (!gl || over) return;
      if (start === null) start = now;
      var x = Math.min((now - start) / 1100, 1);
      gl.uniform1f(uProgress, x * x * (3 - 2 * x));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (x === 0 || start === now) canvas.classList.add('on');
      if (x < 1) requestAnimationFrame(frame); else finish();
    }
    requestAnimationFrame(frame);
  }

  function done(to) {
    show(to);
    canvas.classList.remove('on');
    busy = false;
    if (queued !== null && queued !== index) { var q = queued; queued = null; go(q); }
    queued = null;
  }

  function go(i) {
    var to = (i + imgs.length) % imgs.length;
    if (to === index) return;
    if (busy) { queued = to; return; }
    var from = index;
    if (!imgs[to].complete || !imgs[to].naturalWidth) return;
    index = to; mark(); restart();
    if (gl && imgs[from].naturalWidth) {
      busy = true;
      try { morph(from, to); }
      catch (e) { gl = null; canvas.remove(); busy = false; show(to); }
    } else show(to);
  }

  /* ---- keyboard, swipe, autoplay ---- */
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  });
  var x0 = null, y0 = null;
  stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
  stage.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
  });
  function restart() {
    clearInterval(timer);
    if (still) return;
    timer = setInterval(function () { if (visible && !held && !document.hidden) go(index + 1); }, 4500);
  }
  root.addEventListener('mouseenter', function () { held = true; });
  root.addEventListener('mouseleave', function () { held = false; });
  root.addEventListener('focusin', function () { held = true; });
  root.addEventListener('focusout', function () { held = false; });
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.3 }).observe(stage);
  }
  restart();
})();
