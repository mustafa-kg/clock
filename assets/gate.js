// البوابة: الشاشة المقسومة (الكمبيوتر / الهاتف).
// الماوس أو التركيز يكبّر جهة ويصغّر الأخرى، والضغطة تدخل. باللمس: أول ضغطة تكبّر، والثانية تدخل.
// كل الحركة transform و opacity، وتنتهي كلها.
(() => {
  'use strict';
  window.__gateReady = true;
  const gate = document.querySelector('.gate');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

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

  // ---------- الدخول: الجهتان تظهران أول ما يوصل الزائر للبوابة (بعد الشريط ثلاثي الأبعاد) ----------
  const ready = () => { gate.classList.add('is-ready'); setTimeout(() => gate.classList.add('settled'), 900); };
  if (reduce.matches || !('IntersectionObserver' in window)) requestAnimationFrame(ready);
  else {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ready(); } }, { threshold: 0.3 });
    io.observe(gate);
  }
})();
