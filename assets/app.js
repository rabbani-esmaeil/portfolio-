const API_URL = "https://script.google.com/macros/s/AKfycbymm-pXFjkeSM4dLrL9VOTdf8ii4b2J7py4qZY_A9RA1AG1usrYVms5v6rlyMGmxL9OZQ/exec";
const CACHE_KEY = "esi_site_cache_v1";

let SITE_DATA = {
  resume: [], music: [], poems: [], videos: [], notes: [], book: [], contacts: [],
  comments: [], pending_comments: [], all_comments: [], messages: [],
  daily_stats: [], stats: [], profile: {}
};
let CURRENT_ADM_TAB = 'music';
let CURRENT_ART_SUB = 'music';
let CURRENT_RESUME_FILTER = 'all';
let CURRENT_DASH_COMMENT_FILTER = 'all';
let EDITING_ITEM = null;
let CHART_DAILY = null;
let CHART_ENGAGE = null;
const VIEWED_ITEMS = new Set();

// پاک‌سازی کلیدهای قدیمی نشست در صورت وجود
sessionStorage.removeItem('adm_user');
sessionStorage.removeItem('adm_key');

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
  if (/^(https?:\/\/|mailto:|tel:|sms:|\/|uploads\/)/i.test(u)) return u;
  return '';
}

function updateLockIcon() {
  const logged = isAdmin();
  const iconDesk = document.getElementById('adminLockIcon');
  const textDesk = document.getElementById('adminLockText');
  const btnMob = document.getElementById('adminLockBtnMob');
  const addBtn = document.getElementById('adminAddBtn');
  const addBtnMob = document.getElementById('adminAddBtnMob');
  const dashBtn = document.getElementById('adminDashboardBtn');
  const cmtBadge = document.getElementById('pendingCommentsBadge');
  const contactMsgBadge = document.getElementById('contactMsgBadge');

  if (iconDesk) iconDesk.textContent = logged ? '🔓' : '🔒';
  if (textDesk) textDesk.textContent = logged ? 'خروج' : 'مدیریت';
  if (btnMob) btnMob.textContent = logged ? '🔓' : '🔒';
  if (addBtn) addBtn.classList.toggle('hidden', !logged);
  if (addBtnMob) addBtnMob.classList.toggle('hidden', !logged);
  if (dashBtn) dashBtn.classList.toggle('hidden', !logged);

  if (cmtBadge) {
    const cnt = (SITE_DATA.pending_comments || []).length;
    cmtBadge.textContent = cnt;
    cmtBadge.classList.toggle('hidden', !logged || cnt === 0);
  }
  if (contactMsgBadge) {
    const mCnt = (SITE_DATA.messages || []).length;
    contactMsgBadge.textContent = mCnt;
    contactMsgBadge.classList.toggle('hidden', !logged || mCnt === 0);
  }
}

function handleLockClick() {
  if (isAdmin()) {
    if (confirm('آیا می‌خواهید از پنل مدیریت سایت خارج شوید؟')) {
      adminLogout();
    }
  } else {
    openAdminModal();
  }
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  const dashTab = document.getElementById('tab-dashboard');
  if (dashTab && dashTab.classList.contains('active')) renderDashboardCharts();
}

