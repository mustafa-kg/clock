// يبني صفحات الموقع من site.config.json و src/content.mjs و src/changelog.json
// الاستعمال: node build.mjs        (أو: node build.mjs --changelog <مسار changelog.json>  لتحديث سجل الإصدارات)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYSTEMS, FEATURE_GROUPS, FAQ, STEPS, SITE_NAME, STATS, HERO_CHIPS, STORY, SHOT_TEXT, SYSTEM_STORY_IMG, NEW_STEPS, PHONE_STEPS } from './src/content.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));

// ---------- الإعدادات ----------
const BASE = String(config.baseUrl || '').replace(/\/?$/, '/');
if (!/^https?:\/\//.test(BASE)) throw new Error('baseUrl في site.config.json يجب أن يبدأ بـ https://');
const waLink = (intl, text) => `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
const CONTACTS = (config.contacts || []).map(c => {
  const digits = String(c.phone).replace(/\D/g, '');
  const intl = digits.startsWith('964') ? digits : '964' + digits.replace(/^0/, '');
  const local = '0' + intl.slice(3);
  return {
    name: c.name,
    intl,
    display: local.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3'),
    tel: '+' + intl,
    wa: waLink(intl, 'مرحباً، أريد أسأل عن برنامج Clock')
  };
});
if (!CONTACTS.length) throw new Error('أضف رقماً واحداً على الأقل في contacts');

const argIdx = process.argv.indexOf('--changelog');
if (argIdx > 0) fs.copyFileSync(process.argv[argIdx + 1], path.join(ROOT, 'src', 'changelog.json'));
const CHANGELOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'changelog.json'), 'utf8')).versions
  .slice().sort((a, b) => cmpVer(b.version, a.version));
const LATEST = CHANGELOG[0];

function cmpVer(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AR_MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const arDate = ymd => { const [y, m, d] = ymd.split('-').map(Number); return `${d} ${AR_MONTHS[m - 1]} ${y}`; };
// كل كلمة في عنصر حتى تظهر الكلمات مرة واحدة عند الفتح (السطر الجديد = \n). النص الكامل في .sr لقارئ الشاشة
const words = (text, start = 0) => {
  let i = start;
  return text.split('\n').map((line, l) => line.split(' ').map(w => `<span class="w${l ? ' l2' : ''}" aria-hidden="true"><span style="--i:${i++}">${esc(w)}</span></span>`).join(' ')).join('<br>');
};

// أبعاد الصور (الملفات في assets/img بعرضين 640 و1280، وصور الهاتف بعرض 390)
const DESK = { w: 1280, h: 746 };
const PHONE = { w: 390, h: 797 };
const hasImg = n => fs.existsSync(path.join(ROOT, 'assets', 'img', `${n}-640.webp`));

// ---------- الأيقونات ----------
const P = {
  utensils: '<path d="M7 3v8a2 2 0 0 0 2 2v8"/><path d="M5 3v5a2 2 0 0 0 4 0V3"/><path d="M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  smartphone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>',
  cart: '<circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2.5 3h2.6l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L21 7H6"/>',
  pulse: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
  gamepad: '<rect x="2.5" y="7" width="19" height="11" rx="4"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".9"/><circle cx="18" cy="13.8" r=".9"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  chat: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5a8.4 8.4 0 1 1 15.4-4.4z"/><path d="M9 9.5c0 3 2.4 5.5 5.5 5.5"/>',
  phone: '<path d="M5 3.5h3.2l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6V17a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 3 6.2 2 2 0 0 1 5 3.5z"/>',
  check: '<path d="M4.5 12.5l4.5 4.5 10.5-11"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.3a9.5 9.5 0 0 1 13 0M8.6 15.6a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19" r="1"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  arrow: '<path d="M15 6l-6 6 6 6"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.6"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  usb: '<rect x="7" y="9" width="10" height="12" rx="2"/><path d="M9 9V3h6v6"/>'
};
const icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name]}</svg>`;
const GROUP_ICONS = { sell: 'receipt', customers: 'users', stock: 'box', reports: 'chart', staff: 'shield' };

// ---------- قطع مشتركة ----------
function picture(name, alt, pre, { eager = false, sizes = '(min-width: 1100px) 600px, (min-width: 760px) 55vw, 100vw', cls = '' } = {}) {
  return `<img${cls ? ` class="${cls}"` : ''} src="${pre}assets/img/${name}-640.webp" srcset="${pre}assets/img/${name}-640.webp 640w, ${pre}assets/img/${name}-1280.webp 1280w" sizes="${sizes}" width="${DESK.w}" height="${DESK.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
function phonePic(name, alt, pre, cls = '') {
  return `<img${cls ? ` class="${cls}"` : ''} src="${pre}assets/img/${name}-390.webp" width="${PHONE.w}" height="${PHONE.h}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
}
const laptop = (inner, cls = '') => `<div class="laptop ${cls}"><div class="laptop-screen">${inner}</div><div class="laptop-base" aria-hidden="true"></div></div>`;
const phoneFrame = (inner, cls = '') => `<div class="phone ${cls}"><div class="phone-screen">${inner}</div></div>`;

/*
 * قصة تمرير: صورة ثابتة (laptop أو phone) تتبدل كلما مرت خطوة من الخطوات.
 * steps: [{ img, alt, html }] — img فارغ = تبقى الصورة السابقة، وعلى الهاتف تظهر الخطوة بلا صورة.
 * flip = الصورة على اليمين بدل اليسار. بلا جافاسكربت أو على الهاتف: كل خطوة بصورتها تحتها.
 */
function story({ id, head = '', steps, pre, device = 'laptop', flip = false, cls = '' }) {
  const imgs = [];
  const stepsHtml = steps.map((s, i) => {
    if (s.img) imgs.push(s);
    const k = Math.max(0, imgs.length - 1);
    const mob = s.img ? `<div class="st-mobile">${device === 'phone' ? phoneFrame(phonePic(s.img, s.alt, pre)) : laptop(picture(s.img, s.alt, pre, { sizes: '(min-width: 900px) 1px, 100vw' }))}</div>` : '';
    return `<li class="st${i === 0 ? ' is-on' : ''}" data-img="${k}"><div class="st-in">${s.html}</div>${mob}</li>`;
  }).join('\n        ');
  const stageImgs = imgs.map((s, k) => device === 'phone'
    ? phonePic(s.img, '', pre, `st-img${k === 0 ? ' is-on' : ''}`)
    : picture(s.img, '', pre, { cls: `st-img${k === 0 ? ' is-on' : ''}`, sizes: '(min-width: 900px) 600px, 1px' })).join('');
  const frame = device === 'phone' ? phoneFrame(stageImgs, 'stage-device') : laptop(stageImgs, 'stage-device');
  return `<section class="story ${cls}"${id ? ` id="${id}"` : ''}${head ? ` aria-labelledby="${id}-h"` : ''}>
  <div class="wrap">
    ${head}
    <div class="story-in${flip ? ' flip' : ''}${device === 'phone' ? ' is-phone' : ''}" data-story>
      <div class="story-stage" aria-hidden="true"><div class="stage-par">${frame}</div></div>
      <ol class="story-steps">
        ${stepsHtml}
      </ol>
    </div>
  </div>
</section>`;
}
const secHead = (id, title, lead = '', extra = '') => `<div class="sec-head reveal r-start"><div><h2 id="${id}-h">${title}</h2>${lead ? `<p class="sec-lead">${lead}</p>` : ''}</div>${extra}</div>`;

function head({ title, description, canonical, pre, ogImage = 'assets/og.jpg', jsonld = [], noindex = false }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#0c1140">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_IQ">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${BASE}${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="برنامج Clock للكاشير وإدارة المحلات">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="${pre}assets/icon-32.png">
<link rel="apple-touch-icon" href="${pre}assets/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300..700&amp;display=swap">
<link rel="stylesheet" href="${pre}assets/style.css">
<script>document.documentElement.classList.add('js')</script>
<script src="${pre}assets/site.js" defer></script>
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

function header(pre, current) {
  const home = pre || './';
  const link = (href, label, key) => `<a href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;
  const links = [
    link(`${home}#systems`, 'الأنظمة', 'systems'),
    link(`${home}#story`, 'شلون يشتغل', 'story'),
    link(`${home}#new`, 'الجديد', 'new'),
    link(`${home}#features`, 'الميزات', 'features'),
    link(`${home}#faq`, 'أسئلة', 'faq'),
    link(`${pre}changelog.html`, 'سجل التحديثات', 'changelog')
  ].join('');
  return `<div class="progress" aria-hidden="true"><span></span></div>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="${home}" aria-label="Clock، الصفحة الرئيسية"><img src="${pre}assets/logo-64.webp" width="34" height="34" alt=""><span>Clock</span></a>
    <nav class="nav" aria-label="القائمة الرئيسية">${links}</nav>
    <a class="btn btn-accent btn-sm top-cta" href="${home}#contact">تواصل معنا</a>
    <details class="menu">
      <summary aria-label="القائمة">${icon('menu')}</summary>
      <nav class="menu-list" aria-label="القائمة على الهاتف">${links}<a href="${home}#contact">تواصل معنا</a></nav>
    </details>
  </div>
</header>`;
}

function contactSection() {
  return `<section class="contact" id="contact" aria-labelledby="contact-h">
  <div class="wrap contact-in">
    <div class="reveal r-start">
      <h2 id="contact-h">جاهز ترتب حسابات محلك؟</h2>
      <p class="sec-lead">اسألنا عن النظام المناسب لمحلك، أو اطلب نشوفك البرنامج. الواتساب أسرع.</p>
    </div>
    <ul class="people">
    ${CONTACTS.map((c, i) => `<li class="person reveal r-up" style="--d:${i}">
      <p class="person-name">${esc(c.name)}</p>
      <p class="person-num" dir="ltr">${c.display}</p>
      <div class="person-acts">
        <a class="btn btn-wa" href="${c.wa}" rel="noopener">${icon('chat')}واتساب</a>
        <a class="btn btn-glass" href="tel:${c.tel}">${icon('phone')}اتصال</a>
      </div>
    </li>`).join('\n    ')}
    </ul>
  </div>
</section>`;
}

function fab() {
  if (CONTACTS.length === 1) {
    return `<a class="fab fab-solo" href="${CONTACTS[0].wa}" rel="noopener" aria-label="راسلنا على واتساب">${icon('chat')}<span>واتساب</span></a>`;
  }
  return `<details class="fab-box">
  <summary class="fab" aria-label="راسلنا على واتساب">${icon('chat')}<span>واتساب</span></summary>
  <div class="fab-menu">
    <p>راسل على واتساب:</p>
    ${CONTACTS.map(c => `<a href="${c.wa}" rel="noopener">${esc(c.name)} <span dir="ltr">${c.display}</span></a>`).join('\n    ')}
  </div>
</details>`;
}

function footer(pre) {
  const home = pre || './';
  return `<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <p class="foot-brand"><img src="${pre}assets/logo-64.webp" width="28" height="28" alt="" loading="lazy">Clock</p>
      <p>برنامج كاشير وإدارة للمحلات، لويندوز 10 و11 وأندرويد. الإصدار الحالي ${LATEST.version}.</p>
    </div>
    <nav aria-label="الأنظمة">
      <p class="foot-h">الأنظمة</p>
      <ul>${SYSTEMS.map(s => `<li><a href="${pre}systems/${s.file}">${s.name}</a></li>`).join('')}</ul>
    </nav>
    <nav aria-label="روابط">
      <p class="foot-h">روابط</p>
      <ul><li><a href="${home}#features">الميزات</a></li><li><a href="${home}#faq">أسئلة شائعة</a></li><li><a href="${pre}changelog.html">سجل التحديثات</a></li><li><a href="${home}#contact">تواصل معنا</a></li></ul>
    </nav>
  </div>
  <p class="wrap foot-note">الصور في هذا الموقع من نسخة تجريبية للبرنامج ببيانات وهمية.</p>
</footer>
${fab()}
</body>
</html>
`;
}

const softwareLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Clock',
  alternateName: 'برنامج Clock للكاشير وإدارة المحلات',
  applicationCategory: 'BusinessApplication',
  applicationSubCategory: 'Point of Sale',
  operatingSystem: 'Windows 10, Windows 11, Android',
  softwareVersion: LATEST.version,
  inLanguage: 'ar',
  countriesSupported: 'IQ',
  url: BASE,
  image: BASE + 'assets/og.jpg',
  screenshot: BASE + 'assets/img/phones-cashier-1280.webp',
  description: 'برنامج كاشير ومحاسبة للمحلات في العراق يشتغل على حاسبة المحل بدون إنترنت: باركود، مخزن ونواقص، ديون وأقساط، تقارير، وواتساب. ستة أنظمة: مطعم وكافيه، هواتف وصيانة، مول وسوبرماركت، صيدلية، صالة ألعاب، حاسبات وصيانة.',
  featureList: FEATURE_GROUPS.flatMap(g => g.items.map(i => i[0])).join('، ')
};

