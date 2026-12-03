// يبني صفحات الموقع من site.config.json و src/content.mjs و src/changelog.json
// الاستعمال: node build.mjs        (أو: node build.mjs --changelog <مسار changelog.json>  لتحديث سجل الإصدارات)
//
// الصفحات:
//   index.html          الرئيسية: شريط صور ثلاثي الأبعاد مع التمرير (three.js محلياً في assets/vendor) ثم البوابة المقسومة (Clock للكمبيوتر يميناً، Clock للهاتف يساراً)
//   pc/index.html       Clock للكمبيوتر (برنامج ويندوز): كل محتوى الرئيسية القديمة
//   phone/index.html    Clock للهاتف (تطبيق أندرويد مستقل)
//   systems/*.html      صفحة لكل نظام
//   changelog.html, 404.html, sitemap.xml, robots.txt
// privacy.html و google42ddd1e13e084ee1.html ملفات مكتوبة باليد، البناء لا يلمسها.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  SYSTEMS, FEATURE_GROUPS, FAQ, STEPS, SITE_NAME, STORY, SHOT_TEXT, SYSTEM_STORY_IMG,
  PHONE_SECTIONS, PHONE_TABS, PHONE_ONLY, PHONE_FAQ, PC_HIGHLIGHTS, PHONE_HIGHLIGHTS, PHONE_START
} from './src/content.mjs';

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
    tel: '+' + intl
  };
});
if (!CONTACTS.length) throw new Error('أضف رقماً واحداً على الأقل في contacts');
const WA_TEXT = { pc: 'مرحباً، أريد أسأل عن برنامج Clock للكمبيوتر', phone: 'مرحباً، أريد أسأل عن Clock للهاتف', any: 'مرحباً، أريد أسأل عن برنامج Clock' };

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
// رقم إصدار للملفات (يتغير مع محتواها) حتى لا يبقى المتصفح على نسخة قديمة
const ver = f => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets', f))).digest('hex').slice(0, 8);
const V = Object.fromEntries(['style.css', 'site.js', 'gate.css', 'gate.js', 'hero.css', 'hero.js'].map(f => [f, ver(f)]));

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
  usb: '<rect x="7" y="9" width="10" height="12" rx="2"/><path d="M9 9V3h6v6"/>',
  truck: '<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  camera: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>',
  printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14.5h10V21H7z"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/>',
  dots: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  download: '<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4 19.5h16"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 3.5V8h4.5M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20.5V16h-4.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
  dollar: '<path d="M12 2.5v19"/><path d="M16.5 6.5c-.8-1.3-2.5-2-4.5-2-2.6 0-4.5 1.3-4.5 3.4 0 4.6 9 2.6 9 7.2 0 2.1-2 3.4-4.5 3.4-2.2 0-4-.8-4.8-2.2"/>',
  bolt: '<path d="M13 2.5L4.5 13.5H12l-1 8 8.5-11H12z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>'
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

const TAB_ICON = { home: 'home', sell: 'cart', items: 'box', debts: 'users', more: 'dots' };
/*
 * قصة تمرير: صورة ثابتة (laptop أو phone) تتبدل كلما مرت خطوة من الخطوات.
 * steps: [{ img, alt, html, screen }] — img فارغ = تبقى الصورة السابقة، وعلى الهاتف تظهر الخطوة بلا صورة.
 * screen: HTML جاهز بدل الصورة (رسم الهاتف التوضيحي).
 * flip = الصورة على اليمين بدل اليسار. بلا جافاسكربت أو على الهاتف: كل خطوة بصورتها تحتها.
 */