function switchTab(tabName, updateHash = true) {
  const validTabs = ['resume', 'art', 'notes', 'book', 'contact', 'dashboard'];
  if (!validTabs.includes(tabName)) tabName = 'resume';
  if (tabName === 'dashboard' && !isAdmin()) tabName = 'resume';

  document.querySelectorAll('.tab-section').forEach(el => el.classList.remove('active'));
  const targetEl = document.getElementById('tab-' + tabName);
  if (targetEl) targetEl.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabName;
    const hiddenCls = (btn.id === 'adminDashboardBtn' && !isAdmin()) ? 'hidden ' : '';
    btn.className = hiddenCls + (isActive
      ? 'nav-btn shrink-0 relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-emerald-400 text-[#071917] font-extrabold shadow-sm transition'
      : 'nav-btn shrink-0 relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-emerald-50/80 hover:bg-white/10 hover:text-white transition');
  });
  if (tabName === 'dashboard') renderDashboard();
  if (updateHash) history.replaceState(null, '', window.location.pathname + '#' + tabName);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchArtSubTab(subName) {
  const validSubs = ['music', 'poems', 'videos'];
  if (!validSubs.includes(subName)) subName = 'music';
  CURRENT_ART_SUB = subName;

  document.querySelectorAll('.art-sub-panel').forEach(el => el.classList.remove('active'));
  const panel = document.getElementById('art-sub-' + subName);
  if (panel) panel.classList.add('active');

  document.querySelectorAll('.art-sub-btn').forEach(btn => {
    const active = btn.dataset.artsub === subName;
    btn.className = active
      ? 'art-sub-btn inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917] shadow-sm transition'
      : 'art-sub-btn inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70 text-slate-700 dark:text-emerald-100 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60 transition';
    const badge = btn.querySelector('span[id^="artCnt-"]');
    if (badge) {
      badge.className = active
        ? 'px-2 py-0.5 rounded-full text-[11px] bg-white/20 dark:bg-black/15'
        : 'px-2 py-0.5 rounded-full text-[11px] bg-black/5 dark:bg-white/10';
    }
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatDate(d) {
  if (!d) return '';
  return String(d).split('T')[0];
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

async function apiPost(payload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

async function adminPost(payload) {
  const res = await apiPost({ ...payload, admin_token: getAdminToken() });
  if (res && res.unauthorized) {
    clearAdminSession();
    updateLockIcon();
    alert(res.error || 'نشست مدیریت منقضی شده است؛ لطفاً مجدد وارد شوید.');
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
      if (el) el.textContent = res.count;
      const item = (SITE_DATA[section] || []).find(x => String(x.id) === String(id));
      if (item) item.views = res.count;
    }
  }).catch(() => {});
}

function showShareToast(msg) {
  const toast = document.getElementById('shareToast');
  if (!toast) return;
  toast.textContent = msg || '✅ لینک مستقیم این مطلب کپی شد!';
  toast.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add('hidden'), 2400);
}

async function sharePost(section, id, title) {
  const shareUrl = `${window.location.origin}${window.location.pathname}?type=${encodeURIComponent(section)}&id=${encodeURIComponent(id)}`;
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
    showShareToast('✅ لینک مستقیم این مطلب کپی شد!');
  } catch (e) {
    prompt('لینک مستقیم این مطلب را کپی کنید:', shareUrl);
  }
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

  const tabMap = { music: 'art', poems: 'art', videos: 'art', notes: 'notes', book: 'book' };
  const targetTab = tabMap[type];
  if (!targetTab) return;

  switchTab(targetTab, false);
  if (targetTab === 'art') switchArtSubTab(type);
  trackItemView(type, id);

  setTimeout(() => {
    const card = document.getElementById(`post-${type}-${id}`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('ring-2', 'ring-emerald-500', 'ring-offset-2', 'dark:ring-offset-[#071614]');
      setTimeout(() => card.classList.remove('ring-2', 'ring-emerald-500', 'ring-offset-2', 'dark:ring-offset-[#071614]'), 4000);
    }
    if (type === 'notes') openNoteModal(id);
  }, 250);
}

function savePublicCache(data) {
  try {
    const publicSnapshot = {
      resume: data.resume || [],
      music: data.music || [],
      poems: data.poems || [],
      notes: data.notes || [],
      book: data.book || [],
      videos: data.videos || [],
      contacts: data.contacts || [],
      comments: data.comments || [],
      stats: data.stats || [],
      profile: data.profile || {}
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(publicSnapshot));
  } catch (e) { /* ignore storage quota errors */ }
}

function hydrateInitialData() {
  let initial = null;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) initial = JSON.parse(cached);
  } catch (e) { /* ignore invalid cache */ }

  if (!initial && window.__INITIAL_SITE_DATA__) {
    initial = window.__INITIAL_SITE_DATA__;
  }

  if (initial && (initial.resume?.length || initial.music?.length || initial.profile?.name)) {
    SITE_DATA = { ...SITE_DATA, ...initial };
    renderAll();
    handleDeepLink();
    const lb = document.getElementById('loadingBar');
    if (lb) lb.classList.add('hidden');
  }
}

function updateViewsDisplay(count) {
  const vSide = document.getElementById('viewsCountSide');
  const vFoot = document.getElementById('viewsCount');
  if (vFoot) vFoot.textContent = count;
  if (vSide) vSide.textContent = count;
}