// ---------- الصفحة الرئيسية ----------
function indexPage() {
  const pre = '';
  const title = 'برنامج كاشير ومحاسبة للمحلات في العراق | Clock';
  const description = 'Clock برنامج كاشير ومحاسبة للمحلات في العراق يشتغل بدون إنترنت: باركود وميزان، مخزن ونواقص، ديون وأقساط، تقارير، ووصل على واتساب. ستة أنظمة حسب نوع محلك.';
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const siteLd = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Clock', url: BASE, inLanguage: 'ar' };
  const c0 = CONTACTS[0];
  const chipIcons = ['chat', 'usb', 'receipt', 'wifi', 'chart'];

  const systemsStory = story({
    id: 'systems', pre, cls: 'story-systems',
    head: secHead('systems', 'الأنظمة', 'لكل نوع محل نظام بميزاته. مفتاح التفعيل يحدد نظام محلك، فتظهر لك الأقسام التي تحتاجها فقط.'),
    steps: SYSTEMS.map(s => {
      const img = SYSTEM_STORY_IMG[s.key];
      const alt = (s.shots.find(x => x[0] === img) || [img, s.official])[1];
      return { img, alt, html: `<span class="st-badge">${icon(s.icon)}${s.name}</span>
          <h3>${s.official}</h3>
          <p>${s.short}</p>
          <ul class="ticks">${s.features.slice(0, 3).map(f => `<li>${icon('check')}${f[0]}</li>`).join('')}</ul>
          <a class="btn btn-ghost btn-sm" href="systems/${s.file}">تفاصيل ${s.name} ${icon('arrow', 'ico ico-sm')}</a>` };
    })
  });
  const dayStory = story({
    id: 'story', pre, flip: true,
    head: secHead('story', 'شلون يشتغل بيومك', 'من أول بيعة الصبح إلى تقرير آخر الليل.'),
    steps: STORY.map(([t, d, img, alt], i) => ({ img, alt, html: `<span class="st-n" aria-hidden="true">${i + 1}</span><h3>${t}</h3><p>${d}</p>` }))
  });
  const newStory = story({
    id: 'new', pre,
    head: secHead('new', 'جديد في آخر التحديثات', 'التحديث يوصل للبرنامج تلقائياً. هذه أحدث الإضافات بصورها.', `<a class="btn btn-ghost" href="changelog.html">كل التحديثات ${icon('arrow', 'ico ico-sm')}</a>`),
    steps: NEW_STEPS.map(([img, ver, t, d, alt]) => ({ img, alt, html: `<span class="st-badge ver-badge">الإصدار <span dir="ltr">${ver}</span></span><h3>${t}</h3><p>${d}</p>` }))
  });
  const phoneStory = story({
    id: 'mobile', pre, device: 'phone', flip: true, cls: 'story-phone',
    head: secHead('mobile', 'على الموبايل وأكثر من حاسبة', 'شاشة الهاتف تتغير حسب ما تحتاجه.'),
    steps: PHONE_STEPS.map(([img, t, d, alt], i) => ({ img, alt, html: `<span class="st-n" aria-hidden="true">${i + 1}</span><h3>${t}</h3><p>${d}</p>` }))
  });

  return `${head({ title, description, canonical: BASE, pre, jsonld: [softwareLd, faqLd, siteLd] })}
<body class="home">
${header(pre, '')}
<main id="main">
<section class="hero" aria-labelledby="hero-h">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <h1 id="hero-h" class="kicker fade-up"><span class="dot" aria-hidden="true"></span>برنامج كاشير ومحاسبة للمحلات في العراق</h1>
      <p class="display"><span class="sr">حسابات محلك مرتبة، والإنترنت مو شرط</span>${words('حسابات محلك مرتبة،\nوالإنترنت مو شرط')}</p>
      <p class="hero-lead fade-up" style="--d:6">Clock يشتغل على حاسبة ويندوز في محلك: البيع بالباركود، المخزن والنواقص، الديون والأقساط، والتقارير. بياناتك تبقى على حاسبتك أنت.</p>
      <div class="hero-acts fade-up" style="--d:7">
        <a class="btn btn-accent btn-lg" href="${c0.wa}" rel="noopener">${icon('chat')}اسألنا على واتساب</a>
        <a class="btn btn-glass btn-lg" href="#systems">شوف الأنظمة الستة</a>
      </div>
      <ul class="hero-facts fade-up" style="--d:8">
        <li>${icon('check')}ويندوز 10 و11</li>
        <li>${icon('check')}تطبيق أندرويد</li>
        <li>${icon('check')}بالدينار العراقي</li>
      </ul>
    </div>
    <div class="hero-visual">
      ${laptop(picture('phones-cashier', 'شاشة الكاشير في برنامج Clock ببيانات تجريبية: سلة فيها أجهزة موبايل والمجموع بالدينار العراقي', pre, { eager: true }), 'hero-laptop')}
      <ul class="chips" aria-label="من ميزات البرنامج">
        ${HERO_CHIPS.slice(0, 4).map((c, i) => `<li class="chip chip-${i + 1}" style="--d:${i}">${icon(chipIcons[i])}${c}</li>`).join('\n        ')}
      </ul>
    </div>
  </div>
</section>

<section class="stats" aria-label="أرقام من البرنامج">
  <div class="wrap stats-in">
    ${STATS.map((s, i) => `<div class="stat reveal r-up" style="--d:${i}"><p class="stat-n">${s.pre ? `<small>${s.pre}</small> ` : ''}<span data-count="${s.n}">${s.n}</span></p><p class="stat-l">${s.label}</p></div>`).join('\n    ')}
  </div>
</section>

${systemsStory}

${dayStory}

${newStory}

${phoneStory}

<section class="features" id="features" aria-labelledby="features-h">
  <div class="wrap">
    ${secHead('features', 'شنو يسوي البرنامج', 'الميزات العامة في كل الأنظمة، حسب ما يناسب نوع المحل (مثلاً الأقساط موجودة في الهواتف والحاسبات فقط).')}
    <div class="feat-groups">
      ${FEATURE_GROUPS.map((g, i) => `<section class="fgroup card reveal r-up" style="--d:${i % 3}" aria-labelledby="fg-${g.id}">
        <span class="fg-ico">${icon(GROUP_ICONS[g.id])}</span>
        <h3 id="fg-${g.id}">${g.title}</h3>
        <dl>
          ${g.items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('\n          ')}
        </dl>
      </section>`).join('\n      ')}
      <section class="fgroup card data-note reveal r-up" style="--d:2" aria-labelledby="fg-data">
        <span class="fg-ico">${icon('shield')}</span>
        <h3 id="fg-data">بياناتك على حاسبتك</h3>
        <p>البرنامج يشتغل بدون إنترنت، والبيانات محفوظة على حاسبة المحل. يأخذ نسخة احتياطية يومية تلقائياً، ونسخة كل أسبوع على فلاشة تختارها، وينبّهك إذا فاتت.</p>
        <p>التحديثات تنزل وحدها عند توفر الإنترنت، وتُثبَّت بضغطة.</p>
      </section>
    </div>
  </div>
</section>

<section class="start" id="start" aria-labelledby="start-h">
  <div class="wrap">
    ${secHead('start', 'شلون تبدي')}
    <ol class="steps" data-line>
      ${STEPS.map(([t, d], i) => `<li class="reveal r-up" style="--d:${i}"><span class="step-n" aria-hidden="true">${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section class="faq" id="faq" aria-labelledby="faq-h">
  <div class="wrap">
    ${secHead('faq', 'أسئلة شائعة')}
    <div class="qa">
      ${FAQ.map(([q, a], i) => `<details class="reveal r-up" style="--d:${Math.min(i, 3)}"><summary>${q}</summary><div class="qa-a"><p>${a}</p></div></details>`).join('\n      ')}
    </div>
  </div>
</section>

${contactSection()}
</main>
${footer(pre)}`;
}

// ---------- صفحة النظام ----------
function systemPage(s) {
  const pre = '../';
  const canonical = `${BASE}systems/${s.file}`;
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Clock', item: BASE },
    { '@type': 'ListItem', position: 2, name: 'الأنظمة', item: BASE + '#systems' },
    { '@type': 'ListItem', position: 3, name: s.official, item: canonical }
  ] };
  const shots = s.shots.filter(([n]) => hasImg(n));
  const app = { ...softwareLd, name: `Clock: ${s.official}`, description: s.description, url: canonical, featureList: s.features.map(f => f[0]).join('، ') };
  if (shots.length) app.screenshot = `${BASE}assets/img/${shots[0][0]}-1280.webp`; else delete app.screenshot;
  const others = SYSTEMS.filter(o => o.key !== s.key);
  const wa = waLink(CONTACTS[0].intl, `مرحباً، أريد أسأل عن نظام ${s.name} في برنامج Clock`);
  const shotStory = shots.length ? story({
    id: 'tour', pre,
    head: secHead('tour', `جولة في نظام ${s.name}`, 'انزل وشوف الشاشات وحدة بعد وحدة. الصور من نسخة تجريبية ببيانات وهمية.'),
    steps: shots.map(([n, alt], i) => {
      const [t, d] = SHOT_TEXT[n] || [alt.split(' ببيانات')[0], ''];
      return { img: n, alt, html: `<span class="st-n" aria-hidden="true">${i + 1}</span><h3>${t}</h3>${d ? `<p>${d}</p>` : ''}` };
    })
  }) : '';
  const heroVisual = shots.length ? picture(shots[0][0], shots[0][1], pre, { eager: true }) : '';
  return `${head({ title: s.title, description: s.description, canonical, pre, jsonld: [app, crumbs] })}
<body class="sys-page">
${header(pre, 'systems')}
<main id="main">
<section class="hero sys-hero" aria-labelledby="sys-h">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <nav class="crumbs fade-up" aria-label="مسار الصفحة"><a href="../">الرئيسية</a> <span aria-hidden="true">/</span> <a href="../#systems">الأنظمة</a> <span aria-hidden="true">/</span> <span aria-current="page">${s.name}</span></nav>
      <span class="sys-badge fade-up" style="--d:1">${icon(s.icon)}${s.official}</span>
      <h1 id="sys-h" class="display"><span class="sr">${esc(s.h1)}</span>${words(s.h1, 2)}</h1>
      <p class="hero-lead fade-up" style="--d:6">${s.lead}</p>
      <div class="hero-acts fade-up" style="--d:7">
        <a class="btn btn-accent btn-lg" href="${wa}" rel="noopener">${icon('chat')}اسأل عن ${s.name}</a>
        <a class="btn btn-glass btn-lg" href="#contact">كل طرق التواصل</a>
      </div>
    </div>
    ${heroVisual ? `<div class="hero-visual">${laptop(heroVisual, 'hero-laptop')}</div>` : ''}
  </div>
</section>

${shotStory}

<section class="sys-body" aria-labelledby="feat-h">
  <div class="wrap">
    ${secHead('feat', `كل ميزات نظام ${s.name}`)}
    <dl class="sys-feats">
      ${s.features.map(([t, d], i) => `<div class="card reveal r-up" style="--d:${i % 3}"><dt>${icon('check')}${t}</dt><dd>${d}</dd></div>`).join('\n      ')}
    </dl>
    ${s.note ? `<p class="note reveal r-start">${s.note}</p>` : ''}
    ${s.phoneShot ? `<div class="sys-phone">
      <div class="reveal r-end">${phoneFrame(phonePic(s.phoneShot[0], s.phoneShot[1], pre))}</div>
      <p class="reveal r-start">${s.key === 'restaurant' ? 'تطبيق النادل على هاتف متصل بواي فاي المحل: يأخذ الطلب ويرسله للمطبخ.' : 'تطبيق الهاتف المرتبط بحاسبة المحل على الواي فاي.'}</p>
    </div>` : ''}
    <div class="also card reveal r-up">
      <h2>وكذلك في هذا النظام</h2>
      <p>حسابات الموظفين بصلاحيات وسجل العمليات، التقارير والأرباح، الوصل على واتساب، النسخ الاحتياطي اليومي والأسبوعي على الفلاشة، سلة المهملات، وربط أكثر من حاسبة. <a href="../#features">كل الميزات العامة</a>.</p>
    </div>
  </div>
</section>

<section class="other-sys" aria-labelledby="other-h">
  <div class="wrap">
    <h2 id="other-h" class="reveal r-start">الأنظمة الأخرى</h2>
    <ul class="chips-row">${others.map((o, i) => `<li class="reveal r-up" style="--d:${i}"><a href="${o.file}">${icon(o.icon, 'ico ico-sm')}${o.name}</a></li>`).join('')}</ul>
  </div>
</section>

${contactSection()}
</main>
${footer(pre)}`;
}

// ---------- شنو الجديد ----------
function changelogPage() {
  const pre = '';
  const title = 'شنو الجديد في برنامج Clock: سجل التحديثات والإصدارات';
  const description = `كل ما أُضيف في تحديثات برنامج Clock للكاشير وإدارة المحلات، من الأحدث إلى الأقدم. آخر إصدار ${LATEST.version} بتاريخ ${arDate(LATEST.date)}.`;
  return `${head({ title, description, canonical: BASE + 'changelog.html', pre })}
<body class="cl-page">
${header(pre, 'changelog')}
<main id="main">
<section class="hero sys-hero short" aria-labelledby="cl-h">
  <div class="wrap">
    <h1 id="cl-h" class="display"><span class="sr">شنو الجديد</span>${words('شنو الجديد')}</h1>
    <p class="hero-lead fade-up" style="--d:3">كل تحديث يوصل للبرنامج تلقائياً. هذه ملاحظات الإصدارات كما تظهر داخل البرنامج، من الأحدث إلى الأقدم.</p>
  </div>
</section>
<section class="sys-body">
  <div class="wrap">
    <ol class="releases">
      ${CHANGELOG.map((v, i) => `<li class="rel reveal r-start">
        <h2><span class="ver" dir="ltr">${v.version}</span>${i === 0 ? '<span class="new">الأحدث</span>' : ''} <time datetime="${v.date}">${arDate(v.date)}</time></h2>
        <ul>${v.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      </li>`).join('\n      ')}
    </ol>
  </div>
</section>
${contactSection()}
</main>
${footer(pre)}`;
}

function notFoundPage() {
  // GitHub Pages يعرض 404.html من أي مسار، لذلك الروابط هنا مطلقة من رابط الموقع
  const abs = BASE;
  return `${head({ title: 'الصفحة غير موجودة | Clock', description: 'الصفحة غير موجودة.', canonical: BASE + '404.html', pre: abs, noindex: true })}
<body>
${header(abs, '')}
<main id="main"><section class="hero sys-hero short"><div class="wrap">
  <h1 class="display">الصفحة غير موجودة</h1>
  <p class="hero-lead">الرابط غير صحيح أو الصفحة انتقلت.</p>
  <p class="hero-acts"><a class="btn btn-accent btn-lg" href="${abs}">الصفحة الرئيسية</a></p>
</div></section></main>
${footer(abs)}`;
}

// ---------- الكتابة ----------
function write(rel, content) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
write('index.html', indexPage());
for (const s of SYSTEMS) write(`systems/${s.file}`, systemPage(s));
write('changelog.html', changelogPage());
write('404.html', notFoundPage());

const today = new Date().toISOString().slice(0, 10);
const urls = ['', ...SYSTEMS.map(s => `systems/${s.file}`), 'changelog.html'];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${BASE}${u}</loc><lastmod>${u === 'changelog.html' ? LATEST.date : today}</lastmod></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
if (!fs.existsSync(path.join(ROOT, '.nojekyll'))) write('.nojekyll', '');
console.log(`تم البناء: ${urls.length} صفحات + 404، الرابط ${BASE}، أرقام التواصل ${CONTACTS.length}`);
