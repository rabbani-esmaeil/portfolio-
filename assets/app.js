const API_URL = "https://script.google.com/macros/s/AKfycbymm-pXFjkeSM4dLrL9VOTdf8ii4b2J7py4qZY_A9RA1AG1usrYVms5v6rlyMGmxL9OZQ/exec";
const CACHE_KEY = "esi_site_cache_v2";
const LEGACY_CACHE_KEY = "esi_site_cache_v1";
const PUBLIC_CACHE_VERSION = 2;
const PUBLIC_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CHART_JS_URL = "https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js";
let chartJsPromise = null;

let SITE_DATA = {
  resume: [], music: [], poems: [], videos: [], notes: [], book: [], contacts: [], template: null,
  comments: [], pending_comments: [], all_comments: [], messages: [],
  daily_stats: [], stats: [], profile: {}
};
let CURRENT_ADM_TAB = 'music';
let CURRENT_ART_SUB = 'music';
let CURRENT_RESUME_SUB = 'work';
let CURRENT_NOTE_TAG = 'all';
let CURRENT_DASH_COMMENT_FILTER = 'all';
let EDITING_ITEM = null;
let CHART_DAILY = null;
let CHART_ENGAGE = null;
const VIEWED_ITEMS = new Set();
const PLAY_COUNTED_TRACKS = new Set();

// موتور پخش صوتی سراسری (متصل به تگ audio با پشتیبانی کامل موبایل و بافرینگ)
const AUDIO_ENGINE = document.getElementById('globalAudioEngine') || new Audio();
AUDIO_ENGINE.preload = 'none';
let ACTIVE_TRACK = null;
let AUDIO_STATUS = 'idle'; // 'idle' | 'loading' | 'playing' | 'paused' | 'error'

sessionStorage.removeItem('adm_user');
sessionStorage.removeItem('adm_key');

// ================= ابزارک‌های آیکون، اعداد فارسی و امنیت =================
const SVG_ICONS = {
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  briefcase: '<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  grad: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
  headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  reply: '<polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  arrowUp: '<path d="m18 15-6-6-6 6"/>',
  arrowDown: '<path d="m6 9 6 6 6-6"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  restore: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  feather: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>',
  video: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m10 8 6 4-6 4Z"/>',
  fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  spinner: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
  quote: '<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>'
};

function icon(name, cls = 'w-4 h-4') {
  const body = SVG_ICONS[name] || SVG_ICONS.link;
  const sizeMap = { 'w-3': 12, 'w-3.5': 14, 'w-4': 16, 'w-5': 20, 'w-7': 28, 'w-12': 48, 'w-16': 64 };
  const match = cls.match(/\bw-(3\.5|3|4|5|7|12|16)\b/);
  const px = match ? (sizeMap['w-' + match[1]] || 16) : 16;
  return `<svg width="${px}" height="${px}" class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function getContactIconName(c) {
  const text = `${c.title || ''} ${c.url || ''}`.toLowerCase();
  if (text.includes('linkedin')) return 'linkedin';
  if (text.includes('mailto:') || text.includes('email') || text.includes('ایمیل')) return 'mail';
  if (text.includes('t.me') || text.includes('telegram') || text.includes('تلگرام')) return 'send';
  if (text.includes('tel:') || text.includes('phone') || text.includes('تلفن') || text.includes('موبایل')) return 'phone';
  return 'link';
}

function toFaDigits(val) {
  return String(val ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

function toFaNum(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return toFaDigits(val);
  return n.toLocaleString('fa-IR');
}

function formatAudioTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getAdminToken() {
  return sessionStorage.getItem('adm_token') || '';
}

function isAdmin() {
  return !!getAdminToken();
}

function clearAdminSession() {
  sessionStorage.removeItem('adm_token');
}

function safeUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  if (/^www\./i.test(u)) u = 'https://' + u;
  if (/^(https?:\/\/|mailto:|tel:|sms:|\/|uploads\/|assets\/)/i.test(u)) return u;
  // Bare domains entered without a scheme (e.g. linkedin.com/in/...)
  // would otherwise resolve as a relative path on this site.
  const bareDomain = u.match(/^([a-z0-9-]+(?:\.[a-z0-9-]+)+)(\/[^\s]*)?$/i);
  if (bareDomain && /\.[a-z]{2,}$/i.test(bareDomain[1]) &&
      !/\.(mp3|mp4|jpg|jpeg|png|gif|webp|svg|pdf)$/i.test(bareDomain[1])) {
    return 'https://' + u;
  }
  return '';
}

const ITEM_SECTIONS = ['music', 'poems', 'videos', 'notes', 'book'];

// Canonical independent page for an item, e.g. /notes/<id>/.
function itemUrl(section, id) {
  if (!ITEM_SECTIONS.includes(section) || id === undefined || id === null || String(id) === '') return '';
  return `/${section}/${encodeURIComponent(String(id))}/`;
}

function detailLinkHtml(section, item, label) {
  const url = itemUrl(section, item && item.id);
  if (!url) return '';
  return `<a href="${url}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs font-bold transition">${icon('external', 'w-3.5 h-3.5')}<span>${label}</span></a>`;
}

// جلد کتاب به‌صورت یک کتاب سه‌بعدی واقعی: عطف، لبه‌ی صفحات و سایه‌ی نرم.
// ایده از Perspective Book در Spell UI / Book در SmoothUI، بازسازی‌شده با CSS خالص.
function bookCover3dHtml(book, size = 'lg', clickable = false) {
  const coverUrl = safeUrl(book && book.cover_url);
  const title = escapeHtml((book && book.title) || 'کتاب');
  const coverInner = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="${title}" loading="lazy" class="book-3d__img">`
    : `<span class="book-3d__placeholder">${icon('book', size === 'lg' ? 'w-12 h-12' : 'w-7 h-7')}</span>`;
  const coverFace = clickable && coverUrl
    ? `<button type="button" onclick="openImageLightbox('${escapeHtml(coverUrl)}', '${escapeHtml((book && book.title) || '')}')" aria-label="مشاهده جلد ${title}" class="book-3d__cover book-3d__cover--btn">${coverInner}</button>`
    : `<div class="book-3d__cover">${coverInner}</div>`;
  return `<div class="book-3d book-3d--${size}"><div class="book-3d__inner"><span class="book-3d__pages" aria-hidden="true"></span><span class="book-3d__spine" aria-hidden="true"></span>${coverFace}</div></div>`;
}

// ================= Toast و Confirm اختصاصی =================
function showToast(msg, variant = 'success') {
  const toast = document.getElementById('shareToast');
  if (!toast) return;
  const isErr = variant === 'error';
  toast.className = isErr
    ? 'fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-rose-600 text-white text-xs font-extrabold shadow-2xl border border-white/10 flex items-center gap-2 transition-[transform,opacity,background-color,border-color,color,box-shadow]'
    : 'fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#0D2B27] dark:bg-emerald-400 text-white dark:text-[#071917] text-xs font-extrabold shadow-2xl border border-white/10 flex items-center gap-2 transition-[transform,opacity,background-color,border-color,color,box-shadow]';
  toast.innerHTML = `${icon(isErr ? 'lock' : 'check', 'w-4 h-4')}<span>${escapeHtml(msg)}</span>`;
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add('hidden'), 2800);
}

function confirmDialog(message) {
  return new Promise(resolve => {
    const modal = document.getElementById('confirmModal');
    const msgEl = document.getElementById('confirmModalMsg');
    const okBtn = document.getElementById('confirmOkBtn');
    const cancelBtn = document.getElementById('confirmCancelBtn');
    if (!modal || !msgEl || !okBtn || !cancelBtn) {
      resolve(window.confirm(message));
      return;
    }
    msgEl.textContent = message;
    modal.classList.remove('hidden');

    const cleanup = (result) => {
      modal.classList.add('hidden');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      resolve(result);
    };
    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
  });
}

// ================= ناوبری و وضعیت قفل =================
function updateLockIcon() {
  const logged = isAdmin();
  const iconDesk = document.getElementById('adminLockIcon');
  const textDesk = document.getElementById('adminLockText');
  const btnMob = document.getElementById('adminLockBtnMob');
  const addBtn = document.getElementById('adminAddBtn');
  const addBtnMob = document.getElementById('adminAddBtnMob');
  const dashBtn = document.getElementById('adminDashboardBtn');
  const mobDashBtn = document.getElementById('mobDashboardBtn');
  const cmtBadge = document.getElementById('pendingCommentsBadge');
  const contactMsgBadge = document.getElementById('contactMsgBadge');

  if (iconDesk) iconDesk.innerHTML = icon(logged ? 'unlock' : 'lock', 'w-3.5 h-3.5');
  if (textDesk) textDesk.textContent = logged ? 'خروج' : 'مدیریت';
  if (btnMob) btnMob.innerHTML = icon(logged ? 'unlock' : 'lock', 'w-4 h-4');
  if (addBtn) addBtn.classList.toggle('hidden', !logged);
  if (addBtnMob) addBtnMob.classList.toggle('hidden', !logged);
  if (dashBtn) dashBtn.classList.toggle('hidden', !logged);
  if (mobDashBtn) mobDashBtn.classList.toggle('hidden', !logged);

  if (cmtBadge) {
    const cnt = (SITE_DATA.pending_comments || []).length;
    cmtBadge.textContent = toFaNum(cnt);
    cmtBadge.classList.toggle('hidden', !logged || cnt === 0);
  }
  if (contactMsgBadge) {
    const mCnt = (SITE_DATA.messages || []).length;
    contactMsgBadge.textContent = toFaNum(mCnt);
    contactMsgBadge.classList.toggle('hidden', !logged || mCnt === 0);
  }
}

async function handleLockClick() {
  if (isAdmin()) {
    if (await confirmDialog('آیا می‌خواهید از پنل مدیریت سایت خارج شوید؟')) {
      adminLogout();
    }
  } else {
    openAdminModal();
  }
}


// ================= قالب سایت (انتخاب از مدیریت، برای همه) =================
// بک‌اند Apps Script تنظیم عمومی key-value ندارد و کدش هم اینجا نیست،
// پس انتخاب قالب در یک آیتم مخفی از بخش contacts ذخیره می‌شود:
// title = «__site_template__» و url = کلید قالب. این آیتم هنگام بارگذاری
// داده از contacts جدا می‌شود و هیچ‌جا (کارت تماس، هیرو، مدیریت) دیده
// نمی‌شود. localStorage فقط کش پیش از نقاشی است و با دیدن مقدار سراسری
// یا انتخاب مدیر به‌روز می‌شود؛ صفحه‌های مستقل و ۴۰۴ از همین کش می‌خوانند.
const SITE_TEMPLATES = {
  glass: 'گلس مدرن',
  paper: 'کاغذی کلاسیک',
  noir: 'نوار سینمایی',
  dawn: 'سپیده‌دم'
};
const SITE_TEMPLATE_TITLE = '__site_template__';
let SITE_TEMPLATE_ITEM_ID = null;   // شناسه‌ی آیتم مخفی، وقتی در داده‌ی مدیر دیده شود
let SITE_TEMPLATE_EXTRA_IDS = [];   // آیتم‌های مخفی تکراری، برای پاک‌سازی
let SITE_TEMPLATE_SESSION_CHOICE = null; // انتخاب مدیر در همین نشست؛ داده‌ی کهنه برنمی‌گرداندش
let SITE_TEMPLATE_SAVE_SEQ = 0;
let SITE_TEMPLATE_SAVE_CHAIN = Promise.resolve();

function isSiteTemplateItem(c) {
  return !!c && String(c.title || '').trim() === SITE_TEMPLATE_TITLE;
}

// آیتم(های) مخفی قالب را از contacts جدا می‌کند و قالب معتبر را برمی‌گرداند.
function extractSiteTemplate(contacts) {
  const list = Array.isArray(contacts) ? contacts : [];
  const hidden = list.filter(isSiteTemplateItem);
  let theme = null;
  for (const item of hidden) {
    const key = String(item.url || '').trim().toLowerCase();
    if (SITE_TEMPLATES[key]) { theme = key; break; }
  }
  return { theme, hidden, contacts: list.filter(c => !isSiteTemplateItem(c)) };
}

function currentSiteTemplate() {
  const t = document.documentElement.getAttribute('data-template');
  return SITE_TEMPLATES[t] ? t : 'glass';
}
function syncTemplatePicker() {
  const cur = currentSiteTemplate();
  document.querySelectorAll('[data-template-card]').forEach(card => {
    const sel = card.dataset.templateCard === cur;
    card.classList.toggle('is-selected', sel);
    card.setAttribute('aria-pressed', sel ? 'true' : 'false');
  });
  const label = document.getElementById('templateCurrentName');
  if (label) label.textContent = 'قالب فعلی: ' + SITE_TEMPLATES[cur];
}
function applySiteTemplate(name) {
  document.documentElement.setAttribute('data-template', name);
  try { localStorage.setItem('siteTemplate', name); } catch (_) { /* ignore */ }
  syncTemplatePicker();
}
// قالب سراسریِ آمده از داده؛ انتخاب همین نشست مدیر را داده‌ی کهنه خنثی نمی‌کند.
function applyGlobalSiteTemplate(name) {
  if (!SITE_TEMPLATES[name]) return;
  if (SITE_TEMPLATE_SESSION_CHOICE && name !== SITE_TEMPLATE_SESSION_CHOICE) return;
  applySiteTemplate(name);
}

// ذخیره‌ی قالب در بک‌اند با همان اکشن‌های موجود مدیریت آیتم‌ها.
async function persistSiteTemplate(name) {
  const fields = { section: 'contacts', title: SITE_TEMPLATE_TITLE, subtitle: '', url: name, icon: '' };
  let res;
  if (SITE_TEMPLATE_ITEM_ID) {
    res = await adminPost({ action: 'admin_edit_item', id: SITE_TEMPLATE_ITEM_ID, ...fields });
  } else {
    res = await adminPost({
      action: 'admin_add_item',
      date: new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date()),
      ...fields
    });
    if (res && res.ok) {
      // شناسه‌ی آیتم تازه را از پاسخ یا با بارگذاری دوباره‌ی داده‌ی مدیر بگیر
      // تا انتخاب بعدی ویرایش شود، نه اینکه آیتم تکراری ساخته شود.
      const newId = res.id || (res.item && res.item.id) || (res.data && res.data.id);
      if (newId) SITE_TEMPLATE_ITEM_ID = newId;
      else await loadSiteData();
    }
  }
  if (!res || !res.ok) return false;
  // پاک‌سازی آیتم‌های مخفی تکراری، اگر روزی ساخته شده باشند.
  const extras = SITE_TEMPLATE_EXTRA_IDS;
  SITE_TEMPLATE_EXTRA_IDS = [];
  for (const id of extras) {
    try { await adminPost({ action: 'admin_delete_item', section: 'contacts', id }); } catch (_) { /* ignore */ }
  }
  return true;
}

function setSiteTemplate(name) {
  if (!SITE_TEMPLATES[name]) name = 'glass';
  SITE_TEMPLATE_SESSION_CHOICE = name;
  applySiteTemplate(name); // پیش‌نمایش لحظه‌ای
  if (!isAdmin()) {
    showToast('قالب «' + SITE_TEMPLATES[name] + '» اعمال شد');
    return;
  }
  // ذخیره‌ها پشت سر هم انجام می‌شوند تا کلیک‌های سریع ترتیب را به هم نزنند.
  const seq = ++SITE_TEMPLATE_SAVE_SEQ;
  SITE_TEMPLATE_SAVE_CHAIN = SITE_TEMPLATE_SAVE_CHAIN.catch(() => {}).then(async () => {
    let ok = false;
    try { ok = await persistSiteTemplate(name); } catch (_) { ok = false; }
    if (seq !== SITE_TEMPLATE_SAVE_SEQ) return; // انتخاب تازه‌تری در راه است
    if (ok) showToast('قالب «' + SITE_TEMPLATES[name] + '» برای همه‌ی بازدیدکننده‌ها اعمال شد');
    else showToast('ذخیره‌ی قالب برای بازدیدکننده‌ها انجام نشد', 'error');
  });
}

function toggleTheme() {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.classList.toggle('dark');
  localStorage.theme = root.classList.contains('dark') ? 'dark' : 'light';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.classList.remove('theme-switching'));
  });
  const dashTab = document.getElementById('tab-dashboard');
  if (dashTab && dashTab.classList.contains('active')) renderDashboardCharts();
}