async function loadSiteData() {
  try {
    let json;
    if (isAdmin()) {
      json = await adminPost({ action: 'admin_get_data' });
      if (json && json.unauthorized) {
        const res = await fetch(API_URL);
        json = await res.json();
      }
    } else {
      const res = await fetch(API_URL);
      json = await res.json();
    }

    if (json && json.ok && json.data) {
      SITE_DATA = json.data;
      if (!isAdmin()) savePublicCache(json.data);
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

function renderArtFiltered() {
  renderMusic();
  renderPoems();
  renderVideos();
}

// ================= داشبورد مدیریت =================
function getCommentTargetInfo(c) {
  const map = {
    music: { list: SITE_DATA.music || [], label: '🎵 موزیک', tab: 'art', sub: 'music', domSection: 'music' },
    poem: { list: SITE_DATA.poems || [], label: '✍️ شعر', tab: 'art', sub: 'poems', domSection: 'poems' },
    video: { list: SITE_DATA.videos || [], label: '🎬 ویدیو', tab: 'art', sub: 'videos', domSection: 'videos' },
    note: { list: SITE_DATA.notes || [], label: '📝 یادداشت', tab: 'notes', sub: null, domSection: 'notes' }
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
    { icon: '👁️', title: 'بازدید کل', val: totalViews, sub: 'مجموع بازدید سایت', dark: true },
    { icon: '🎧', title: 'پخش موزیک', val: totalPlays, sub: `${(SITE_DATA.music || []).length} قطعه`, dark: false },
    { icon: '❤️', title: 'مجموع لایک‌ها', val: totalLikes, sub: 'موزیک، شعر، ویدیو و یادداشت', dark: false },
    { icon: '💬', title: 'کل نظرات', val: allComments.length, sub: pendingCnt ? `${pendingCnt} در انتظار تایید` : 'همه بررسی شده', dark: false },
    { icon: '📩', title: 'پیام‌های تماس', val: msgCnt, sub: 'در تب ارتباط با من', dark: false, onclick: "switchTab('contact')" },
    { icon: '📄', title: 'دانلود رزومه', val: pdfDownloads, sub: 'کلیک روی PDF رزومه', dark: false }
  ];

  document.getElementById('dashKpiGrid').innerHTML = kpis.map(k => `
    <div ${k.onclick ? `onclick="${k.onclick}"` : ''} class="bento-card ${k.onclick ? 'cursor-pointer' : ''} rounded-[24px] p-5 shadow-sm border ${k.dark
      ? 'bg-[#0D2B27] text-white border-emerald-800/60'
      : 'bg-white dark:bg-[#0E2421] text-slate-800 dark:text-white border-[#DCE7E2] dark:border-emerald-900/60'}">
      <div class="flex items-center justify-between text-xs ${k.dark ? 'text-emerald-200/80' : 'text-slate-500 dark:text-emerald-200/60'} mb-2">
        <span>${k.title}</span>
        <span class="w-8 h-8 rounded-xl ${k.dark ? 'bg-white/10' : 'bg-[#F2F6F4] dark:bg-emerald-950'} flex items-center justify-center text-base">${k.icon}</span>
      </div>
      <div class="text-2xl font-extrabold ${k.dark ? 'text-emerald-300' : 'text-[#0D2B27] dark:text-white'}">${k.val.toLocaleString('fa-IR')}</div>
      <div class="text-[11px] ${k.dark ? 'text-emerald-100/70' : 'text-slate-400'} mt-1">${k.sub}</div>
    </div>
  `).join('');

  const combined = [
    ...(SITE_DATA.music || []).map(x => ({ id: x.id, domSection: 'music', type: '🎵 موزیک', title: x.title, score: (Number(x.views)||0) + (Number(x.plays)||0)*2 + (Number(x.likes)||0)*3, meta: `👁️ ${x.views||0} • 🎧 ${x.plays||0} • ❤️ ${x.likes||0}`, tab: 'art', sub: 'music' })),
    ...(SITE_DATA.poems || []).map(x => ({ id: x.id, domSection: 'poems', type: '✍️ شعر', title: x.title, score: (Number(x.views)||0) + (Number(x.likes)||0)*3, meta: `👁️ ${x.views||0} • ❤️ ${x.likes||0}`, tab: 'art', sub: 'poems' })),
    ...(SITE_DATA.videos || []).map(x => ({ id: x.id, domSection: 'videos', type: '🎬 ویدیو', title: x.title, score: (Number(x.views)||0) + (Number(x.likes)||0)*3, meta: `👁️ ${x.views||0} • ❤️ ${x.likes||0}`, tab: 'art', sub: 'videos' })),
    ...(SITE_DATA.notes || []).map(x => ({ id: x.id, domSection: 'notes', type: '📝 یادداشت', title: x.title, score: (Number(x.views)||0) + (Number(x.likes)||0)*3, meta: `👁️ ${x.views||0} • ❤️ ${x.likes||0}`, tab: 'notes', sub: null })),
    ...(SITE_DATA.book || []).map(x => ({ id: x.id, domSection: 'book', type: '📚 کتاب', title: x.title, score: (Number(x.views)||0), meta: `👁️ ${x.views||0} بازدید`, tab: 'book', sub: null }))
  ].sort((a, b) => b.score - a.score).slice(0, 6);

  document.getElementById('dashTopContent').innerHTML = combined.length
    ? combined.map((item, i) => `
      <div onclick="focusPost('${item.tab}', ${item.sub ? `'${item.sub}'` : 'null'}, '${item.domSection}', '${escapeHtml(item.id)}')" class="cursor-pointer flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border border-[#DCE7E2] dark:border-emerald-900/60 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-7 h-7 rounded-xl bg-[#0D2B27] dark:bg-emerald-400 text-white dark:text-[#071917] font-extrabold text-xs flex items-center justify-center shrink-0">${i + 1}</span>
          <div class="truncate">
            <div class="font-bold truncate">${escapeHtml(item.title)}</div>
            <div class="text-[11px] text-slate-500">${item.type}</div>
          </div>
        </div>
        <span class="text-xs font-bold text-slate-600 dark:text-emerald-200 shrink-0">${item.meta}</span>
      </div>
    `).join('')
    : '<p class="text-slate-400 text-xs">هنوز داده‌ای برای رتبه‌بندی وجود ندارد.</p>';

  renderDashboardCharts();
  renderDashboardComments();
}

function renderDashboardCharts() {
  if (typeof Chart === 'undefined') return;
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#a7f3d0' : '#475569';
  const gridColor = isDark ? 'rgba(52,211,153,0.1)' : 'rgba(13,43,39,0.08)';

  const daily = SITE_DATA.daily_stats || [];
  const labels = daily.length ? daily.map(d => formatDate(d.date).slice(5)) : ['امروز'];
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
    btn.className = active
      ? 'cfilter-btn px-3.5 py-1.5 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917]'
      : 'cfilter-btn px-3.5 py-1.5 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70';
  });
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
            <span class="px-2.5 py-0.5 rounded-full font-bold ${approved ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'}">${approved ? '✅ منتشرشده' : '⏳ در انتظار تایید'}</span>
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
              <span>↩️ پاسخ شما:</span>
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
              <button type="submit" class="px-3 py-1 rounded-xl bg-[#0D2B27] dark:bg-emerald-400 text-white dark:text-[#071917] text-xs font-bold">💾 ذخیره پاسخ و انتشار</button>
            </div>
          </form>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button onclick="toggleReplyBox('${escId}')" class="px-3 py-1 rounded-xl bg-white dark:bg-emerald-950 border border-[#DCE7E2] dark:border-emerald-900 text-[#0D2B27] dark:text-emerald-300 text-xs font-bold">${hasReply ? '✏️ ویرایش پاسخ' : '↩️ پاسخ'}</button>
          ${!approved
            ? `<button onclick="moderateComment('${escId}', 'approve')" class="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">✅ تایید و انتشار</button>`
            : `<button onclick="moderateComment('${escId}', 'unapprove')" class="px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-bold">⏸️ لغو تایید</button>`}
          <button onclick="moderateComment('${escId}', 'delete')" class="px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold">🗑️ حذف</button>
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
  } else {
    alert(res.error || 'خطا در ذخیره پاسخ');
    btn.disabled = false;
    btn.textContent = '💾 ذخیره پاسخ و انتشار';
  }
}

