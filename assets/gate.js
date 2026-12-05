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

  // ---------- النزول للبوابة: النسختان تدخلان من جهتيهما وتندمجان (طلب صاحب البرنامج 2026-12-05) ----------
  // --g من 0 إلى 1 حسب التمرير داخل .gate-track، بإطار واحد لكل حدث تمرير فقط (لا حركة مستمرة)
  const track = gate.closest('.gate-track');
  const out = t => 1 - (1 - t) ** 3;
  let raf = 0, shown = false;
  const ready = () => { if (shown) return; shown = true; gate.classList.add('is-ready'); setTimeout(() => gate.classList.add('settled'), 900); };
  function update() {
    raf = 0;
    const r = track.getBoundingClientRect(), vh = innerHeight;
    const room = Math.max(1, r.height - vh);
    // يبدأ الدخول مع ظهور البوابة من الأسفل، وينتهي قبل نهاية المسار بقليل
    const g = out(Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (vh * 0.9 + room * 0.75))));
    gate.style.setProperty('--g', g.toFixed(4));
    gate.classList.toggle('is-merged', g > 0.999);
    if (g > 0.45) ready();
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  if (reduce.matches || !track) { gate.style.setProperty('--g', '1'); if (track) track.style.height = 'auto'; requestAnimationFrame(ready); }
  else {
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    update();
  }
  // «اختر نسختك ↓»: ينزل لنهاية الدمج، لا لبدايته
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#gate"]');
    if (!a || !track) return;
    e.preventDefault();
    const top = track.getBoundingClientRect().top + scrollY + (track.offsetHeight - innerHeight);
    scrollTo({ top, behavior: reduce.matches ? 'auto' : 'smooth' });
  });
})();