function switchTab(tabName, updateHash = true) {
  const validTabs = ['home', 'resume', 'art', 'notes', 'book', 'contact', 'dashboard'];
  if (!validTabs.includes(tabName)) tabName = 'home';
  if (tabName === 'dashboard' && !isAdmin()) tabName = 'home';

  document.querySelectorAll('.tab-section').forEach(el => el.classList.remove('active'));
  const targetEl = document.getElementById('tab-' + tabName);
  if (targetEl) targetEl.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabName;
    const hiddenCls = (btn.id === 'adminDashboardBtn' && !isAdmin()) ? 'hidden ' : '';
    btn.className = hiddenCls + (isActive
      ? 'nav-btn is-active relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-emerald-400 text-[#071917] font-extrabold shadow-sm transition'
      : 'nav-btn relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-emerald-50/80 hover:bg-white/10 hover:text-white transition');
  });

  document.querySelectorAll('.mob-nav-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', isActive);
    if (btn.id === 'mobDashboardBtn') btn.classList.toggle('hidden', !isAdmin());
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (tabName === 'dashboard') renderDashboard();
  requestAnimationFrame(updateSegmentedIndicators);
  if (updateHash) history.replaceState(null, '', window.location.pathname + '#' + tabName + (tabName === 'art' ? '/' + CURRENT_ART_SUB : ''));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchResumeSubTab(subName) {
  const validSubs = ['work', 'edu', 'project'];
  if (!validSubs.includes(subName)) subName = 'work';
  CURRENT_RESUME_SUB = subName;

  document.querySelectorAll('.resume-sub-panel').forEach(el => el.classList.remove('active'));
  const panel = document.getElementById('resume-sub-' + subName);
  if (panel) panel.classList.add('active');

  document.querySelectorAll('.resume-sub-btn').forEach(btn => {
    const active = btn.dataset.ressub === subName;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.className = active
      ? 'resume-sub-btn is-active inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917] shadow-sm transition'
      : 'resume-sub-btn inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70 text-slate-700 dark:text-emerald-100 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60 transition';
    const badge = btn.querySelector('span[id^="resCnt-"]');
    if (badge) {
      badge.className = active
        ? 'px-2 py-0.5 rounded-full text-[11px] bg-white/20 dark:bg-black/15'
        : 'px-2 py-0.5 rounded-full text-[11px] bg-black/5 dark:bg-white/10';
    }
  });
  requestAnimationFrame(updateSegmentedIndicators);
}

