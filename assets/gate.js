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
    return el.closest('.pc-panel, .side--pc') ? 'pc' : el.closest('.side--phone, .phone-bg') || el === gate ? 'phone' : null; // الخلفية البرتقالية جزء من جهة الهاتف (بدونها كان المرور يتقلّب بين هاتف/لا شيء)
  };
  const setActive = side => { const v = side || 'none'; if (!gate.dataset.enter && gate.dataset.active !== v) gate.dataset.active = v; };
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
  // نفس نظام الواجهة فوقها: تقدّم ناعم يلحق التمرير (p يقترب من target)، ومراحل متتابعة لكل عنصر
  const out = t => 1 - (1 - t) ** 3;
  const span = (x, s, e) => Math.min(1, Math.max(0, (x - s) / (e - s)));
  const copies = [...gate.querySelectorAll('.side-copy')].map(c => [...c.children]);
  const arts = [...gate.querySelectorAll('.side-art')];
  let raf = 0, p = 0, target = 0, shown = false;
  const ready = () => { if (shown) return; shown = true; gate.classList.add('is-ready', 'settled'); };
  function measure() {
    const r = track.getBoundingClientRect(), vh = innerHeight;
    const room = Math.max(1, r.height - vh);
    // يبدأ مع ظهور البوابة من الأسفل، ويكتمل قبل نهاية المسار فيبقى المشهد ثابتاً لحظة
    target = Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (vh * 0.9 + room * 0.85)));
  }
  function paint() {
    gate.style.setProperty('--g', out(span(p, 0, 0.5)).toFixed(4));
    copies.forEach(list => list.forEach((el, k) => {
      const q = out(span(p, 0.3 + k * 0.07, 0.52 + k * 0.07));
      el.style.opacity = q.toFixed(3);
      el.style.translate = '0 ' + ((1 - q) * 30).toFixed(1) + 'px';
    }));
    const q = out(span(p, 0.48, 0.8));
    arts.forEach(el => { el.style.opacity = q.toFixed(3); el.style.scale = (0.9 + 0.1 * q).toFixed(4); });
    gate.classList.toggle('is-merged', p > 0.999);
  }
  function tick() {
    raf = 0;
    measure();
    const d = target - p;
    p = Math.abs(d) < 2e-4 ? target : p + d * 0.09;
    paint();
    if (p !== target) raf = requestAnimationFrame(tick); // يتوقف تماماً عند الوصول (لا إطارات في السكون)
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  if (reduce.matches || !track) { gate.style.setProperty('--g', '1'); if (track) track.style.height = 'auto'; requestAnimationFrame(ready); }
  else {
    gate.classList.add('gate--scrub');
    ready();
    measure(); p = target; paint(); // فتح الصفحة في منتصف القسم لا يعيد الحركة
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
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