function story({ id, head = '', steps, pre, device = 'laptop', flip = false, cls = '' }) {
  const imgs = [];
  const stepsHtml = steps.map((s, i) => {
    if (s.img || s.screen) imgs.push(s);
    const k = Math.max(0, imgs.length - 1);
    let mob = '';
    if (s.screen) mob = `<div class="st-mobile">${phoneFrame(s.screen)}</div>`;
    else if (s.img) mob = `<div class="st-mobile">${device === 'phone' ? phoneFrame(phonePic(s.img, s.alt, pre)) : laptop(picture(s.img, s.alt, pre, { sizes: '(min-width: 900px) 1px, 100vw' }))}</div>`;
    return `<li class="st${i === 0 ? ' is-on' : ''}" data-img="${k}"><div class="st-in">${s.html}</div>${mob}</li>`;
  }).join('\n        ');
  const stageImgs = imgs.map((s, k) => s.screen
    ? s.screen.replace('class="pm ', `class="st-img${k === 0 ? ' is-on' : ''} pm `)
    : device === 'phone'
      ? phonePic(s.img, '', pre, `st-img${k === 0 ? ' is-on' : ''}`)
      : picture(s.img, '', pre, { cls: `st-img${k === 0 ? ' is-on' : ''}`, sizes: '(min-width: 900px) 600px, 1px' })).join('');
  const frame = device === 'phone' ? phoneFrame(stageImgs, 'stage-device') : laptop(stageImgs, 'stage-device');
  return `<section class="story ${cls}"${id ? ` id="${id}"` : ''}${head ? ` aria-labelledby="${id}-h"` : ''}${poseAttrs()}>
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

/*
 * وقفات الشعار الطائر: data-pose="x y w roll" (x و y مركز الشعار كنسبة من الشاشة، x من جهة بداية الصفحة،
 * w عرضه كنسبة من عرض الشاشة)، و data-pose-m للهواتف. الأقسام تتناوب بين الجهتين.
 * على الشاشات العريضة يستقر الشعار بجانب عنوان القسم في الهامش. انظر assets/site.js «الشعار الطائر».
 */
const POSES = [['0.93 0.24 0.06 8', '0.9 0.12 0.12 8'], ['0.07 0.26 0.06 -8', '0.1 0.12 0.12 -8']];
let poseN = 0;
function poseAttrs(pose = '') {
  if (pose === 'none') return '';
  const [p, m] = POSES[poseN++ % 2];
  return ` data-pose="${p}" data-pose-m="${m}"`;
}

function head({ title, description, canonical, pre, ogImage = 'assets/og.jpg', jsonld = [], noindex = false, css = ['style.css'], js = ['site.js'], extraHead = '' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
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
<link rel="preload" href="${pre}assets/fonts/alexandria-arabic.woff2" as="font" type="font/woff2" crossorigin>
${css.map(f => `<link rel="stylesheet" href="${pre}assets/${f}?v=${V[f]}">`).join('\n')}
<script>document.documentElement.classList.add('js')</script>
${extraHead}${js.map(f => `<script src="${pre}assets/${f}?v=${V[f]}" defer></script>`).join('\n')}
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

// الرأس: روابط أقسام الصفحة، وزر للانتقال إلى الصفحة الأخرى (الكمبيوتر ↔ الهاتف)
function header(pre, page) {
  const home = pre || './';
  const pc = `${pre}pc/`;
  const ph = `${pre}phone/`;
  const here = page === 'pc' || page === 'phone';
  const sec = (base, id) => here ? `#${id}` : `${base}#${id}`;
  const nav = {
    phone: [['app', 'الشاشات'], ['phone-only', 'المميزات'], ['faq', 'أسئلة']].map(([id, t]) => [sec(ph, id), t]),
    pc: [['systems', 'الأنظمة'], ['story', 'شلون يشتغل'], ['features', 'الميزات'], ['faq', 'أسئلة']].map(([id, t]) => [sec(pc, id), t])
  };
  const list = (page === 'phone' ? nav.phone : nav.pc).map(([h, t]) => `<a href="${h}">${t}</a>`);
  if (!here) list.push(`<a href="${pre}changelog.html"${page === 'changelog' ? ' aria-current="page"' : ''}>سجل التحديثات</a>`);
  const other = page === 'phone'
    ? `<a class="switch" href="${pc}">${icon('monitor', 'ico ico-sm')}<span>Clock للكمبيوتر</span></a>`
    : `<a class="switch" href="${ph}">${icon('smartphone', 'ico ico-sm')}<span>Clock للهاتف</span></a>`;
  const contact = here ? '#contact' : `${pc}#contact`;
  return `<div class="progress" aria-hidden="true"><span></span></div>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="${home}" aria-label="Clock، الصفحة الرئيسية"><img src="${pre}assets/logo-64.webp" width="34" height="34" alt=""><span>Clock</span>${page === 'phone' ? '<small>للهاتف</small>' : page === 'pc' ? '<small>للكمبيوتر</small>' : ''}</a>
    <nav class="nav" aria-label="القائمة الرئيسية">${list.join('')}</nav>
    ${other}
    <a class="btn btn-accent btn-sm top-cta" href="${contact}">تواصل معنا</a>
    <details class="menu">
      <summary aria-label="القائمة">${icon('menu')}</summary>
      <nav class="menu-list" aria-label="القائمة على الهاتف">${list.join('')}${other.replace('class="switch"', 'class="menu-switch"')}<a href="${contact}">تواصل معنا</a></nav>
    </details>
  </div>
</header>`;
}