function switchArtSubTab(subName) {
  const validSubs = ['music', 'poems', 'videos'];
  if (!validSubs.includes(subName)) subName = 'music';
  CURRENT_ART_SUB = subName;
  const artSection = document.getElementById('tab-art');
  if (artSection && artSection.classList.contains('active')) {
    history.replaceState(null, '', window.location.pathname + '#art/' + subName);
  }

  document.querySelectorAll('.art-sub-panel').forEach(el => el.classList.remove('active'));
  const panel = document.getElementById('art-sub-' + subName);
  if (panel) panel.classList.add('active');

  document.querySelectorAll('.art-sub-btn').forEach(btn => {
    const active = btn.dataset.artsub === subName;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.className = active
      ? 'art-sub-btn is-active inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917] shadow-sm transition'
      : 'art-sub-btn inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70 text-slate-700 dark:text-emerald-100 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60 transition';
    const badge = btn.querySelector('span[id^="artCnt-"]');
    if (badge) {
      badge.className = active
        ? 'px-2 py-0.5 rounded-full text-[11px] bg-white/20 dark:bg-black/15'
        : 'px-2 py-0.5 rounded-full text-[11px] bg-black/5 dark:bg-white/10';
    }
  });
  requestAnimationFrame(updateSegmentedIndicators);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatDate(d) {
  if (!d) return '';
  return toFaDigits(String(d).split('T')[0]);
}

function isArchived(item) {
  return item && (item.status === 'archived' || item.status === 'draft');
}

function formatMusicDescription(desc) {
  if (!desc) return '';
  const lines = String(desc).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) return '';
  return `<div class="flex flex-wrap gap-1.5 mb-4">${lines.map(line => {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 35) {
      const label = line.slice(0, colonIdx).trim();
      const val = line.slice(colonIdx + 1).trim();
      return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900/60 text-[11px] leading-5"><strong class="text-[#0D2B27] dark:text-emerald-300">${escapeHtml(label)}:</strong> <span class="text-slate-600 dark:text-slate-300">${escapeHtml(val)}</span></span>`;
    }
    return `<span class="inline-flex items-center px-2.5 py-1 rounded-xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900/60 text-[11px] leading-5 text-slate-600 dark:text-slate-300">${escapeHtml(line)}</span>`;
  }).join('')}</div>`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function apiPost(payload) {
  const isUpload = payload && (payload.action === 'admin_add_item' || payload.action === 'admin_edit_item');
  const res = await fetchWithTimeout(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  }, isUpload ? 120000 : 20000);
  return res.json();
}

async function adminPost(payload) {
  const res = await apiPost({ ...payload, admin_token: getAdminToken() });
  if (res && res.unauthorized) {
    clearAdminSession();
    updateLockIcon();
    showToast(res.error || 'نشست مدیریت منقضی شده است؛ لطفاً مجدد وارد شوید.', 'error');
    openAdminModal();
  }
  return res;
}

function trackResumeDownload() {
  apiPost({ action: 'increment_stat', key: 'resume_pdf_downloads' }).catch(() => {});
}

function trackItemView(section, id) {
  const key = section + ':' + id;
  if (VIEWED_ITEMS.has(key)) return;
  VIEWED_ITEMS.add(key);
  apiPost({ action: 'increment_item_view', section, id }).then(res => {
    if (res.ok) {
      const el = document.getElementById(`views-${section}-${id}`);
      if (el) el.textContent = toFaNum(res.count);
      const item = (SITE_DATA[section] || []).find(x => String(x.id) === String(id));
      if (item) item.views = res.count;
    }
  }).catch(() => {});
}

async function sharePost(section, id, title) {
  const shareUrl = window.location.origin + (itemUrl(section, id) || window.location.pathname);
  const fullTitle = `${title} | اسماعیل ربانی`;
  if (navigator.share) {
    try {
      await navigator.share({ title: fullTitle, text: fullTitle, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('لینک مستقیم این مطلب کپی شد!');
  } catch (e) {
    prompt('لینک مستقیم این مطلب را کپی کنید:', shareUrl);
  }
}

function copyPoem(id) {
  const p = (SITE_DATA.poems || []).find(x => String(x.id) === String(id));
  if (!p) return;
  const text = `${p.title || ''}\n\n${p.content || ''}\n\n— اسماعیل ربانی`;
  navigator.clipboard.writeText(text).then(() => {
    showToast('متن شعر با موفقیت کپی شد!');
  }).catch(() => {
    showToast('امکان کپی خودکار نبود', 'error');
  });
}

function focusPost(tab, sub, domSection, id) {
  switchTab(tab);
  if (tab === 'art' && sub) switchArtSubTab(sub);
  setTimeout(() => {
    const card = document.getElementById(`post-${domSection}-${id}`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('ring-2', 'ring-emerald-500', 'ring-offset-2', 'dark:ring-offset-[#071614]');
      setTimeout(() => card.classList.remove('ring-2', 'ring-emerald-500', 'ring-offset-2', 'dark:ring-offset-[#071614]'), 3000);
    }
  }, 150);
}

function handleDeepLink() {
  if (window._deepLinkHandled) return;
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  const id = params.get('id');
  if (!type || !id) return;
  window._deepLinkHandled = true;

  // Old share links (?type=<section>&id=<id>) now land on the item's
  // canonical independent page instead of focusing a homepage card.
  const url = itemUrl(type, id);
  if (url) window.location.replace(url);
}

// Images mirrored at build time (see _data/siteData.js) so the homepage
// does not depend on Google image hosting, which is slow or unreachable on
// some networks. Only the listed Drive file ids are rewritten; new uploads
// keep their Drive URL until their id is added here and the site rebuilds.
const LOCAL_IMAGE_IDS = new Set([
  '19ClMDymTPxqgfqs6mqCyjYlEW8meqoo6',
  '1MQd18lm_-1V89Rf895wkgHPS1kakHn3o',
  '1Ul9SVWpLFZwcVycJ7SYe8BQb8zZljkb_',
  '1cLi5KV8V0HuoRJTxFCg_0MS0WvmPrnc4',
  '1pbOmHCqfF862PlUrUmCXYGzN_F8LKGY4',
  '1rtXYFMrKpsR1DLODrecaC7jfNI_q0ITX',
  '1ryG29eLD_kR0w7-WZosDw2_U8mVtGzSO',
  '1tFdOF-VGr6qW9J0nM9UhjAej7tUr5Akv',
  '1vGLzR2LOyZmNYWxcxrYbmzw5lGfpzmKH',
  '1vqth7KzxFS-DUrAPqRI9jZv14WQtKg06',
  '1xgMsyhDGs5nBDhbH5V07uQ07KBD-_J7w'
]);

function localizeImageUrls(value) {
  if (typeof value === 'string') {
    const match = value.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]+)/);
    return match && LOCAL_IMAGE_IDS.has(match[1])
      ? `assets/images/${match[1]}.webp`
      : value;
  }
  if (Array.isArray(value)) return value.map(localizeImageUrls);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = localizeImageUrls(item);
    return out;
  }
  return value;
}

// The translated book, restored from its Digikala listing after it dropped
// out of the API data. Used only while the API book list is empty; a book
// entered in the admin panel takes precedence.
const BOOK_FALLBACK = [{
  id: "book_inertial_navigation",
  title: "اصول ناوبری اینرسی، مکان‌یابی ماهواره‌ای و تلفیق آن‌ها",
  publisher: "سازمان جهاد دانشگاهی تهران",
  year: "",
  summary: "ترجمه‌ی محمدعلی امیری آتشگاه و سید اسماعیل ربانی از اثر جمعی از نویسندگان. کتاب دانشگاهی در ۲۸۲ صفحه، با جلد شومیز و قطع وزیری، به اصول ناوبری اینرسی، مکان‌یابی ماهواره‌ای و تلفیق این دو سامانه می‌پردازد. شابک: 9786001332395",
  cover_url: "https://dkstatics-public.digikala.com/digikala-products/8ee73a5396a0d2c3c700b4bc611b78654594cdeb_1732090345.jpg?x-oss-process=image/resize,m_lfit,h_800,w_800/quality,q_90",
  buy_url: "",
  status: "published",
  views: 0
}];

function pickPublicData(data) {
  const source = data && typeof data === 'object' ? data : {};
  // آیتم مخفی قالب از contacts جدا می‌شود؛ در اسنپ‌شات بیلد و کش، قالب
  // به‌صورت فیلد template می‌آید و همان حفظ می‌شود.
  const tpl = extractSiteTemplate(source.contacts);
  const theme = tpl.theme || (SITE_TEMPLATES[source.template] ? source.template : null);
  return localizeImageUrls({
    resume: Array.isArray(source.resume) ? source.resume : [],
    music: Array.isArray(source.music) ? source.music : [],
    poems: Array.isArray(source.poems) ? source.poems : [],
    notes: Array.isArray(source.notes) ? source.notes : [],
    book: Array.isArray(source.book) && source.book.length ? source.book : BOOK_FALLBACK,
    videos: Array.isArray(source.videos) ? source.videos : [],
    contacts: tpl.contacts,
    template: theme,
    comments: Array.isArray(source.comments) ? source.comments : [],
    stats: Array.isArray(source.stats) ? source.stats : [],
    profile: source.profile && typeof source.profile === 'object' && !Array.isArray(source.profile)
      ? source.profile
      : {}
  });
}

function hasPublicContent(data) {
  return !!(data && (data.resume?.length || data.music?.length || data.profile?.name));
}

function savePublicCache(data) {
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY);
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      version: PUBLIC_CACHE_VERSION,
      savedAt: Date.now(),
      data: pickPublicData(data)
    }));
  } catch (e) { /* ignore quota */ }
}

function readPublicCache() {
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY);
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    const parsed = JSON.parse(cached);
    const age = Date.now() - Number(parsed?.savedAt || 0);
    if (parsed?.version !== PUBLIC_CACHE_VERSION || age < 0 || age > PUBLIC_CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return pickPublicData(parsed.data);
  } catch (e) {
    try { localStorage.removeItem(CACHE_KEY); } catch (_) { /* ignore */ }
    return null;
  }
}

function hydrateInitialData() {
  const buildSnapshot = pickPublicData(window.__INITIAL_SITE_DATA__);
  const initial = hasPublicContent(buildSnapshot) ? buildSnapshot : readPublicCache();

  if (hasPublicContent(initial)) {
    SITE_DATA = { ...SITE_DATA, ...initial };
    applyGlobalSiteTemplate(initial.template);
    renderAll();
    handleDeepLink();
    const lb = document.getElementById('loadingBar');
    if (lb) lb.classList.add('hidden');
  }
}

function updateViewsDisplay(count) {
  const txt = toFaNum(count);
  const vSide = document.getElementById('viewsCountSide');
  const vFoot = document.getElementById('viewsCount');
  if (vFoot) vFoot.textContent = txt;
  if (vSide) vSide.textContent = txt;
}

async function loadSiteData() {
  try {
    let json;
    if (isAdmin()) {
      json = await adminPost({ action: 'admin_get_data' });
      if (json && json.unauthorized) {
        const res = await fetchWithTimeout(API_URL, {}, 10000);
        json = await res.json();
      }
    } else {
      const res = await fetchWithTimeout(API_URL, {}, 10000);
      json = await res.json();
    }

    if (json && json.ok && json.data) {
      if (isAdmin()) {
        // داده‌ی مدیر خام می‌آید: آیتم مخفی قالب را جدا کن، شناسه‌اش را
        // برای ویرایش بعدی نگه دار و از فهرست تماس‌ها (و مدیریت) حذفش کن.
        const tpl = extractSiteTemplate(json.data.contacts);
        SITE_TEMPLATE_ITEM_ID = tpl.hidden.length ? tpl.hidden[0].id : null;
        SITE_TEMPLATE_EXTRA_IDS = tpl.hidden.slice(1).map(x => x.id).filter(Boolean);
        json.data.contacts = tpl.contacts;
        json.data.template = tpl.theme;
        SITE_DATA = json.data;
        applyGlobalSiteTemplate(tpl.theme);
      } else {
        const picked = pickPublicData(json.data);
        SITE_DATA = { ...SITE_DATA, ...picked };
        applyGlobalSiteTemplate(picked.template);
        savePublicCache(json.data);
      }
      renderAll();
      handleDeepLink();
      if (!window._viewCounted) {
        window._viewCounted = true;
        apiPost({ action: 'increment_stat', key: 'site_views' }).then(res => {
          if (res && res.ok && res.count !== undefined) {
            updateViewsDisplay(res.count);
            const statRow = (SITE_DATA.stats || []).find(s => s.key === 'site_views');
            if (statRow) statRow.count = res.count;
          }
        }).catch(() => {});
      }
    }
  } catch (e) {
    console.error(e);
  } finally {
    const lb = document.getElementById('loadingBar');
    if (lb) lb.classList.add('hidden');
  }
}

function renderAll() {
  updateLockIcon();
  renderProfile();
  renderHome();
  renderResume();
  renderArtFiltered();
  renderNotes();
  renderBook();
  renderContacts();
  renderAdminMessages();
  const dashTab = document.getElementById('tab-dashboard');
  if (isAdmin() && dashTab && dashTab.classList.contains('active')) {
    renderDashboard();
  }
  const views = (SITE_DATA.stats || []).find(s => s.key === 'site_views');
  if (views) updateViewsDisplay(Number(views.count || 0));
}

// ================= قفسه‌ی موسیقی صفحه اصلی =================
let SHELF_ACTIVE_ID = null;

function shelfCaptionHtml(track, idx, total) {
  const tid = escapeHtml(track.id);
  const desc = String(track.description || '').replace(/\r?\n/g, ' • ').trim();
  const plays = Number(track.plays) || 0;
  return `
    <div class="shelf-caption-in flex flex-wrap items-center gap-x-4 gap-y-3">
      <div class="min-w-0 flex-1 basis-56">
        <h3 class="font-extrabold text-lg md:text-xl text-[#0D2B27] dark:text-white truncate">
          <a href="${itemUrl('music', track.id)}" class="hover:underline">${escapeHtml(track.title)}</a>
        </h3>
        ${desc ? `<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-300 line-clamp-2 mt-1 leading-6">${escapeHtml(desc)}</p>` : ''}
        <p class="shelf-index text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1.5">${toFaNum(idx + 1)} از ${toFaNum(total)}${plays ? ` • ${toFaNum(plays)} پخش` : ''}</p>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" onclick="stepShelfTrack(-1)" class="w-11 h-11 rounded-full border border-[#DCE7E2] dark:border-emerald-900 text-slate-600 dark:text-emerald-200 hover:border-[#c9a227] hover:text-[#0D2B27] dark:hover:text-white flex items-center justify-center transition" aria-label="قطعه قبلی">
          <svg width="16" height="16" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
        ${getTrackSrc(track) ? `
          ${musicDownloadBtnHtml(track, true)}
          <button type="button" onclick="toggleTrackPlay('${tid}')" data-card-play="${tid}" class="w-12 h-12 rounded-full bg-[#0D2B27] hover:bg-[#16443d] dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-[#071917] flex items-center justify-center shrink-0 shadow-md transition hover:scale-105" aria-label="پخش یا توقف ${escapeHtml(track.title)}">
            ${icon('play', 'w-5 h-5')}
          </button>
        ` : ''}
        <button type="button" onclick="stepShelfTrack(1)" class="w-11 h-11 rounded-full border border-[#DCE7E2] dark:border-emerald-900 text-slate-600 dark:text-emerald-200 hover:border-[#c9a227] hover:text-[#0D2B27] dark:hover:text-white flex items-center justify-center transition" aria-label="قطعه بعدی">
          <svg width="16" height="16" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
        </button>
        <a href="${itemUrl('music', track.id)}" class="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap">صفحه‌ی اثر ←</a>
      </div>
    </div>
  `;
}

function shelfItems() {
  return (SITE_DATA.music || []).filter(x => !isArchived(x));
}

function selectShelfTrack(id, focusItem = false) {
  const items = shelfItems();
  const idx = items.findIndex(x => String(x.id) === String(id));
  if (idx < 0) return;
  SHELF_ACTIVE_ID = items[idx].id;
  document.querySelectorAll('[data-shelf-item]').forEach(btn => {
    const active = btn.dataset.shelfItem === String(id);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (active) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      btn.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
      if (focusItem) btn.focus({ preventScroll: true });
    }
  });
  const caption = document.getElementById('shelfCaption');
  if (caption) caption.innerHTML = shelfCaptionHtml(items[idx], idx, items.length);
  syncAudioUI();
}

function stepShelfTrack(dir) {
  const items = shelfItems();
  if (!items.length) return;
  const cur = Math.max(0, items.findIndex(x => String(x.id) === String(SHELF_ACTIVE_ID)));
  const next = (cur + dir + items.length) % items.length;
  selectShelfTrack(items[next].id);
}

function shelfKeyNav(event) {
  // چیدمان راست‌به‌چپ است: کلید چپ یعنی قطعه بعدی روی قفسه
  if (event.key === 'ArrowLeft') { event.preventDefault(); stepShelfTrack(1); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); stepShelfTrack(-1); }
}

function musicShelfBlock(musicItems) {
  const active = musicItems.find(x => String(x.id) === String(SHELF_ACTIVE_ID)) || musicItems[0];
  SHELF_ACTIVE_ID = active.id;
  const activeIdx = musicItems.indexOf(active);
  const itemsHtml = musicItems.map(track => {
    const cover = safeUrl(track.cover_url);
    const isActive = String(track.id) === String(active.id);
    return `
      <button type="button" data-shelf-item="${escapeHtml(track.id)}" onclick="selectShelfTrack('${escapeHtml(track.id)}')"
        class="shelf-item${isActive ? ' is-active' : ''}" aria-pressed="${isActive ? 'true' : 'false'}"
        aria-label="انتخاب قطعه ${escapeHtml(track.title)}">
        ${cover
          ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy">`
          : `<span class="absolute inset-0 flex items-center justify-center text-emerald-200/80">${icon('music', 'w-7 h-7')}</span>`}
        <span class="shelf-spine-title" aria-hidden="true">${escapeHtml(track.title)}</span>
        <span class="shelf-playing-dot" aria-hidden="true"></span>
      </button>
    `;
  }).join('');
  return `
    <div class="lg:col-span-12 bento-card music-shelf bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[26px] px-5 pt-5 pb-5 md:px-7 shadow-soft">
      <div class="flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">${icon('music', 'w-4 h-4')}<span>قفسه‌ی موسیقی</span></span>
        <button onclick="switchTab('art'); switchArtSubTab('music')" class="text-xs font-bold text-slate-500 hover:text-[#0D2B27] dark:text-emerald-200/70 dark:hover:text-emerald-300">همه آثار ←</button>
      </div>
      <div class="shelf-stage no-scrollbar" role="group" aria-label="قطعات موسیقی روی قفسه" onkeydown="shelfKeyNav(event)">
        ${itemsHtml}
      </div>
      <div class="shelf-board" aria-hidden="true"></div>
      <div class="shelf-caption-mask mt-4" aria-live="polite">
        <div id="shelfCaption">${shelfCaptionHtml(active, activeIdx, musicItems.length)}</div>
      </div>
    </div>
  `;
}

function renderHome() {
  const quickEl = document.getElementById('homeQuickStats');
  const showcaseEl = document.getElementById('homeShowcase');
  if (!quickEl || !showcaseEl) return;

  const resumeItems = (SITE_DATA.resume || []).filter(x => !isArchived(x));
  const musicItems = (SITE_DATA.music || []).filter(x => !isArchived(x));
  const poemItems = (SITE_DATA.poems || []).filter(x => !isArchived(x));
  const videoItems = (SITE_DATA.videos || []).filter(x => !isArchived(x));
  const noteItems = (SITE_DATA.notes || []).filter(x => !isArchived(x));
  const bookItems = (SITE_DATA.book || []).filter(x => !isArchived(x));

  const quickCards = [
    { icon: 'briefcase', title: 'سوابق و تحصیلات', val: resumeItems.length, unit: 'عنوان', action: "switchTab('resume')" },
    { icon: 'music', title: 'قطعات موسیقی', val: musicItems.length, unit: 'اثر', action: "switchTab('art'); switchArtSubTab('music')" },
    { icon: 'feather', title: 'اشعار و ویدیوها', val: poemItems.length + videoItems.length, unit: 'اثر', action: "switchTab('art'); switchArtSubTab('poems')" },
    { icon: 'fileText', title: 'یادداشت و کتاب', val: noteItems.length + bookItems.length, unit: 'مورد', action: noteItems.length ? "switchTab('notes')" : "switchTab('book')" }
  ];

  quickEl.innerHTML = quickCards.map(c => `
    <button onclick="${c.action}" class="bento-card text-right bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 hover:border-emerald-500 rounded-[22px] p-4 shadow-soft flex items-center justify-between gap-3 transition group">
      <div>
        <div class="text-xs text-slate-500 dark:text-emerald-200/70 font-medium">${c.title}</div>
        <div class="text-xl font-extrabold text-[#0D2B27] dark:text-white mt-1"><span class="stat-ticker" data-count="${c.val}">${toFaNum(c.val)}</span> <span class="text-xs font-bold text-emerald-700 dark:text-emerald-400">${c.unit}</span></div>
      </div>
      <span class="w-10 h-10 rounded-2xl bg-[#F2F6F4] dark:bg-emerald-950 text-[#0D2B27] dark:text-emerald-300 group-hover:bg-emerald-400 group-hover:text-[#071917] flex items-center justify-center shrink-0 transition">${icon(c.icon, 'w-5 h-5')}</span>
    </button>
  `).join('');

  const topNote = noteItems[0];
  const topRole = resumeItems[0];
  const topBook = bookItems[0];
  const topPoem = poemItems[0];

  const blocks = [];

  if (musicItems.length) {
    blocks.push(musicShelfBlock(musicItems));
  }
  if (topNote) {
    blocks.push(`
      <div class="lg:col-span-6 bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[26px] p-5 shadow-soft flex flex-col justify-between gap-3">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">${icon('fileText', 'w-4 h-4')}<span>تازه‌ترین یادداشت</span></span>
          <button onclick="switchTab('notes')" class="text-xs font-bold text-slate-500 hover:text-[#0D2B27] dark:text-emerald-200/70 dark:hover:text-emerald-300">همه یادداشت‌ها ←</button>
        </div>
        <div>
          <h3 class="font-extrabold text-base text-[#0D2B27] dark:text-white mb-1.5"><a href="${itemUrl('notes', topNote.id)}" class="hover:underline">${escapeHtml(topNote.title)}</a></h3>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-7">${escapeHtml(topNote.summary || topNote.content)}</p>
        </div>
        <div class="flex items-center justify-between pt-1">
          <span class="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">${escapeHtml(topNote.tag || 'یادداشت')}</span>
          <a href="${itemUrl('notes', topNote.id)}" class="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline">مطالعه کامل ←</a>
        </div>
      </div>
    `);
  }

  if (topRole) {
    blocks.push(`
      <div class="lg:col-span-6 bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[26px] p-5 shadow-soft flex flex-col justify-between gap-3">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">${icon('briefcase', 'w-4 h-4')}<span>جایگاه فعلی</span></span>
          <button onclick="switchTab('resume')" class="text-xs font-bold text-slate-500 hover:text-[#0D2B27] dark:text-emerald-200/70 dark:hover:text-emerald-300">رزومه کامل ←</button>
        </div>
        <div>
          <h3 class="font-extrabold text-base text-[#0D2B27] dark:text-white">${escapeHtml(topRole.role)}</h3>
          <div class="flex flex-wrap items-center gap-2 mt-1">
            <span class="text-xs font-medium text-slate-600 dark:text-emerald-100/80">${escapeHtml(topRole.organization)}</span>
            ${topRole.period ? `<span class="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F2F6F4] dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">${escapeHtml(toFaDigits(topRole.period))}</span>` : ''}
          </div>
          ${topRole.description ? `<p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-6 mt-2.5">${escapeHtml(toFaDigits(topRole.description)).replace(/^\*\s?/gm, '• ')}</p>` : ''}
        </div>
      </div>
    `);
  }

  if (topBook || topPoem) {
    if (topBook) {
      blocks.push(`
        <div class="${topPoem ? 'lg:col-span-5' : 'lg:col-span-12'} bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[26px] p-5 shadow-soft flex flex-col justify-between gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">${icon('book', 'w-4 h-4')}<span>کتاب و ترجمه</span></span>
            <button onclick="switchTab('book')" class="text-xs font-bold text-slate-500 hover:text-[#0D2B27] dark:text-emerald-200/70 dark:hover:text-emerald-300">مشاهده ←</button>
          </div>
          <div class="flex items-center gap-4">
            ${bookCover3dHtml(topBook, 'sm')}
            <div class="min-w-0">
              <h3 class="font-extrabold text-sm text-[#0D2B27] dark:text-white leading-6 line-clamp-2"><a href="${itemUrl('book', topBook.id)}" class="hover:underline">${escapeHtml(topBook.title)}</a></h3>
              <p class="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mt-1">${escapeHtml(topBook.publisher || '')} ${topBook.year ? `• ${escapeHtml(toFaDigits(topBook.year))}` : ''}</p>
            </div>
          </div>
        </div>
      `);
    } else if (topPoem) {
      blocks.push(`
        <div class="lg:col-span-7 bento-card poem-paper bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[26px] p-6 md:p-8 shadow-soft flex flex-col justify-between gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">${icon('feather', 'w-4 h-4')}<span>برگزیده شعر</span></span>
            <button onclick="switchTab('art'); switchArtSubTab('poems')" class="text-xs font-bold text-slate-500 hover:text-[#0D2B27] dark:text-emerald-200/70 dark:hover:text-emerald-300">همه اشعار ←</button>
          </div>
          <div>
            <h3 class="font-extrabold text-lg text-[#0D2B27] dark:text-white text-center mb-2"><a href="${itemUrl('poems', topPoem.id)}" class="hover:underline">${escapeHtml(topPoem.title)}</a></h3>
            <p class="poem-text text-sm md:text-[15px] text-slate-700 dark:text-slate-200 text-center line-clamp-4 max-w-2xl mx-auto">${escapeHtml(topPoem.content)}</p>
          </div>
        </div>
      `);
    }
  }

  if (topBook && topPoem) {
    blocks.push(`
      <div class="lg:col-span-12 bento-card poem-paper bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[26px] p-6 md:p-8 shadow-soft">
        <div class="flex items-center justify-between gap-2 mb-3">
          <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">${icon('feather', 'w-4 h-4')}<span>برگزیده شعر</span></span>
          <button onclick="switchTab('art'); switchArtSubTab('poems')" class="text-xs font-bold text-slate-500 hover:text-[#0D2B27] dark:text-emerald-200/70 dark:hover:text-emerald-300">همه اشعار ←</button>
        </div>
        <h3 class="font-extrabold text-lg text-[#0D2B27] dark:text-white text-center mb-2"><a href="${itemUrl('poems', topPoem.id)}" class="hover:underline">${escapeHtml(topPoem.title)}</a></h3>
        <p class="poem-text text-sm md:text-[15px] text-slate-700 dark:text-slate-200 text-center line-clamp-4 max-w-2xl mx-auto">${escapeHtml(topPoem.content)}</p>
      </div>
    `);
  }

  showcaseEl.innerHTML = blocks.join('');
  syncAudioUI();
}

function renderArtFiltered() {
  renderMusic();
  renderPoems();
  renderVideos();
}

// ================= پخش‌کننده صوتی اختصاصی و مینی‌پلیر =================
function getTrackSrc(m) {
  const url = safeUrl(m.audio_url);
  if (!url) return '';
  return url.startsWith('uploads/') ? '/' + url : url;
}

function getTrackDownloadUrl(m) {
  const src = getTrackSrc(m);
  if (!src) return '';
  const driveMatch = src.match(/(?:id=|\/d\/)([a-zA-Z0-9_-]{20,})/);
  if (src.includes('drive.google.com') && driveMatch) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  return src;
}

function musicDownloadBtnHtml(m, compact = false) {
  const dlUrl = getTrackDownloadUrl(m);
  if (!dlUrl) return '';
  const fileName = `${String(m.title || 'music').trim().replace(/[\\/:*?"<>|]+/g, '-')}.mp3`;
  const isLocal = dlUrl.startsWith('/');
  const attrs = isLocal
    ? `download="${escapeHtml(fileName)}"`
    : 'target="_blank" rel="noopener noreferrer"';
  if (compact) {
    return `<a href="${escapeHtml(dlUrl)}" ${attrs} title="دانلود ${escapeHtml(m.title || 'موزیک')}" class="w-11 h-11 rounded-full bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-slate-700 dark:text-emerald-200 flex items-center justify-center shrink-0 transition" aria-label="دانلود">${icon('download', 'w-4 h-4')}</a>`;
  }
  return `<a href="${escapeHtml(dlUrl)}" ${attrs} title="دانلود فایل MP3" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-slate-700 dark:text-emerald-200 text-xs font-bold transition">${icon('download', 'w-3.5 h-3.5')}<span>دانلود</span></a>`;
}

function startTrackPlayback(track, src) {
  AUDIO_ENGINE.pause();
  ACTIVE_TRACK = track;
  AUDIO_STATUS = 'loading';
  AUDIO_ENGINE.src = src;
  AUDIO_ENGINE.load();
  updateMiniPlayerMeta();
  syncAudioUI();

  const playPromise = AUDIO_ENGINE.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(err => {
      if (err && err.name === 'AbortError') return;
      AUDIO_STATUS = 'error';
      syncAudioUI();
      showToast('امکان پخش آنلاین این قطعه در این لحظه نبود؛ می‌توانید از دکمه دانلود استفاده کنید.', 'error');
    });
  }
}

function toggleTrackPlay(id) {
  const track = (SITE_DATA.music || []).find(x => String(x.id) === String(id));
  if (!track) return;
  const src = getTrackSrc(track);
  if (!src) return;

  if (ACTIVE_TRACK && String(ACTIVE_TRACK.id) === String(id)) {
    if (AUDIO_STATUS === 'error') {
      startTrackPlayback(track, src);
      return;
    }
    if (AUDIO_ENGINE.paused) {
      AUDIO_STATUS = 'loading';
      syncAudioUI();
      const p = AUDIO_ENGINE.play();
      if (p && typeof p.catch === 'function') {
        p.catch(err => {
          if (err && err.name === 'AbortError') return;
          AUDIO_STATUS = 'error';
          syncAudioUI();
          showToast('خطا در ادامه پخش صوتی', 'error');
        });
      }
    } else {
      AUDIO_ENGINE.pause();
    }
    return;
  }

  startTrackPlayback(track, src);
}

function toggleMiniPlay() {
  if (!ACTIVE_TRACK) return;
  toggleTrackPlay(ACTIVE_TRACK.id);
}

function seekTrackAudio(id, pct) {
  if (!ACTIVE_TRACK || String(ACTIVE_TRACK.id) !== String(id)) return;
  seekActiveAudio(pct);
}

function seekActiveAudio(pct) {
  if (!AUDIO_ENGINE.duration || !Number.isFinite(AUDIO_ENGINE.duration)) return;
  AUDIO_ENGINE.currentTime = (Number(pct) / 100) * AUDIO_ENGINE.duration;
  syncAudioUI();
}

function jumpToActiveTrack() {
  if (!ACTIVE_TRACK) return;
  focusPost('art', 'music', 'music', ACTIVE_TRACK.id);
}

function closeMiniPlayer() {
  AUDIO_ENGINE.pause();
  AUDIO_ENGINE.removeAttribute('src');
  AUDIO_ENGINE.load();
  ACTIVE_TRACK = null;
  AUDIO_STATUS = 'idle';
  const mini = document.getElementById('miniPlayer');
  if (mini) mini.classList.add('hidden');
  syncAudioUI();
}

function updateMiniPlayerMeta() {
  const mini = document.getElementById('miniPlayer');
  const titleEl = document.getElementById('miniTitle');
  const coverEl = document.getElementById('miniCover');
  if (!mini || !ACTIVE_TRACK) return;
  mini.classList.remove('hidden');
  if (titleEl) titleEl.textContent = ACTIVE_TRACK.title || 'قطعه موسیقی';
  const coverUrl = safeUrl(ACTIVE_TRACK.cover_url);
  if (coverEl) {
    if (coverUrl) {
      coverEl.src = coverUrl;
      coverEl.classList.remove('hidden');
    } else {
      coverEl.classList.add('hidden');
    }
  }
}

function syncAudioUI() {
  const activeId = ACTIVE_TRACK ? String(ACTIVE_TRACK.id) : null;
  const isLoading = activeId && AUDIO_STATUS === 'loading';
  const isPlaying = activeId && AUDIO_STATUS === 'playing' && !AUDIO_ENGINE.paused;
  const isError = activeId && AUDIO_STATUS === 'error';
  const dur = AUDIO_ENGINE.duration || 0;
  const cur = AUDIO_ENGINE.currentTime || 0;
  const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
  const timeStr = isLoading
    ? 'در حال بارگذاری...'
    : (isError ? 'خطا در اتصال' : `${formatAudioTime(cur)} / ${dur > 0 ? formatAudioTime(dur) : '00:00'}`);

  const activeBtnIcon = isLoading
    ? icon('spinner', 'w-4 h-4 animate-spin')
    : icon(isPlaying ? 'pause' : 'play', 'w-4 h-4');

  document.querySelectorAll('[data-card-play]').forEach(btn => {
    const tid = btn.dataset.cardPlay;
    const active = tid === activeId;
    btn.innerHTML = active ? activeBtnIcon : icon('play', 'w-4 h-4');
    const seek = document.getElementById(`card-seek-${tid}`);
    const tEl = document.getElementById(`card-time-${tid}`);
    if (seek) {
      const val = active ? pct : 0;
      seek.value = val;
      seek.style.background = `linear-gradient(to right, #c9a227 ${val}%, rgba(201,162,39,0.22) ${val}%)`;
    }
    if (tEl) {
      tEl.textContent = active ? timeStr : '00:00';
    }
  });

  const miniBtn = document.getElementById('miniPlayBtn');
  const miniSeek = document.getElementById('miniSeek');
  const miniTime = document.getElementById('miniTime');
  if (miniBtn) miniBtn.innerHTML = activeId ? activeBtnIcon : icon('play', 'w-4 h-4');
  if (miniSeek) {
    miniSeek.value = pct;
    miniSeek.style.background = `linear-gradient(to right, #d8b75a ${pct}%, rgba(255,255,255,0.18) ${pct}%)`;
  }
  if (miniTime) miniTime.textContent = timeStr;

  document.querySelectorAll('[data-shelf-item]').forEach(btn => {
    btn.classList.toggle('is-playing', !!isPlaying && btn.dataset.shelfItem === activeId);
  });
  document.querySelectorAll('[data-cover-for]').forEach(img => {
    img.classList.toggle('is-playing-cover', !!isPlaying && img.dataset.coverFor === activeId);
  });
  const miniCover = document.getElementById('miniCover');
  if (miniCover) miniCover.classList.toggle('is-playing-cover', !!isPlaying);
}

AUDIO_ENGINE.addEventListener('loadstart', () => {
  if (ACTIVE_TRACK && AUDIO_STATUS !== 'error') {
    AUDIO_STATUS = 'loading';
    syncAudioUI();
  }
});
AUDIO_ENGINE.addEventListener('waiting', () => {
  if (ACTIVE_TRACK && !AUDIO_ENGINE.paused) {
    AUDIO_STATUS = 'loading';
    syncAudioUI();
  }
});
AUDIO_ENGINE.addEventListener('playing', () => {
  AUDIO_STATUS = 'playing';
  if (ACTIVE_TRACK) {
    const tid = String(ACTIVE_TRACK.id);
    if (!PLAY_COUNTED_TRACKS.has(tid)) {
      PLAY_COUNTED_TRACKS.add(tid);
      apiPost({ action: 'increment_music', id: ACTIVE_TRACK.id, field: 'plays' }).then(res => {
        if (res.ok) {
          ACTIVE_TRACK.plays = res.count;
          const el = document.getElementById('plays-' + tid);
          if (el) el.textContent = toFaNum(res.count);
        }
      }).catch(() => {});
    }
  }
  syncAudioUI();
});
AUDIO_ENGINE.addEventListener('canplay', () => {
  if (ACTIVE_TRACK && !AUDIO_ENGINE.paused) {
    AUDIO_STATUS = 'playing';
    syncAudioUI();
  }
});
AUDIO_ENGINE.addEventListener('pause', () => {
  if (ACTIVE_TRACK && !AUDIO_ENGINE.ended && AUDIO_STATUS !== 'error') {
    AUDIO_STATUS = 'paused';
    syncAudioUI();
  }
});
AUDIO_ENGINE.addEventListener('timeupdate', syncAudioUI);
AUDIO_ENGINE.addEventListener('loadedmetadata', syncAudioUI);
AUDIO_ENGINE.addEventListener('error', () => {
  if (!ACTIVE_TRACK) return;
  AUDIO_STATUS = 'error';
  syncAudioUI();
  showToast('فایل صوتی بارگذاری نشد؛ اتصال اینترنت را بررسی یا فایل را دانلود کنید.', 'error');
});
AUDIO_ENGINE.addEventListener('ended', () => {
  AUDIO_STATUS = 'paused';
  syncAudioUI();
});

// ================= داشبورد مدیریت =================
function getCommentTargetInfo(c) {
  const map = {
    music: { list: SITE_DATA.music || [], label: 'موزیک', tab: 'art', sub: 'music', domSection: 'music' },
    poem: { list: SITE_DATA.poems || [], label: 'شعر', tab: 'art', sub: 'poems', domSection: 'poems' },
    video: { list: SITE_DATA.videos || [], label: 'ویدیو', tab: 'art', sub: 'videos', domSection: 'videos' },
    note: { list: SITE_DATA.notes || [], label: 'یادداشت', tab: 'notes', sub: null, domSection: 'notes' }
  };
  const cfg = map[c.target_type];
  if (!cfg) return { label: c.target_type || 'نامشخص', title: 'پست نامشخص', tab: 'resume', sub: null, domSection: 'resume' };
  const found = cfg.list.find(x => String(x.id) === String(c.target_id));
  return {
    label: cfg.label,
    title: found ? (found.title || 'بدون عنوان') : `پست حذف‌شده (${c.target_id})`,
    tab: cfg.tab,
    sub: cfg.sub,
    domSection: cfg.domSection
  };
}

function renderDashboard() {
  if (!isAdmin()) return;

  const stats = SITE_DATA.stats || [];
  const totalViews = Number((stats.find(s => s.key === 'site_views') || {}).count || 0);
  const pdfDownloads = Number((stats.find(s => s.key === 'resume_pdf_downloads') || {}).count || 0);
  const totalPlays = (SITE_DATA.music || []).reduce((acc, x) => acc + (Number(x.plays) || 0), 0);
  const musicLikes = (SITE_DATA.music || []).reduce((acc, x) => acc + (Number(x.likes) || 0), 0);
  const poemLikes = (SITE_DATA.poems || []).reduce((acc, x) => acc + (Number(x.likes) || 0), 0);
  const videoLikes = (SITE_DATA.videos || []).reduce((acc, x) => acc + (Number(x.likes) || 0), 0);
  const noteLikes = (SITE_DATA.notes || []).reduce((acc, x) => acc + (Number(x.likes) || 0), 0);
  const totalLikes = musicLikes + poemLikes + videoLikes + noteLikes;
  const allComments = SITE_DATA.all_comments || [];
  const pendingCnt = (SITE_DATA.pending_comments || []).length;
  const msgCnt = (SITE_DATA.messages || []).length;

  const kpis = [
    { icon: 'eye', title: 'بازدید کل', val: totalViews, sub: 'مجموع بازدید سایت', dark: true },
    { icon: 'headphones', title: 'پخش موزیک', val: totalPlays, sub: `${toFaNum((SITE_DATA.music || []).length)} قطعه`, dark: false },
    { icon: 'heart', title: 'مجموع لایک‌ها', val: totalLikes, sub: 'موزیک، شعر، ویدیو و یادداشت', dark: false },
    { icon: 'message', title: 'کل نظرات', val: allComments.length, sub: pendingCnt ? `${toFaNum(pendingCnt)} در انتظار تایید` : 'همه بررسی شده', dark: false },
    { icon: 'mail', title: 'پیام‌های تماس', val: msgCnt, sub: 'در تب ارتباط با من', dark: false, onclick: "switchTab('contact')" },
    { icon: 'fileText', title: 'دانلود رزومه', val: pdfDownloads, sub: 'کلیک روی PDF رزومه', dark: false }
  ];

  document.getElementById('dashKpiGrid').innerHTML = kpis.map(k => `
    <div ${k.onclick ? `onclick="${k.onclick}"` : ''} class="bento-card ${k.onclick ? 'cursor-pointer' : ''} rounded-[24px] p-5 shadow-soft border ${k.dark
      ? 'bg-[#0D2B27] text-white border-emerald-800/60'
      : 'bg-white dark:bg-[#0E2421] text-slate-800 dark:text-white border-[#DCE7E2] dark:border-emerald-900/60'}">
      <div class="flex items-center justify-between text-xs ${k.dark ? 'text-emerald-200/80' : 'text-slate-500 dark:text-emerald-200/60'} mb-2">
        <span>${k.title}</span>
        <span class="w-8 h-8 rounded-xl ${k.dark ? 'bg-white/10 text-emerald-300' : 'bg-[#F2F6F4] dark:bg-emerald-950 text-[#0D2B27] dark:text-emerald-300'} flex items-center justify-center">${icon(k.icon, 'w-4 h-4')}</span>
      </div>
      <div class="text-2xl font-extrabold ${k.dark ? 'text-emerald-300' : 'text-[#0D2B27] dark:text-white'}">${toFaNum(k.val)}</div>
      <div class="text-[11px] ${k.dark ? 'text-emerald-100/70' : 'text-slate-400'} mt-1">${k.sub}</div>
    </div>
  `).join('');

  const combined = [
    ...(SITE_DATA.music || []).map(x => ({ id: x.id, domSection: 'music', type: 'موزیک', title: x.title, score: (Number(x.views)||0) + (Number(x.plays)||0)*2 + (Number(x.likes)||0)*3, meta: `${toFaNum(x.views||0)} بازدید • ${toFaNum(x.plays||0)} پخش • ${toFaNum(x.likes||0)} لایک`, tab: 'art', sub: 'music' })),
    ...(SITE_DATA.poems || []).map(x => ({ id: x.id, domSection: 'poems', type: 'شعر', title: x.title, score: (Number(x.views)||0) + (Number(x.likes)||0)*3, meta: `${toFaNum(x.views||0)} بازدید • ${toFaNum(x.likes||0)} لایک`, tab: 'art', sub: 'poems' })),
    ...(SITE_DATA.videos || []).map(x => ({ id: x.id, domSection: 'videos', type: 'ویدیو', title: x.title, score: (Number(x.views)||0) + (Number(x.likes)||0)*3, meta: `${toFaNum(x.views||0)} بازدید • ${toFaNum(x.likes||0)} لایک`, tab: 'art', sub: 'videos' })),
    ...(SITE_DATA.notes || []).map(x => ({ id: x.id, domSection: 'notes', type: 'یادداشت', title: x.title, score: (Number(x.views)||0) + (Number(x.likes)||0)*3, meta: `${toFaNum(x.views||0)} بازدید • ${toFaNum(x.likes||0)} لایک`, tab: 'notes', sub: null })),
    ...(SITE_DATA.book || []).map(x => ({ id: x.id, domSection: 'book', type: 'کتاب', title: x.title, score: (Number(x.views)||0), meta: `${toFaNum(x.views||0)} بازدید`, tab: 'book', sub: null }))
  ].sort((a, b) => b.score - a.score).slice(0, 6);

  document.getElementById('dashTopContent').innerHTML = combined.length
    ? combined.map((item, i) => `
      <div onclick="focusPost('${item.tab}', ${item.sub ? `'${item.sub}'` : 'null'}, '${item.domSection}', '${escapeHtml(item.id)}')" class="cursor-pointer flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border border-[#DCE7E2] dark:border-emerald-900/60 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-7 h-7 rounded-xl bg-[#0D2B27] dark:bg-emerald-400 text-white dark:text-[#071917] font-extrabold text-xs flex items-center justify-center shrink-0">${toFaNum(i + 1)}</span>
          <div class="truncate">
            <div class="font-bold truncate">${escapeHtml(item.title)}</div>
            <div class="text-[11px] text-slate-500">${item.type}</div>
          </div>
        </div>
        <span class="text-[11px] font-bold text-slate-600 dark:text-emerald-200 shrink-0">${item.meta}</span>
      </div>
    `).join('')
    : '<p class="text-slate-400 text-xs">هنوز داده‌ای برای رتبه‌بندی وجود ندارد.</p>';

  renderDashboardCharts();
  renderDashboardComments();
}

function loadChartJs() {
  if (typeof Chart !== 'undefined') return Promise.resolve(true);
  if (!chartJsPromise) {
    chartJsPromise = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = CHART_JS_URL;
      script.async = true;
      script.onload = () => resolve(typeof Chart !== 'undefined');
      script.onerror = () => { chartJsPromise = null; resolve(false); };
      document.head.appendChild(script);
    });
  }
  return chartJsPromise;
}

