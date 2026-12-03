// البوابة: افتتاحية الشعار مرة واحدة في كل زيارة، ثم الشاشة المقسومة (الكمبيوتر / الهاتف).
// الماوس أو التركيز يكبّر جهة ويصغّر الأخرى، والضغطة تدخل. باللمس: أول ضغطة تكبّر، والثانية تدخل.
// كل الحركة transform و opacity، وتنتهي كلها: بعد الافتتاحية لا شيء يعمل. «تقليل الحركة» يلغي الافتتاحية.
(() => {
  'use strict';
  window.__gateReady = true;
  const root = document.documentElement;
  const gate = document.querySelector('.gate');
  const brand = document.querySelector('.brand');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(orientation: portrait) and (max-width: 820px)');

  // ---------- الجهتان ----------
  const sideOf = el => {
    if (!el || !el.closest || !gate.contains(el)) return null;
    return el.closest('.pc-panel, .side--pc') ? 'pc' : el.closest('.side--phone') || el === gate ? 'phone' : null;
  };
  const setActive = side => { if (!gate.dataset.enter) gate.dataset.active = side || 'none'; };
  let lastPointer = 'mouse';
  gate.addEventListener('pointerdown', e => { lastPointer = e.pointerType; });
  gate.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') setActive(sideOf(e.target)); });
  gate.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') setActive(null); });
  gate.addEventListener('focusin', e => { if (e.target !== gate && e.target.matches(':focus-visible')) setActive(sideOf(e.target)); });

  function enter(side) {
    const href = gate.querySelector(`.side--${side} .cta`).getAttribute('href');
    if (reduce.matches) { location.href = href; return; }
    gate.dataset.active = side;
    gate.dataset.enter = side;
    setTimeout(() => { location.href = href; }, 620);
  }
  gate.addEventListener('click', e => {
    if (gate.dataset.enter) { e.preventDefault(); return; }
    const side = sideOf(e.target);
    if (!side) return;
    const onButton = !!e.target.closest('.cta');
    if (!onButton && lastPointer === 'touch' && gate.dataset.active !== side) { setActive(side); return; }
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // «فتح في تبويب جديد» على الزر يبقى يعمل
    e.preventDefault();
    enter(side);
  });
  // الرجوع بزر المتصفح يعيد الصفحة كما تُركت
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    delete gate.dataset.enter;
    gate.dataset.active = 'none';
  });

  // ---------- الافتتاحية ----------
  const markSeen = () => { try { sessionStorage.setItem('clock-intro', '1'); } catch (e) { /* التخزين ممنوع */ } };
  const ready = () => { gate.classList.add('is-ready'); setTimeout(() => gate.classList.add('settled'), 900); };

  function playIntro() {
    const anims = [];
    const timers = [];
    const at = (ms, fn) => timers.push({ fn, id: setTimeout(() => { fn(); fn.done = true; }, ms) });
    // نقيس الشعار في مكانه (الشريط العلوي) ثم نبدأ به كبيراً في وسط الشاشة
    const box = brand.getBoundingClientRect();
    const logo = brand.querySelector('.brand-logo');
    const lb = logo.getBoundingClientRect();
    const scale = Math.min(3.4, (innerWidth * 0.7) / box.width);
    const dx = innerWidth / 2 - (box.left + box.width / 2);
    const dy = innerHeight / 2 - (box.top + box.height / 2);
    const centre = `translate(${dx}px, ${dy}px) scale(${scale})`;
    // إزاحة تضع الشعار وحده في الوسط والكلمة ما زالت مخفية
    const bx = (box.left + box.width / 2) - (lb.left + lb.width / 2);
    // بداية الطيران: منخفض وخارج الشاشة من اليسار (خطوط السرعة في الأيقونة خلف الكيس)
    const sx = -(innerWidth * 0.6) / scale;
    const sy = (innerHeight * 0.28) / scale;

    anims.push(brand.animate(
      [{ transform: centre }, { transform: centre, offset: 0.7, easing: 'cubic-bezier(.65,0,.3,1)' }, { transform: 'none' }],
      { duration: 3000, fill: 'both' }
    ));
    anims.push(logo.animate([
      { transform: `translate(${bx + sx}px, ${sy}px) rotate(-24deg) scale(.7)`, opacity: 0, easing: 'cubic-bezier(.3,.6,.4,1)' },
      { transform: `translate(${bx + sx * 0.35}px, ${-sy * 0.25}px) rotate(-10deg) scale(.9)`, opacity: 1, offset: 0.26, easing: 'cubic-bezier(.3,.6,.4,1)' },
      { transform: `translate(${bx}px, 0) rotate(4deg) scale(1.06)`, offset: 0.48 },
      { transform: `translate(${bx}px, 0) rotate(0deg) scale(1)`, offset: 0.58, easing: 'cubic-bezier(.5,0,.2,1)' },
      { transform: 'none', offset: 0.78 },
      { transform: 'none' }
    ], { duration: 2000, fill: 'both' }));
    brand.querySelectorAll('.word i').forEach((letter, i) => {
      anims.push(letter.animate(
        [{ opacity: 0, transform: 'translateY(70%) scale(.6)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, delay: 1180 + i * 60, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' }
      ));
    });

    // الصفحة البيضاء تنشق على الخط المائل ويدخل اللونان
    const halves = [...document.querySelectorAll('.intro-half')];
    const away = portrait.matches
      ? ['translateY(-110svh) skewY(-8deg)', 'translateY(110svh) skewY(-8deg)']
      : ['translateX(-110vw) skewX(-10deg)', 'translateX(110vw) skewX(-10deg)'];
    const rest = portrait.matches ? 'skewY(-8deg)' : 'skewX(-10deg)';
    halves.forEach((half, i) => anims.push(half.animate(
      [{ transform: rest }, { transform: away[i] }],
      { duration: 950, delay: 2150, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' }
    )));

    at(2450, ready);
    at(3150, finish);
    root.classList.add('intro-run');

    function finish() {
      root.classList.remove('intro-run');
      root.classList.add('intro-seen');
      ready();
      markSeen();
      removeEventListener('keydown', onKey);
      // الحالات النهائية تساوي التخطيط الساكن، فتُحذف الحركات
      anims.forEach(a => a.cancel());
    }
    function skip() {
      anims.forEach(a => a.finish());
      for (const tm of timers) {
        clearTimeout(tm.id);
        if (!tm.fn.done) { tm.fn.done = true; if (tm.fn !== finish) tm.fn(); }
      }
      finish();
    }
    function onKey(e) { if (e.key === 'Escape') skip(); }
    document.querySelector('.intro-skip').addEventListener('click', skip, { once: true });
    addEventListener('keydown', onKey);
  }

  if (root.classList.contains('intro-seen') || root.classList.contains('reveal-all') || reduce.matches || !brand.animate) {
    markSeen();
    requestAnimationFrame(ready);
  } else {
    // ننتظر الخط حتى تُقاس الكلمة بحجمها النهائي، والشعار حتى لا يطير فارغاً (بحد أقصى ثانية)
    const logo = brand.querySelector('.brand-logo');
    const waits = [
      document.fonts && document.fonts.load ? document.fonts.load('700 28px "Readex Pro"').catch(() => {}) : null,
      logo.decode ? logo.decode().catch(() => {}) : null
    ].filter(Boolean);
    Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 1000))]).then(playIntro);
  }
})();
