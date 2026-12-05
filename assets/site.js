// حركة صفحات Clock (للكمبيوتر، للهاتف، الأنظمة، سجل التحديثات). بلا مكتبات.
// القاعدة: لا شيء يعمل والصفحة ساكنة. كل requestAnimationFrame يعمل فقط أثناء التمرير أو الطيران أو حركة الماوس،
// ويتوقف عند السكون أو إخفاء التبويب. الحركة transform و opacity فقط، و«تقليل الحركة» يطفئها.
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const hasIO = 'IntersectionObserver' in window;
  const rtl = root.dir === 'rtl';
  const path = document.body.classList.contains('path');
  const topBar = document.querySelector('.top');
  const headH = () => (topBar ? topBar.getBoundingClientRect().height : 0);
  // موقع العنصر في الصفحة من التخطيط (لا يتأثر بحركات transform أثناء التمرير)
  const docTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  document.addEventListener('visibilitychange', () => root.classList.toggle('tab-hidden', document.hidden));

  // 1) دخول البطل مرة واحدة
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.hero').forEach(h => h.classList.add('is-ready'))));

  // 2) ظهور العناصر من جهتها مرة واحدة، والأرقام تعدّ مرة واحدة
  const countUp = el => {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1300;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const revealIO = hasIO && !reduce ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    revealIO.unobserve(e.target);
    $$('[data-count]', e.target).forEach(countUp);
  }), { rootMargin: '0px 0px -10% 0px', threshold: .1 }) : null;
  $$('.reveal, [data-line]').forEach(el => {
    if (!revealIO) { el.classList.add('in'); return; }
    $$('[data-count]', el).forEach(c => { c.textContent = '0'; });
    revealIO.observe(el);
  });

  // 3) قصص التمرير: الخطوة في وسط الشاشة تختار صورة الإطار الثابت
  $$('[data-story]').forEach(st => {
    const steps = $$('.st', st), imgs = $$('.st-img', st);
    if (!hasIO || !imgs.length) return;
    const pick = step => {
      steps.forEach(s => s.classList.toggle('is-on', s === step));
      const k = +step.dataset.img;
      imgs.forEach((m, i) => m.classList.toggle('is-on', i === k));
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) pick(e.target); }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => io.observe(s));
    // تحميل صور القصة قبل الوصول لها بشاشة، حتى لا يظهر إطار فارغ عند التبديل
    const pre = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      imgs.forEach(m => { if (m.tagName === 'IMG') m.loading = 'eager'; });
      pre.disconnect();
    }, { rootMargin: '100% 0px' });
    pre.observe(st);
  });

  // 3ب) تبويبات الأنظمة: زر لكل نظام وصورة كبيرة واحدة. الأسهم تتنقل بين الأزرار. بلا جافاسكربت تظهر كل الأنظمة
  $$('[role="tablist"]').forEach(list => {
    const tabs = $$('[role="tab"]', list);
    const panelOf = t => document.getElementById(t.getAttribute('aria-controls'));
    const show = (t, focus) => {
      tabs.forEach(x => {
        const on = x === t;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        const p = panelOf(x);
        p.classList.toggle('is-on', on);
        p.hidden = !on;
      });
      if (focus) t.focus();
      // بالهاتف الشريط يتمرر أفقياً: نجعل التبويب المختار ظاهراً
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    };
    tabs.forEach(t => {
      t.addEventListener('click', () => show(t));
      t.addEventListener('keydown', e => {
        const i = tabs.indexOf(t);
        const k = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, Home: -i, End: tabs.length - 1 - i }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        show(tabs[(i + k + tabs.length) % tabs.length], true);
      });
    });
    show(tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0]);
    // صور الأنظمة الأخرى تُحمّل قبل الوصول للقسم، حتى لا يظهر إطار فارغ عند الضغط
    const panels = list.parentElement;
    if (hasIO) {
      const pre = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        $$('img[loading="lazy"]', panels).forEach(m => { m.loading = 'eager'; });
        pre.disconnect();
      }, { rootMargin: '100% 0px' });
      pre.observe(panels);
    }
  });

  // 4) ما يتغير مع التمرير فقط: الرأس، شريط التقدم، غطاء الحاسبة في البطل ينفتح، عمق خفيف للإطارات الثابتة
  const bar = document.querySelector('.progress span');
  const lid = reduce ? null : document.querySelector('.hero-pc .hero-visual');
  const pars = reduce || !fine ? [] : $$('.stage-par');
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const y = scrollY, max = root.scrollHeight - innerHeight;
      if (topBar) topBar.classList.toggle('scrolled', y > 24);
      if (bar) bar.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
      // الغطاء مائل قليلاً للخلف عند الفتح، ويستقيم خلال أول نصف شاشة من النزول
      if (lid && y < innerHeight * 1.2) lid.style.setProperty('--lid', Math.max(0, 1 - y / (innerHeight * 0.55)).toFixed(3));
      for (const p of pars) {
        const r = p.closest('.story-in').getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const prog = (innerHeight - r.top) / (innerHeight + r.height);
        p.style.transform = `translate3d(0, ${((0.5 - prog) * 28).toFixed(1)}px, 0)`;
      }
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // 5) عجلة الماوس الناعمة. في صفحات المسار (body.path) تتوقف الصفحة عند بداية كل قسم [data-pose]:
  //    داخل القسم تنزل بحرية، والمسافة بين قسمين ليست مكان وقوف: دفعة واحدة توصلك لبداية القسم التالي.
  //    الماوس فقط؛ اللمس ولوحة المفاتيح وشريط التمرير تبقى طبيعية.
  let glideTo = null;
  if (fine && !reduce) {
    root.classList.add('smooth');
    let target = scrollY, current = scrollY, raf = 0, last = 0;
    let held = null, heldAt = 0, pushed = 0;
    const maxY = () => root.scrollHeight - innerHeight;
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const tick = now => {
      const dt = Math.min(64, now - (last || now - 16.7)); last = now;
      current += (target - current) * (1 - Math.pow(1 - 0.075, dt / 16.7));
      if (Math.abs(target - current) < 0.5) { current = target; raf = 0; } else raf = requestAnimationFrame(tick);
      scrollTo({ top: current, behavior: 'instant' });
    };
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    glideTo = y => { if (!raf) current = scrollY; target = Math.max(0, Math.min(maxY(), y)); held = null; start(); };
    const scrollsItself = n => {
      for (; n && n !== document.body && n !== root; n = n.parentElement) {
        if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return true;
      }
      return false;
    };
    let zoneList = null;
    const zones = () => {
      if (zoneList) return zoneList;
      const off = headH(), max = maxY();
      const list = $$('main [data-pose]').map(el => {
        const top = docTop(el);
        const s = Math.max(0, Math.round(top - off));
        const e = Math.round(top + el.offsetHeight - innerHeight);
        // قسم أطول من الشاشة بقليل (حشوة أسفله فقط) يُعامل كقسم بطول الشاشة: لا وقفة ثانية فيه
        return { start: s, end: e - s < innerHeight * 0.2 ? s : e };
      }).filter(z => z.start <= max);
      list.forEach(z => { z.start = Math.min(z.start, max); z.end = Math.min(z.end, max); });
      if (list.length) list[0].start = 0;
      // آخر الصفحة: منطقة وقوف فقط إذا بقيت مسافة بعد آخر قسم. بدون هذا الشرط (بعد حذف التذييل) كان الصعود من الأسفل يعلق
      const lastEnd = list.length ? list[list.length - 1].end : -1;
      if (lastEnd < max - 1) list.push({ start: max, end: max });
      return (zoneList = list);
    };
    if (path) {
      const reset = () => { zoneList = null; };
      addEventListener('resize', reset);
      if ('ResizeObserver' in window) new ResizeObserver(reset).observe(document.body);
    }
    const route = (t, d) => {
      const z = zones();
      let i = 0;
      while (i < z.length - 1 && z[i + 1].start <= t + 1) i++;
      const cur = z[i], next = t + d;
      if (d > 0) {
        if (t < cur.end - 1) return { y: Math.min(next, cur.end) };
        const n = z[i + 1];
        return n ? { y: n.start, land: true } : { y: cur.end };
      }
      if (t > cur.end + 1) return { y: cur.end, land: true };
      if (t > cur.start + 1) return { y: Math.max(next, cur.start) };
      const p = z[i - 1];
      return p ? { y: p.end, land: true } : { y: 0 };
    };
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('.menu-list, .fab-menu')) return;
      if (scrollsItself(e.target)) return;
      e.preventDefault();
      if (!raf) current = target = scrollY;
      const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      let next = target + d;
      if (path) {
        const now = performance.now();
        if (held !== null && Math.abs(target - held) < 2) {
          if (now - heldAt < 380) return; // بقية الدفعة التي أوصلتنا
          pushed += Math.abs(d);
          if (pushed < innerHeight * 0.12) return;
          held = null;
        }
        const r = route(target, d);
        next = r.y;
        if (r.land) { held = next; heldAt = now; pushed = 0; }
      }
      target = Math.max(0, Math.min(maxY(), next));
      start();
    }, { passive: false });
    addEventListener('keydown', stop);
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) stop(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  }

  // روابط الأقسام (#systems ...) تنزل بنفس النعومة، ثم يُنقل التركيز للقسم
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href);
    if (u.pathname !== location.pathname || !u.hash) return;
    const t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
    if (!t) return;
    const d = a.closest('details');
    if (d) d.removeAttribute('open');
    if (!glideTo) return; // اللمس وتقليل الحركة: سلوك المتصفح (scroll-behavior في CSS)
    e.preventDefault();
    history.pushState(null, '', u.hash);
    glideTo(docTop(t) - headH());
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  // 6) ضغطة الأزرار، وميلان البطاقات مع الماوس (إطار واحد لكل حركة ماوس فقط)
  let pressed = null;
  const release = () => { if (pressed) pressed.classList.remove('is-pressed'); pressed = null; };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.btn, .switch, .chips-row a');
    if (!b) return;
    release(); pressed = b; b.classList.add('is-pressed');
  }, { passive: true });
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });
  if (fine && !reduce) {
    let tiltEl = null, x = 0, y = 0, traf = 0;
    const reset = () => { if (tiltEl) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); } tiltEl = null; };
    const frame = () => {
      traf = 0;
      if (!tiltEl) return;
      const r = tiltEl.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((x - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((y - r.top) / r.height) * 2 - 1));
      tiltEl.style.setProperty('--rx', `${(-ny * 3.5).toFixed(2)}deg`);
      tiltEl.style.setProperty('--ry', `${(nx * 3.5).toFixed(2)}deg`);
    };
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target.closest ? e.target.closest('.tilt') : null;
      if (t !== tiltEl) reset();
      tiltEl = t; x = e.clientX; y = e.clientY;
      if (tiltEl && !traf) traf = requestAnimationFrame(frame);
    }, { passive: true });
    document.addEventListener('pointerout', e => { if (tiltEl && !(e.relatedTarget && tiltEl.contains(e.relatedTarget))) reset(); }, { passive: true });
  }

  // 7) الشعار الطائر: شعار Clock يرافق الزائر بين وقفات الأقسام أثناء النزول.
  //    كل قسم يحمل data-pose="x y w roll" (x و y مركز الشعار كنسبة من الشاشة، x من جهة بداية الصفحة، w عرضه كنسبة من
  //    عرض الشاشة)، و data-pose-m للهواتف. data-perch="selector" + data-perch-at="fx fy fw [roll]" يُنزل الشعار على عنصر
  //    (مثلاً زاوية الحاسبة في البطل) ويتحرك معه. على الشاشات العريضة يستقر بجانب عنوان القسم في الهامش.
  //    الحلقة تعمل فقط والشعار يتحرك، ثم تتوقف.
  const sections = $$('main [data-pose]');
  const foot = document.querySelector('.foot');
  if (sections.length) {
    const layer = document.createElement('div');
    layer.className = 'fly-layer';
    layer.setAttribute('aria-hidden', 'true');
    const logo = document.querySelector('.brand img');
    const src = logo ? logo.getAttribute('src').replace('logo-64.webp', 'logo-256.webp') : 'assets/logo-256.webp';
    layer.innerHTML = `<div class="fly"><img src="${src}" width="100" height="100" alt="" decoding="async"></div>`;
    document.body.append(layer);
    const fly = layer.firstElementChild;
    const BASE = 100;
    const phone = matchMedia('(max-width: 760px)');
    const wrapEl = document.querySelector('main .wrap');
    let poses = [], tops = [], footTop = Infinity, gut = 0, hh = 0;
    const parse = el => {
      const raw = (phone.matches && el.dataset.poseM) || el.dataset.pose;
      const [x, y, w, r = 0] = raw.trim().split(/\s+/).map(Number);
      const spot = el.dataset.perch && el.querySelector(el.dataset.perch);
      if (spot && spot.offsetWidth) {
        const [fx = 0.5, fy = 0.5, fw = 0.2, pr = r] = (el.dataset.perchAt || '').trim().split(/\s+/).filter(Boolean).map(Number);
        return { x, y, w, r: pr, perch: { el: spot, fx, fy, fw }, still: Math.max(0.3, 1 - (innerHeight * 0.95) / el.offsetHeight) };
      }
      // بجانب عنوان القسم وهو تحت الرأس (في الهامش على الشاشات العريضة، وفوق العنوان على غيرها)
      const head = !el.classList.contains('hero') && el.querySelector('h2');
      if (head) {
        const hb = head.getBoundingClientRect();
        const top = hh + docTop(head) - docTop(el);
        const bh = Math.max(44, (phone.matches ? 0.11 : w) * innerWidth);
        const ty = gut >= 72 ? top + Math.min(hb.height, 90) / 2 : top - bh * 0.62;
        // على جهة العنوان نفسها إذا لم يكن في الوسط (x من جهة بداية الصفحة)
        const c = (hb.left + hb.width / 2) / innerWidth;
        const cx = rtl ? 1 - c : c;
        const nx = Math.abs(cx - 0.5) > 0.1 && !phone.matches ? (cx < 0.5 ? 0.05 : 0.95) : x;
        if (ty > hh + 18 && ty < innerHeight * 0.7) return { x: nx, y: ty / innerHeight, w, r: nx < 0.5 ? -Math.abs(r) : Math.abs(r), neat: true, still: Math.max(0.16, 1 - (innerHeight * 0.95) / el.offsetHeight) };
      }
      return { x, y, w, r };
    };
    const measure = () => {
      hh = headH();
      gut = wrapEl ? (innerWidth - wrapEl.getBoundingClientRect().width) / 2 : 0;
      poses = sections.map(parse);
      tops = sections.map(docTop);
      footTop = foot ? docTop(foot) : Infinity;
    };
    const live = p => {
      if (!p.perch) return p;
      const b = p.perch.el.getBoundingClientRect();
      const cx = rtl ? b.right - p.perch.fx * b.width : b.left + p.perch.fx * b.width;
      return { ...p, x: rtl ? 1 - cx / innerWidth : cx / innerWidth, y: (b.top + p.perch.fy * b.height) / innerHeight, w: (p.perch.fw * b.width) / innerWidth };
    };
    // الوقفات قرب الحافة تستقر في منتصف الهامش، بحجم يناسبه
    const edge = p => !p.perch && gut >= 72 && (p.x <= 0.15 || p.x >= 0.85);
    const px = (p, vw) => (edge(p) ? (p.x < 0.5 ? gut / 2 : vw - gut / 2) / vw : p.x);
    const pw = (p, vw) => (edge(p) ? Math.min(p.w * vw, gut * 0.7) : p.w * vw);
    const ease = k => (1 - Math.cos(Math.PI * k)) / 2;
    const clamp01 = v => Math.min(1, Math.max(0, v));
    const target = () => {
      const ref = scrollY + hh + 2;
      let i = 0;
      while (i < tops.length - 1 && ref >= tops[i + 1]) i++;
      const a = live(poses[i]);
      const b = live(poses[Math.min(i + 1, poses.length - 1)]);
      const span = (tops[i + 1] ?? Infinity) - tops[i];
      const hold = a.perch || a.neat ? Math.min(0.8, a.still) : 0.04;
      const k = i === poses.length - 1 ? 0 : ease(clamp01(((ref - tops[i]) / span - hold) / (0.96 - hold)));
      const vw = innerWidth, vh = innerHeight;
      const w = Math.min(a.perch || b.perch ? 120 : 96, Math.max(44, pw(a, vw) + (pw(b, vw) - pw(a, vw)) * k));
      const x = px(a, vw) + (px(b, vw) - px(a, vw)) * k;
      const xFrac = rtl ? 1 - x : x;
      const leave = Math.max(0, scrollY + vh - Math.max(footTop, vh)) * ((a.perch ? 0 : 1 - k) + (b.perch ? 0 : k));
      const perched = ((a.perch || a.neat) && k < 0.02) || ((b.perch || b.neat) && k > 0.98);
      const arc = Math.sin(Math.PI * k) * Math.min(0.1, Math.abs(px(b, vw) - px(a, vw)) * 0.14) * vh;
      return { x: xFrac * vw, y: (a.y + (b.y - a.y) * k) * vh - leave - arc, w, r: a.r + (b.r - a.r) * k, perched };
    };
    let cur = null, raf = 0, last = 0, calm = 0;
    const paint = () => {
      fly.style.transform = `translate3d(${(cur.x - BASE / 2).toFixed(1)}px, ${(cur.y - BASE / 2).toFixed(1)}px, 0) rotate(${cur.r.toFixed(2)}deg) scale(${(cur.w / BASE).toFixed(3)})`;
    };
    const frame = now => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const tg = target();
      const a = 1 - Math.exp(-dt * (tg.perched ? 10 : 4.4));
      const dx = tg.x - cur.x, dy = tg.y - cur.y;
      cur.x += dx * a; cur.y += dy * a; cur.w += (tg.w - cur.w) * a;
      // ميلان خفيف مع اتجاه الحركة فوق ميلان القسم
      cur.r += (tg.r + Math.max(-12, Math.min(12, dy * 0.04)) - cur.r) * a;
      paint();
      const moving = Math.abs(dx) + Math.abs(dy) + Math.abs(tg.w - cur.w) > 0.8;
      if (moving) calm = now;
      if (!moving && now - calm > 300) { raf = 0; last = 0; return; }
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && cur && !document.hidden) raf = requestAnimationFrame(frame); };
    const start = () => {
      measure();
      const first = target();
      if (reduce) {
        cur = first; paint();
        const snap = () => { cur = target(); paint(); };
        addEventListener('scroll', snap, { passive: true });
        addEventListener('resize', () => { measure(); snap(); });
        if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); snap(); }).observe(document.body);
        return;
      }
      // يطير داخلاً من جهة بداية الصفحة عند الفتح
      cur = { ...first, x: rtl ? innerWidth + 120 : -120, y: first.y + innerHeight * 0.15 };
      paint();
      kick();
      addEventListener('scroll', kick, { passive: true });
      addEventListener('resize', () => { measure(); kick(); });
      phone.addEventListener('change', () => { measure(); kick(); });
      if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    };
    // بعد الخطوط حتى تُقاس العناوين بحجمها النهائي (بحد أقصى ثانية)
    const fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1000))]) : Promise.resolve();
    fontsReady.then(start);
  }
  window.__clockReady = true;
})();