async function renderDashboardCharts() {
  if (!(await loadChartJs())) return;
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#a7f3d0' : '#475569';
  const gridColor = isDark ? 'rgba(52,211,153,0.1)' : 'rgba(13,43,39,0.08)';

  const daily = SITE_DATA.daily_stats || [];
  const labels = daily.length ? daily.map(d => toFaDigits(String(d.date || '').split('T')[0].slice(5))) : ['امروز'];
  const vals = daily.length ? daily.map(d => Number(d.views) || 0) : [0];

  const ctx1 = document.getElementById('dailyViewsChart');
  if (ctx1) {
    if (CHART_DAILY) CHART_DAILY.destroy();
    CHART_DAILY = new Chart(ctx1, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'بازدید روزانه',
          data: vals,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.16)',
          fill: true,
          tension: 0.38,
          pointRadius: 4,
          pointBackgroundColor: '#0d2b27'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { family: 'Vazirmatn' } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, color: textColor, font: { family: 'Vazirmatn' } }, grid: { color: gridColor } }
        }
      }
    });
  }

  const musicScore = (SITE_DATA.music || []).reduce((a, x) => a + (Number(x.likes)||0) + (Number(x.plays)||0) + (Number(x.views)||0), 0);
  const poemScore = (SITE_DATA.poems || []).reduce((a, x) => a + (Number(x.likes)||0) + (Number(x.views)||0), 0);
  const videoScore = (SITE_DATA.videos || []).reduce((a, x) => a + (Number(x.likes)||0) + (Number(x.views)||0), 0);
  const noteScore = (SITE_DATA.notes || []).reduce((a, x) => a + (Number(x.likes)||0) + (Number(x.views)||0), 0);

  const ctx2 = document.getElementById('engagementChart');
  if (ctx2) {
    if (CHART_ENGAGE) CHART_ENGAGE.destroy();
    CHART_ENGAGE = new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: ['موزیک', 'شعر', 'ویدیو', 'یادداشت'],
        datasets: [{
          data: [musicScore, poemScore, videoScore, noteScore],
          backgroundColor: ['#0d2b27', '#10b981', '#34d399', '#6ee7b7'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: { position: 'bottom', labels: { color: textColor, font: { family: 'Vazirmatn', size: 12 } } }
        }
      }
    });
  }
}

function setDashCommentFilter(filter) {
  CURRENT_DASH_COMMENT_FILTER = filter;
  document.querySelectorAll('.cfilter-btn').forEach(btn => {
    const active = btn.dataset.cfilter === filter;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.className = active
      ? 'cfilter-btn is-active px-3.5 py-1.5 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917]'
      : 'cfilter-btn px-3.5 py-1.5 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70';
  });
  requestAnimationFrame(updateSegmentedIndicators);
  renderDashboardComments();
}