// التواصل، ومعه خطوات البدء (تسلسل حقيقي) في صفحتي الكمبيوتر والهاتف
function contactSection(kind = 'any', pose = '') {
  const lead = kind === 'phone' ? 'اسألنا عن Clock للهاتف، أو اطلب نشوفك التطبيق. الواتساب أسرع.' : 'اسألنا عن النظام المناسب لمحلك، أو اطلب نشوفك البرنامج. الواتساب أسرع.';
  const steps = kind === 'phone' ? PHONE_START : kind === 'pc' ? STEPS : null;
  return `<section class="contact" id="contact" aria-labelledby="contact-h"${poseAttrs(pose)}>
  <div class="wrap contact-in">
    <div class="contact-head">
      <h2 id="contact-h">جاهز ترتب حسابات محلك؟</h2>
      <p class="sec-lead">${lead}</p>
    </div>
    ${steps ? `<ol class="steps" id="start" aria-label="شلون تبدي">
      ${steps.map(([t, d], i) => `<li><span class="step-n" aria-hidden="true">${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('\n      ')}
    </ol>` : ''}
    <ul class="people">
    ${CONTACTS.map((c, i) => `<li class="person">
      <p class="person-name">${esc(c.name)}</p>
      <p class="person-num" dir="ltr">${c.display}</p>
      <div class="person-acts">
        <a class="btn btn-wa" href="${waLink(c.intl, WA_TEXT[kind])}" rel="noopener">${icon('chat')}واتساب</a>
        <a class="btn btn-glass" href="tel:${c.tel}">${icon('phone')}اتصال</a>
      </div>
    </li>`).join('\n    ')}
    </ul>
  </div>
</section>`;
}

function fab(kind = 'any') {
  if (CONTACTS.length === 1) {
    return `<a class="fab fab-solo" href="${waLink(CONTACTS[0].intl, WA_TEXT[kind])}" rel="noopener" aria-label="راسلنا على واتساب">${icon('chat')}<span>واتساب</span></a>`;
  }
  return `<details class="fab-box">
  <summary class="fab" aria-label="راسلنا على واتساب">${icon('chat')}<span>واتساب</span></summary>
  <div class="fab-menu">
    <p>راسل على واتساب:</p>
    ${CONTACTS.map(c => `<a href="${waLink(c.intl, WA_TEXT[kind])}" rel="noopener">${esc(c.name)} <span dir="ltr">${c.display}</span></a>`).join('\n    ')}
  </div>
</details>`;
}

function footer(pre, kind = 'any') {
  return `<footer class="foot">
  <div class="wrap foot-in">
    <div class="foot-top">
      <p class="foot-brand"><img src="${pre}assets/logo-64.webp" width="28" height="28" alt="" loading="lazy">Clock <span>كاشير وإدارة للمحلات في العراق</span></p>
      <ul class="foot-people">${CONTACTS.map(c => `<li>${esc(c.name)} <a href="tel:${c.tel}" dir="ltr">${c.display}</a></li>`).join('')}</ul>
    </div>
    <nav class="foot-row" aria-label="Clock"><a href="${pre}pc/">للكمبيوتر</a><a href="${pre}phone/">للهاتف</a><a href="${pre}changelog.html">سجل التحديثات</a><a href="${pre}privacy.html">الخصوصية</a></nav>
    <nav class="foot-row foot-sys" aria-label="الأنظمة">${SYSTEMS.map(s => `<a href="${pre}systems/${s.file}">${s.name}</a>`).join('')}</nav>
    <p class="foot-note">الإصدار ${LATEST.version} · الصور من نسخة تجريبية ببيانات وهمية</p>
  </div>
</footer>
${fab(kind)}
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
  description: 'برنامج كاشير ومحاسبة للمحلات في العراق يشتغل بدون إنترنت: باركود، مخزن ونواقص، ديون وأقساط، تقارير، وواتساب. ستة أنظمة: مطعم وكافيه، هواتف وصيانة، مول وسوبرماركت، صيدلية، صالة ألعاب، حاسبات وصيانة. للكمبيوتر بويندوز، وتطبيق مستقل لأندرويد.',
  featureList: FEATURE_GROUPS.flatMap(g => g.items.map(i => i[0])).join('، ')
};
const faqLd = list => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbsLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const HERO_POSE = 'data-pose="0.5 0.3 0.08 -6" data-pose-m="0.86 0.13 0.13 -6"';

// ---------- الرئيسية: الشريط ثلاثي الأبعاد ثم البوابة ----------
// القسم الأول (assets/hero.js + hero.css): عنوان من سطرين يتحركان باتجاهين متعاكسين، وشريط صور البرنامج يلتف بالمشهد
// أثناء النزول ثم تستقر صور الأنظمة الستة في شبكة 3×2، وكل صورة رابط لصفحة نظامها.
// بلا WebGL أو مع «تقليل الحركة» أو جهاز ضعيف: العنوان وشبكة صور عادية (هذا هو HTML الأساسي، و hero.js يضيف الحركة فوقه).
// القسم الثاني: البوابة المقسومة (Clock للكمبيوتر / Clock للهاتف).
const RIBBON_EXTRA = [['standalone-home', 2], ['standalone-sell', 5]]; // صور الشريط فقط (تطبيق الهاتف) ومكانها في الشريط
// صورة كل نظام في شبكة الرئيسية: شاشات مختلفة الشكل حتى لا تتشابه الصور الست
const HOME_IMG = { ...SYSTEM_STORY_IMG, mall: 'mall-home', pharmacy: 'pharmacy-low-stock', computers: 'computers-pc-build' };
function gatePage() {
  const pre = '';
  const title = 'Clock: برنامج كاشير ومحاسبة للمحلات في العراق، للكمبيوتر وللهاتف';
  const description = 'Clock برنامج كاشير ومحاسبة للمحلات في العراق يشتغل بدون إنترنت: باركود، مخزن ونواقص، ديون وأقساط، تقارير، ووصل على واتساب. للكمبيوتر بويندوز، وتطبيق مستقل لهاتف أندرويد.';
  const siteLd = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Clock', url: BASE, inLanguage: 'ar' };
  // روابط الرئيسية القديمة (#systems و #faq ...) صارت في صفحة الكمبيوتر
  const oldAnchors = ['systems', 'story', 'new', 'mobile', 'features', 'start', 'faq', 'contact'];
  // الحركة ثلاثية الأبعاد فقط إذا: المتصفح فيه WebGL2، والزائر لم يطلب تقليل الحركة، والجهاز ليس ضعيفاً
  const boot = `<script>(function(){var r=document.documentElement,h=location.hash.slice(1);if(${JSON.stringify(oldAnchors)}.indexOf(h)>-1){location.replace('pc/#'+h);return}var n=navigator,w=(n.hardwareConcurrency&&n.hardwareConcurrency<=2)||(n.deviceMemory&&n.deviceMemory<=2);if(window.WebGL2RenderingContext&&!w&&!matchMedia('(prefers-reduced-motion: reduce)').matches)r.classList.add('rb-3d');setTimeout(function(){if(!window.__gateReady)r.classList.add('reveal-all')},2500)})()</script>\n`;
  const sysCards = SYSTEMS.map(s => ({ s, img: HOME_IMG[s.key] }));
  // ترتيب الشريط: صور الأنظمة بالترتيب، وبينها صورتا تطبيق الهاتف
  const ribbon = sysCards.map((c, k) => ({ src: `assets/img/${c.img}`, kind: 'pc', slot: k }));
  for (const [img, at] of RIBBON_EXTRA) ribbon.splice(at, 0, { src: `assets/img/${img}`, kind: 'phone', slot: -1 });
  const grid = sysCards.map(({ s, img }) => {
    const alt = (s.shots.find(x => x[0] === img) || [img, `الشاشة الرئيسية في نظام ${s.name} ببيانات تجريبية`])[1];
    return `<li><a href="systems/${s.file}">${picture(img, alt, pre, { sizes: '(min-width: 700px) 31vw, 47vw' })}<span class="rb-name">${s.name}</span></a></li>`;
  }).join('\n          ');
  return `${head({ title, description, canonical: BASE, pre, jsonld: [siteLd, softwareLd], css: ['gate.css', 'hero.css'], js: ['gate.js', 'hero.js'], extraHead: boot })}
<body class="gate-page home">
<a class="skip" href="#gate">تخطَّ إلى المحتوى</a>
<header class="home-top">
  <a class="h-brand" href="./" aria-label="Clock، الصفحة الرئيسية"><img src="assets/logo-64.webp" width="64" height="64" alt=""><span>Clock</span></a>
  <nav class="h-pills" aria-label="روابط سريعة">
    <a class="h-pill" href="${waLink(CONTACTS[0].intl, WA_TEXT.any)}" rel="noopener">${icon('chat', 'ico ico-sm')}<span>واتساب</span></a>
    <a class="h-pill" href="changelog.html">سجل التحديثات</a>
  </nav>
</header>

<main id="main">
<section class="rb" aria-labelledby="rb-h">
  <div class="rb-track">
    <div class="rb-stage" data-cards='${esc(JSON.stringify(ribbon))}'>
      <div class="rb-fx" aria-hidden="true"><div class="rb-glow"></div><div class="rb-hair"></div><div class="rb-plus"></div></div>
      <div class="rb-head">
        <h1 id="rb-h" class="rb-h1"><span class="rb-l rb-l1">كل محلك</span> <span class="rb-l rb-l2">بضغطة</span><span class="sr">: Clock، برنامج كاشير ومحاسبة للمحلات في العراق، للكمبيوتر وللهاتف</span></h1>
        <p class="rb-cap">كاشير ومحاسبة للمحلات في العراق، بدون إنترنت</p>
      </div>
      <canvas class="rb-canvas" aria-hidden="true"></canvas>
      <div class="rb-rows" aria-hidden="true"><span></span><span></span></div>
      <p class="rb-label">ستة أنظمة، اختر نوع محلك</p>
      <ul class="rb-grid" aria-label="الأنظمة">
          ${grid}
      </ul>
      <div class="rb-pill" aria-hidden="true"></div>
      <div class="rb-foot">
        <p class="rb-f1">Clock للكمبيوتر ولهاتف أندرويد</p>
        <p class="rb-f2">${SYSTEMS.map(s => s.name).join(' / ')}</p>
        <a class="rb-f3" href="#gate">اختر نسختك <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </div>
</section>

<div id="gate" class="gate" data-active="none" tabindex="-1">
  <h2 class="sr">اختر نسختك: Clock للكمبيوتر أو Clock للهاتف</h2>
  <div class="pc-panel" aria-hidden="true"></div>

  <section class="side side--pc" data-side="pc" aria-labelledby="pc-title">
    <div class="side-copy">
      <p class="tag">${icon('monitor', 'ico ico-sm')}ويندوز 10 و11</p>
      <h2 class="mark" id="pc-title"><span class="mark-main" dir="ltr">Clock</span> <span class="mark-sub">للكمبيوتر</span></h2>
      <p class="lede">كاشير ومحاسبة على حاسبة محلك، بدون إنترنت.</p>
      <a class="cta" href="pc/">ادخل Clock للكمبيوتر ${icon('arrow', 'ico ico-sm')}</a>
    </div>
    <div class="side-art">${laptop(picture('phones-cashier', 'شاشة الكاشير في Clock للكمبيوتر ببيانات تجريبية: أجهزة موبايل في السلة والمجموع بالدينار', pre, { sizes: '(orientation: portrait) 64vw, 46vw' }))}</div>
  </section>

  <section class="side side--phone" data-side="phone" aria-labelledby="phone-title">
    <div class="side-copy">
      <p class="tag">${icon('smartphone', 'ico ico-sm')}أندرويد 7 فما فوق</p>
      <h2 class="mark" id="phone-title"><span class="mark-main" dir="ltr">Clock</span> <span class="mark-sub">للهاتف</span></h2>
      <p class="lede">البرنامج كله على هاتف أندرويد، بلا حاسبة وبلا إنترنت.</p>
      <a class="cta" href="phone/">ادخل Clock للهاتف ${icon('arrow', 'ico ico-sm')}</a>
    </div>
    <div class="side-art">${phoneFrame(phonePic('standalone-home', '', pre))}</div>
  </section>
</div>
</main>

<footer class="gate-foot">
  <div class="gf-in">
    <p><b>Clock</b> برنامج كاشير ومحاسبة للمحلات في العراق. الأنظمة: ${SYSTEMS.map(s => `<a href="systems/${s.file}">${s.name}</a>`).join('، ')}.</p>
    <p>${CONTACTS.map(c => `${esc(c.name)} <a href="tel:${c.tel}" dir="ltr">${c.display}</a>`).join(' · ')} · <a href="changelog.html">سجل التحديثات</a> · <a href="privacy.html">سياسة الخصوصية</a></p>
  </div>
</footer>
</body>
</html>
`;
}

// ---------- Clock للكمبيوتر ----------
// أقسام قليلة وصور كبيرة: البطل، الأنظمة (تبويبات)، يومك بالمحل (قصة تمرير)، وكل اللي يحتاجه محلك، على الهاتف، أسئلة، تواصل.
// المعرّفات القديمة (#new، #start) باقية لأن روابط قديمة توصل لها.
function systemsTabs(pre) {
  const tabs = SYSTEMS.map((s, i) => `<button class="tab" type="button" role="tab" id="tab-${s.key}" aria-controls="sys-${s.key}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${icon(s.icon)}<span>${s.name}</span></button>`).join('');
  const panels = SYSTEMS.map((s, i) => {
    const img = SYSTEM_STORY_IMG[s.key];
    const alt = (s.shots.find(x => x[0] === img) || [img, s.official])[1];
    return `<div class="tpanel${i === 0 ? ' is-on' : ''}" role="tabpanel" id="sys-${s.key}" aria-labelledby="tab-${s.key}">
        <div class="tp-copy">
          <h3><span class="tp-ico">${icon(s.icon)}</span>${s.official}</h3>
          <p>${s.short}</p>
          <a class="more" href="${pre}systems/${s.file}">كل ميزات ${s.name} ${icon('arrow', 'ico ico-sm')}</a>
        </div>
        <div class="tp-art">${laptop(picture(img, alt, pre, { sizes: '(min-width: 1100px) 760px, (min-width: 760px) 66vw, 100vw' }))}</div>
      </div>`;
  }).join('\n      ');
  return `<section class="sec sec-systems" id="systems" aria-labelledby="systems-h"${poseAttrs()}>
  <div class="wrap">
    ${secHead('systems', 'نظام لكل محل', 'مفتاح التفعيل يحدد نظام محلك، فتظهر لك الأقسام اللي تحتاجها فقط.')}
    <div class="tabs" role="tablist" aria-label="الأنظمة">${tabs}</div>
    <div class="tpanels" data-tabs>
      ${panels}
    </div>
  </div>
</section>`;
}

const highlights = (list, id, title, lead, extra = '') => `<section class="sec sec-hl" id="${id}" aria-labelledby="${id}-h"${poseAttrs()}>
  <div class="wrap">
    ${secHead(id, title, lead)}
    <ul class="hl">
      ${list.map(([ic, t, d]) => `<li>${icon(ic)}<h3>${t}</h3><p>${d}</p></li>`).join('\n      ')}
    </ul>
    ${extra}
  </div>
</section>`;

const faqSection = (list, title, pre, after = '') => `<section class="sec sec-faq" id="faq" aria-labelledby="faq-h"${poseAttrs()}>
  <div class="wrap faq-in">
    <div class="faq-head"><h2 id="faq-h">${title}</h2><p class="sec-lead">ما لقيت جوابك؟ <a href="#contact">اسألنا مباشرة</a>.</p></div>
    <div class="qa">
      ${list.map(([q, a]) => `<details><summary>${q}</summary><div class="qa-a"><p>${a}${/الموبايل/.test(q) ? ` <a href="${pre}phone/">تفاصيل Clock للهاتف</a>.` : ''}</p></div></details>`).join('\n      ')}
      ${after}
    </div>
  </div>
</section>`;

function pcPage() {
  const pre = '../';
  poseN = 0;
  const canonical = BASE + 'pc/';
  const title = 'Clock للكمبيوتر: برنامج كاشير ومحاسبة للمحلات في العراق | Clock';
  const description = 'Clock برنامج كاشير ومحاسبة للمحلات في العراق يشتغل على حاسبة ويندوز بدون إنترنت: باركود وميزان، مخزن ونواقص، ديون وأقساط، تقارير، ووصل على واتساب. ستة أنظمة حسب نوع محلك.';
  const app = { ...softwareLd, name: 'Clock للكمبيوتر', operatingSystem: 'Windows 10, Windows 11', url: canonical };
  const c0 = CONTACTS[0];

  const dayStory = story({
    id: 'story', pre, cls: 'story-dark',
    head: secHead('story', 'يومك بالمحل، أسهل', 'من أول بيعة الصبح إلى تقرير آخر الليل.'),
    steps: STORY.map(([t, d, img, alt]) => ({ img, alt, html: `<h3>${t}</h3><p>${d}</p>` }))
  });

  return `${head({ title, description, canonical, pre, jsonld: [app, faqLd(FAQ), crumbsLd([['Clock', BASE], ['Clock للكمبيوتر', canonical]])] })}
<body class="path p-pc">
${header(pre, 'pc')}
<main id="main">
<section class="hero hero-pc" aria-labelledby="hero-h" ${HERO_POSE} data-perch=".hero-laptop" data-perch-at="0.03 0.02 0.09 -10">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <h1 id="hero-h" class="kicker fade-up">Clock للكمبيوتر: برنامج كاشير ومحاسبة للمحلات في العراق</h1>
      <p class="display"><span class="sr">حسابات محلك مرتبة، والإنترنت مو شرط</span>${words('حسابات محلك مرتبة،\nوالإنترنت مو شرط')}</p>
      <p class="hero-lead fade-up" style="--d:6">كاشير ومخزن وديون وتقارير على حاسبة محلك. بياناتك تبقى عندك.</p>
      <div class="hero-acts fade-up" style="--d:7">
        <a class="btn btn-accent btn-lg" href="${waLink(c0.intl, WA_TEXT.pc)}" rel="noopener">${icon('chat')}اسألنا على واتساب</a>
        <a class="btn btn-glass btn-lg" href="#systems">شوف الأنظمة الستة</a>
      </div>
      <p class="hero-meta fade-up" style="--d:8"><span>ويندوز 10 و11</span><a id="new" href="${pre}changelog.html">الإصدار <span dir="ltr">${LATEST.version}</span>: شنو الجديد</a></p>
    </div>
    <div class="hero-visual">
      ${laptop(picture('phones-cashier', 'شاشة الكاشير في برنامج Clock ببيانات تجريبية: سلة فيها أجهزة موبايل والمجموع بالدينار العراقي', pre, { eager: true, sizes: '(min-width: 1100px) 1040px, 94vw' }), 'hero-laptop hero-device')}
    </div>
  </div>
</section>

${systemsTabs(pre)}

${dayStory}

${highlights(PC_HIGHLIGHTS, 'features', 'وكل اللي يحتاجه محلك', 'في كل الأنظمة، حسب ما يناسب نوع المحل.')}

<section class="sec sec-mobile" id="mobile" aria-labelledby="mobile-h"${poseAttrs()}>
  <div class="wrap mobile-in">
    <div class="mobile-art" aria-hidden="true">
      ${phoneFrame(phonePic('waiter-app-tables', '', pre), 'ph-back')}
      ${phoneFrame(phonePic('phone-app-home', '', pre), 'ph-front')}
    </div>
    <div class="mobile-copy">
      <h2 id="mobile-h">محلك بجيبك</h2>
      <p class="sec-lead">افتح بيانات حاسبة المحل من هاتفك على واي فاي المحل.</p>
      <ul class="ticks">
        <li>${icon('check')}ملخص اليوم والكاشير والمخزن والديون</li>
        <li>${icon('check')}تطبيق النادل يرسل الطلب للمطبخ</li>
        <li>${icon('check')}أكثر من حاسبة بالمحل، كل وحدة بطابعتها</li>
      </ul>
      <a class="also-phone" href="${pre}phone/">${icon('smartphone')}<span><b>تريده على الهاتف وحده؟</b> Clock للهاتف يشتغل بلا حاسبة.</span>${icon('arrow', 'ico ico-sm')}</a>
    </div>
  </div>
</section>

${faqSection(FAQ, 'أسئلة شائعة', pre)}

${contactSection('pc')}
</main>
${footer(pre, 'pc')}`;
}

// ---------- Clock للهاتف ----------
function phonePage() {
  const pre = '../';
  poseN = 0;
  const canonical = BASE + 'phone/';
  const title = 'Clock للهاتف: برنامج كاشير ومحاسبة على هاتف أندرويد بدون إنترنت | Clock';
  const description = 'Clock للهاتف برنامج كاشير وإدارة محل كامل يشتغل على هاتف أندرويد وحده، بلا حاسبة وبلا إنترنت: بيع بكاميرا الهاتف، مخزن، ديون، موردين، طابعة بلوتوث، ونسخة احتياطية. لأندرويد 7 فما فوق.';
  const app = {
    ...softwareLd, name: 'Clock للهاتف', alternateName: 'Clock للهاتف: برنامج كاشير لأندرويد', operatingSystem: 'Android 7.0+', url: canonical,
    description, featureList: [...PHONE_SECTIONS, ...PHONE_ONLY].map(x => x[1]).join('، ')
  };
  delete app.screenshot;
  delete app.softwareVersion;
  const c0 = CONTACTS[0];

  const tabsStory = story({
    id: 'app', pre, device: 'phone', flip: true, cls: 'story-phone',
    head: secHead('app', 'كل محلك بخمسة أزرار', 'الصور من التطبيق نفسه ببيانات تجريبية.'),
    steps: PHONE_TABS.map(([k, label, t, d]) => ({
      img: 'standalone-' + k, alt: 'تطبيق Clock للهاتف ببيانات تجريبية: ' + label,
      html: `<span class="st-badge">${icon(TAB_ICON[k])}${label}</span><h3>${t}</h3><p>${d}</p>`
    }))
  });
  const sysRow = `<div class="sys-strip" id="what"><p>نفس الأنظمة الستة، ومفتاح التفعيل يحدد نظام محلك:</p><ul class="chips-row">${SYSTEMS.map(s => `<li><a href="${pre}systems/${s.file}">${icon(s.icon, 'ico ico-sm')}${s.name}</a></li>`).join('')}</ul></div>`;
  const shot = (k, cls, eager) => phoneFrame(phonePic('standalone-' + k, `تطبيق Clock للهاتف ببيانات تجريبية: ${PHONE_TABS.find(t => t[0] === k)[1]}`, pre).replace('loading="lazy"', eager ? 'fetchpriority="high"' : 'loading="lazy"'), cls);

  return `${head({ title, description, canonical, pre, jsonld: [app, faqLd(PHONE_FAQ), crumbsLd([['Clock', BASE], ['Clock للهاتف', canonical]])] })}
<body class="path p-phone">
${header(pre, 'phone')}
<main id="main">
<section class="hero hero-phone" aria-labelledby="hero-h" ${HERO_POSE} data-perch=".ph-mid" data-perch-at="0.1 0.03 0.24 -10">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <h1 id="hero-h" class="kicker fade-up">Clock للهاتف: برنامج كاشير ومحاسبة على هاتف أندرويد</h1>
      <p class="display"><span class="sr">محلك كله بهاتفك، بلا حاسبة وبلا إنترنت</span>${words('محلك كله بهاتفك،\nبلا حاسبة وبلا إنترنت')}</p>
      <p class="hero-lead fade-up" style="--d:6">برنامج Clock كامل على هاتف أندرويد. بيانات المحل داخل الهاتف نفسه.</p>
      <div class="hero-acts fade-up" style="--d:7">
        <a class="btn btn-light btn-lg" href="${waLink(c0.intl, WA_TEXT.phone)}" rel="noopener">${icon('chat')}اسأل عن Clock للهاتف</a>
        <a class="btn btn-glass btn-lg" href="#app">شوف الشاشات</a>
      </div>
      <p class="hero-meta fade-up" style="--d:8"><span>أندرويد 7 فما فوق</span><span>عربي وEnglish</span></p>
    </div>
    <div class="hero-visual hero-fan">
      ${shot('sell', 'ph-side ph-l')}
      ${shot('home', 'ph-mid hero-device', true)}
      ${shot('debts', 'ph-side ph-r')}
    </div>
  </div>
</section>

${tabsStory}

${highlights(PHONE_HIGHLIGHTS, 'phone-only', 'مصمم للبيع من الهاتف', 'كل اللي يحتاجه المحل، بهاتف واحد.', sysRow).replace('<ul class="hl">', '<span id="data"></span><ul class="hl">')}

${faqSection(PHONE_FAQ, 'أسئلة عن Clock للهاتف', pre, `<p class="also-pc">عندك حاسبة بالمحل؟ <a href="${pre}pc/">Clock للكمبيوتر</a> يشتغل على ويندوز، ومعه تطبيق هاتف يرتبط بالحاسبة على واي فاي المحل.</p>`)}

${contactSection('phone')}
</main>
${footer(pre, 'phone')}`;
}

// ---------- صفحة النظام ----------
function systemPage(s) {
  const pre = '../';
  poseN = 0;
  const canonical = `${BASE}systems/${s.file}`;
  const crumbs = crumbsLd([['Clock', BASE], ['الأنظمة', BASE + 'pc/#systems'], [s.official, canonical]]);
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
<body class="path sys-page">
${header(pre, 'systems')}
<main id="main">
<section class="hero sys-hero" aria-labelledby="sys-h" ${HERO_POSE}${heroVisual ? ' data-perch=".hero-laptop" data-perch-at="0.03 0.01 0.1 -10"' : ''}>
  <div class="wrap hero-in">
    <div class="hero-copy">
      <nav class="crumbs fade-up" aria-label="مسار الصفحة"><a href="../">الرئيسية</a> <span aria-hidden="true">/</span> <a href="../pc/#systems">الأنظمة</a> <span aria-hidden="true">/</span> <span aria-current="page">${s.name}</span></nav>
      <span class="sys-badge fade-up" style="--d:1">${icon(s.icon)}${s.official}</span>
      <h1 id="sys-h" class="display"><span class="sr">${esc(s.h1)}</span>${words(s.h1, 2)}</h1>
      <p class="hero-lead fade-up" style="--d:6">${s.lead}</p>
      <div class="hero-acts fade-up" style="--d:7">
        <a class="btn btn-accent btn-lg" href="${wa}" rel="noopener">${icon('chat')}اسأل عن ${s.name}</a>
        <a class="btn btn-glass btn-lg" href="#contact">كل طرق التواصل</a>
      </div>
      <p class="sys-where fade-up" style="--d:8">${icon('monitor', 'ico ico-sm')}<a href="../pc/">Clock للكمبيوتر</a> <span aria-hidden="true">·</span> ${icon('smartphone', 'ico ico-sm')}<a href="../phone/">Clock للهاتف</a></p>
    </div>
    ${heroVisual ? `<div class="hero-visual">${laptop(heroVisual, 'hero-laptop')}</div>` : ''}
  </div>
</section>

${shotStory}

<section class="sys-body" aria-labelledby="feat-h"${poseAttrs()}>
  <div class="wrap">
    ${secHead('feat', `كل ميزات نظام ${s.name}`)}
    <dl class="sys-feats">
      ${s.features.map(([t, d], i) => `<div class="card tilt reveal r-up" style="--d:${i % 3}"><dt>${icon('check')}${t}</dt><dd>${d}</dd></div>`).join('\n      ')}
    </dl>
    ${s.note ? `<p class="note reveal r-start">${s.note}</p>` : ''}
    ${s.phoneShot ? `<div class="sys-phone">
      <div class="reveal r-end">${phoneFrame(phonePic(s.phoneShot[0], s.phoneShot[1], pre))}</div>
      <p class="reveal r-start">${s.key === 'restaurant' ? 'تطبيق النادل على هاتف متصل بواي فاي المحل: يأخذ الطلب ويرسله للمطبخ.' : 'تطبيق الهاتف المرتبط بحاسبة المحل على الواي فاي.'}</p>
    </div>` : ''}
    <div class="also card reveal r-up">
      <h2>وكذلك في هذا النظام</h2>
      <p>حسابات الموظفين بصلاحيات وسجل العمليات، التقارير والأرباح، الوصل على واتساب، النسخ الاحتياطي اليومي والأسبوعي على الفلاشة، سلة المهملات، وربط أكثر من حاسبة. <a href="../pc/#features">كل الميزات العامة</a>.</p>
    </div>
  </div>
</section>

<section class="other-sys" aria-labelledby="other-h"${poseAttrs()}>
  <div class="wrap">
    <h2 id="other-h" class="reveal r-start">الأنظمة الأخرى</h2>
    <ul class="chips-row">${others.map((o, i) => `<li class="reveal r-up" style="--d:${i}"><a href="${o.file}">${icon(o.icon, 'ico ico-sm')}${o.name}</a></li>`).join('')}</ul>
  </div>
</section>

${contactSection('any')}
</main>
${footer(pre, 'any')}`;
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
    <p class="hero-lead fade-up" style="--d:3">كل تحديث يوصل لبرنامج Clock للكمبيوتر تلقائياً. هذه ملاحظات الإصدارات كما تظهر داخل البرنامج، من الأحدث إلى الأقدم.</p>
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
${contactSection('any', 'none')}
</main>
${footer(pre, 'any')}`;
}

function notFoundPage() {
  // GitHub Pages يعرض 404.html من أي مسار، لذلك الروابط هنا مطلقة من رابط الموقع
  const abs = BASE;
  return `${head({ title: 'الصفحة غير موجودة | Clock', description: 'الصفحة غير موجودة.', canonical: BASE + '404.html', pre: abs, noindex: true })}
<body>
${header(abs, '404')}
<main id="main"><section class="hero sys-hero short"><div class="wrap">
  <h1 class="display">الصفحة غير موجودة</h1>
  <p class="hero-lead">الرابط غير صحيح أو الصفحة انتقلت.</p>
  <p class="hero-acts"><a class="btn btn-accent btn-lg" href="${abs}">الصفحة الرئيسية</a> <a class="btn btn-glass btn-lg" href="${abs}pc/">Clock للكمبيوتر</a> <a class="btn btn-glass btn-lg" href="${abs}phone/">Clock للهاتف</a></p>
</div></section></main>
${footer(abs, 'any')}`;
}

// ---------- الكتابة ----------
function write(rel, content) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
write('index.html', gatePage());
write('pc/index.html', pcPage());
write('phone/index.html', phonePage());
for (const s of SYSTEMS) write(`systems/${s.file}`, systemPage(s));
write('changelog.html', changelogPage());
write('404.html', notFoundPage());

const today = new Date().toISOString().slice(0, 10);
const urls = ['', 'pc/', 'phone/', ...SYSTEMS.map(s => `systems/${s.file}`), 'changelog.html', 'privacy.html'];
const lastmod = u => u === 'changelog.html' ? LATEST.date : u === 'privacy.html' ? '2026-12-02' : today;
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${BASE}${u}</loc><lastmod>${lastmod(u)}</lastmod></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
if (!fs.existsSync(path.join(ROOT, '.nojekyll'))) write('.nojekyll', '');
console.log(`تم البناء: ${urls.length} صفحات + 404، الرابط ${BASE}، أرقام التواصل ${CONTACTS.length}`);
