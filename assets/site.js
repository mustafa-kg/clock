// حركة موقع Clock: تمرير قصصي هادئ. لا مكتبات، ولا أي عمل والصفحة ساكنة:
// كل requestAnimationFrame يعمل فقط أثناء التمرير ويتوقف عند السكون أو عند إخفاء التبويب.
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const hasIO = 'IntersectionObserver' in window;

  // 1) دخول البطل مرة واحدة
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.hero').forEach(h => h.classList.add('is-ready'))));

  // 2) ظهور العناصر من جهتها، مرة واحدة ثم تبقى (بلا اختفاء عند الرجوع)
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
      imgs.forEach(m => { m.loading = 'eager'; });
      pre.disconnect();
    }, { rootMargin: '100% 0px' });
    pre.observe(st);
  });

  // 4) ما يتغير مع التمرير فقط: الرأس، شريط التقدم، عمق خفيف للصور الثابتة
  const top = document.querySelector('.top');
  const bar = document.querySelector('.progress span');
  const pars = reduce || !desktop ? [] : $$('.stage-par');
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const y = scrollY, max = root.scrollHeight - innerHeight;
      if (top) top.classList.toggle('scrolled', y > 24);
      if (bar) bar.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
      for (const p of pars) {
        const r = p.closest('.story-in').getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const prog = (innerHeight - r.top) / (innerHeight + r.height); // 0..1 عبر القسم
        p.style.transform = `translate3d(0, ${((0.5 - prog) * 28).toFixed(1)}px, 0)`;
      }
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // 5) تمرير ناعم لعجلة الماوس على الحاسبة فقط (الهاتف واللمس: تمرير النظام)
  if (desktop && !reduce) {
    root.classList.add('smooth');
    const LERP = 0.09;
    let target = scrollY, cur = scrollY, raf = 0, active = false;
    const maxY = () => root.scrollHeight - innerHeight;
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; active = false; };
    const step = () => {
      cur += (target - cur) * LERP;
      if (Math.abs(target - cur) < 0.5) { cur = target; scrollTo(0, cur); stop(); return; }
      scrollTo(0, cur);
      raf = requestAnimationFrame(step);
    };
    const go = to => {
      if (!active) cur = scrollY;
      target = Math.max(0, Math.min(maxY(), to));
      active = true;
      if (!raf) raf = requestAnimationFrame(step);
    };
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('.menu-list, .fab-menu, textarea, select')) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
      go((active ? target : scrollY) + d);
    }, { passive: false });
    // لوحة المفاتيح وشريط التمرير يبقيان طبيعيين: نتزامن معهما ونحن ساكنون
    addEventListener('scroll', () => { if (!active) { target = cur = scrollY; } }, { passive: true });
    addEventListener('keydown', stop);
    // روابط الأقسام (#systems ...) تنزل بنفس النعومة، ثم يُنقل التركيز للقسم
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const u = new URL(a.href, location.href);
      if (u.pathname !== location.pathname || !u.hash) return;
      const t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
      if (!t) return;
      e.preventDefault();
      history.pushState(null, '', u.hash);
      go(t.getBoundingClientRect().top + scrollY - 72);
      if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true });
      const d = a.closest('details');
      if (d) d.removeAttribute('open');
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  }
})();