function renderDashboardComments() {
  const el = document.getElementById('dashCommentsList');
  if (!el) return;
  let list = SITE_DATA.all_comments || [];
  if (CURRENT_DASH_COMMENT_FILTER === 'pending') list = list.filter(c => c.status !== 'approved');
  if (CURRENT_DASH_COMMENT_FILTER === 'approved') list = list.filter(c => c.status === 'approved');

  if (!list.length) {
    el.innerHTML = '<p class="text-slate-400 text-center py-6 text-xs">نظری در این دسته‌بندی وجود ندارد.</p>';
    return;
  }

  el.innerHTML = list.map(c => {
    const target = getCommentTargetInfo(c);
    const approved = c.status === 'approved';
    const escId = escapeHtml(c.id);
    const cDate = formatDate(c.date || c.timestamp);
    const hasReply = !!(c.reply && String(c.reply).trim());
    return `
      <div class="p-4 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border ${approved ? 'border-[#DCE7E2] dark:border-emerald-900/60' : 'border-amber-300 dark:border-amber-700'} space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-extrabold text-slate-800 dark:text-slate-100">${escapeHtml(c.name)}</span>
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold ${approved ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'}">
              ${icon(approved ? 'check' : 'clock', 'w-3 h-3')}
              <span>${approved ? 'منتشرشده' : 'در انتظار تایید'}</span>
            </span>
            <button onclick="focusPost('${target.tab}', ${target.sub ? `'${target.sub}'` : 'null'}, '${target.domSection}', '${escapeHtml(c.target_id)}')" class="px-2.5 py-0.5 rounded-full bg-white dark:bg-emerald-950 text-[#0D2B27] dark:text-emerald-300 hover:underline font-bold border border-[#DCE7E2] dark:border-emerald-900">
              ${target.label}: ${escapeHtml(target.title)}
            </button>
          </div>
          <span class="text-slate-400">${escapeHtml(cDate)}</span>
        </div>
        <p class="text-slate-700 dark:text-slate-200 leading-6 whitespace-pre-line">${escapeHtml(c.comment)}</p>
        ${hasReply ? `
          <div class="p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/50 border-r-4 border-emerald-600 text-xs space-y-1">
            <div class="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold">
              <span class="inline-flex items-center gap-1">${icon('reply', 'w-3.5 h-3.5')}<span>پاسخ شما:</span></span>
              <span class="font-normal opacity-75">${escapeHtml(formatDate(c.reply_date))}</span>
            </div>
            <p class="text-slate-700 dark:text-slate-200 leading-6 whitespace-pre-line">${escapeHtml(c.reply)}</p>
          </div>
        ` : ''}
        <div id="replyBox-${escId}" class="hidden pt-2">
          <form onsubmit="submitCommentReply(event, '${escId}')" class="space-y-2">
            <textarea name="reply" rows="2" placeholder="پاسخ خود را بنویسید (برای حذف پاسخ، خالی ذخیره کنید)..." class="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500">${escapeHtml(c.reply || '')}</textarea>
            <div class="flex items-center justify-end gap-2">
              <button type="button" onclick="toggleReplyBox('${escId}')" class="px-3 py-1 rounded-xl bg-slate-200 dark:bg-emerald-950 text-xs font-bold">انصراف</button>
              <button type="submit" class="px-3 py-1 rounded-xl bg-[#0D2B27] dark:bg-emerald-400 text-white dark:text-[#071917] text-xs font-bold">ذخیره پاسخ و انتشار</button>
            </div>
          </form>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button onclick="toggleReplyBox('${escId}')" class="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white dark:bg-emerald-950 border border-[#DCE7E2] dark:border-emerald-900 text-[#0D2B27] dark:text-emerald-300 text-xs font-bold">
            ${icon(hasReply ? 'edit' : 'reply', 'w-3.5 h-3.5')}
            <span>${hasReply ? 'ویرایش پاسخ' : 'پاسخ'}</span>
          </button>
          ${!approved
            ? `<button onclick="moderateComment('${escId}', 'approve')" class="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">${icon('check', 'w-3.5 h-3.5')}<span>تایید و انتشار</span></button>`
            : `<button onclick="moderateComment('${escId}', 'unapprove')" class="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-bold">${icon('clock', 'w-3.5 h-3.5')}<span>لغو تایید</span></button>`}
          <button onclick="moderateComment('${escId}', 'delete')" class="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold">${icon('trash', 'w-3.5 h-3.5')}<span>حذف</span></button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleReplyBox(id) {
  const box = document.getElementById('replyBox-' + id);
  if (box) box.classList.toggle('hidden');
}

async function submitCommentReply(e, id) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const replyText = form.reply.value.trim();
  btn.disabled = true;
  btn.textContent = 'در حال ذخیره...';

  const res = await adminPost({
    action: 'admin_reply_comment',
    id,
    reply: replyText,
    approve: true
  });

  if (res.ok) {
    (SITE_DATA.all_comments || []).forEach(c => {
      if (String(c.id) === String(id)) {
        c.reply = res.reply;
        c.reply_date = res.reply_date;
        c.status = 'approved';
      }
    });
    SITE_DATA.comments = (SITE_DATA.all_comments || []).filter(c => c.status === 'approved').slice().reverse();
    SITE_DATA.pending_comments = (SITE_DATA.all_comments || []).filter(c => c.status !== 'approved');
    renderAll();
    showToast('پاسخ ذخیره و منتشر شد');
  } else {
    showToast(res.error || 'خطا در ذخیره پاسخ', 'error');
    btn.disabled = false;
    btn.textContent = 'ذخیره پاسخ و انتشار';
  }
}

async function moderateComment(id, mode) {
  if (mode === 'delete' && !(await confirmDialog('این نظر به‌صورت دائمی حذف شود؟'))) return;
  const actionMap = {
    approve: 'admin_approve_comment',
    unapprove: 'admin_unapprove_comment',
    delete: 'admin_delete_comment'
  };
  const res = await adminPost({ action: actionMap[mode], id });
  if (res.ok) {
    if (mode === 'delete') {
      SITE_DATA.all_comments = (SITE_DATA.all_comments || []).filter(c => String(c.id) !== String(id));
    } else {
      const newStatus = mode === 'approve' ? 'approved' : 'pending';
      (SITE_DATA.all_comments || []).forEach(c => { if (String(c.id) === String(id)) c.status = newStatus; });
    }
    SITE_DATA.comments = (SITE_DATA.all_comments || []).filter(c => c.status === 'approved').slice().reverse();
    SITE_DATA.pending_comments = (SITE_DATA.all_comments || []).filter(c => c.status !== 'approved');
    renderAll();
  } else {
    showToast(res.error || 'خطا در انجام عملیات', 'error');
  }
}

// ================= بخش‌های اصلی سایت =================
function renderProfile() {
  const p = SITE_DATA.profile || {};
  const btn = document.getElementById('hero_edit_btn');
  if (btn) btn.classList.toggle('hidden', !isAdmin());

  if (p.name) document.getElementById('hero_name').textContent = p.name;
  if (p.bio) document.getElementById('hero_bio').textContent = p.bio;
  const avatar = safeUrl(p.avatar_url);
  if (avatar) {
    const hImg = document.getElementById('header_avatar');
    const bImg = document.getElementById('hero_avatar');
    if (hImg) hImg.src = avatar;
    if (bImg) bImg.src = avatar;
  }
  const pdfBtn = document.getElementById('hero_resume_pdf');
  const pdfAlt = document.getElementById('resume_pdf_btn_alt');
  const pdfUrl = safeUrl(p.resume_pdf_url);
  [pdfBtn, pdfAlt].forEach(el => {
    if (!el) return;
    if (pdfUrl) {
      el.href = pdfUrl;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });
  if (p.tags) {
    const list = String(p.tags).split('\n').map(t => t.trim()).filter(Boolean);
    document.getElementById('hero_tags').innerHTML = list
      .map(t => `<span class="px-3 py-1 rounded-full bg-white/10 border border-white/10 backdrop-blur-sm">${escapeHtml(t)}</span>`)
      .join('');
  }

  // دکمه‌های سریع ارتباطی داخل Hero
  const quickEl = document.getElementById('hero_quick_contacts');
  if (quickEl) {
    const contacts = (SITE_DATA.contacts || []).filter(c => !isArchived(c) && !isSiteTemplateItem(c)).slice(0, 4);
    quickEl.innerHTML = contacts.map(c => {
      const url = safeUrl(c.url);
      if (!url) return '';
      const isDirect = url.startsWith('mailto:') || url.startsWith('tel:') || url.startsWith('sms:');
      const targetAttr = isDirect ? '' : 'target="_blank" rel="noopener noreferrer"';
      return `<a href="${escapeHtml(url)}" ${targetAttr} title="${escapeHtml(c.title)}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-emerald-50 backdrop-blur-sm transition">${icon(getContactIconName(c), 'w-3.5 h-3.5 text-emerald-300')}<span>${escapeHtml(c.title)}</span></a>`;
    }).join('');
  }
}

function resetAdminModalFeedback() {
  const st = document.getElementById('adm_status');
  const pWrap = document.getElementById('adm_progress_wrap');
  const pBar = document.getElementById('adm_progress_bar');
  const pPct = document.getElementById('adm_progress_pct');
  if (st) { st.classList.add('hidden'); st.textContent = ''; }
  if (pWrap) pWrap.classList.add('hidden');
  if (pBar) pBar.style.width = '0%';
  if (pPct) pPct.textContent = '0%';
}

function openProfileEditModal() {
  const p = SITE_DATA.profile || {};
  const currentTags = p.tags || Array.from(document.querySelectorAll('#hero_tags span')).map(el => el.textContent.trim()).join('\n');
  const item = {
    name: p.name || document.getElementById('hero_name').textContent.trim(),
    bio: p.bio || document.getElementById('hero_bio').textContent.trim(),
    tags: currentTags
  };
  EDITING_ITEM = { section: 'profile', item };
  CURRENT_ADM_TAB = 'profile';
  resetAdminModalFeedback();
  document.getElementById('adm_modal_title').textContent = 'ویرایش معرفی، عکس و PDF رزومه';
  document.getElementById('adm_tabs_bar').classList.add('hidden');
  document.getElementById('adm_btn').textContent = 'ذخیره تغییرات';
  document.getElementById('adminLoginView').classList.add('hidden');
  document.getElementById('adminDashboardView').classList.remove('hidden');
  renderAdminFields('profile', item);
  document.getElementById('adminModal').classList.remove('hidden');
}

function renderAdminMessages() {
  const sec = document.getElementById('adminMessagesSection');
  const el = document.getElementById('adminMessagesList');
  const cntEl = document.getElementById('adminMessagesCount');
  if (!sec || !el) return;

  if (!isAdmin()) {
    sec.classList.add('hidden');
    return;
  }
  sec.classList.remove('hidden');

  const list = SITE_DATA.messages || [];
  if (cntEl) cntEl.textContent = toFaNum(list.length);

  if (!list.length) {
    el.innerHTML = '<p class="text-slate-500 dark:text-slate-400 text-center py-4 text-xs">هنوز پیامی از طریق فرم تماس دریافت نشده است.</p>';
    return;
  }

  el.innerHTML = list.map((m, idx) => {
    const vals = Object.values(m);
    const rawDate = m.date || m.timestamp || vals[0] || '';
    const name = m.name || vals[1] || 'ناشناس';
    const email = m.email || vals[2] || '';
    const subject = m.subject || vals[3] || '';
    const msg = m.message || vals[4] || '';
    return `
      <div class="p-4 rounded-2xl bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900 space-y-2 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(name)} ${email ? `(<a href="mailto:${escapeHtml(email)}" class="text-emerald-700 dark:text-emerald-400 hover:underline">${escapeHtml(email)}</a>)` : ''}</span>
          <span>${escapeHtml(formatDate(rawDate))}</span>
        </div>
        ${subject ? `<div class="text-xs font-bold text-emerald-700 dark:text-emerald-400">موضوع: ${escapeHtml(subject)}</div>` : ''}
        <p class="text-slate-700 dark:text-slate-200 leading-6 whitespace-pre-line">${escapeHtml(msg)}</p>
        <div class="flex items-center justify-end gap-2 pt-1">
          ${email ? `<a href="mailto:${escapeHtml(email)}?subject=${encodeURIComponent('پاسخ: ' + subject)}" class="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold">${icon('mail', 'w-3.5 h-3.5')}<span>پاسخ</span></a>` : ''}
          <button onclick="deleteAdminMessage(${idx})" class="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold">${icon('trash', 'w-3.5 h-3.5')}<span>حذف</span></button>
        </div>
      </div>
    `;
  }).join('');
}

async function deleteAdminMessage(idx) {
  if (!(await confirmDialog('این پیام به‌صورت دائمی حذف شود؟'))) return;
  const m = (SITE_DATA.messages || [])[idx];
  if (!m) return;
  const vals = Object.values(m);
  const rawDate = m.date || m.timestamp || vals[0] || '';
  const name = m.name || vals[1] || '';

  const res = await adminPost({
    action: 'admin_delete_message',
    id: m.id || '',
    date: rawDate,
    name: name
  });
  if (res.ok) {
    SITE_DATA.messages.splice(idx, 1);
    renderAdminMessages();
    updateLockIcon();
  } else {
    showToast(res.error || 'خطا در حذف پیام', 'error');
  }
}

function adminControlsHtml(section, item) {
  if (!isAdmin()) return '';
  const escId = escapeHtml(item.id);
  const arch = isArchived(item);
  return `
    <div class="flex flex-wrap items-center gap-1">
      ${arch ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-emerald-950 text-slate-600 dark:text-emerald-300 font-bold">آرشیوشده</span>` : ''}
      <button onclick="moveItem('${section}', '${escId}', 'up')" title="انتقال به قبل" aria-label="انتقال به قبل" class="p-2.5 rounded-lg bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 text-slate-600 dark:text-emerald-200">${icon('arrowUp', 'w-3.5 h-3.5')}</button>
      <button onclick="moveItem('${section}', '${escId}', 'down')" title="انتقال به بعد" aria-label="انتقال به بعد" class="p-2.5 rounded-lg bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 text-slate-600 dark:text-emerald-200">${icon('arrowDown', 'w-3.5 h-3.5')}</button>
      <button onclick="openEditModal('${section}', '${escId}')" title="ویرایش" aria-label="ویرایش" class="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">${icon('edit', 'w-3.5 h-3.5')}</button>
      <button onclick="toggleArchiveItem('${section}', '${escId}')" title="${arch ? 'خروج از آرشیو و انتشار' : 'آرشیو (مخفی کردن)'}" aria-label="${arch ? 'خروج از آرشیو و انتشار' : 'آرشیو (مخفی کردن)'}" class="p-2.5 rounded-lg ${arch ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-emerald-950 text-slate-700 dark:text-slate-200'}">${icon(arch ? 'eye' : 'archive', 'w-3.5 h-3.5')}</button>
      <button onclick="deleteItem('${section}', '${escId}')" title="حذف دائمی" aria-label="حذف دائمی" class="p-2.5 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">${icon('trash', 'w-3.5 h-3.5')}</button>
    </div>
  `;
}

async function moveItem(section, id, direction) {
  const list = SITE_DATA[section] || [];
  const idx = list.findIndex(x => String(x.id) === String(id));
  if (idx === -1) return;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= list.length) return;

  [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
  renderAll();

  const res = await adminPost({ action: 'admin_reorder_item', section, id, direction });
  if (!res.ok) { showToast(res.error || 'خطا در تغییر ترتیب', 'error'); loadSiteData(); }
}

async function toggleArchiveItem(section, id) {
  const list = SITE_DATA[section] || [];
  const item = list.find(x => String(x.id) === String(id));
  if (!item) return;

  const res = await adminPost({ action: 'admin_toggle_archive', section, id });
  if (res.ok) {
    item.status = res.status;
    renderAll();
  } else {
    showToast(res.error || 'خطا در تغییر وضعیت آرشیو', 'error');
  }
}

async function deleteItem(section, id) {
  if (!(await confirmDialog('آیا از حذف دائمی این مورد مطمئن هستید؟ این عمل قابل بازگشت نیست.'))) return;
  const res = await adminPost({ action: 'admin_delete_item', section, id });
  if (res.ok) {
    SITE_DATA[section] = (SITE_DATA[section] || []).filter(x => String(x.id) !== String(id));
    renderAll();
    showToast('آیتم با موفقیت حذف شد');
  } else {
    showToast(res.error || 'خطا در حذف آیتم', 'error');
  }
}

function renderResumeGroup(containerId, items, type) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items.length) {
    el.innerHTML = '<div class="bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 rounded-[24px] p-6 text-center text-slate-400 text-sm">موردی در این بخش ثبت نشده است.</div>';
    return;
  }

  const styles = {
    work: { icon: 'briefcase', dot: 'bg-[#0D2B27] dark:bg-emerald-400', border: 'border-r-4 border-r-[#0D2B27] dark:border-r-emerald-400', badge: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300', iconBox: 'bg-[#0D2B27]/10 dark:bg-emerald-400/15 text-[#0D2B27] dark:text-emerald-300' },
    edu: { icon: 'grad', dot: 'bg-emerald-600', border: 'border-r-4 border-r-emerald-600', badge: 'bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300', iconBox: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
    project: { icon: 'rocket', dot: 'bg-teal-500', border: 'border-r-4 border-r-teal-500', badge: 'bg-slate-100 dark:bg-emerald-900/60 text-slate-700 dark:text-emerald-200', iconBox: 'bg-teal-500/10 text-teal-700 dark:text-teal-300' }
  };

  el.innerHTML = items.map(item => {
    const itemType = item.type || type;
    const st = styles[itemType] || styles.work;
    const archCls = isArchived(item) ? 'opacity-60 border-dashed' : '';
    const imgUrl = safeUrl(item.image_url);
    const orgPrefix = itemType === 'project' && item.organization ? 'سفارش‌دهنده: ' : '';
    return `
      <div class="bento-card relative bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${st.border} ${archCls} rounded-[24px] p-5 shadow-soft hover:shadow-md">
        <span class="absolute -right-[33px] top-6 w-4 h-4 rounded-full ${st.dot} ring-4 ring-[#F2F6F4] dark:ring-[#071614]"></span>
        <div class="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div class="flex items-start gap-3">
            <span class="w-9 h-9 rounded-xl ${st.iconBox} flex items-center justify-center shrink-0 mt-0.5">${icon(st.icon, 'w-4 h-4')}</span>
            <div>
              <h4 class="font-extrabold text-base md:text-lg text-[#0D2B27] dark:text-white leading-snug">${escapeHtml(item.role)}</h4>
              ${item.organization ? `<div class="text-sm text-slate-600 dark:text-emerald-100/80 font-medium mt-0.5">${orgPrefix}${escapeHtml(item.organization)}</div>` : ''}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${item.period ? `<span class="text-xs px-3 py-1 rounded-full ${st.badge} font-bold">${escapeHtml(toFaDigits(item.period))}</span>` : ''}
            ${adminControlsHtml('resume', item)}
          </div>
        </div>
        ${imgUrl ? `
          <div onclick="openImageLightbox('${escapeHtml(imgUrl)}', '${escapeHtml(item.role || '')}')" title="برای مشاهده تمام‌اندازه کلیک کنید" class="relative mt-3 w-full aspect-[16/9] max-h-80 overflow-hidden rounded-2xl border border-[#DCE7E2] dark:border-emerald-900/60 bg-[#E9F0ED] dark:bg-[#071614] flex items-center justify-center p-3 cursor-zoom-in group">
            <img src="${escapeHtml(imgUrl)}" aria-hidden="true" loading="lazy" class="absolute inset-0 w-full h-full object-cover blur-2xl scale-125 opacity-40">
            <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.role)}" loading="lazy" class="relative z-10 max-w-full max-h-full object-contain rounded-xl shadow-md transition-transform duration-300 group-hover:scale-[1.02]">
          </div>
        ` : ''}
        ${item.description ? `<p class="text-sm text-slate-600 dark:text-slate-300 leading-7 whitespace-pre-line mt-3 pt-3 border-t border-[#EDF3F0] dark:border-emerald-900/50">${escapeHtml(toFaDigits(item.description)).replace(/^\*\s?/gm, '• ')}</p>` : ''}
      </div>
    `;
  }).join('');
}

function renderResume() {
  const all = SITE_DATA.resume || [];
  const workItems = all.filter(i => (i.type || 'work') === 'work');
  const eduItems = all.filter(i => i.type === 'edu');
  const projectItems = all.filter(i => i.type === 'project');

  const cWork = document.getElementById('resCnt-work');
  const cEdu = document.getElementById('resCnt-edu');
  const cProj = document.getElementById('resCnt-project');
  if (cWork) cWork.textContent = toFaNum(workItems.length);
  if (cEdu) cEdu.textContent = toFaNum(eduItems.length);
  if (cProj) cProj.textContent = toFaNum(projectItems.length);

  renderResumeGroup('resumeList-work', workItems, 'work');
  renderResumeGroup('resumeList-edu', eduItems, 'edu');
  renderResumeGroup('resumeList-project', projectItems, 'project');
}

function renderCommentsBox(targetType, targetId) {
  const list = (SITE_DATA.comments || []).filter(c => c.target_type === targetType && String(c.target_id) === String(targetId));
  const itemsHtml = list.length
    ? list.map(c => `
      <div class="bg-[#F2F6F4] dark:bg-[#071614] p-3 rounded-xl text-xs space-y-1.5 border border-[#E3EDE8] dark:border-emerald-900/40">
        <div><span class="font-bold text-[#0D2B27] dark:text-emerald-400">${escapeHtml(c.name)}:</span> ${escapeHtml(c.comment)}</div>
        ${c.reply ? `
          <div class="mr-3 pr-2.5 py-1.5 border-r-2 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 rounded-l-lg text-[11px]">
            <span class="inline-flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300">${icon('reply', 'w-3 h-3')}<span>پاسخ اسماعیل ربانی:</span></span>
            <span class="text-slate-700 dark:text-slate-200 whitespace-pre-line">${escapeHtml(c.reply)}</span>
          </div>
        ` : ''}
      </div>
    `).join('')
    : '<p class="text-xs text-slate-400">اولین نفری باشید که نظر می‌نویسد.</p>';

  return `
    <div class="mt-4 pt-3 border-t border-[#EDF3F0] dark:border-emerald-900/50">
      <details class="text-xs group">
        <summary class="cursor-pointer font-bold text-slate-500 dark:text-emerald-200/70 hover:text-[#0D2B27] dark:hover:text-emerald-300 inline-flex items-center gap-1.5 list-none">
          ${icon('message', 'w-3.5 h-3.5')}
          <span>نظرات (${toFaNum(list.length)})</span>
        </summary>
        <div class="mt-3 space-y-2">${itemsHtml}</div>
        <form onsubmit="submitComment(event, '${targetType}', '${escapeHtml(targetId)}')" class="mt-3 flex flex-col gap-2">
          <input type="text" name="website" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true">
          <input name="name" required maxlength="100" placeholder="نام شما" class="px-3 py-2 rounded-xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900/60">
          <div class="flex gap-2">
            <input name="comment" required maxlength="2000" placeholder="نظر خود را بنویسید..." class="flex-1 px-3 py-2 rounded-xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900/60">
            <button type="submit" class="px-4 py-2 bg-[#0D2B27] dark:bg-emerald-400 text-white dark:text-[#071917] rounded-xl font-bold">ارسال</button>
          </div>
        </form>
      </details>
    </div>
  `;
}

function getAudioPlayerHtml(m) {
  const url = safeUrl(m.audio_url);
  if (!url) return '<p class="text-xs text-amber-600 mb-3">لینک فایل صوتی در شیت ثبت نشده است.</p>';
  const driveMatch = url.match(/(?:id=|\/d\/)([a-zA-Z0-9_-]{20,})/);
  if (url.includes('drive.google.com') && driveMatch) {
    return `<iframe src="https://drive.google.com/file/d/${driveMatch[1]}/preview" class="w-full h-16 rounded-2xl mb-3 border-0" allow="autoplay"></iframe>`;
  }
  const escId = escapeHtml(m.id);
  return `
    <div class="mb-4 p-3 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900/60 flex items-center gap-3">
      <button type="button" onclick="toggleTrackPlay('${escId}')" data-card-play="${escId}" class="w-11 h-11 rounded-full bg-[#0D2B27] hover:bg-[#16443d] dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-[#071917] flex items-center justify-center shrink-0 shadow-sm transition hover:scale-105" aria-label="پخش یا توقف">
        ${icon('play', 'w-4 h-4')}
      </button>
      <div class="flex-1 min-w-0">
        <input id="card-seek-${escId}" type="range" min="0" max="100" value="0" step="0.1" dir="ltr" oninput="seekTrackAudio('${escId}', this.value)" class="audio-range w-full bg-emerald-500/20 rounded-full h-1.5">
        <div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-emerald-200/70 mt-1 tabular-nums">
          <span>فایل صوتی MP3</span>
          <span id="card-time-${escId}" dir="ltr">00:00</span>
        </div>
      </div>
    </div>
  `;
}

function getVideoPlayerHtml(v) {
  const url = safeUrl(v.video_url);
  if (!url) return '<p class="text-xs text-amber-600 mb-3">لینک ویدیو ثبت نشده است.</p>';

  const aparatMatch = url.match(/aparat\.com\/(?:v\/|video\/video\/embed\/videohash\/)([a-zA-Z0-9_-]+)/);
  if (aparatMatch) {
    return `
      <div class="relative w-full rounded-2xl overflow-hidden bg-black mb-3 shadow-inner" style="padding-bottom: 56.25%;">
        <iframe src="https://www.aparat.com/video/video/embed/videohash/${aparatMatch[1]}/vt/frame" loading="lazy" class="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true"></iframe>
      </div>
    `;
  }

  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return `
      <div class="relative w-full rounded-2xl overflow-hidden bg-black mb-3 shadow-inner" style="padding-bottom: 56.25%;">
        <iframe src="https://www.youtube.com/embed/${ytMatch[1]}" loading="lazy" class="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen></iframe>
      </div>
    `;
  }

  const driveMatch = url.match(/(?:id=|\/d\/)([a-zA-Z0-9_-]{20,})/);
  if (url.includes('drive.google.com') && driveMatch) {
    const fid = driveMatch[1];
    return `
      <div class="relative w-full rounded-2xl overflow-hidden bg-black mb-2 shadow-inner" style="padding-bottom: 56.25%;">
        <iframe src="https://drive.google.com/file/d/${fid}/preview" loading="lazy" class="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen></iframe>
      </div>
      <a href="https://drive.google.com/file/d/${fid}/view" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline mb-3">${icon('external', 'w-3 h-3')}<span>اگر در موبایل تصویر سیاه است، اینجا بزنید (پخش تمام‌صفحه)</span></a>
    `;
  }

  return `<video controls playsinline webkit-playsinline preload="metadata" class="w-full rounded-2xl mb-3 bg-black max-h-80"><source src="${escapeHtml(url)}" type="video/mp4"></video>`;
}

function getArtQuery() {
  const inp = document.getElementById('artSearch');
  return inp ? inp.value.trim().toLowerCase() : '';
}

function shareBtnHtml(section, item) {
  return `<button onclick="sharePost('${section}', '${escapeHtml(item.id)}', '${escapeHtml(item.title || '')}')" title="اشتراک‌گذاری لینک مستقیم" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-slate-700 dark:text-emerald-200 text-xs font-bold transition">${icon('share', 'w-3.5 h-3.5')}<span>اشتراک</span></button>`;
}

function renderMusic() {
  const el = document.getElementById('musicList');
  const q = getArtQuery();
  let items = SITE_DATA.music || [];
  if (q) items = items.filter(m => `${m.title || ''} ${m.description || ''}`.toLowerCase().includes(q));
  const cntEl = document.getElementById('artCnt-music');
  if (cntEl) cntEl.textContent = toFaNum(items.length);

  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'موزیکی با این عبارت پیدا نشد.' : 'هنوز موزیکی منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(m => {
    const archCls = isArchived(m) ? 'opacity-60 border-dashed' : '';
    const coverUrl = safeUrl(m.cover_url);
    return `
      <div id="post-music-${escapeHtml(m.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${archCls} rounded-[26px] overflow-hidden shadow-soft hover:shadow-md flex flex-col justify-between">
        <div>
          <div class="relative w-full aspect-square max-h-96 bg-[#E9F0ED] dark:bg-[#071614] overflow-hidden flex items-center justify-center">
            ${coverUrl
              ? `<img src="${escapeHtml(coverUrl)}" aria-hidden="true" loading="lazy" class="absolute inset-0 w-full h-full object-cover blur-2xl scale-125 opacity-45">
                 <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(m.title)}" loading="lazy" onclick="openImageLightbox('${escapeHtml(coverUrl)}', '${escapeHtml(m.title || '')}')" data-cover-for="${escapeHtml(m.id)}" class="cover-spin relative z-10 w-full h-full object-contain cursor-zoom-in">`
              : `<div class="w-full h-full bg-gradient-to-br from-emerald-900/15 to-teal-500/15 flex items-center justify-center text-emerald-700 dark:text-emerald-300">${icon('music', 'w-16 h-16 opacity-60')}</div>`}
            ${isAdmin() ? `<div class="absolute top-3 left-3 z-20 bg-white/90 dark:bg-[#0E2421]/90 backdrop-blur p-1.5 rounded-2xl shadow">${adminControlsHtml('music', m)}</div>` : ''}
          </div>
          <div class="p-5">
            <div class="mb-3">
              <h4 class="font-extrabold text-lg text-[#0D2B27] dark:text-white"><a href="${itemUrl('music', m.id)}" class="hover:underline">${escapeHtml(m.title)}</a></h4>
              ${m.date ? `<p class="text-xs text-slate-400 mt-0.5">${escapeHtml(formatDate(m.date))}</p>` : ''}
            </div>
            ${formatMusicDescription(m.description)}
            ${getAudioPlayerHtml(m)}
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
              <div class="flex items-center gap-3">
                <span class="inline-flex items-center gap-1">${icon('headphones', 'w-3.5 h-3.5')}<span id="plays-${escapeHtml(m.id)}">${toFaNum(m.plays || 0)}</span></span>
                <span class="inline-flex items-center gap-1">${icon('eye', 'w-3.5 h-3.5')}<span id="views-music-${escapeHtml(m.id)}">${toFaNum(m.views || 0)}</span></span>
              </div>
              <div class="flex items-center gap-1.5">
                ${detailLinkHtml('music', m, 'صفحه‌ی اثر')}
                ${musicDownloadBtnHtml(m)}
                ${shareBtnHtml('music', m)}
                <button aria-label="پسندیدن" onclick="handleLike('music', '${escapeHtml(m.id)}', this)" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 font-bold transition">${icon('heart', 'w-3.5 h-3.5')}<span>${toFaNum(m.likes || 0)}</span></button>
              </div>
            </div>
            ${renderCommentsBox('music', m.id)}
          </div>
        </div>
      </div>
    `;
  }).join('');
  syncAudioUI();
}

function renderPoems() {
  const el = document.getElementById('poemsList');
  const q = getArtQuery();
  let items = SITE_DATA.poems || [];
  if (q) items = items.filter(p => `${p.title || ''} ${p.content || ''}`.toLowerCase().includes(q));
  const cntEl = document.getElementById('artCnt-poems');
  if (cntEl) cntEl.textContent = toFaNum(items.length);

  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'شعری با این عبارت پیدا نشد.' : 'هنوز شعری منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(p => `
    <div id="post-poems-${escapeHtml(p.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(p) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-5 shadow-soft hover:shadow-md flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-3">
          <div>
            <h4 class="font-extrabold text-base text-[#0D2B27] dark:text-white flex items-center gap-2">
              <span class="w-1.5 h-5 rounded-full bg-emerald-500"></span>
              <a href="${itemUrl('poems', p.id)}" class="hover:underline">${escapeHtml(p.title)}</a>
            </h4>
            <span class="text-xs text-slate-400 mr-3.5">${escapeHtml(formatDate(p.date))}</span>
          </div>
          ${adminControlsHtml('poems', p)}
        </div>
        <div class="poem-paper relative text-sm text-slate-700 dark:text-slate-200 bg-[#F5F8F6] dark:bg-[#071614] border border-[#E3EDE8] dark:border-emerald-900/50 p-5 rounded-2xl mb-4">
          <div class="absolute top-3 left-3 text-emerald-600/15 dark:text-emerald-400/15 pointer-events-none">${icon('quote', 'w-7 h-7')}</div>
          <div class="poem-text relative z-10">${escapeHtml(p.content)}</div>
        </div>
      </div>
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
          <span class="inline-flex items-center gap-1">${icon('eye', 'w-3.5 h-3.5')}<span id="views-poems-${escapeHtml(p.id)}">${toFaNum(p.views || 0)}</span> بازدید</span>
          <div class="flex items-center gap-1.5">
            <button onclick="copyPoem('${escapeHtml(p.id)}')" title="کپی متن شعر" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-slate-700 dark:text-emerald-200 text-xs font-bold transition">${icon('copy', 'w-3.5 h-3.5')}<span>کپی</span></button>
            ${detailLinkHtml('poems', p, 'صفحه‌ی شعر')}
            ${shareBtnHtml('poems', p)}
            <button aria-label="پسندیدن" onclick="handleLike('poem', '${escapeHtml(p.id)}', this)" class="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 font-bold transition">${icon('heart', 'w-3.5 h-3.5')}<span>${toFaNum(p.likes || 0)}</span></button>
          </div>
        </div>
        ${renderCommentsBox('poem', p.id)}
      </div>
    </div>
  `).join('');
}

function renderVideos() {
  const el = document.getElementById('videosList');
  const q = getArtQuery();
  let items = SITE_DATA.videos || [];
  if (q) items = items.filter(v => `${v.title || ''} ${v.description || ''}`.toLowerCase().includes(q));
  const cntEl = document.getElementById('artCnt-videos');
  if (cntEl) cntEl.textContent = toFaNum(items.length);

  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'ویدیویی با این عبارت پیدا نشد.' : 'هنوز ویدیویی منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(v => `
    <div id="post-videos-${escapeHtml(v.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(v) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-5 shadow-soft hover:shadow-md flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-3">
          <div>
            <h4 class="font-extrabold text-base text-[#0D2B27] dark:text-white"><a href="${itemUrl('videos', v.id)}" class="hover:underline">${escapeHtml(v.title)}</a></h4>
            <p class="text-xs text-slate-400">${escapeHtml(formatDate(v.date))}</p>
          </div>
          ${adminControlsHtml('videos', v)}
        </div>
        ${v.description ? `<p class="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-6 whitespace-pre-line">${escapeHtml(v.description)}</p>` : ''}
        ${getVideoPlayerHtml(v)}
        <div class="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
          <span class="inline-flex items-center gap-1">${icon('eye', 'w-3.5 h-3.5')}<span id="views-videos-${escapeHtml(v.id)}">${toFaNum(v.views || 0)}</span> بازدید</span>
          <div class="flex items-center gap-1.5">
            ${detailLinkHtml('videos', v, 'صفحه‌ی ویدیو')}
            ${shareBtnHtml('videos', v)}
            <button aria-label="پسندیدن" onclick="handleLike('video', '${escapeHtml(v.id)}', this)" class="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 font-bold transition">${icon('heart', 'w-3.5 h-3.5')}<span>${toFaNum(v.likes || 0)}</span></button>
          </div>
        </div>
      </div>
      ${renderCommentsBox('video', v.id)}
    </div>
  `).join('');
}

function setNoteTagFilter(tag) {
  CURRENT_NOTE_TAG = tag;
  renderNotes();
}

function renderNotesTagFilter() {
  const wrap = document.getElementById('notesTagFilter');
  if (!wrap) return;
  const tags = Array.from(new Set((SITE_DATA.notes || []).map(n => String(n.tag || '').trim()).filter(Boolean)));
  if (!tags.length) {
    wrap.classList.add('hidden');
    return;
  }
  wrap.classList.remove('hidden');
  const allBtnCls = CURRENT_NOTE_TAG === 'all'
    ? 'px-3 py-1 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917]'
    : 'px-3 py-1 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70 text-slate-600 dark:text-emerald-100 hover:bg-emerald-100/70';
  wrap.innerHTML = `<button onclick="setNoteTagFilter('all')" aria-pressed="${!CURRENT_NOTE_TAG || CURRENT_NOTE_TAG === 'all'}" class="${allBtnCls} transition">همه موضوعات</button>` +
    tags.map(t => {
      const active = CURRENT_NOTE_TAG === t;
      const cls = active
        ? 'px-3 py-1 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917]'
        : 'px-3 py-1 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70 text-slate-600 dark:text-emerald-100 hover:bg-emerald-100/70';
      return `<button onclick="setNoteTagFilter('${escapeHtml(t)}')" aria-pressed="${CURRENT_NOTE_TAG === t}" class="${cls} transition">${escapeHtml(t)}</button>`;
    }).join('');
}

function renderNotes() {
  renderNotesTagFilter();
  const el = document.getElementById('notesList');
  const inp = document.getElementById('notesSearch');
  const q = inp ? inp.value.trim().toLowerCase() : '';
  let items = SITE_DATA.notes || [];
  if (CURRENT_NOTE_TAG !== 'all') items = items.filter(n => String(n.tag || '').trim() === CURRENT_NOTE_TAG);
  if (q) items = items.filter(n => `${n.title || ''} ${n.tag || ''} ${n.summary || ''} ${n.content || ''}`.toLowerCase().includes(q));
  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'یادداشتی با این عبارت پیدا نشد.' : 'هنوز یادداشتی منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(n => `
    <div id="post-notes-${escapeHtml(n.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(n) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-5 shadow-soft hover:shadow-md flex flex-col justify-between">
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
          <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">${escapeHtml(n.tag || 'یادداشت')}</span>
          <div class="flex items-center gap-2">
            <span class="text-slate-400">${escapeHtml(formatDate(n.date))}</span>
            ${adminControlsHtml('notes', n)}
          </div>
        </div>
        <h4 class="font-extrabold text-lg mb-2 text-[#0D2B27] dark:text-white"><a href="${itemUrl('notes', n.id)}" class="hover:underline">${escapeHtml(n.title)}</a></h4>
        <p class="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 mb-4 leading-7">${escapeHtml(n.summary || n.content)}</p>
      </div>
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <a href="${itemUrl('notes', n.id)}" class="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline">مطالعه کامل ←</a>
          <div class="flex items-center gap-1.5 text-xs text-slate-500">
            <span class="inline-flex items-center gap-1">${icon('eye', 'w-3.5 h-3.5')}<span id="views-notes-${escapeHtml(n.id)}">${toFaNum(n.views || 0)}</span></span>
            ${shareBtnHtml('notes', n)}
            <button aria-label="پسندیدن" onclick="handleLike('note', '${escapeHtml(n.id)}', this)" class="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 font-bold transition">${icon('heart', 'w-3.5 h-3.5')}<span>${toFaNum(n.likes || 0)}</span></button>
          </div>
        </div>
        ${renderCommentsBox('note', n.id)}
      </div>
    </div>
  `).join('');
}

function renderBook() {
  const el = document.getElementById('bookList');
  const items = SITE_DATA.book || [];
  if (!items.length) {
    el.innerHTML = `
      <div class="bento-card bg-white dark:bg-[#0E2421] border border-dashed border-[#D8C98A] dark:border-emerald-900/60 rounded-[26px] p-8 shadow-soft text-center space-y-3">
        ${bookCover3dHtml({}, 'md')}
        <h3 class="font-extrabold text-[#0D2B27] dark:text-white">کتابی در راه است</h3>
        <p class="text-sm text-slate-500 dark:text-emerald-100/70 leading-7">هنوز کتابی اینجا ثبت نشده؛ به‌زودی اطلاعات کتاب و ترجمه در همین بخش منتشر می‌شود.</p>
      </div>`;
    return;
  }
  el.innerHTML = items.map(b => {
    const buyUrl = safeUrl(b.buy_url);
    const summaryText = b.summary || (b.status && !['published', 'archived', 'draft'].includes(b.status) ? b.status : '');
    return `
      <div id="post-book-${escapeHtml(b.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(b) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-6 md:p-7 shadow-soft flex flex-col md:flex-row gap-7 items-center md:items-start">
        <div class="shrink-0 py-1">
          ${bookCover3dHtml(b, 'lg', true)}
        </div>
        <div class="flex-1 space-y-3 w-full">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <h3 class="text-xl font-extrabold text-[#0D2B27] dark:text-white leading-snug"><a href="${itemUrl('book', b.id)}" class="hover:underline">${escapeHtml(b.title)}</a></h3>
            ${adminControlsHtml('book', b)}
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span class="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">${escapeHtml(b.publisher || 'انتشارات جهاد دانشگاهی دانشگاه تهران')}</span>
            ${b.year ? `<span class="px-3 py-1 rounded-full bg-[#F2F6F4] dark:bg-[#071614] text-slate-600 dark:text-emerald-200 border border-[#DCE7E2] dark:border-emerald-900/50">سال انتشار: ${escapeHtml(toFaDigits(b.year))}</span>` : ''}
          </div>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-7 whitespace-pre-line">${escapeHtml(summaryText)}</p>
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div>
              ${buyUrl ? `<a href="${escapeHtml(buyUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D2B27] hover:bg-[#16443d] dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-[#071917] text-sm font-extrabold rounded-2xl transition">${icon('external', 'w-4 h-4')}<span>اطلاعات بیشتر و تهیه کتاب</span></a>` : ''}
            </div>
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <span class="inline-flex items-center gap-1">${icon('eye', 'w-3.5 h-3.5')}<span id="views-book-${escapeHtml(b.id)}">${toFaNum(b.views || 0)}</span> بازدید</span>
              ${detailLinkHtml('book', b, 'صفحه‌ی کتاب')}
              ${shareBtnHtml('book', b)}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderContacts() {
  const el = document.getElementById('contactsList');
  // آیتم مخفی قالب سایت هیچ‌جا دیده نمی‌شود، حتی در مدیریت تماس‌ها.
  const items = (SITE_DATA.contacts || []).filter(c => !isSiteTemplateItem(c));
  if (!items.length) {
    el.innerHTML = '<p class="text-slate-400 text-sm col-span-full">هنوز راه ارتباطی ثبت نشده است. از دکمه «افزودن پست جدید» اضافه کنید.</p>';
    return;
  }
  el.innerHTML = items.map(c => {
    const url = safeUrl(c.url);
    const isDirect = url.startsWith('mailto:') || url.startsWith('tel:') || url.startsWith('sms:');
    const targetAttr = (!url || isDirect) ? '' : 'target="_blank" rel="noopener noreferrer"';
    return `
      <div class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(c) ? 'opacity-60 border-dashed' : ''} p-5 rounded-[24px] hover:border-emerald-500 flex flex-col justify-between gap-3 shadow-soft">
        ${isAdmin() ? `<div class="flex justify-end">${adminControlsHtml('contacts', c)}</div>` : ''}
        <a href="${escapeHtml(url || '#')}" ${targetAttr} class="flex items-center gap-4 group">
          <span class="w-12 h-12 rounded-2xl bg-[#F2F6F4] dark:bg-emerald-950 text-[#0D2B27] dark:text-emerald-300 group-hover:bg-emerald-400 group-hover:text-[#071917] flex items-center justify-center shrink-0 transition">${icon(getContactIconName(c), 'w-5 h-5')}</span>
          <div class="min-w-0">
            <div class="font-extrabold text-[#0D2B27] dark:text-white truncate">${escapeHtml(c.title)}</div>
            ${c.subtitle ? `<div class="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5 truncate">${escapeHtml(c.subtitle)}</div>` : ''}
          </div>
        </a>
      </div>
    `;
  }).join('');
}

function openImageLightbox(rawUrl, caption = '') {
  const url = safeUrl(rawUrl);
  if (!url) return;
  const modal = document.getElementById('imageLightboxModal');
  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCaption');
  if (!modal || !img) return;
  img.src = url;
  img.alt = caption || '';
  if (cap) cap.textContent = caption || '';
  modal.classList.remove('hidden');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal('imageLightboxModal');
  }
});

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

