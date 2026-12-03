// الرئيسية: الشريط ثلاثي الأبعاد. يعمل فقط إذا وضع سكربت الرأس الصنف rb-3d (WebGL2، بلا «تقليل الحركة»، جهاز غير ضعيف).
// التمرير يعطي تقدماً p من 0 إلى 1 (يلحق بالهدف بنعومة p += (الهدف - p) × 0.09):
//   0–0.12  العنوان يصعد        0–0.58  سطرا العنوان يعبران الشاشة باتجاهين متعاكسين
//   0.14–0.63  شريط الصور يمشي على مسار حلزوني حول الكاميرا، وكل صورة تخرج منه تطير إلى مكانها في شبكة الأنظمة
//   0.72–0.86  خط رفيع بين الصفوف    بعد 0.86  الصور روابط، واسم النظام يظهر فوق الصورة
// three.js محفوظ محلياً (assets/vendor) ويُحمّل بعد ظهور الصفحة. لا حلقة رسم دائمة: الرسم يتوقف حين يستقر p
// (وحين يخرج القسم من الشاشة)، ويعود مع التمرير أو تغيير حجم النافذة. أي خطأ في WebGL = النسخة الثابتة.
(() => {
  'use strict';
  const root = document.documentElement;
  const hero = document.querySelector('.rb');
  if (!hero || !root.classList.contains('rb-3d')) return;
  const SCRIPT = (document.currentScript && document.currentScript.src) || location.href;

  const track = hero.querySelector('.rb-track');
  const stage = hero.querySelector('.rb-stage');
  const head = hero.querySelector('.rb-head');
  const l1 = hero.querySelector('.rb-l1');
  const l2 = hero.querySelector('.rb-l2');
  const cap = hero.querySelector('.rb-cap');
  const fx = hero.querySelector('.rb-fx');
  const rows = [...hero.querySelectorAll('.rb-rows span')];
  const label = hero.querySelector('.rb-label');
  const slots = [...hero.querySelectorAll('.rb-grid li')];
  const pill = hero.querySelector('.rb-pill');
  const canvas = hero.querySelector('.rb-canvas');
  const cards = JSON.parse(stage.dataset.cards);
  const styled = [head, l1, l2, cap, fx, label, ...rows, ...slots];

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const span = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const mix = (a, b, t) => a + (b - a) * t;
  const out = t => 1 - (1 - t) ** 3;

  // أبعاد البطاقة على المسار والشبكة (وحدات المشهد)
  const W = 2.1, H = 1.32, GAP = 0.03, STEP = W + GAP, NX = 28, NY = 3, GRID_Z = 8;

  let p = 0, target = 0, raf = 0, inView = true, dead = false, scene = null, landed = false;
  let vw = innerWidth, vh = stage.clientHeight || innerHeight, off = 0, G = null, hoverSlot = -1;
  const stat = { frames: 0, renders: 0 };
  window.__rb = { stat, get p() { return p; }, get target() { return target; }, get ready() { return !!scene; } };

  // ---------- الشبكة: الكاميرا والأماكن (رياضيات بلا three حتى تُوضع الروابط قبل تحميله) ----------
  function layout(aspect) {
    // تحت 16:9 يبقى عرض المشهد ثابتاً، فيكبر مجال الرؤية العمودي
    const fov = aspect < 16 / 9 ? Math.atan(0.561 / aspect) * 360 / Math.PI : 35;
    const vh8 = 2 * GRID_Z * Math.tan(fov * Math.PI / 360);
    const vw8 = vh8 * aspect;
    const narrow = aspect < 0.9;
    const cols = narrow ? 2 : 3, nrows = narrow ? 3 : 2;
    const gap = 0.017 * vw8;
    let cw = ((narrow ? 0.88 : 0.74) * vw8 - (cols - 1) * gap) / cols;
    let ch = cw * H / W;
    const maxH = 0.62 * vh8, th = nrows * ch + (nrows - 1) * gap;
    if (th > maxH) { const k = (maxH - (nrows - 1) * gap) / (nrows * ch); cw *= k; ch *= k; }
    const yc = -0.02 * vh8; // الشبكة أوطأ قليلاً من الوسط حتى يبقى مكان لعنوانها
    const list = [];
    for (let k = 0; k < 6; k++) {
      const r = Math.floor(k / cols), cv = cols - 1 - (k % cols); // من اليمين لليسار
      list.push({ r, cv, x: (cv - (cols - 1) / 2) * (cw + gap), y: yc + ((nrows - 1) / 2 - r) * (ch + gap) });
    }
    return { fov, vw8, vh8, cols, nrows, gap, cw, ch, yc, slots: list };
  }

  function place() {
    const aspect = (stage.clientWidth || vw) / vh;
    G = layout(aspect);
    const pctX = x => (0.5 + x / G.vw8) * 100;
    const pctY = y => (0.5 - y / G.vh8) * 100;
    G.slots.forEach((s, k) => {
      const st = slots[k] && slots[k].style;
      if (!st) return;
      st.setProperty('--x', pctX(s.x - G.cw / 2) + '%');
      st.setProperty('--y', pctY(s.y + G.ch / 2) + '%');
      st.setProperty('--w', (G.cw / G.vw8) * 100 + '%');
      st.setProperty('--h', (G.ch / G.vh8) * 100 + '%');
    });
    const gw = G.cols * G.cw + (G.cols - 1) * G.gap;
    rows.forEach((el, r) => {
      el.hidden = r >= G.nrows - 1;
      const y = G.yc + ((G.nrows - 1) / 2 - r - 0.5) * (G.ch + G.gap);
      el.style.setProperty('--x', pctX(-gw / 2) + '%');
      el.style.setProperty('--w', (gw / G.vw8) * 100 + '%');
      el.style.setProperty('--y', pctY(y) + '%');
    });
    const top = G.yc + (G.nrows / 2) * G.ch + ((G.nrows - 1) / 2) * G.gap;
    label.style.setProperty('--y', pctY(top) + '%');
  }

  // ---------- الحلقة: تعمل فقط ما دام p يتحرك (أو صورة تظهر أو بطاقة تُرفع) ----------
  function readTarget() {
    const r = track.getBoundingClientRect();
    const max = r.height - vh;
    target = max > 0 ? clamp(-r.top / max, 0, 1) : 0;
  }
  function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    stat.frames++;
    const d = target - p;
    p = !inView || Math.abs(d) < 2e-4 ? target : p + d * 0.09;
    dom(p);
    let more = p !== target;
    if (scene && inView) { stat.renders++; more = scene.render(p) || more; }
    if (more && inView) kick();
  }

  function dom(p) {
    head.style.transform = `translate3d(0,${((1 - out(span(p, 0, 0.12))) * 0.34 * vh).toFixed(2)}px,0)`;
    const e = span(p, 0, 0.58) ** 1.6 * 1.26 * vw; // يتقاطعان قرب 0.2 ويخرجان قبل 0.58
    l1.style.transform = `translate3d(${(off - e).toFixed(2)}px,0,0)`;
    l2.style.transform = `translate3d(${(e - off).toFixed(2)}px,0,0)`;
    cap.style.opacity = 1 - span(p, 0.52, 0.57);
    fx.style.opacity = 1 - span(p, 0, 0.05);
    const draw = out(span(p, 0.72, 0.86)).toFixed(4);
    rows.forEach(el => el.style.setProperty('--draw', draw));
    label.style.opacity = span(p, 0.74, 0.86);
    const now = p > 0.86;
    if (now !== landed) {
      landed = now;
      stage.classList.toggle('is-landed', landed);
      if (!landed) { setHover(-1); pill.classList.remove('is-on'); }
    }
  }

  function resize() {
    vw = innerWidth;
    vh = stage.clientHeight || innerHeight;
    off = (vw <= 700 ? 0.12 : 0.22) * vw;
    place();
    if (scene) scene.resize(stage.clientWidth || vw, vh);
    readTarget();
    kick();
  }

  // ---------- اسم النظام والرفع عند المرور أو التركيز ----------
  function setHover(k) {
    if (hoverSlot === k) return;
    hoverSlot = k;
    if (scene) scene.hover(k);
    kick();
  }
  function pillAt(x, y) { pill.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-140%)`; }
  slots.forEach((li, k) => {
    const a = li.querySelector('a');
    const name = li.querySelector('.rb-name').textContent;
    const at = e => { const b = stage.getBoundingClientRect(); pillAt(e.clientX - b.left, e.clientY - b.top); };
    a.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || !landed) return;
      pill.textContent = name; at(e); pill.classList.add('is-on'); setHover(k);
    });
    a.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && landed) at(e); });
    a.addEventListener('pointerleave', () => { pill.classList.remove('is-on'); setHover(-1); });
    a.addEventListener('focus', () => {
      if (!a.matches(':focus-visible')) return;
      // التنقل بلوحة المفاتيح قبل استقرار الشبكة: ننزل إلى مكانها
      // (بعد إطار، لأن المتصفح نفسه يحرك الصفحة عند التركيز)
      if (!landed) {
        requestAnimationFrame(() => {
          const top = track.getBoundingClientRect().top + scrollY;
          scrollTo(0, top + (track.offsetHeight - vh) * 0.95);
        });
      }
      const b = li.getBoundingClientRect(), s = stage.getBoundingClientRect();
      pill.textContent = name; pillAt(b.left - s.left + b.width / 2, b.top - s.top + 16);
      pill.classList.add('is-on'); setHover(k);
    });
    a.addEventListener('blur', () => { pill.classList.remove('is-on'); setHover(-1); });
  });

  // ---------- النسخة الثابتة عند أي فشل ----------
  function fallback(err) {
    if (dead) return;
    dead = true;
    if (raf) cancelAnimationFrame(raf);
    if (err) console.warn('Clock: 3D off', err);
    root.classList.remove('rb-3d');
    stage.classList.remove('is-landed');
    styled.forEach(el => el.removeAttribute('style'));
    rows.forEach(el => { el.hidden = false; });
    if (scene) scene.dispose();
    scene = null;
  }

  // ---------- المشهد (three.js) ----------
  function makeScene(T) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = T.LinearSRGBColorSpace; // ألوان الصور تمر كما هي
    renderer.setClearColor(0x000000, 0);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback('context lost'); });
    const world = new T.Scene();
    const cam = new T.PerspectiveCamera(35, 1, 0.1, 200);

    // المسار: 161 نقطة، Catmull-Rom مركزي، وجدول بطول القوس (1201 عينة) للمشي بخطوات متساوية.
    // على الشاشات الطولية يكون مجال الرؤية العمودي كبيراً، فيُمدّ المسار عمودياً (yk) وتكبر البطاقة (ks) حتى لا يضيع الشريط في الوسط.
    const NS = 1200, TP = new Float32Array((NS + 1) * 3), TT = new Float32Array((NS + 1) * 3);
    let L = 1, railKey = '', ks = 1, RW = W, RH = H, RSTEP = STEP;
    function buildRail(aspect) {
      const tanV = Math.tan(G.fov * Math.PI / 360);
      const yk = aspect < 0.9 ? clamp((tanV / 0.315) * 0.5, 1, 2.4) : 1;
      ks = aspect < 0.9 ? clamp(1.6 - aspect * 0.6, 1, 1.4) : 1;
      const key = yk.toFixed(2) + '/' + ks.toFixed(2);
      if (key === railKey) return;
      railKey = key;
      RW = W * ks; RH = H * ks; RSTEP = RW + GAP * ks;
      const pts = [];
      for (let k = 0; k <= 160; k++) {
        const t = k / 160;
        const ph = mix(-1.5, Math.PI * 2 + 1.35, t);
        const cs = Math.cos(ph);
        const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
        const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
        const u = 2 * t - 1;
        // x معكوس: الشريط يدخل من اليمين (بداية القراءة بالعربي)
        pts.push(new T.Vector3(-edge * Math.sin(ph) * depth * 0.561, 0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63 * yk, -depth));
      }
      const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
      curve.arcLengthDivisions = 1500;
      L = curve.getLength();
      const v = new T.Vector3();
      for (let k = 0; k <= NS; k++) {
        curve.getPointAt(k / NS, v); TP[k * 3] = v.x; TP[k * 3 + 1] = v.y; TP[k * 3 + 2] = v.z;
        curve.getTangentAt(k / NS, v); TT[k * 3] = v.x; TT[k * 3 + 1] = v.y; TT[k * 3 + 2] = v.z;
      }
    }
    const P = [0, 0, 0], D = [0, 0, 0];
    function sample(a) {
      const ac = clamp(a, 0, L), s = (ac / L) * NS, i = Math.min(NS - 1, s | 0), f = s - i, b = i * 3;
      for (let j = 0; j < 3; j++) { P[j] = TP[b + j] + (TP[b + 3 + j] - TP[b + j]) * f; D[j] = TT[b + j] + (TT[b + 3 + j] - TT[b + j]) * f; }
      const n = Math.hypot(D[0], D[1], D[2]) || 1;
      D[0] /= n; D[1] /= n; D[2] /= n;
      const ex = a - ac; // خارج المسار: نكمل على المماس
      if (ex) { P[0] += D[0] * ex; P[1] += D[1] * ex; P[2] += D[2] * ex; }
    }

    const vert = `varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    const frag = `uniform sampler2D map;
uniform float uLoaded, uImgA, uFit, uHover;
varying vec2 vUv;
const float PA = ${(W / H).toFixed(5)};
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 uv = vUv;
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  vec2 q = (uv - 0.5) * vec2(PA, 1.0);
  float d = sdBox(q, vec2(PA * 0.5, 0.5), 0.018 * PA);
  float aa = max(fwidth(d), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask <= 0.0) discard;
  vec3 col;
  if (uFit < 0.5) {
    vec2 t = uv;
    if (uImgA > PA) t.x = (uv.x - 0.5) * PA / uImgA + 0.5; else t.y = (uv.y - 0.5) * uImgA / PA + 0.5;
    col = texture2D(map, t).rgb;
  } else {
    // صورة هاتف طولية: داخل البطاقة على خلفية ليلية
    vec2 b = vec2(uImgA * 0.5, 0.5) * 0.9;
    vec2 t = q / (b * 2.0) + 0.5;
    float m = 1.0 - smoothstep(-aa, aa, sdBox(q, b, 0.035));
    vec3 bg = mix(vec3(0.035, 0.045, 0.16), vec3(0.09, 0.11, 0.36), uv.y * 0.8 + 0.1 - length(q) * 0.25);
    col = mix(bg, texture2D(map, clamp(t, 0.0, 1.0)).rgb, m);
  }
  col = mix(vec3(0.075), col, uLoaded);
  col += (1.0 - smoothstep(0.0, 0.012, -d)) * 0.16; // حافة ضوء خفيفة
  col += uHover * 0.06;
  gl_FragColor = vec4(col, mask);
}`;

    const big = vw * Math.min(devicePixelRatio || 1, 1.5) > 1100;
    const items = cards.map(c => {
      const geo = new T.PlaneGeometry(1, 1, NX, NY);
      geo.attributes.position.setUsage(T.DynamicDrawUsage);
      const mat = new T.ShaderMaterial({
        vertexShader: vert, fragmentShader: frag, transparent: true, side: T.DoubleSide,
        uniforms: { map: { value: null }, uLoaded: { value: 0 }, uImgA: { value: c.kind === 'phone' ? 390 / 797 : 1280 / 746 }, uFit: { value: c.kind === 'phone' ? 1 : 0 }, uHover: { value: 0 } }
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.frustumCulled = false;
      world.add(mesh);
      const it = { c, mesh, mat, pos: geo.attributes.position, loaded: false, fade: 0, hover: 0 };
      const img = new Image();
      img.decoding = 'async';
      img.src = new URL(c.src + (c.kind === 'phone' ? '-390.webp' : big ? '-1280.webp' : '-640.webp'), document.baseURI).href;
      (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(() => {
        if (dead) return;
        const tex = new T.Texture(img);
        tex.colorSpace = T.NoColorSpace;
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        tex.needsUpdate = true;
        mat.uniforms.map.value = tex;
        mat.uniforms.uImgA.value = img.naturalWidth / img.naturalHeight;
        it.loaded = true;
        kick();
      }).catch(() => {});
      return it;
    });
    const n = items.length;

    function onRail(it, c) {
      const a = it.pos.array;
      for (let ix = 0; ix <= NX; ix++) {
        sample(c + (ix / NX - 0.5) * RW);
        // الأعلى = محور Y بعد جعله عمودياً على المماس
        let ux = -D[0] * D[1], uy = 1 - D[1] * D[1], uz = -D[2] * D[1];
        const un = Math.hypot(ux, uy, uz) || 1;
        ux /= un; uy /= un; uz /= un;
        for (let iy = 0; iy <= NY; iy++) {
          const ly = (0.5 - iy / NY) * RH, k = (iy * (NX + 1) + ix) * 3;
          a[k] = P[0] + ux * ly; a[k + 1] = P[1] + uy * ly; a[k + 2] = P[2] + uz * ly;
        }
      }
      it.pos.needsUpdate = true;
    }
    function onGrid(it, q) {
      const g = G.slots[it.c.slot], a = it.pos.array, iq = 1 - q;
      const dx = (g.cv - (G.cols - 1) / 2) * 1.2, dy = g.r === 0 ? 1 : -1;
      const ox = dx * G.vw8 * 0.62 * iq, oy = dy * G.vh8 * (g.cv === 1 ? 0.95 : 0.34) * iq;
      const tilt = iq * 0.22 * ((g.cv - 1) || 0.5) * dy, cs = Math.cos(tilt), sn = Math.sin(tilt);
      const sc = 1 + 0.035 * it.hover, cw = G.cw * sc, ch = G.ch * sc, lift = 0.3 * it.hover;
      for (let ix = 0; ix <= NX; ix++) {
        const lx = (ix / NX - 0.5) * cw, z = -GRID_Z - iq * 0.6 * Math.sin((ix / NX) * Math.PI) + lift;
        for (let iy = 0; iy <= NY; iy++) {
          const ly = (0.5 - iy / NY) * ch, k = (iy * (NX + 1) + ix) * 3;
          a[k] = g.x + ox + lx * cs - ly * sn; a[k + 1] = g.y + oy + lx * sn + ly * cs; a[k + 2] = z;
        }
      }
      it.pos.needsUpdate = true;
    }

    return {
      resize(w, h) {
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        buildRail(w / h);
        cam.fov = G.fov;
        cam.updateProjectionMatrix();
      },
      hover(k) { items.forEach(it => { it.want = it.c.slot === k && k >= 0 ? 1 : 0; }); },
      render(p) {
        let busy = false;
        const TOTAL = L + n * RSTEP, END = L;
        const o = span(p, 0.14, 0.63) * TOTAL;
        for (let i = 0; i < n; i++) {
          const it = items[i], u = it.mat.uniforms;
          if (it.loaded && it.fade < 1) { it.fade = Math.min(1, it.fade + 0.07); busy = true; }
          u.uLoaded.value = it.fade;
          const want = (landed && it.want) || 0;
          if (Math.abs(want - it.hover) > 0.003) { it.hover += (want - it.hover) * 0.2; busy = true; } else it.hover = want;
          u.uHover.value = it.hover;
          const c = o - i * RSTEP;
          if (c < END) {
            it.mesh.visible = c > -RW;
            if (it.mesh.visible) onRail(it, c);
          } else if (it.c.slot < 0) {
            it.mesh.visible = false; // صور الشريط فقط تخرج من الشاشة ولا تعود
          } else {
            const st = mix(0.14, 0.63, (END + i * RSTEP) / TOTAL);
            it.mesh.visible = true;
            onGrid(it, out(span(p, st, st + 0.13)));
          }
        }
        renderer.render(world, cam);
        return busy;
      },
      dispose() {
        items.forEach(it => { it.mesh.geometry.dispose(); it.mat.dispose(); if (it.mat.uniforms.map.value) it.mat.uniforms.map.value.dispose(); });
        renderer.dispose();
      }
    };
  }

  // ---------- التشغيل ----------
  resize();
  p = target; // فتح الصفحة في منتصف القسم (رجوع أو تحديث) لا يعيد الحركة من أولها
  dom(p);
  addEventListener('scroll', () => { readTarget(); kick(); }, { passive: true });
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 60); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      inView = es[es.length - 1].isIntersecting;
      if (inView) { readTarget(); kick(); }
    }).observe(track);
  }

  const start = () => {
    if (dead) return;
    import(new URL('vendor/three.module.min.js', SCRIPT).href).then(T => {
      if (dead) return;
      try { scene = makeScene(T); } catch (err) { fallback(err); return; }
      resize();
    }, fallback);
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 150));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
})();