async function moderateComment(id, mode) {
  if (mode === 'delete' && !confirm('این نظر به‌صورت دائمی حذف شود؟')) return;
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
    alert(res.error || 'خطا در انجام عملیات');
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
  const pdfUrl = safeUrl(p.resume_pdf_url);
  if (pdfBtn) {
    if (pdfUrl) {
      pdfBtn.href = pdfUrl;
      pdfBtn.classList.remove('hidden');
    } else {
      pdfBtn.classList.add('hidden');
    }
  }
  if (p.tags) {
    const list = String(p.tags).split('\n').map(t => t.trim()).filter(Boolean);
    document.getElementById('hero_tags').innerHTML = list
      .map(t => `<span class="px-3 py-1 rounded-full bg-white/10 border border-white/10 backdrop-blur">${escapeHtml(t)}</span>`)
      .join('');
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
  document.getElementById('adm_modal_title').textContent = '✏️ ویرایش معرفی، عکس و PDF رزومه';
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
  if (cntEl) cntEl.textContent = list.length;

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
          ${email ? `<a href="mailto:${escapeHtml(email)}?subject=${encodeURIComponent('پاسخ: ' + subject)}" class="px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold">✉️ پاسخ</a>` : ''}
          <button onclick="deleteAdminMessage(${idx})" class="px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold">🗑️ حذف</button>
        </div>
      </div>
    `;
  }).join('');
}

async function deleteAdminMessage(idx) {
  if (!confirm('این پیام به‌صورت دائمی حذف شود؟')) return;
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
    alert(res.error || 'خطا در حذف پیام');
  }
}

function adminControlsHtml(section, item) {
  if (!isAdmin()) return '';
  const escId = escapeHtml(item.id);
  const arch = isArchived(item);
  return `
    <div class="flex flex-wrap items-center gap-1">
      ${arch ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-emerald-950 text-slate-600 dark:text-emerald-300 font-bold">آرشیوشده</span>` : ''}
      <button onclick="moveItem('${section}', '${escId}', 'up')" title="انتقال به قبل" class="text-xs px-1.5 py-1 rounded-lg bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100">⬆️</button>
      <button onclick="moveItem('${section}', '${escId}', 'down')" title="انتقال به بعد" class="text-xs px-1.5 py-1 rounded-lg bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100">⬇️</button>
      <button onclick="openEditModal('${section}', '${escId}')" title="ویرایش" class="text-xs px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 font-bold">✏️</button>
      <button onclick="toggleArchiveItem('${section}', '${escId}')" title="${arch ? 'خروج از آرشیو و انتشار' : 'آرشیو (مخفی کردن)'}" class="text-xs px-2 py-1 rounded-lg ${arch ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-emerald-950 text-slate-700 dark:text-slate-200'} font-bold">${arch ? '👁️' : '📦'}</button>
      <button onclick="deleteItem('${section}', '${escId}')" title="حذف دائمی" class="text-xs px-2 py-1 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 font-bold">🗑️</button>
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
  if (!res.ok) { alert(res.error || 'خطا در تغییر ترتیب'); loadSiteData(); }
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
    alert(res.error || 'خطا در تغییر وضعیت آرشیو');
  }
}

async function deleteItem(section, id) {
  if (!confirm('آیا از حذف دائمی این مورد مطمئن هستید؟ این عمل قابل بازگشت نیست.')) return;
  const res = await adminPost({ action: 'admin_delete_item', section, id });
  if (res.ok) {
    SITE_DATA[section] = (SITE_DATA[section] || []).filter(x => String(x.id) !== String(id));
    renderAll();
  } else {
    alert(res.error || 'خطا در حذف آیتم');
  }
}

function filterResume(type) {
  CURRENT_RESUME_FILTER = type;
  document.querySelectorAll('.rfilter-btn').forEach(btn => {
    const active = btn.dataset.rfilter === type;
    btn.className = active
      ? 'rfilter-btn px-3.5 py-1.5 rounded-full bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917] transition'
      : 'rfilter-btn px-3.5 py-1.5 rounded-full bg-[#F2F6F4] dark:bg-emerald-950/70 text-slate-600 dark:text-emerald-100 hover:bg-emerald-100/70 transition';
  });
  renderResume();
}

function renderResume() {
  const el = document.getElementById('resumeList');
  let items = SITE_DATA.resume || [];
  if (CURRENT_RESUME_FILTER !== 'all') items = items.filter(i => (i.type || 'work') === CURRENT_RESUME_FILTER);
  if (!items.length) { el.innerHTML = '<p class="text-slate-400 text-sm">موردی در این دسته‌بندی ثبت نشده است.</p>'; return; }

  const styles = {
    work: { icon: '💼', dot: 'bg-[#0D2B27] dark:bg-emerald-400', border: 'border-r-4 border-r-[#0D2B27] dark:border-r-emerald-400', badge: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' },
    edu: { icon: '🎓', dot: 'bg-emerald-600', border: 'border-r-4 border-r-emerald-600', badge: 'bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300' },
    project: { icon: '🚀', dot: 'bg-teal-500', border: 'border-r-4 border-r-teal-500', badge: 'bg-slate-100 dark:bg-emerald-900/60 text-slate-700 dark:text-emerald-200' }
  };

  el.innerHTML = items.map(item => {
    const st = styles[item.type] || styles.work;
    const archCls = isArchived(item) ? 'opacity-60 border-dashed' : '';
    return `
      <div class="bento-card relative bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${st.border} ${archCls} rounded-[24px] p-5 shadow-sm hover:shadow-md">
        <span class="absolute -right-[33px] top-6 w-4 h-4 rounded-full ${st.dot} ring-4 ring-[#F2F6F4] dark:ring-[#071614]"></span>
        <div class="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div>
            <h4 class="font-extrabold text-base md:text-lg flex items-center gap-2 text-[#0D2B27] dark:text-white">${st.icon} ${escapeHtml(item.role)}</h4>
            <div class="text-sm text-slate-600 dark:text-emerald-100/80 font-medium mt-0.5">${escapeHtml(item.organization)}</div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${item.period ? `<span class="text-xs px-3 py-1 rounded-full ${st.badge} font-bold">${escapeHtml(item.period)}</span>` : ''}
            ${adminControlsHtml('resume', item)}
          </div>
        </div>
        ${item.description ? `<p class="text-sm text-slate-600 dark:text-slate-300 leading-7 whitespace-pre-line mt-3 pt-3 border-t border-[#EDF3F0] dark:border-emerald-900/50">${escapeHtml(item.description)}</p>` : ''}
      </div>
    `;
  }).join('');
}

function renderCommentsBox(targetType, targetId) {
  const list = (SITE_DATA.comments || []).filter(c => c.target_type === targetType && String(c.target_id) === String(targetId));
  const itemsHtml = list.length
    ? list.map(c => `
      <div class="bg-[#F2F6F4] dark:bg-[#071614] p-3 rounded-xl text-xs space-y-1.5 border border-[#E3EDE8] dark:border-emerald-900/40">
        <div><span class="font-bold text-[#0D2B27] dark:text-emerald-400">${escapeHtml(c.name)}:</span> ${escapeHtml(c.comment)}</div>
        ${c.reply ? `
          <div class="mr-3 pr-2.5 py-1.5 border-r-2 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 rounded-l-lg text-[11px]">
            <span class="font-bold text-emerald-800 dark:text-emerald-300">↩️ پاسخ اسماعیل ربانی:</span>
            <span class="text-slate-700 dark:text-slate-200 whitespace-pre-line">${escapeHtml(c.reply)}</span>
          </div>
        ` : ''}
      </div>
    `).join('')
    : '<p class="text-xs text-slate-400">اولین نفری باشید که نظر می‌نویسد.</p>';

  return `
    <div class="mt-4 pt-3 border-t border-[#EDF3F0] dark:border-emerald-900/50">
      <details class="text-xs">
        <summary class="cursor-pointer font-bold text-slate-500 dark:text-emerald-200/70 hover:text-[#0D2B27] dark:hover:text-emerald-300">💬 نظرات (${list.length})</summary>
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
  if (!url) return '<p class="text-xs text-amber-600 mb-3">⚠️ لینک فایل صوتی در شیت ثبت نشده است.</p>';
  const driveMatch = url.match(/(?:id=|\/d\/)([a-zA-Z0-9_-]{20,})/);
  if (url.includes('drive.google.com') && driveMatch) {
    return `<iframe src="https://drive.google.com/file/d/${driveMatch[1]}/preview" class="w-full h-16 rounded-2xl mb-3 border-0" allow="autoplay"></iframe>`;
  }
  const normalizedUrl = url.startsWith('uploads/') ? '/' + url : url;
  return `<audio controls preload="metadata" class="w-full h-10 mb-3" onplay="handlePlay('${escapeHtml(m.id)}', this)"><source src="${escapeHtml(normalizedUrl)}" type="audio/mpeg"></audio>`;
}

function getVideoPlayerHtml(v) {
  const url = safeUrl(v.video_url);
  if (!url) return '<p class="text-xs text-amber-600 mb-3">⚠️ لینک ویدیو ثبت نشده است.</p>';

  const aparatMatch = url.match(/aparat\.com\/(?:v\/|video\/video\/embed\/videohash\/)([a-zA-Z0-9_-]+)/);
  if (aparatMatch) {
    return `
      <div class="relative w-full rounded-2xl overflow-hidden bg-black mb-3" style="padding-bottom: 56.25%;">
        <iframe src="https://www.aparat.com/video/video/embed/videohash/${aparatMatch[1]}/vt/frame" loading="lazy" class="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true"></iframe>
      </div>
    `;
  }

  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return `
      <div class="relative w-full rounded-2xl overflow-hidden bg-black mb-3" style="padding-bottom: 56.25%;">
        <iframe src="https://www.youtube.com/embed/${ytMatch[1]}" loading="lazy" class="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen></iframe>
      </div>
    `;
  }

  const driveMatch = url.match(/(?:id=|\/d\/)([a-zA-Z0-9_-]{20,})/);
  if (url.includes('drive.google.com') && driveMatch) {
    const fid = driveMatch[1];
    return `
      <div class="relative w-full rounded-2xl overflow-hidden bg-black mb-2" style="padding-bottom: 56.25%;">
        <iframe src="https://drive.google.com/file/d/${fid}/preview" loading="lazy" class="absolute inset-0 w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen></iframe>
      </div>
      <a href="https://drive.google.com/file/d/${fid}/view" target="_blank" rel="noopener noreferrer" class="inline-block text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline mb-3">📺 اگر در موبایل تصویر سیاه است، اینجا بزنید (پخش تمام‌صفحه)</a>
    `;
  }

  return `<video controls playsinline webkit-playsinline preload="metadata" class="w-full rounded-2xl mb-3 bg-black max-h-80"><source src="${escapeHtml(url)}" type="video/mp4"></video>`;
}

function getArtQuery() {
  const inp = document.getElementById('artSearch');
  return inp ? inp.value.trim().toLowerCase() : '';
}

function shareBtnHtml(section, item) {
  return `<button onclick="sharePost('${section}', '${escapeHtml(item.id)}', '${escapeHtml(item.title || '')}')" title="اشتراک‌گذاری لینک مستقیم" class="px-3 py-1 rounded-xl bg-[#F2F6F4] dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-slate-700 dark:text-emerald-200 text-xs font-bold transition">🔗 اشتراک</button>`;
}

function renderMusic() {
  const el = document.getElementById('musicList');
  const q = getArtQuery();
  let items = SITE_DATA.music || [];
  if (q) items = items.filter(m => `${m.title || ''} ${m.description || ''}`.toLowerCase().includes(q));
  const cntEl = document.getElementById('artCnt-music');
  if (cntEl) cntEl.textContent = items.length;

  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'موزیکی با این عبارت پیدا نشد.' : 'هنوز موزیکی منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(m => {
    const archCls = isArchived(m) ? 'opacity-60 border-dashed' : '';
    const coverUrl = safeUrl(m.cover_url);
    return `
      <div id="post-music-${escapeHtml(m.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${archCls} rounded-[26px] overflow-hidden shadow-sm hover:shadow-md flex flex-col justify-between">
        <div>
          <div class="relative w-full aspect-square max-h-80 bg-[#E9F0ED] dark:bg-[#071614] overflow-hidden flex items-center justify-center">
            ${coverUrl
              ? `<img src="${escapeHtml(coverUrl)}" aria-hidden="true" loading="lazy" class="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-40">
                 <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(m.title)}" loading="lazy" class="relative z-10 max-w-full max-h-full object-contain shadow-sm">`
              : `<div class="w-full h-full bg-gradient-to-br from-emerald-900/15 to-teal-500/15 flex items-center justify-center text-6xl">🎵</div>`}
            ${isAdmin() ? `<div class="absolute top-3 left-3 z-20 bg-white/90 dark:bg-[#0E2421]/90 backdrop-blur p-1.5 rounded-2xl shadow">${adminControlsHtml('music', m)}</div>` : ''}
          </div>
          <div class="p-5">
            <div class="mb-3">
              <h4 class="font-extrabold text-lg text-[#0D2B27] dark:text-white">${escapeHtml(m.title)}</h4>
              <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(formatDate(m.date))}</p>
            </div>
            ${formatMusicDescription(m.description)}
            ${getAudioPlayerHtml(m)}
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
              <div class="flex items-center gap-3">
                <span>🎧 <span id="plays-${escapeHtml(m.id)}">${m.plays || 0}</span></span>
                <span>👁️ <span id="views-music-${escapeHtml(m.id)}">${m.views || 0}</span></span>
              </div>
              <div class="flex items-center gap-1.5">
                ${shareBtnHtml('music', m)}
                <button onclick="handleLike('music', '${escapeHtml(m.id)}', this)" class="px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 font-bold">❤️ <span>${m.likes || 0}</span></button>
              </div>
            </div>
            ${renderCommentsBox('music', m.id)}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderPoems() {
  const el = document.getElementById('poemsList');
  const q = getArtQuery();
  let items = SITE_DATA.poems || [];
  if (q) items = items.filter(p => `${p.title || ''} ${p.content || ''}`.toLowerCase().includes(q));
  const cntEl = document.getElementById('artCnt-poems');
  if (cntEl) cntEl.textContent = items.length;

  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'شعری با این عبارت پیدا نشد.' : 'هنوز شعری منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(p => `
    <div id="post-poems-${escapeHtml(p.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(p) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-5 shadow-sm hover:shadow-md">
      <div class="flex items-start justify-between gap-2 mb-3">
        <div>
          <h4 class="font-extrabold text-base text-[#0D2B27] dark:text-white">${escapeHtml(p.title)}</h4>
          <span class="text-xs text-slate-400">${escapeHtml(formatDate(p.date))}</span>
        </div>
        ${adminControlsHtml('poems', p)}
      </div>
      <div class="poem-text text-sm text-slate-700 dark:text-slate-200 bg-[#F2F6F4] dark:bg-[#071614] border border-[#E3EDE8] dark:border-emerald-900/40 p-4 rounded-2xl mb-3">${escapeHtml(p.content)}</div>
      <div class="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
        <span>👁️ <span id="views-poems-${escapeHtml(p.id)}">${p.views || 0}</span> بازدید</span>
        <div class="flex items-center gap-1.5">
          ${shareBtnHtml('poems', p)}
          <button onclick="handleLike('poem', '${escapeHtml(p.id)}', this)" class="text-xs px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 font-bold">❤️ <span>${p.likes || 0}</span></button>
        </div>
      </div>
      ${renderCommentsBox('poem', p.id)}
    </div>
  `).join('');
}

function renderVideos() {
  const el = document.getElementById('videosList');
  const q = getArtQuery();
  let items = SITE_DATA.videos || [];
  if (q) items = items.filter(v => `${v.title || ''} ${v.description || ''}`.toLowerCase().includes(q));
  const cntEl = document.getElementById('artCnt-videos');
  if (cntEl) cntEl.textContent = items.length;

  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'ویدیویی با این عبارت پیدا نشد.' : 'هنوز ویدیویی منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(v => `
    <div id="post-videos-${escapeHtml(v.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(v) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-5 shadow-sm hover:shadow-md flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-3">
          <div>
            <h4 class="font-extrabold text-base text-[#0D2B27] dark:text-white">${escapeHtml(v.title)}</h4>
            <p class="text-xs text-slate-400">${escapeHtml(formatDate(v.date))}</p>
          </div>
          ${adminControlsHtml('videos', v)}
        </div>
        ${v.description ? `<p class="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-6 whitespace-pre-line">${escapeHtml(v.description)}</p>` : ''}
        ${getVideoPlayerHtml(v)}
        <div class="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
          <span>👁️ <span id="views-videos-${escapeHtml(v.id)}">${v.views || 0}</span> بازدید</span>
          <div class="flex items-center gap-1.5">
            ${shareBtnHtml('videos', v)}
            <button onclick="handleLike('video', '${escapeHtml(v.id)}', this)" class="text-xs px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 font-bold">❤️ <span>${v.likes || 0}</span></button>
          </div>
        </div>
      </div>
      ${renderCommentsBox('video', v.id)}
    </div>
  `).join('');
}

function renderNotes() {
  const el = document.getElementById('notesList');
  const inp = document.getElementById('notesSearch');
  const q = inp ? inp.value.trim().toLowerCase() : '';
  let items = SITE_DATA.notes || [];
  if (q) items = items.filter(n => `${n.title || ''} ${n.tag || ''} ${n.summary || ''} ${n.content || ''}`.toLowerCase().includes(q));
  if (!items.length) { el.innerHTML = `<p class="text-slate-400 text-sm col-span-full bg-white dark:bg-[#0E2421] rounded-[24px] p-6 text-center border border-[#DCE7E2] dark:border-emerald-900/60">${q ? 'یادداشتی با این عبارت پیدا نشد.' : 'هنوز یادداشتی منتشر نشده است.'}</p>`; return; }
  el.innerHTML = items.map(n => `
    <div id="post-notes-${escapeHtml(n.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(n) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-5 shadow-sm hover:shadow-md flex flex-col justify-between">
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
          <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">${escapeHtml(n.tag || 'یادداشت')}</span>
          <div class="flex items-center gap-2">
            <span class="text-slate-400">${escapeHtml(formatDate(n.date))}</span>
            ${adminControlsHtml('notes', n)}
          </div>
        </div>
        <h4 class="font-extrabold text-lg mb-2 text-[#0D2B27] dark:text-white">${escapeHtml(n.title)}</h4>
        <p class="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 mb-4 leading-7">${escapeHtml(n.summary || n.content)}</p>
      </div>
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button onclick="openNoteModal('${escapeHtml(n.id)}')" class="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline">مطالعه کامل ←</button>
          <div class="flex items-center gap-1.5 text-xs text-slate-500">
            <span>👁️ <span id="views-notes-${escapeHtml(n.id)}">${n.views || 0}</span></span>
            ${shareBtnHtml('notes', n)}
            <button onclick="handleLike('note', '${escapeHtml(n.id)}', this)" class="text-xs px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 font-bold">❤️ <span>${n.likes || 0}</span></button>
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
  if (!items.length) { el.innerHTML = '<p class="text-slate-400 text-sm">اطلاعات کتاب در تب Book وارد نشده است.</p>'; return; }
  el.innerHTML = items.map(b => {
    const coverUrl = safeUrl(b.cover_url);
    const buyUrl = safeUrl(b.buy_url);
    const summaryText = b.summary || (b.status && !['published', 'archived', 'draft'].includes(b.status) ? b.status : '');
    return `
      <div id="post-book-${escapeHtml(b.id)}" class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(b) ? 'opacity-60 border-dashed' : ''} rounded-[26px] p-6 shadow-sm flex flex-col md:flex-row gap-6">
        ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(b.title)}" loading="lazy" class="w-40 h-56 object-contain bg-[#F2F6F4] dark:bg-[#071614] rounded-2xl shadow mx-auto md:mx-0">` : `<div class="w-40 h-56 bg-[#F2F6F4] dark:bg-[#071614] rounded-2xl flex items-center justify-center text-4xl mx-auto md:mx-0">📖</div>`}
        <div class="flex-1 space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <h3 class="text-xl font-extrabold text-[#0D2B27] dark:text-white">${escapeHtml(b.title)}</h3>
            ${adminControlsHtml('book', b)}
          </div>
          <div class="text-sm text-emerald-700 dark:text-emerald-400 font-bold">${escapeHtml(b.publisher || 'انتشارات جهاد دانشگاهی دانشگاه تهران')} ${b.year ? `• سال انتشار: ${escapeHtml(b.year)}` : ''}</div>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">${escapeHtml(summaryText)}</p>
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div>
              ${buyUrl ? `<a href="${escapeHtml(buyUrl)}" target="_blank" rel="noopener noreferrer" class="inline-block px-5 py-2.5 bg-[#0D2B27] hover:bg-[#16443d] dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-[#071917] text-sm font-extrabold rounded-2xl transition">اطلاعات بیشتر و تهیه کتاب</a>` : ''}
            </div>
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <span>👁️ <span id="views-book-${escapeHtml(b.id)}">${b.views || 0}</span> بازدید</span>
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
  const items = SITE_DATA.contacts || [];
  if (!items.length) {
    el.innerHTML = '<p class="text-slate-400 text-sm col-span-full">هنوز راه ارتباطی ثبت نشده است. از دکمه «➕ پست جدید» اضافه کنید.</p>';
    return;
  }
  el.innerHTML = items.map(c => {
    const url = safeUrl(c.url);
    const isDirect = url.startsWith('mailto:') || url.startsWith('tel:') || url.startsWith('sms:');
    const targetAttr = (!url || isDirect) ? '' : 'target="_blank" rel="noopener noreferrer"';
    return `
      <div class="bento-card bg-white dark:bg-[#0E2421] border border-[#DCE7E2] dark:border-emerald-900/60 ${isArchived(c) ? 'opacity-60 border-dashed' : ''} p-5 rounded-[24px] hover:border-emerald-500 flex flex-col justify-between gap-3 shadow-sm">
        ${isAdmin() ? `<div class="flex justify-end">${adminControlsHtml('contacts', c)}</div>` : ''}
        <a href="${escapeHtml(url || '#')}" ${targetAttr} class="flex items-center gap-4">
          <span class="w-12 h-12 rounded-2xl bg-[#F2F6F4] dark:bg-emerald-950 flex items-center justify-center text-2xl shrink-0">${escapeHtml(c.icon || '🔗')}</span>
          <div class="min-w-0">
            <div class="font-extrabold text-[#0D2B27] dark:text-white truncate">${escapeHtml(c.title)}</div>
            ${c.subtitle ? `<div class="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5 truncate">${escapeHtml(c.subtitle)}</div>` : ''}
          </div>
        </a>
      </div>
    `;
  }).join('');
}

function openNoteModal(id) {
  const n = (SITE_DATA.notes || []).find(x => String(x.id) === String(id));
  if (!n) return;
  trackItemView('notes', n.id);
  document.getElementById('noteModalBody').innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 pl-10">
      <span class="text-xs font-bold text-emerald-700 dark:text-emerald-400">${escapeHtml(n.tag || '')} • ${escapeHtml(formatDate(n.date))}</span>
      ${shareBtnHtml('notes', n)}
    </div>
    <h3 class="text-xl font-extrabold mt-2 mb-4 text-[#0D2B27] dark:text-white">${escapeHtml(n.title)}</h3>
    <div class="text-sm leading-8 text-slate-700 dark:text-slate-200 whitespace-pre-line">${escapeHtml(n.content)}</div>
  `;
  document.getElementById('noteModal').classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

// توقف پخش هم‌زمان فایل‌های صوتی دیگر هنگام پخش یک قطعه جدید
document.addEventListener('play', (e) => {
  if (e.target && e.target.tagName === 'AUDIO') {
    document.querySelectorAll('audio').forEach(a => {
      if (a !== e.target && !a.paused) a.pause();
    });
  }
}, true);

function handlePlay(id, audioEl) {
  if (audioEl.dataset.counted) return;
  audioEl.dataset.counted = '1';
  apiPost({ action: 'increment_music', id, field: 'plays' }).then(res => {
    if (res.ok) {
      const el = document.getElementById('plays-' + id);
      if (el) el.textContent = res.count;
    }
  });
}

function handleLike(type, id, btn) {
  if (btn.dataset.liked) return;
  btn.dataset.liked = '1';
  const actionMap = { music: 'increment_music', poem: 'increment_poem', note: 'increment_note', video: 'increment_video' };
  const payload = { action: actionMap[type], id };
  if (type === 'music') payload.field = 'likes';
  apiPost(payload).then(res => {
    if (res.ok) btn.querySelector('span').textContent = res.count;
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
    alert('نظر شما ثبت شد و پس از تایید نمایش داده می‌شود.');
    if (isAdmin()) loadSiteData();
  } else {
    alert(res.error || 'خطا در ثبت نظر');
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
  btn.disabled = false; btn.textContent = 'ارسال پیام';
}

// پنل مدیریت
function openAdminModal() {
  EDITING_ITEM = null;
  resetAdminModalFeedback();
  document.getElementById('adm_modal_title').textContent = '⚙️ افزودن محتوای جدید';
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
  document.getElementById('adm_modal_title').textContent = '✏️ ویرایش محتوا';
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
  if (dashTab && dashTab.classList.contains('active')) switchTab('resume');
  loadSiteData();
}

function selectAdminTab(tab) {
  CURRENT_ADM_TAB = tab;
  resetAdminModalFeedback();
  document.querySelectorAll('.adm-tab').forEach(btn => {
    const active = btn.dataset.admtab === tab;
    btn.className = active
      ? 'adm-tab px-3 py-2 rounded-xl bg-[#0D2B27] text-white dark:bg-emerald-400 dark:text-[#071917]'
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
      lbl('سمت / عنوان شغلی یا تحصیلی', inp('role', 'مثلاً: کارشناس ارشد حوزه ریاست')) +
      lbl('نام سازمان / دانشگاه', inp('organization', 'مثلاً: معاونت علمی، فناوری و اقتصاد دانش‌بنیان')) +
      lbl('بازه زمانی', inp('period', 'مثلاً: ۱۴۰۲ تاکنون', false)) +
      lbl('نوع سابقه', `<select name="type" class="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F6F4] dark:bg-[#071614] border border-[#DCE7E2] dark:border-emerald-900"><option value="work" ${curType==='work'?'selected':''}>سابقه اجرایی</option><option value="edu" ${curType==='edu'?'selected':''}>تحصیلات</option><option value="project" ${curType==='project'?'selected':''}>پروژه</option></select>`) +
      lbl('شرح وظایف و دستاوردها', txt('description', 'توضیحات...', 4, false));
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
      lbl('تگ‌ها (هر تگ را در یک خط جداگانه بنویسید)', txt('tags', '📊 تحلیل داده...\n🏛️ هماهنگی پروژه‌ها...', 4, false)) +
      lbl('آپلود عکس پروفایل جدید (اختیاری)', fileInp('avatar_file', 'image/*', false)) +
      lbl('آپلود فایل PDF رزومه (اختیاری)', fileInp('resume_pdf_file', 'application/pdf', false));
  } else if (sec === 'contacts') {
    c.innerHTML =
      lbl('عنوان راه ارتباطی', inp('title', 'مثلاً: لینکدین، ایمیل، تلگرام، اینستاگرام')) +
      lbl('توضیح کوتاه (اختیاری)', inp('subtitle', 'مثلاً: شبکه حرفه‌ای و سوابق', false)) +
      lbl('لینک یا آدرس', inp('url', 'https://... یا mailto:info@esmaeilrabbani.ir یا tel:+98912...')) +
      lbl('ایموجی / آیکون (اختیاری)', inp('icon', 'مثلاً: 💼 یا ✉️ یا ✈️ یا 📱', false));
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

const initialTab = window.location.hash.replace('#', '');
if (initialTab && !window.location.search.includes('type=')) switchTab(initialTab, false);
hydrateInitialData();
loadSiteData();