function handleLike(type, id, btn) {
  if (btn.dataset.liked) return;
  btn.dataset.liked = '1';
  btn.classList.add('heart-pop', 'ring-1', 'ring-rose-300', 'dark:ring-rose-700');
  const actionMap = { music: 'increment_music', poem: 'increment_poem', note: 'increment_note', video: 'increment_video' };
  const payload = { action: actionMap[type], id };
  if (type === 'music') payload.field = 'likes';
  apiPost(payload).then(res => {
    if (res.ok) btn.querySelector('span').textContent = toFaNum(res.count);
  });
}

async function submitComment(e, targetType, targetId) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = '...';
  const res = await apiPost({
    action: 'add_comment',
    target_type: targetType,
    target_id: targetId,
    name: form.name.value,
    comment: form.comment.value,
    website: form.website ? form.website.value : ''
  });
  if (res.ok) {
    form.reset();
    showToast('نظر شما ثبت شد و پس از تایید نمایش داده می‌شود.');
    if (isAdmin()) loadSiteData();
  } else {
    showToast(res.error || 'خطا در ثبت نظر', 'error');
  }
  btn.disabled = false; btn.textContent = 'ارسال';
}

async function submitContact(e) {
  e.preventDefault();
  const btn = document.getElementById('c_btn');
  const st = document.getElementById('c_status');
  const hp = document.getElementById('c_website');
  btn.disabled = true; btn.textContent = 'در حال ارسال...';
  const res = await apiPost({
    action: 'send_message',
    name: document.getElementById('c_name').value,
    email: document.getElementById('c_email').value,
    subject: document.getElementById('c_subject').value,
    message: document.getElementById('c_message').value,
    website: hp ? hp.value : ''
  });
  st.classList.remove('hidden');
  if (res.ok) {
    st.className = 'text-sm mt-2 text-emerald-600 font-bold';
    st.textContent = 'پیام شما با موفقیت ثبت شد.';
    document.getElementById('contactForm').reset();
    if (isAdmin()) loadSiteData();
  } else {
    st.className = 'text-sm mt-2 text-rose-600 font-bold';
    st.textContent = res.error || 'خطا در ارسال پیام.';
  }
  btn.disabled = false; btn.innerHTML = `${icon('send', 'w-4 h-4')}<span>ارسال پیام</span>`;
}

// پنل مدیریت
function openAdminModal() {
  EDITING_ITEM = null;
  resetAdminModalFeedback();
  document.getElementById('adm_modal_title').textContent = 'افزودن محتوای جدید';
  document.getElementById('adm_tabs_bar').classList.remove('hidden');
  document.getElementById('adm_btn').textContent = 'ذخیره و انتشار در سایت';

  const logged = isAdmin();
  document.getElementById('adminLoginView').classList.toggle('hidden', logged);
  document.getElementById('adminDashboardView').classList.toggle('hidden', !logged);
  if (logged) selectAdminTab(CURRENT_ADM_TAB === 'profile' ? 'music' : CURRENT_ADM_TAB);
  document.getElementById('adminModal').classList.remove('hidden');
}

function openEditModal(section, id) {
  const list = SITE_DATA[section] || [];
  const item = list.find(x => String(x.id) === String(id));
  if (!item) return;

  EDITING_ITEM = { section, item };
  CURRENT_ADM_TAB = section;
  resetAdminModalFeedback();
  document.getElementById('adm_modal_title').textContent = 'ویرایش محتوا';
  document.getElementById('adm_tabs_bar').classList.add('hidden');
  document.getElementById('adm_btn').textContent = 'ذخیره تغییرات';

  document.getElementById('adminLoginView').classList.add('hidden');
  document.getElementById('adminDashboardView').classList.remove('hidden');
  renderAdminFields(section, item);
  document.getElementById('adminModal').classList.remove('hidden');
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login_btn');
  const err = document.getElementById('login_err');
  const user = document.getElementById('login_user').value.trim();
  const pass = document.getElementById('login_pass').value;

  btn.disabled = true; btn.textContent = 'در حال بررسی...';
  err.classList.add('hidden');

  const res = await apiPost({ action: 'admin_login', admin_user: user, admin_key: pass });
  if (res.ok && res.token) {
    sessionStorage.setItem('adm_token', res.token);
    document.getElementById('login_pass').value = '';
    closeModal('adminModal');
    loadSiteData();
    showToast('خوش آمدید؛ پنل مدیریت فعال شد');
  } else {
    err.textContent = res.error || 'اطلاعات ورود اشتباه است';
    err.classList.remove('hidden');
  }
  btn.disabled = false; btn.textContent = 'ورود به پنل';
}

function adminLogout() {
  const token = getAdminToken();
  clearAdminSession();
  if (token) apiPost({ action: 'admin_logout', admin_token: token }).catch(() => {});
  closeModal('adminModal');
  const dashTab = document.getElementById('tab-dashboard');
  if (dashTab && dashTab.classList.contains('active')) switchTab('home');
  loadSiteData();
}

function selectAdminTab(tab) {
  CURRENT_ADM_TAB = tab;
  resetAdminModalFeedback();
  document.querySelectorAll('.adm-tab').forEach(btn => {
    const active = btn.dataset.admtab === tab;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.className = active
      ? 'adm-tab is-active px-3 py-2 rounded-xl bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917]'
      : 'adm-tab px-3 py-2 rounded-xl bg-[#F2F6F4] dark:bg-emerald-950/70';
  });
  renderAdminFields(tab, null);
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      data: reader.result.split(',')[1]
    });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function updateResumeFormLabels(type) {
  const roleLbl = document.getElementById('res_role_lbl');
  const roleInp = document.getElementById('res_role_inp');
  const orgLbl = document.getElementById('res_org_lbl');
  const orgInp = document.getElementById('res_org_inp');
  const descLbl = document.getElementById('res_desc_lbl');
  const imgWrap = document.getElementById('res_image_wrap');
  if (!roleLbl || !orgLbl) return;

  if (type === 'project') {
    roleLbl.textContent = 'عنوان پروژه';
    if (roleInp) roleInp.placeholder = 'مثلاً: طراحی سامانه پایش مصوبات';
    orgLbl.textContent = 'سفارش‌دهنده';
    if (orgInp) {
      orgInp.placeholder = 'مثلاً: معاونت علمی یا نام کارفرما (اختیاری)';
      orgInp.required = false;
    }
    if (descLbl) descLbl.textContent = 'شرح پروژه و دستاوردها';
    if (imgWrap) imgWrap.classList.remove('hidden');
  } else if (type === 'edu') {
    roleLbl.textContent = 'مقطع و رشته تحصیلی';
    if (roleInp) roleInp.placeholder = 'مثلاً: کارشناسی ارشد مهندسی هوافضا';
    orgLbl.textContent = 'نام دانشگاه / موسسه';
    if (orgInp) {
      orgInp.placeholder = 'مثلاً: دانشگاه تهران';
      orgInp.required = true;
    }
    if (descLbl) descLbl.textContent = 'توضیحات و دستاوردها';
    if (imgWrap) imgWrap.classList.add('hidden');
  } else {
    roleLbl.textContent = 'سمت / عنوان شغلی';
    if (roleInp) roleInp.placeholder = 'مثلاً: کارشناس ارشد حوزه ریاست';
    orgLbl.textContent = 'نام سازمان / شرکت';
    if (orgInp) {
      orgInp.placeholder = 'مثلاً: معاونت علمی، فناوری و اقتصاد دانش‌بنیان';
      orgInp.required = true;
    }
    if (descLbl) descLbl.textContent = 'شرح وظایف و دستاوردها';
    if (imgWrap) imgWrap.classList.add('hidden');
  }
}

function renderAdminFields(sec, item = null) {
  const c = document.getElementById('adm_fields');
  const isEdit = !!item;
  const val = k => (item && item[k] !== undefined) ? escapeHtml(item[k]) : '';
  const lbl = (t, el) => `<div><label class="block text-xs font-bold mb-1 text-slate-600 dark:text-emerald-200/80">${t}</label>${el}</div>`;
  const inp = (name, ph, req = true) => `<input name="${name}" value="${val(name)}" ${req?'required':''} placeholder="${ph}" class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900">`;
  const fileInp = (name, accept, req = false) => `<input type="file" name="${name}" accept="${accept}" ${req?'required':''} class="w-full px-3.5 py-2 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900 text-xs">`;
  const txt = (name, ph, rows = 4, req = true) => `<textarea name="${name}" rows="${rows}" ${req?'required':''} placeholder="${ph}" class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900">${val(name)}</textarea>`;

  if (sec === 'music') {
    c.innerHTML =
      lbl('نام قطعه موسیقی', inp('title', 'مثلاً: پاییز تهران')) +
      lbl(isEdit ? 'آپلود فایل صوتی جدید (گوگل درایو - اختیاری)' : 'آپلود فایل صوتی (گوگل درایو - زیر ۱۵ مگابایت)', fileInp('audio_file', 'audio/*', false)) +
      lbl('یا لینک مستقیم فایل MP3 (برای پخش بدون فیلترشکن، مثلاً /uploads/track.mp3)', inp('audio_url', '/uploads/track.mp3 یا https://...', false)) +
      lbl(isEdit ? 'آپلود تصویر کاور جدید (اختیاری)' : 'آپلود تصویر کاور (اختیاری)', fileInp('cover_file', 'image/*', false)) +
      lbl('عوامل و توضیحات (هر مورد را در یک خط جداگانه بنویسید)', txt('description', 'شعر: ...\nخواننده: ...\nآهنگسازی و تنظیم: ...', 5, false));
  } else if (sec === 'poems') {
    c.innerHTML =
      lbl('عنوان شعر', inp('title', 'مثلاً: سایه‌ای موهوم')) +
      lbl('متن کامل شعر', txt('content', 'ابیات یا متن شعر را اینجا بنویسید...', 6));
  } else if (sec === 'videos') {
    c.innerHTML =
      lbl('عنوان ویدیو', inp('title', 'مثلاً: اجرای زنده...')) +
      lbl(isEdit ? 'آپلود ویدیوی جدید (زیر ۲۵ مگابایت - اختیاری)' : 'آپلود فایل ویدیو (MP4 - زیر ۲۵ مگابایت)', fileInp('video_file', 'video/*', false)) +
      lbl('یا لینک مستقیم ویدیو / آپارات / یوتیوب / گوگل درایو', inp('video_url', 'https://www.aparat.com/v/...', false)) +
      lbl('توضیحات کوتاه', txt('description', 'توضیحی درباره این ویدیو...', 3, false));
  } else if (sec === 'notes') {
    c.innerHTML =
      lbl('عنوان یادداشت', inp('title', 'عنوان مطلب...')) +
      lbl('برچسب موضوعی', inp('tag', 'مدیریت، فناوری، شخصی...', false)) +
      lbl('خلاصه کوتاه', inp('summary', 'یک یا دو خط خلاصه...', false)) +
      lbl('متن کامل یادداشت', txt('content', 'متن کامل را اینجا بنویسید...', 6));
  } else if (sec === 'resume') {
    const curType = (item && item.type) ? item.type : 'work';
    c.innerHTML =
      lbl('نوع سابقه', `<select name="type" onchange="updateResumeFormLabels(this.value)" class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900"><option value="work" ${curType==='work'?'selected':''}>سابقه اجرایی</option><option value="edu" ${curType==='edu'?'selected':''}>تحصیلات</option><option value="project" ${curType==='project'?'selected':''}>پروژه</option></select>`) +
      `<div><label id="res_role_lbl" class="block text-xs font-bold mb-1 text-slate-600 dark:text-emerald-200/80">سمت / عنوان شغلی</label><input id="res_role_inp" name="role" value="${val('role')}" required placeholder="مثلاً: کارشناس ارشد حوزه ریاست" class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900"></div>` +
      `<div><label id="res_org_lbl" class="block text-xs font-bold mb-1 text-slate-600 dark:text-emerald-200/80">نام سازمان / شرکت</label><input id="res_org_inp" name="organization" value="${val('organization')}" required placeholder="مثلاً: معاونت علمی، فناوری و اقتصاد دانش‌بنیان" class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900"></div>` +
      lbl('بازه زمانی', inp('period', 'مثلاً: ۱۴۰۲ تاکنون', false)) +
      `<div id="res_image_wrap" class="space-y-3 ${curType==='project'?'':'hidden'}">` +
        lbl(isEdit ? 'آپلود تصویر جدید پروژه (اختیاری)' : 'آپلود تصویر پروژه (اختیاری)', fileInp('image_file', 'image/*', false)) +
        lbl('یا لینک تصویر پروژه (اختیاری)', inp('image_url', 'https://... یا /uploads/...', false)) +
      `</div>` +
      `<div><label id="res_desc_lbl" class="block text-xs font-bold mb-1 text-slate-600 dark:text-emerald-200/80">شرح وظایف و دستاوردها</label><textarea id="res_desc_inp" name="description" rows="4" placeholder="توضیحات..." class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900">${val('description')}</textarea></div>`;
    updateResumeFormLabels(curType);
  } else if (sec === 'book') {
    c.innerHTML =
      lbl('نام کتاب', inp('title', 'عنوان کتاب...')) +
      lbl('ناشر', inp('publisher', 'انتشارات جهاد دانشگاهی دانشگاه تهران', false)) +
      lbl('سال انتشار', inp('year', 'مثلاً: ۱۴۰۴', false)) +
      lbl(isEdit ? 'آپلود تصویر جلد جدید (اختیاری)' : 'آپلود تصویر جلد کتاب', fileInp('cover_file', 'image/*', false)) +
      lbl('لینک صفحه کتاب در سایت ناشر (اختیاری)', inp('buy_url', 'https://...', false)) +
      lbl('معرفی و خلاصه کتاب', txt('summary', 'توضیحات کتاب...', 5));
  } else if (sec === 'profile') {
    c.innerHTML =
      lbl('نام و عنوان اصلی', inp('name', 'سید اسماعیل ربانی')) +
      lbl('متن بیوگرافی کوتاه', txt('bio', 'معرفی کوتاه شما...', 3)) +
      lbl('تگ‌ها (هر تگ را در یک خط جداگانه بنویسید)', txt('tags', 'تحلیل داده...\nهماهنگی پروژه‌ها...', 4, false)) +
      lbl('آپلود عکس پروفایل جدید (اختیاری)', fileInp('avatar_file', 'image/*', false)) +
      lbl('آپلود فایل PDF رزومه (اختیاری)', fileInp('resume_pdf_file', 'application/pdf', false));
  } else if (sec === 'contacts') {
    c.innerHTML =
      lbl('عنوان راه ارتباطی', inp('title', 'مثلاً: لینکدین، ایمیل، تلگرام، اینستاگرام')) +
      lbl('توضیح کوتاه (اختیاری)', inp('subtitle', 'مثلاً: شبکه حرفه‌ای و سوابق', false)) +
      lbl('لینک یا آدرس', inp('url', 'https://... یا mailto:info@esmaeilrabbani.ir یا tel:+98912...')) +
      lbl('آیکون متنی (اختیاری)', inp('icon', 'اختیاری', false));
  }
}

async function submitAdminItem(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('adm_btn');
  const st = document.getElementById('adm_status');
  const pWrap = document.getElementById('adm_progress_wrap');
  const pBar = document.getElementById('adm_progress_bar');
  const pPct = document.getElementById('adm_progress_pct');
  const pTxt = document.getElementById('adm_progress_text');
  const fd = new FormData(form);

  const isEdit = !!EDITING_ITEM;
  const payload = {
    action: CURRENT_ADM_TAB === 'profile' ? 'admin_edit_profile' : (isEdit ? 'admin_edit_item' : 'admin_add_item'),
    section: CURRENT_ADM_TAB
  };

  if (isEdit && CURRENT_ADM_TAB !== 'profile') {
    payload.id = EDITING_ITEM.item.id;
  } else if (!isEdit) {
    payload.date = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());
  }

  btn.disabled = true;
  btn.textContent = 'لطفاً صبر کنید...';
  st.classList.add('hidden');
  pWrap.classList.remove('hidden');

  let pct = 10;
  pBar.style.width = pct + '%';
  pPct.textContent = pct + '%';
  pTxt.textContent = 'در حال آماده‌سازی فایل‌ها...';

  let timer = null;
  try {
    for (const [k, v] of fd.entries()) {
      if (v instanceof File) {
        if (v.size > 0) payload[k] = await fileToBase64(v);
      } else {
        payload[k] = v;
      }
    }

    pct = 25;
    pBar.style.width = pct + '%';
    pPct.textContent = pct + '%';
    pTxt.textContent = 'در حال آپلود و ذخیره در سرور...';

    timer = setInterval(() => {
      if (pct < 90) {
        pct += Math.max(1, Math.round((90 - pct) / 6));
        pBar.style.width = pct + '%';
        pPct.textContent = pct + '%';
      }
    }, 400);

    const res = await adminPost(payload);
    clearInterval(timer);

    pBar.style.width = '100%';
    pPct.textContent = '100%';
    pTxt.textContent = 'تکمیل شد!';

    st.classList.remove('hidden');
    if (res.ok) {
      st.className = 'text-center text-xs text-emerald-600 font-bold';
      st.textContent = isEdit ? 'تغییرات با موفقیت ذخیره شد!' : 'محتوا با موفقیت ثبت و منتشر شد!';
      form.reset();
      setTimeout(() => {
        st.classList.add('hidden');
        pWrap.classList.add('hidden');
        closeModal('adminModal');
        loadSiteData();
      }, 900);
    } else {
      st.className = 'text-center text-xs text-rose-600 font-bold';
      st.textContent = res.error || 'خطا در ذخیره اطلاعات';
    }
  } catch (err) {
    if (timer) clearInterval(timer);
    st.classList.remove('hidden');
    st.className = 'text-center text-xs text-rose-600 font-bold';
    st.textContent = 'خطا در ارتباط با سرور (مجدد تلاش کنید)';
  }

  btn.disabled = false;
  btn.textContent = isEdit ? 'ذخیره تغییرات' : 'ذخیره و انتشار در سایت';
}

// ================= افکت‌های طراحی: ظاهرشدن محو، نور دنبال‌کننده، شمارنده =================
// ایده‌ها از Magic UI (blur-fade، magic-card، number-ticker) با CSS/JS خالص بازسازی شده‌اند.
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)');
let designEffectsReady = false;
let revealObserver = null;
let tickerObserver = null;
let designScanQueued = false;
const revealedKeys = new Set();

function revealKey(el, indexInParent) {
  if (el.id) return 'id:' + el.id;
  const parentId = el.parentElement && el.parentElement.id ? el.parentElement.id : '';
  const heading = el.querySelector('h3, h2');
  return parentId + ':' + indexInParent + ':' + (heading ? heading.textContent.trim().slice(0, 48) : '');
}

function markRevealed(el) {
  el.classList.add('is-revealed');
  const delay = Number(el.dataset.revealDelay || 0);
  window.setTimeout(() => {
    el.classList.add('reveal-done');
    el.style.removeProperty('--reveal-delay');
  }, 780 + delay);
}

function animateTicker(el) {
  if (el.dataset.tickerDone || el.dataset.tickerRunning) return;
  const target = Number(el.dataset.count);
  if (!Number.isFinite(target)) return;
  if (REDUCED_MOTION.matches || target === 0) {
    el.textContent = toFaNum(target);
    el.dataset.tickerDone = '1';
    return;
  }
  el.dataset.tickerRunning = '1';
  const duration = 850;
  let start = null;
  const step = (now) => {
    if (!el.isConnected) return;
    if (start === null) start = now;
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = toFaNum(Math.round(target * eased));
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = toFaNum(target);
      delete el.dataset.tickerRunning;
      el.dataset.tickerDone = '1';
    }
  };
  requestAnimationFrame(step);
}

function scanDesignEffects() {
  designScanQueued = false;
  const cards = document.querySelectorAll('.bento-card, .word-marquee');
  const perParent = new Map();
  cards.forEach((el) => {
    if (!el.classList.contains('music-shelf') && !el.classList.contains('word-marquee')) el.classList.add('spotlight-card');
    if (el.dataset.revealBound) return;
    el.dataset.revealBound = '1';
    const parent = el.parentElement;
    const indexInParent = perParent.get(parent) || 0;
    perParent.set(parent, indexInParent + 1);
    const key = revealKey(el, indexInParent);
    el.dataset.revealKey = key;
    if (REDUCED_MOTION.matches || !revealObserver || revealedKeys.has(key)) {
      el.classList.add('reveal-init', 'is-revealed', 'reveal-done');
      revealedKeys.add(key);
      return;
    }
    const delay = Math.min(indexInParent * 70, 350);
    el.dataset.revealDelay = String(delay);
    el.style.setProperty('--reveal-delay', delay + 'ms');
    el.classList.add('reveal-init');
    revealObserver.observe(el);
  });

  document.querySelectorAll('.stat-ticker').forEach((el) => {
    if (el.dataset.tickerBound) return;
    el.dataset.tickerBound = '1';
    if (REDUCED_MOTION.matches || !tickerObserver) animateTicker(el);
    else tickerObserver.observe(el);
  });
}

function queueDesignScan() {
  if (designScanQueued) return;
  designScanQueued = true;
  requestAnimationFrame(scanDesignEffects);
}


/* نشانگر لغزان کنترل‌های سگمنتی شیشه‌ای (زیرتب‌ها و فیلتر نظرات) */
function updateSegmentedIndicators() {
  document.querySelectorAll('.segmented').forEach((wrap) => {
    let ind = wrap.querySelector(':scope > .seg-indicator');
    if (!ind) {
      ind = document.createElement('span');
      ind.className = 'seg-indicator';
      ind.setAttribute('aria-hidden', 'true');
      wrap.prepend(ind);
    }
    const active = wrap.querySelector('button.is-active');
    if (!active || !active.offsetWidth || wrap.offsetParent === null) {
      ind.style.opacity = '0';
      return;
    }
    ind.style.width = active.offsetWidth + 'px';
    ind.style.height = active.offsetHeight + 'px';
    ind.style.transform = 'translate(' + active.offsetLeft + 'px,' + active.offsetTop + 'px)';
    ind.style.left = '0';
    ind.style.top = '0';
    ind.style.opacity = '1';
  });
}
window.addEventListener('resize', () => requestAnimationFrame(updateSegmentedIndicators));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateSegmentedIndicators);

function initDesignEffects() {
  if (designEffectsReady) return;
  designEffectsReady = true;

  if ('IntersectionObserver' in window && !REDUCED_MOTION.matches) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealObserver.unobserve(entry.target);
        if (entry.target.dataset.revealKey) revealedKeys.add(entry.target.dataset.revealKey);
        markRevealed(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    tickerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        tickerObserver.unobserve(entry.target);
        animateTicker(entry.target);
      });
    }, { threshold: 0.4 });
  }

  // نور طلایی دنبال‌کننده روی کارت‌ها، فقط با موس/قلم دقیق
  if (FINE_POINTER.matches && !REDUCED_MOTION.matches) {
    let spotlightFrame = null;
    let lastEvent = null;
    document.addEventListener('pointermove', (event) => {
      lastEvent = event;
      if (spotlightFrame) return;
      spotlightFrame = requestAnimationFrame(() => {
        spotlightFrame = null;
        const card = lastEvent.target.closest && lastEvent.target.closest('.spotlight-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (lastEvent.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (lastEvent.clientY - rect.top) + 'px');
      });
    }, { passive: true });
    document.addEventListener('pointerout', (event) => {
      const card = event.target.closest && event.target.closest('.spotlight-card');
      if (card && !card.contains(event.relatedTarget)) {
        card.style.setProperty('--mx', '-999px');
        card.style.setProperty('--my', '-999px');
      }
    }, { passive: true });
  }

  // کارت‌ها با هر رندر دوباره ساخته می‌شوند؛ ناظر تغییرات آن‌ها را دوباره می‌بندد
  if ('MutationObserver' in window && document.body) {
    new MutationObserver(queueDesignScan).observe(document.body, { childList: true, subtree: true });
  }
  scanDesignEffects();
  requestAnimationFrame(updateSegmentedIndicators);
}

const initialHash = window.location.hash.replace('#', '');
const [initialTab, initialSub] = initialHash.split('/');
if (initialTab && !window.location.search.includes('type=')) {
  if (initialTab === 'art' && initialSub) CURRENT_ART_SUB = initialSub;
  switchTab(initialTab, false);
  if (initialTab === 'art' && initialSub) switchArtSubTab(initialSub);
} else if (!window.location.search.includes('type=')) switchTab('home', false);
initDesignEffects();
syncTemplatePicker();
hydrateInitialData();
loadSiteData();
