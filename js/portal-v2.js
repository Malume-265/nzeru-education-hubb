

(function () {
  'use strict';

  
  const LS_THEME        = 'nzeru_theme';
  const LS_SIDEBAR      = 'nzeru_sidebar_collapsed';
  const MONTHS          = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DAYS            = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  
  let portalRoot, sidebar, overlay, navbarToggle,
      themeToggle, profileBtn, profileDropdown,
      notifBtn, notifDropdown, clockEl, dateEl,
      mainContent, loginSection,
      sidePanelOverlay, sidePanel;

  
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(LS_THEME, theme);
    
    try {
      if (typeof auth !== 'undefined' && typeof db !== 'undefined' && auth.currentUser) {
        db.collection('users').doc(auth.currentUser.uid)
          .update({ theme: theme })
          .catch(() => {});
      }
    } catch (_) {}
  }

  function initTheme() {
    const saved = localStorage.getItem(LS_THEME);
    const theme = saved || 'light';
    applyTheme(theme);
    if (themeToggle) {
      const thumb = themeToggle.querySelector('.theme-toggle-thumb');
      if (thumb) {
        thumb.src = theme === 'dark' ? '../assets/icons/moon.svg' : '../assets/icons/sun.svg';
        thumb.alt = theme === 'dark' ? 'Moon icon' : 'Sun icon';
      }
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    const thumb = themeToggle.querySelector('.theme-toggle-thumb');
    if (thumb) {
      thumb.src = next === 'dark' ? '../assets/icons/moon.svg' : '../assets/icons/sun.svg';
      thumb.alt = next === 'dark' ? 'Moon icon' : 'Sun icon';
    }
  }

  
  function isMobile() {
    return window.innerWidth <= 900;
  }

  function setSidebarCollapsed(collapsed) {
    if (!portalRoot) return;
    if (isMobile()) return; 
    portalRoot.classList.toggle('sidebar-collapsed', collapsed);
    sidebar && sidebar.classList.toggle('sidebar-collapsed', collapsed);
    localStorage.setItem(LS_SIDEBAR, collapsed ? '1' : '0');
  }

  function initSidebar() {
    const saved = localStorage.getItem(LS_SIDEBAR);
    if (!isMobile() && saved === '1') {
      setSidebarCollapsed(true);
    }
  }

  function toggleSidebar() {
    if (isMobile()) {
      
      const isOpen = sidebar && sidebar.classList.contains('mobile-open');
      if (sidebar) sidebar.classList.toggle('mobile-open', !isOpen);
      if (overlay) overlay.classList.toggle('active', !isOpen);
      document.body.style.overflow = isOpen ? '' : 'hidden';
    } else {
      
      const isCollapsed = portalRoot && portalRoot.classList.contains('sidebar-collapsed');
      setSidebarCollapsed(!isCollapsed);
    }
  }

  function closeMobileSidebar() {
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (overlay) overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  
  function updateClock() {
    const now = new Date();
    const hh = now.getHours() % 12 || 12;
    const m  = String(now.getMinutes()).padStart(2, '0');
    const ampm = now.getHours() >= 12 ? 'PM' : 'AM';
    const timeStr = `${hh}:${m} ${ampm}`;
    const dateStr = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
    document.querySelectorAll('#portalDateTime').forEach(el => {
      el.textContent = `${timeStr}  ·  ${dateStr}`;
    });
    
    document.querySelectorAll('#portalClock').forEach(el => { el.textContent = timeStr; });
    document.querySelectorAll('#portalDate').forEach(el  => { el.textContent = dateStr; });
  }

  
  function initProfileDropdown() {
    if (!profileBtn || !profileDropdown) return;

    const profileWrapper = profileBtn.closest('.navbar-profile');

    profileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      
      if (notifDropdown) notifDropdown.classList.remove('open');
      profileWrapper && profileWrapper.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (profileWrapper && !profileWrapper.contains(e.target)) {
        profileWrapper.classList.remove('open');
      }
    });
  }

  
  function openSidePanel(panelId) {
    const panel = document.getElementById(panelId);
    const overlay = document.getElementById('sidePanelOverlay');
    if (!panel) return;
    panel.classList.add('open');
    if (overlay) overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeSidePanel(panelId) {
    const panel = document.getElementById(panelId);
    const overlay = document.getElementById('sidePanelOverlay');
    if (panel) panel.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function initSidePanel() {
    sidePanelOverlay = document.getElementById('sidePanelOverlay');
    if (sidePanelOverlay) {
      sidePanelOverlay.addEventListener('click', function () {
        document.querySelectorAll('.side-panel.open').forEach(function (p) {
          p.classList.remove('open');
        });
        sidePanelOverlay.classList.remove('open');
        document.body.style.overflow = '';
      });
    }
    
    document.querySelectorAll('.side-panel-close').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var panel = btn.closest('.side-panel');
        if (panel) panel.classList.remove('open');
        if (sidePanelOverlay) sidePanelOverlay.classList.remove('open');
        document.body.style.overflow = '';
      });
    });

    
    document.querySelectorAll('.notif-mark-all-read-side').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var userId = (typeof NzeruAPI !== 'undefined' && NzeruAPI.getCurrentUser) ? (NzeruAPI.getCurrentUser().uid || '') : '';
        if (!userId && typeof auth !== 'undefined' && auth.currentUser) userId = auth.currentUser.uid;
        if (!userId) return;
        var items = document.querySelectorAll('#notifSidePanel .notif-item.unread');
        items.forEach(function (item) {
          var id = item.dataset.id;
          if (id) {
            try {
              db.collection('notifications').doc(id)
                .update({ readBy: firebase.firestore.FieldValue.arrayUnion(userId) })
                .catch(function () {});
            } catch (_) {}
          }
          item.classList.remove('unread');
        });
      });
    });
  }

  
  function initNotifDropdown() {
    if (!notifBtn) return;

    
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      
      const pw = document.querySelector('.navbar-profile');
      if (pw) pw.classList.remove('open');
      
      if (notifDropdown) notifDropdown.classList.remove('open');

      openSidePanel('notifSidePanel');
      
      updateNotifSidePanelBadge();
    });
  }

  function updateNotifSidePanelBadge() {
    var headerTitle = document.querySelector('#notifSidePanel .side-panel-header h3');
    if (!headerTitle) return;
    var badge = notifBtn && notifBtn.querySelector('.navbar-badge');
    var count = 0;
    
    headerTitle.querySelectorAll('.notif-header-badge').forEach(function (el) { el.remove(); });
    if (badge && badge.style.display !== 'none') {
      count = parseInt(badge.textContent, 10) || 0;
    }
    if (count > 0 && headerTitle) {
      var hb = document.createElement('span');
      hb.className = 'notif-header-badge';
      hb.textContent = count > 99 ? '99+' : count;
      headerTitle.appendChild(hb);
    }
  }

  
  function initNavbarSearch() {
    const input = document.getElementById('portalSearchInput');
    const searchContainer = document.querySelector('.navbar-search');
    if (!input || searchContainer === null) return;

    let debounceTimer;
    let activeIndex = -1;
    let currentResults = [];

    
    function detectRole() {
      var path = window.location.pathname.toLowerCase();
      if (path.includes('/admin')) return 'administrator';
      if (path.includes('/teacher')) return 'teacher';
      if (path.includes('/professional')) return 'professional';
      return 'student';
    }

    const role = detectRole();

    
    const existing = searchContainer.querySelector('.dashboard-search-dropdown');
    const dropdown = existing || document.createElement('div');
    if (!existing) {
      dropdown.className = 'dashboard-search-dropdown';
      searchContainer.appendChild(dropdown);
    }
    searchContainer.style.position = 'relative';

    const COLLECTION_LABELS = {
      students: 'Students', teachers: 'Teachers', classes: 'Classes',
      subjects: 'Subjects', lessons: 'Lessons', applications: 'Applications',
      trainings: 'Trainings', invoices: 'Invoices', timetables: 'Timetable'
    };

    const ICON = ' style="width:16px;height:16px;vertical-align:middle;"';
    const COLLECTION_ICONS = {
      students: `<i data-lucide="graduation-cap"${ICON}></i>`, teachers: `<i data-lucide="book-open"${ICON}></i>`, classes: `<i data-lucide="school"${ICON}></i>`, subjects: `<i data-lucide="book-open"${ICON}></i>`,
      lessons: `<i data-lucide="video"${ICON}></i>`, applications: `<i data-lucide="clipboard"${ICON}></i>`, trainings: `<i data-lucide="briefcase"${ICON}></i>`, invoices: `<i data-lucide="dollar-sign"${ICON}></i>`, timetables: `<i data-lucide="calendar"${ICON}></i>`
    };

    function renderResults(results) {
      let html = '';
      currentResults = [];
      activeIndex = -1;

      Object.keys(results).forEach(col => {
        const items = results[col];
        if (!items || items.length === 0) return;
        html += `<div class="search-dropdown-group-title">${COLLECTION_LABELS[col] || col}</div>`;
        items.forEach((item, i) => {
          const globalIdx = currentResults.length;
          currentResults.push(item);
          const title = item.name || item.title || item.studentName || item.fullName || item.invoiceId || 'Item';
          const sub = item.email || item.studentEmail || item.programme || item.programmeType || item.category || item.classId || '';
          const tab = item._tab || 'classes-admin';
          html += `
            <button type="button" class="search-dropdown-item" data-tab="${tab}" data-idx="${globalIdx}">
              <span class="search-dropdown-icon">${item._icon || COLLECTION_ICONS[col] || '<i data-lucide="file" style="width:16px;height:16px;vertical-align:middle;"></i>'}</span>
              <div class="search-dropdown-text">
                <div class="search-dropdown-item-title">${escHtml(String(title))}</div>
                ${sub ? `<div class="search-dropdown-item-sub">${escHtml(String(sub))}</div>` : ''}
              </div>
            </button>
          `;
        });
      });

      if (currentResults.length === 0) {
        html = '<div class="search-dropdown-no-results">No results found.</div>';
      } else {
        html = `<div class="search-dropdown-group-title" style="padding-bottom:4px;font-size:10px;opacity:0.7;">${currentResults.length} result${currentResults.length !== 1 ? 's' : ''}</div>` + html;
      }

      dropdown.innerHTML = html;
      if (typeof lucide !== 'undefined') lucide.createIcons();

      
      dropdown.querySelectorAll('.search-dropdown-item').forEach(el => {
        el.addEventListener('click', () => {
          selectResult(parseInt(el.dataset.idx));
        });
      });
    }

    function selectResult(idx) {
      const item = currentResults[idx];
      if (!item) return;
      const tab = item._tab || 'classes-admin';

      
      if (typeof window.AdminPortal?.loadTab === 'function') {
        window.AdminPortal.loadTab(tab);
      } else if (typeof window.loadTab === 'function') {
        window.loadTab(tab);
      } else if (typeof window.NzeruPortalV2?.navigateToTab === 'function') {
        window.NzeruPortalV2.navigateToTab(tab);
      }

      NzeruPortalV2.setHashTab(tab);
      dropdown.style.display = 'none';
      input.value = '';
      activeIndex = -1;
      currentResults = [];
    }

    function highlightItem(idx) {
      const items = dropdown.querySelectorAll('.search-dropdown-item');
      items.forEach((el, i) => {
        el.style.background = i === idx ? 'var(--p-surface-2,#f1f5f9)' : 'transparent';
      });
    }

    function getVisibleItems() {
      return dropdown.querySelectorAll('.search-dropdown-item');
    }

    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(debounceTimer);

      if (q.length < 2) {
        dropdown.style.display = 'none';
        currentResults = [];
        activeIndex = -1;
        return;
      }

      dropdown.style.display = 'block';
      dropdown.innerHTML = `<div class="search-dropdown-loading">Searching…</div>`;

      debounceTimer = setTimeout(() => {
        try {
          if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.globalSearch === 'function') {
            const results = NzeruAPI.globalSearch(q, role);
            renderResults(results);
          } else {
            dropdown.innerHTML = `<div class="search-dropdown-no-results">Search unavailable.</div>`;
          }
        } catch (err) {
          console.warn('[NZERU Search] Error:', err);
          dropdown.innerHTML = `<div class="search-dropdown-no-results">Search error.</div>`;
        }
      }, 250);
    });

    
    input.addEventListener('keydown', (e) => {
      const items = getVisibleItems();
      const count = items.length;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = Math.min(activeIndex + 1, count - 1);
        highlightItem(activeIndex);
        items[activeIndex]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = Math.max(activeIndex - 1, -1);
        highlightItem(activeIndex);
        if (activeIndex >= 0) items[activeIndex]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < count) {
          selectResult(activeIndex);
        } else if (activeIndex === -1 && currentResults.length > 0) {
          selectResult(0);
        }
      } else if (e.key === 'Escape') {
        dropdown.style.display = 'none';
        input.value = '';
        activeIndex = -1;
        currentResults = [];
      }
    });

    
    document.addEventListener('click', (e) => {
      if (!searchContainer.contains(e.target)) {
        dropdown.style.display = 'none';
        activeIndex = -1;
      }
    });

    
    input.addEventListener('focus', () => {
      if (input.value.trim().length >= 2 && currentResults.length > 0) {
        dropdown.style.display = 'block';
      }
    });
  }

  
  let portalCharts = { growth: null, revenue: null, enrollment: null };

  function initCharts(data) {
    if (typeof Chart === 'undefined') return;
    Object.values(portalCharts).forEach(chart => {
      if (chart && typeof chart.destroy === 'function') {
        chart.destroy();
      }
    });
    portalCharts = { growth: null, revenue: null, enrollment: null };

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    const textColor = isDark ? '#94A3B8' : '#64748B';

    Chart.defaults.font.family = "'Inter', 'Poppins', sans-serif";
    Chart.defaults.color = textColor;

    
    const growthCtx = document.getElementById('chartStudentGrowth');
    if (growthCtx) {
      portalCharts.growth = new Chart(growthCtx, {
        type: 'line',
        data: {
          labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
          datasets: [{
            label: 'Students Enrolled',
            data: data.studentGrowth || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            borderColor: '#8A2BE2',
            backgroundColor: 'rgba(138,43,226,0.1)',
            borderWidth: 2.5,
            pointBackgroundColor: '#8A2BE2',
            pointRadius: 4,
            pointHoverRadius: 6,
            fill: true,
            tension: 0.45,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false }},
          scales: {
            x: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } }},
            y: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } }, beginAtZero: true }
          }
        }
      });
    }

    
    const revenueCtx = document.getElementById('chartRevenue');
    if (revenueCtx) {
      portalCharts.revenue = new Chart(revenueCtx, {
        type: 'bar',
        data: {
          labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
          datasets: [{
            label: 'Revenue (MWK)',
            data: data.revenue || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            backgroundColor: 'rgba(138,43,226,0.75)',
            borderRadius: 6,
            borderSkipped: false,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }},
          scales: {
            x: { grid: { display: false }, ticks: { color: textColor, font: { size: 11 } }},
            y: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 },
              callback: v => 'MWK ' + (v >= 1000 ? (v/1000).toFixed(0) + 'k' : v) }},
          }
        }
      });
    }

    
    const enrollCtx = document.getElementById('chartEnrollment');
    if (enrollCtx) {
      new Chart(enrollCtx, {
        type: 'doughnut',
        data: {
          labels: ['MSCE', 'IGCSE', 'Professional'],
          datasets: [{
            data: data.enrollment || [0, 0, 0],
            backgroundColor: ['#8A2BE2', '#a855f7', '#c084fc'],
            borderWidth: 0,
            hoverOffset: 6,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { padding: 16, font: { size: 12 }, color: textColor }
            }
          }
        }
      });
    }
  }

  
  function showSkeletons(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;margin-bottom:24px;">
        ${[1,2,3,4,5].map(() => `<div class="skeleton skeleton-stat"></div>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 340px;gap:20px;margin-bottom:24px;">
        <div class="skeleton skeleton-card"></div>
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="skeleton" style="height:90px;border-radius:20px;"></div>
          <div class="skeleton" style="height:90px;border-radius:20px;"></div>
          <div class="skeleton" style="height:90px;border-radius:20px;"></div>
        </div>
      </div>
    `;
  }

  
  let notifUnsub = null;

  function listenForNotifications(userId) {
    if (typeof db === 'undefined' || !userId) return;
    if (notifUnsub) {
      notifUnsub();
      notifUnsub = null;
    }

    try {
      const currentUser = (typeof NzeruAPI !== 'undefined' && NzeruAPI.getCurrentUser) ? NzeruAPI.getCurrentUser() : null;
      const activeRole = normalizeNzeruRole(currentUser && currentUser.role ? currentUser.role : 'student');
      const teacherClassIds = Array.isArray(currentUser && currentUser.classIds) ? currentUser.classIds : [];

      notifUnsub = db.collection('notifications').onSnapshot(snapshot => {
        const visibleDocs = snapshot.docs.filter(doc => {
          const data = doc.data() || {};
          const audience = String(data.audience || data.recipientRole || 'user').toLowerCase();
          const targetRole = String(data.targetRole || data.role || '').toLowerCase();
          const recipientId = data.userId || data.recipientId || data.uid || '';
          const classId = data.classId || '';

          if (activeRole === 'administrator') {
            return audience === 'admin' || audience === 'all' || audience === 'administrator' || recipientId === userId || targetRole === 'administrator';
          }

          if (activeRole === 'teacher') {
            const teacherVisible = ['teacher', 'all', 'user'].includes(audience) || targetRole === 'teacher' || recipientId === userId;
            return teacherVisible || (!classId || teacherClassIds.includes(classId));
          }

          return ['student', 'all', 'user'].includes(audience) || targetRole === 'student' || recipientId === userId;
        });

        const items = visibleDocs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => {
            const aTime = a.createdAt && typeof a.createdAt.toDate === 'function' ? a.createdAt.toDate().getTime() : 0;
            const bTime = b.createdAt && typeof b.createdAt.toDate === 'function' ? b.createdAt.toDate().getTime() : 0;
            return bTime - aTime;
          })
          .slice(0, 20);

        const unread = items.filter(item => !(item.readBy || []).includes(userId));

        const badge = notifBtn && notifBtn.querySelector('.navbar-badge');
        if (badge) badge.style.display = unread.length > 0 ? 'block' : 'none';

        _renderNotifList(notifDropdown && notifDropdown.querySelector('.notif-list'), items, userId);
        _renderNotifList(document.querySelector('#notifSidePanel .notif-list'), items, userId);
      }, () => {});
    } catch (_) {}
  }

  function _renderNotifList(container, items, userId) {
    if (!container) return;
    if (!items.length) {
      container.innerHTML = '<div style="padding:20px;text-align:center;font-size:13px;color:var(--p-text-2)">No notifications available.</div>';
      return;
    }
    container.innerHTML = items.map(item => {
      const isUnread = !(item.readBy || []).includes(userId);
      const timeStr = item.createdAt && typeof item.createdAt.toDate === 'function' ? _relativeTime(item.createdAt.toDate()) : '';
      return `
        <div class="notif-item ${isUnread ? 'unread' : ''}" data-id="${item.id}">
          ${isUnread ? '<div class="notif-dot"></div>' : '<div style="width:8px;flex-shrink:0;"></div>'}
          <div>
            <div class="notif-text">${_escHtml(item.message || item.title || '')}</div>
            <div class="notif-time">${timeStr}</div>
          </div>
        </div>`;
    }).join('');

    container.querySelectorAll('.notif-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.id;
        if (typeof db !== 'undefined') {
          db.collection('notifications').doc(id)
            .update({ readBy: firebase.firestore.FieldValue.arrayUnion(userId) })
            .catch(() => {});
        }
        item.classList.remove('unread');
      });
    });
  }

  let contentUnsubs = [];

  function listenForRealtimeContentUpdates(onUpdate) {
    if (typeof db === 'undefined') return;
    contentUnsubs.forEach(unsub => { if (typeof unsub === 'function') unsub(); });
    contentUnsubs = [];

    const collections = ['assignments', 'assessments', 'lessons', 'announcements'];
    collections.forEach(colName => {
      try {
        const unsub = db.collection(colName).onSnapshot(() => {
          if (typeof onUpdate === 'function') {
            onUpdate(colName);
          }
        }, () => {});
        contentUnsubs.push(unsub);
      } catch (err) {
        console.warn(`[NZERU Realtime] Listener for ${colName} failed:`, err);
      }
    });
  }

  function _relativeTime(date) {
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff/60) + 'm ago';
    if (diff < 86400) return Math.floor(diff/3600) + 'h ago';
    return Math.floor(diff/86400) + 'd ago';
  }

  
  function buildAdminDashboardHome(data, container) {
    const totalStudents  = (data.students  || []).length;
    const totalTeachers  = (data.teachers  || []).length;
    const totalApps      = (data.applications || []).length;
    const pendingApps    = (data.applications || []).filter(a => a.status === 'Pending' || a.status === 'Under Review');
    const totalInvoices  = (data.invoices  || []).length;
    const totalRevenue   = (data.invoices  || []).filter(i => i.status === 'Paid').reduce((s, i) => s + Number(i.amount || 0), 0);

    container.innerHTML = `
      <!-- Welcome Banner -->
      <div class="portal-welcome-banner">
        <div class="welcome-copy">
          <div class="welcome-greeting" id="mainGreeting">Welcome back, Admin! <i data-lucide="hand" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="welcome-datetime" id="portalDateTime">--:-- -- &nbsp;·&nbsp; ---</div>
          <div class="welcome-subtitle" id="mainSubtitle">Here's what's happening at NZERU Education Hub today.</div>
        </div>
        <div class="welcome-meta">
          <div class="welcome-meta-chip">
            <div class="meta-chip-label">Semester</div>
            <div class="meta-chip-value">2026 Term 2</div>
          </div>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="portal-stats-grid">
        <div class="portal-stat-card" style="--stat-color:var(--p-grad);--stat-bg:rgba(138,43,226,0.1)">
          <div class="stat-card-icon"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${totalStudents}</div>
          <div class="stat-card-label">Total Students</div>
          <div class="stat-card-change stat-change-up">↑ Active</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#60a5fa);--stat-bg:rgba(59,130,246,0.1)">
          <div class="stat-card-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${totalTeachers}</div>
          <div class="stat-card-label">Teachers</div>
          <div class="stat-card-change stat-change-neutral">Verified</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#f59e0b,#fbbf24);--stat-bg:rgba(245,158,11,0.1)">
          <div class="stat-card-icon"><i data-lucide="clipboard" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${totalApps}</div>
          <div class="stat-card-label">Applications</div>
          <div class="stat-card-change stat-change-up">${pendingApps.length} pending</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#22c55e,#4ade80);--stat-bg:rgba(34,197,94,0.1)">
          <div class="stat-card-icon"><i data-lucide="dollar-sign" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">MWK ${(totalRevenue/1000).toFixed(0)}k</div>
          <div class="stat-card-label">Revenue</div>
          <div class="stat-card-change stat-change-up">↑ This semester</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#f43f5e,#fb7185);--stat-bg:rgba(244,63,94,0.1)">
          <div class="stat-card-icon"><i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${totalStudents + totalTeachers}</div>
          <div class="stat-card-label">Active Users</div>
          <div class="stat-card-change stat-change-up">↑ Online now</div>
        </div>
      </div>

      <!-- Middle Section -->
      <div class="portal-content-grid">
        <div style="display:flex;flex-direction:column;gap:20px;">
          <!-- Student Growth Chart -->
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="trending-up" style="width:16px;height:16px;vertical-align:middle;"></i></span> Student Growth</div>
              <span class="p-card-action">This Year</span>
            </div>
            <div class="p-card-body">
              <div class="chart-container"><canvas id="chartStudentGrowth"></canvas></div>
            </div>
          </div>
          <!-- Revenue Chart -->
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="bar-chart" style="width:16px;height:16px;vertical-align:middle;"></i></span> Revenue Overview</div>
              <span class="p-card-action">2026</span>
            </div>
            <div class="p-card-body">
              <div class="chart-container"><canvas id="chartRevenue"></canvas></div>
            </div>
          </div>
        </div>

        <!-- Right Widgets -->
        <div style="display:flex;flex-direction:column;gap:20px;">
          <!-- Enrollment Breakdown -->
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="pie-chart" style="width:16px;height:16px;vertical-align:middle;"></i></span> Enrollment Mix</div>
            </div>
            <div class="p-card-body">
              <div class="chart-container" style="height:180px;"><canvas id="chartEnrollment"></canvas></div>
            </div>
          </div>
          <!-- Pending Approvals -->
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i></span> Pending Approvals</div>
              <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('applications')">View All</button>
            </div>
            <div class="p-card-body" style="padding-top:0;">
              ${pendingApps.length === 0
                ? `<div class="portal-empty-state" style="padding:24px"><div class="empty-icon"><i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-sub">No pending approvals</div></div>`
                : pendingApps.slice(0,4).map(a => `
                  <div class="approval-item">
                    <div class="p-list-avatar">${_initials(a.studentName)}</div>
                    <div class="approval-info">
                      <div class="approval-name">${_escHtml(a.studentName || '')}</div>
                      <div class="approval-prog">${_escHtml(a.programme || '')}</div>
                    </div>
                    <div class="approval-actions">
                      <button class="approval-btn approve update-app-status-btn" data-id="${a.id}" data-status="Approved"><i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i></button>
                      <button class="approval-btn reject update-app-status-btn" data-id="${a.id}" data-status="Rejected"><i data-lucide="x" style="width:16px;height:16px;vertical-align:middle;"></i></button>
                    </div>
                  </div>`).join('')
              }
            </div>
          </div>
          <!-- Recent Registrations -->
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="sparkles" style="width:16px;height:16px;vertical-align:middle;"></i></span> Recent Registrations</div>
            </div>
            <div class="p-card-body" style="padding-top:0;">
              ${(data.students || []).slice(0,4).map((s,i) => {
                const colors = ['blue','green','amber','rose'];
                return `<div class="p-list-item">
                  <div class="p-list-avatar ${colors[i % colors.length]}">${_initials(s.name || s.email)}</div>
                  <div class="p-list-info">
                    <div class="p-list-title">${_escHtml(s.name || s.email || '')}</div>
                    <div class="p-list-sub">${_escHtml(s.email || '')}</div>
                  </div>
                  <span class="p-badge p-badge-enrolled">Student</span>
                </div>`;
              }).join('') || '<div style="font-size:13px;color:var(--p-text-2);padding:12px 0">No students yet.</div>'}
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom: Quick Actions + Recent Applications -->
      <div class="portal-analytics-grid" style="margin-bottom:24px;">
        <!-- Quick Actions -->
        <div class="p-card">
          <div class="p-card-header">
            <div class="p-card-title"><span class="card-icon"><i data-lucide="zap" style="width:16px;height:16px;vertical-align:middle;"></i></span> Quick Actions</div>
          </div>
          <div class="portal-quick-actions">
            <button class="quick-action-btn" onclick="NzeruPortalV2.navigateToTab('students-admin')">
              <span class="qa-icon"><i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i></span> Add Student
            </button>
            <button class="quick-action-btn" onclick="NzeruPortalV2.navigateToTab('teacher-applications')">
              <span class="qa-icon"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i></span> Teacher Applications
            </button>
            <button class="quick-action-btn" onclick="NzeruPortalV2.navigateToTab('classes-admin')">
              <span class="qa-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></span> Create Class
            </button>
            <button class="quick-action-btn" onclick="NzeruPortalV2.navigateToTab('lessons-admin')">
              <span class="qa-icon"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></span> Upload Lesson
            </button>
          </div>
        </div>
        <!-- Recent Applications Summary -->
        <div class="p-card">
          <div class="p-card-header">
            <div class="p-card-title"><span class="card-icon"><i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i></span> Recent Applications</div>
            <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('applications')">View All</button>
          </div>
          <div class="p-card-body" style="padding-top:0;">
            <div class="p-table-wrap">
              <table class="p-table">
                <thead><tr><th>Name</th><th>Programme</th><th>Status</th></tr></thead>
                <tbody>
                  ${(data.applications || []).slice(0,5).map(a => `
                    <tr>
                      <td><strong>${_escHtml(a.studentName || '')}</strong></td>
                      <td style="font-size:12px">${_escHtml(a.programme || '')}</td>
                      <td><span class="p-badge p-badge-${(a.status||'').toLowerCase().replace(' ','-')}">${_escHtml(a.status || '')}</span></td>
                    </tr>`).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--p-text-2)">No applications</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Join Our WhatsApp Community -->
      <div class="p-card" style="background:linear-gradient(135deg,#25D366,#128C7E);border:none;margin-bottom:24px;">
        <div class="p-card-body" style="text-align:center;padding:32px 24px;color:#fff;">
          <div style="font-size:48px;margin-bottom:16px;"><i data-lucide="message-circle" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div style="font-size:20px;font-weight:600;margin-bottom:8px;">Join Our WhatsApp Community</div>
          <div style="font-size:14px;opacity:0.95;margin-bottom:20px;">Stay connected with students, teachers, and administrators through our official WhatsApp community for updates, support, and important announcements.</div>
          <a href="YOUR_WHATSAPP_GROUP_LINK" target="_blank" rel="noopener" class="p-btn" style="background:#fff;color:#128C7E;font-weight:600;border:none;display:inline-block;padding:10px 24px;border-radius:6px;text-decoration:none;cursor:pointer;">
            <i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Join WhatsApp Community
          </a>
        </div>
      </div>
    `;

    updateClock();

    
    const chartData = window.NzeruUtils?.buildDashboardChartData ? window.NzeruUtils.buildDashboardChartData(data) : {};
    _loadChartJs(() => initCharts(chartData));
  }

  
  function buildTeacherDashboardHome(data, container) {
    const myClasses = data.classes || [];
    const myStudents = data.students || [];
    const myLessons = data.lessons || [];
    const profile = data.profile || {};
    const teacherAssignments = (data.subjects || []).slice(0, 6);

    container.innerHTML = `
      <div class="portal-welcome-banner">
        <div class="welcome-copy">
          <div class="welcome-greeting" id="mainGreeting">Good day, ${_escHtml(profile.name || 'Teacher')}! <i data-lucide="hand" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="welcome-datetime" id="portalDateTime">--:-- -- &nbsp;·&nbsp; ---</div>
          <div class="welcome-subtitle" id="mainSubtitle">My Classes • ${myClasses.length} active class${myClasses.length !== 1 ? 'es' : ''} • ${teacherAssignments.length} assigned subject${teacherAssignments.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      <!-- Stats -->
      <div class="portal-stats-grid">
        <div class="portal-stat-card" style="--stat-color:var(--p-grad);--stat-bg:rgba(138,43,226,0.1)">
          <div class="stat-card-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myClasses.length}</div>
          <div class="stat-card-label">My Classes</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#60a5fa);--stat-bg:rgba(59,130,246,0.1)">
          <div class="stat-card-icon"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myStudents.length}</div>
          <div class="stat-card-label">My Students</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#22c55e,#4ade80);--stat-bg:rgba(34,197,94,0.1)">
          <div class="stat-card-icon"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myLessons.length}</div>
          <div class="stat-card-label">Lessons Published</div>
        </div>
      </div>

      <!-- Today's Classes -->
      <div class="p-card" style="margin-bottom:20px;">
        <div class="p-card-header">
          <div class="p-card-title"><span class="card-icon"><i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i></span> My Classes</div>
          <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('classes')">All Classes</button>
        </div>
        <div class="p-card-body" style="padding-top:0;">
          ${myClasses.length === 0
            ? `<div class="portal-empty-state"><div class="empty-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-sub">No classes assigned yet</div></div>`
            : `<div class="dashboard-grid-cards" style="padding:16px 0;">
                ${myClasses.map((c, idx) => {
                  const studentCount = (c.studentIds || c.students || []).length;
                  const BANNERS = [
                    'linear-gradient(135deg,#1e1b4b 0%,#4c1d95 60%,#7c3aed 100%)',
                    'linear-gradient(135deg,#0f172a 0%,#1e3a5f 60%,#2563eb 100%)',
                    'linear-gradient(135deg,#064e3b 0%,#065f46 60%,#059669 100%)',
                    'linear-gradient(135deg,#431407 0%,#7c2d12 60%,#ea580c 100%)',
                  ];
                  const ICONS = ['school','book-open','graduation-cap','clipboard-list'];
                  const banner = BANNERS[idx % BANNERS.length];
                  const icon = ICONS[idx % ICONS.length];
                  const prog = Math.min(100, 40 + idx * 15);
                  const avatarColors = ['#8b5cf6','#3b82f6','#10b981','#f59e0b'];
                  const fakeAvatars = Array.from({length: Math.min(3, Math.max(1, studentCount || 2))}, (_,i) => avatarColors[i % avatarColors.length]);
                  return `
                  <div class="nz-edu-card">
                    <div class="nz-edu-card__banner" style="background:${banner};">
                      <div class="nz-edu-card__banner-overlay"></div>
                      <div class="nz-edu-card__banner-icon"><i data-lucide="${icon}" style="width:28px;height:28px;"></i></div>
                      <button class="nz-edu-card__fav" title="Favourite"><i data-lucide="star" style="width:15px;height:15px;"></i></button>
                      <button class="nz-edu-card__menu" title="More options"><i data-lucide="more-vertical" style="width:15px;height:15px;"></i></button>
                    </div>
                    <div class="nz-edu-card__body">
                      <div class="nz-edu-card__top">
                        <div class="nz-edu-card__title">${_escHtml(c.name || c.id || '')}</div>
                        <span class="nz-edu-card__badge nz-edu-card__badge--active">Active</span>
                      </div>
                      <div class="nz-edu-card__grade">${_escHtml(c.id || '')}</div>
                      <div class="nz-edu-card__stats">
                        <div class="nz-edu-card__stat"><i data-lucide="users" style="width:13px;height:13px;"></i><span>${studentCount} Students</span></div>
                        <div class="nz-edu-card__stat"><i data-lucide="book-open" style="width:13px;height:13px;"></i><span>${teacherAssignments.length} Subjects</span></div>
                        <div class="nz-edu-card__stat"><i data-lucide="graduation-cap" style="width:13px;height:13px;"></i><span>${_escHtml(c.teacher || 'You')}</span></div>
                      </div>
                      <div class="nz-edu-card__progress-row">
                        <span class="nz-edu-card__progress-label">Progress</span>
                        <span class="nz-edu-card__progress-pct">${prog}%</span>
                      </div>
                      <div class="nz-edu-card__progress-track"><div class="nz-edu-card__progress-fill" style="width:${prog}%"></div></div>
                      <div class="nz-edu-card__footer">
                        <div class="nz-edu-card__avatars">
                          ${fakeAvatars.map(col => `<div class="nz-edu-card__avatar" style="background:${col};"></div>`).join('')}
                          ${studentCount > 3 ? `<div class="nz-edu-card__avatar nz-edu-card__avatar--more">+${studentCount - 3}</div>` : ''}
                        </div>
                        <button class="nz-edu-card__cta" onclick="NzeruPortalV2.navigateToTab('lessons-mgr');">
                          Open Subject <i data-lucide="arrow-right" style="width:14px;height:14px;"></i>
                        </button>
                      </div>
                    </div>
                  </div>`;
                }).join('')}
              </div>`
        </div>
      </div>

      <!-- Recent Students -->
      <div class="p-card">
        <div class="p-card-header">
          <div class="p-card-title"><span class="card-icon"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i></span> My Students</div>
          <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('students')">View All</button>
        </div>
        <div class="p-card-body" style="padding-top:0;">
          ${myStudents.slice(0,5).map((s,i) => {
            const colors = ['blue','green','amber','rose','teal'];
            return `<div class="p-list-item">
              <div class="p-list-avatar ${colors[i%colors.length]}">${_initials(s.name||s.email)}</div>
              <div class="p-list-info">
                <div class="p-list-title">${_escHtml(s.name||'')}</div>
                <div class="p-list-sub">${_escHtml(s.email||'')}</div>
              </div>
              <span class="p-badge p-badge-enrolled">Enrolled</span>
            </div>`;
          }).join('') || '<div class="portal-empty-state"><div class="empty-sub">No students yet</div></div>'}
        </div>
      </div>
    `;

    updateClock();
  }

  
  function formatClassName(c) {
    if (c.name && c.name !== String(c.id).toUpperCase()) return c.name;
    const id = String(c.id || '').trim().toLowerCase();
    const formatted = id.replace(/(?:^|-)(\d+)$/, ' $1').replace(/(?:^|-)(\w)/g, (_, ch) => ' ' + ch.toUpperCase()).trim();
    return formatted || id.toUpperCase();
  }

  function buildStudentDashboardHome(data, container) {
    const myClasses = data.classes || [];
    const myLessons = data.lessons || [];
    const myInvoices = data.invoices || [];
    const profile = data.profile || {};
    const currentClass = myClasses[0] || {};
    if (currentClass && !currentClass._displayName) currentClass._displayName = formatClassName(currentClass);
    const myTimetables = data.timetables || [];
    const myAssignments = data.assignments || [];
    const myTeachers = data.teachers || [];
    const mySubjects = data.subjects || [];

    container.innerHTML = `
      <div class="portal-welcome-banner">
        <div class="welcome-copy">
          <div class="welcome-greeting" id="mainGreeting">Welcome Back, ${_escHtml(profile.name || 'Student')} <i data-lucide="hand" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="welcome-datetime" id="portalDateTime">--:-- -- &nbsp;·&nbsp; ---</div>
          <div class="welcome-subtitle" id="mainSubtitle">Programme: ${_escHtml(profile.programmeType || profile.programme || 'MSCE')} · Current Class: ${_escHtml(currentClass._displayName || currentClass.name || currentClass.id || 'Unassigned')} · Status: ${_escHtml(profile.status || 'Active')} · Academic Year: ${_escHtml(profile.academicYear || new Date().getFullYear())}</div>
        </div>
        <div class="welcome-meta">
          <div class="welcome-meta-chip">
            <div class="meta-chip-label">Classes</div>
            <div class="meta-chip-value">${myClasses.length}</div>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div class="portal-stats-grid">
        <div class="portal-stat-card" style="--stat-color:var(--p-grad);--stat-bg:rgba(138,43,226,0.1)">
          <div class="stat-card-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myClasses.length}</div>
          <div class="stat-card-label">My Classes</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#8a2be2,#6366f1);--stat-bg:rgba(138,43,226,0.1)">
          <div class="stat-card-icon"><i data-lucide="users" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myTeachers.length}</div>
          <div class="stat-card-label">My Teachers</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#60a5fa);--stat-bg:rgba(59,130,246,0.1)">
          <div class="stat-card-icon"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myLessons.length}</div>
          <div class="stat-card-label">Lessons</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#22c55e,#4ade80);--stat-bg:rgba(34,197,94,0.1)">
          <div class="stat-card-icon"><i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myTimetables.length}</div>
          <div class="stat-card-label">Timetable Items</div>
        </div>
        <div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#f59e0b,#fbbf24);--stat-bg:rgba(245,158,11,0.12)">
          <div class="stat-card-icon"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="stat-card-value">${myAssignments.length}</div>
          <div class="stat-card-label">Assignments</div>
        </div>
      </div>

      <!-- LMS section cards -->
      <div class="portal-section-header">
        <div>
          <div class="portal-section-title">My Class</div>
          <div class="portal-section-subtitle">Your class and your own subject content only.</div>
        </div>
      </div>
      <div class="dashboard-grid-cards" style="margin-bottom:24px;">
        ${myClasses.length === 0
          ? `<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No classes yet</div><div class="empty-sub">Your enrolled classes will appear here</div></div></div>`
          : myClasses.map((c, idx) => {
            if (!c._displayName) c._displayName = formatClassName(c);
            const studentCount = (c.studentIds || c.students || []).length;
            const classLessons = myLessons.filter(l => l.classId === c.id || l.classId === c.name);
            const lessonCount = classLessons.length;
            const teacherName = c.teacher || c.teacherName || (myTeachers[0] && myTeachers[0].name) || '';
            const prog = Math.min(100, Math.max(10, (lessonCount > 0 ? Math.floor((lessonCount / Math.max(lessonCount + 4, 10)) * 100) : 25) + idx * 7));
            const BANNERS = [
              'linear-gradient(135deg,#1e1b4b 0%,#4c1d95 60%,#7c3aed 100%)',
              'linear-gradient(135deg,#0f172a 0%,#1e3a5f 60%,#2563eb 100%)',
              'linear-gradient(135deg,#064e3b 0%,#065f46 60%,#059669 100%)',
              'linear-gradient(135deg,#431407 0%,#7c2d12 60%,#ea580c 100%)',
            ];
            const ICONS = ['graduation-cap','book-open','school','clipboard-list'];
            const banner = BANNERS[idx % BANNERS.length];
            const icon = ICONS[idx % ICONS.length];
            const avatarColors = ['#8b5cf6','#3b82f6','#10b981','#f59e0b','#ef4444'];
            const fakeAvatars = Array.from({length: Math.min(3, Math.max(1, studentCount || 2))}, (_,i) => avatarColors[i % avatarColors.length]);
            return `
            <div class="nz-edu-card">
              <div class="nz-edu-card__banner" style="background:${banner};">
                <div class="nz-edu-card__banner-overlay"></div>
                <div class="nz-edu-card__banner-icon"><i data-lucide="${icon}" style="width:28px;height:28px;"></i></div>
                <button class="nz-edu-card__fav" title="Favourite" aria-label="Favourite">
                  <i data-lucide="star" style="width:15px;height:15px;"></i>
                </button>
                <button class="nz-edu-card__menu" title="More options" aria-label="More options">
                  <i data-lucide="more-vertical" style="width:15px;height:15px;"></i>
                </button>
              </div>
              <div class="nz-edu-card__body">
                <div class="nz-edu-card__top">
                  <div class="nz-edu-card__title">${_escHtml(c._displayName)}</div>
                  <span class="nz-edu-card__badge nz-edu-card__badge--active">Active</span>
                </div>
                <div class="nz-edu-card__grade">${_escHtml(c.grade || c.level || c.id || '')}</div>
                <div class="nz-edu-card__stats">
                  <div class="nz-edu-card__stat">
                    <i data-lucide="users" style="width:13px;height:13px;"></i>
                    <span>${studentCount || '—'} Students</span>
                  </div>
                  <div class="nz-edu-card__stat">
                    <i data-lucide="book-open" style="width:13px;height:13px;"></i>
                    <span>${lessonCount} Lessons</span>
                  </div>
                  ${teacherName ? `<div class="nz-edu-card__stat">
                    <i data-lucide="graduation-cap" style="width:13px;height:13px;"></i>
                    <span>${_escHtml(teacherName)}</span>
                  </div>` : ''}
                </div>
                <div class="nz-edu-card__progress-row">
                  <span class="nz-edu-card__progress-label">Progress</span>
                  <span class="nz-edu-card__progress-pct">${prog}%</span>
                </div>
                <div class="nz-edu-card__progress-track">
                  <div class="nz-edu-card__progress-fill" style="width:${prog}%"></div>
                </div>
                <div class="nz-edu-card__footer">
                  <div class="nz-edu-card__avatars">
                    ${fakeAvatars.map(col => `<div class="nz-edu-card__avatar" style="background:${col};"></div>`).join('')}
                    ${studentCount > 3 ? `<div class="nz-edu-card__avatar nz-edu-card__avatar--more">+${studentCount - 3}</div>` : ''}
                  </div>
                  <button class="nz-edu-card__cta" onclick="if(window.NzeruUIHelpers){window.NzeruUIHelpers.setClassFilter('${_escHtml(c.id||'')}');}NzeruPortalV2.navigateToTab('lessons');">
                    Attend Class <i data-lucide="arrow-right" style="width:14px;height:14px;"></i>
                  </button>
                </div>
              </div>
            </div>`}).join('')}
      </div>

      <!-- My Teachers -->
      <div class="portal-section-header">
        <div>
          <div class="portal-section-title">My Teachers</div>
          <div class="portal-section-subtitle">Your subject teachers and their recent activity.</div>
        </div>
        <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('my-teachers')">View All</button>
      </div>
      <div class="dashboard-grid-cards" style="margin-bottom:24px;">
        ${function() {
          if (myTeachers.length === 0) return '<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No teachers assigned</div><div class="empty-sub">Teachers will appear here once assigned to your subjects.</div></div></div>';
          var _tCache = {};
          myLessons.forEach(function(_l) { if (_l.teacherId) _tCache[_l.teacherId] = (_tCache[_l.teacherId] || 0) + 1; });
          return myTeachers.slice(0, 4).map(function(t) {
            var _n = t.name || t.teacherName || t.email || 'Teacher';
            var _p = t.photo || t.photoUrl || t.imageUrl;
            var _subs = mySubjects.filter(function(s) { return s.teacherId === t.id || s.teacherUid === t.uid || s.teacherEmail === t.email; }).map(function(s) { return s.name || s.id; });
            var _lCount = _tCache[t.id] || 0;
            var _qual = t.qualifications || t.qualification || t.bio || t.biography || '';
            return '<div class="p-card" style="display:flex; gap:14px; align-items:flex-start; padding:16px;">' +
              (_p ? '<img src="' + _escHtml(_p) + '" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid #8a2be2;flex-shrink:0;">'
                : '<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#8a2be2,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;flex-shrink:0;">' + _escHtml(_n.charAt(0).toUpperCase()) + '</div>') +
              '<div style="flex:1;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;">' +
                  '<h4 style="margin:0;font-size:15px;color:var(--p-text);">' + _escHtml(_n) + '</h4>' +
                  (_lCount > 0 ? '<span style="font-size:11px;background:rgba(138,43,226,0.1);color:#8a2be2;padding:2px 8px;border-radius:10px;font-weight:600;">' + _lCount + ' lesson' + (_lCount !== 1 ? 's' : '') + '</span>' : '') +
                '</div>' +
                (_qual ? '<div style="font-size:12px;color:var(--p-text-2);margin:2px 0 6px;">' + _escHtml(_qual) + '</div>' : '') +
                (_subs.length > 0 ? '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">' + _subs.map(function(s) { return '<span style="font-size:11px;background:rgba(138,43,226,0.08);color:#8a2be2;padding:2px 8px;border-radius:8px;font-weight:500;">' + _escHtml(s) + '</span>'; }).join('') + '</div>' : '') +
              '</div>' +
            '</div>';
          }).join('');
        }()}
      </div>

      <!-- LMS Summary Panels -->
      <div class="portal-content-grid">
        <div class="p-card">
          <div class="p-card-header">
            <div class="p-card-title"><span class="card-icon"><i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i></span> Lessons</div>
            <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('lessons')">All Lessons</button>
          </div>
          <div class="p-card-body" style="padding-top:0;">
            ${myLessons.length === 0
              ? `<div class="portal-empty-state"><div class="empty-icon"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-sub">No lessons available yet</div></div>`
              : myLessons.slice(0,4).map(l => {
                var _tName = l.teacherName || '';
                var _tId = l.teacherId || '';
                var _fTeacher = _tName ? _tName : (_tId ? myTeachers.find(function(t) { return t.id === _tId || t.uid === _tId; }) : null);
                var _dispTeacher = _fTeacher ? (_fTeacher.name || _fTeacher.teacherName || '') : _tName;
                return '<div class="continue-learning-item" onclick="window.open(\'' + _escHtml(l.videoUrl||'#') + '\',\'_blank\')">' +
                  '<div class="cl-thumb"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div>' +
                  '<div class="cl-info">' +
                    '<div class="cl-title">' + _escHtml(l.title||'') + '</div>' +
                    '<div class="cl-sub">' + (_dispTeacher ? _escHtml(_dispTeacher) + ' · ' : '') + 'Class: ' + _escHtml(l.classId||'') + '</div>' +
                    '<div class="cl-progress-bar"><div class="cl-progress-fill" style="width:' + Math.floor(Math.random()*60+10) + '%"></div></div>' +
                  '</div>' +
                '</div>';
              }).join('')}
          </div>
        </div>

        <!-- Analytics -->
        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></span> Subjects</div>
            </div>
            <div class="p-card-body" style="padding-top:0;">
              ${(data.subjects || []).slice(0, 5).map(subject => `
                <div class="p-list-item">
                  <div class="p-list-info">
                    <div class="p-list-title">${_escHtml(subject.name || subject.id || '')}</div>
                    <div class="p-list-sub">${_escHtml(subject.classId || 'General')}</div>
                  </div>
                  <span class="p-badge p-badge-active">Assigned</span>
                </div>`).join('') || '<div style="font-size:13px;color:var(--p-text-2);padding:10px 0">No subjects assigned</div>'}
            </div>
          </div>
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i></span> Assignments</div>
            </div>
            <div class="p-card-body" style="padding-top:0;">
              ${(data.assignments || []).slice(0, 3).map(assignment => `
                <div class="p-list-item">
                  <div class="p-list-info">
                    <div class="p-list-title">${_escHtml(assignment.title || assignment.name || '')}</div>
                    <div class="p-list-sub">${_escHtml(assignment.classId || '')}</div>
                  </div>
                  <span class="p-badge p-badge-pending">Open</span>
                </div>`).join('') || '<div style="font-size:13px;color:var(--p-text-2);padding:10px 0">No assignments yet</div>'}
            </div>
          </div>
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i></span> Timetable</div>
            </div>
            <div class="p-card-body" style="padding-top:0;">
              ${(data.timetables || []).slice(0, 3).map(timetable => `
                <div class="p-list-item">
                  <div class="p-list-info">
                    <div class="p-list-title">${_escHtml(timetable.title || timetable.day || 'Class Timetable')}</div>
                    <div class="p-list-sub">${_escHtml(timetable.classId || '')} · ${_escHtml(timetable.time || '')}</div>
                  </div>
                  <span class="p-badge p-badge-active">Scheduled</span>
                </div>`).join('') || '<div style="font-size:13px;color:var(--p-text-2);padding:10px 0">No timetable items</div>'}
            </div>
          </div>
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="bar-chart-2" style="width:16px;height:16px;vertical-align:middle;"></i></span> Progress</div>
            </div>
            <div class="p-card-body" style="text-align:center;">
              <div class="analytics-ring" style="--pct:78">
                <span class="analytics-ring-value">78%</span>
              </div>
              <div style="font-size:13px;font-weight:600;color:var(--p-text)">Attendance Rate</div>
              <div style="font-size:11.5px;color:var(--p-text-2);margin-top:4px;">Above average</div>
            </div>
          </div>
          <div class="p-card">
            <div class="p-card-header">
              <div class="p-card-title"><span class="card-icon"><i data-lucide="dollar-sign" style="width:16px;height:16px;vertical-align:middle;"></i></span> Invoices</div>
              <button class="p-card-action" onclick="NzeruPortalV2.navigateToTab('invoices')">View</button>
            </div>
            <div class="p-card-body" style="padding-top:0;">
              ${myInvoices.slice(0,3).map(inv => `
                <div class="p-list-item">
                  <div class="p-list-info">
                    <div class="p-list-title">${_escHtml(inv.applicationNo||'')}</div>
                    <div class="p-list-sub">MWK ${Number(inv.amount||0).toLocaleString()}</div>
                  </div>
                  <span class="p-badge p-badge-${(inv.status||'').toLowerCase()}">${_escHtml(inv.status||'')}</span>
                </div>`).join('') || '<div style="font-size:13px;color:var(--p-text-2);padding:10px 0">No invoices</div>'}
            </div>
          </div>
        </div>
      </div>
    `;

    updateClock();
  }

  
  function navigateToTab(tabId) {
    
    const btn = document.querySelector(`.sidebar-nav-item[data-tab="${tabId}"]`);
    if (btn) {
      btn.click();
    }
  }

  
  function readHashTab() {
    const hash = window.location.hash;
    if (hash && hash.startsWith('#tab=')) {
      return hash.replace('#tab=', '');
    }
    return null;
  }

  function setHashTab(tabId) {
    history.replaceState(null, '', '#tab=' + tabId);
  }

  
  function _initials(name) {
    if (!name) return '?';
    const parts = String(name).trim().split(' ');
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function populateUserInitials(userName, userEmail) {
    const initials = _initials(userName || userEmail || 'User');
    const navInitials = document.querySelector('.navbar-profile-initials');
    const sidebarInitials = document.querySelector('.sidebar-user-initials');
    if (navInitials) navInitials.textContent = initials;
    if (sidebarInitials) sidebarInitials.textContent = initials;
  }

  function _escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function _hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  }

  function _loadChartJs(callback) {
    if (typeof Chart !== 'undefined') { callback(); return; }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js';
    script.onload = callback;
    document.head.appendChild(script);
  }

  
  window.NzeruPortalV2 = {
    navigateToTab,
    buildAdminDashboardHome,
    buildTeacherDashboardHome,
    buildStudentDashboardHome,
    showSkeletons,
    initCharts,
    listenForNotifications,
    listenForRealtimeContentUpdates,
    setHashTab,
    readHashTab,
    populateUserInitials,
    openSidePanel,
    closeSidePanel,
  };

  
  document.addEventListener('DOMContentLoaded', () => {
    portalRoot    = document.getElementById('portalRoot') || document.getElementById('dashboardSection');
    sidebar       = document.getElementById('portalSidebar');
    overlay       = document.getElementById('sidebarOverlay');
    navbarToggle  = document.getElementById('navbarToggle');
    themeToggle   = document.getElementById('themeToggle');
    profileBtn    = document.getElementById('navProfileBtn');
    profileDropdown = document.getElementById('navProfileDropdown');
    notifBtn      = document.getElementById('navNotifBtn');
    notifDropdown = document.getElementById('notifDropdown');
    loginSection  = document.getElementById('loginSection');
    mainContent   = document.getElementById('portalMain');

    
    initTheme();

    
    initSidebar();

    
    if (navbarToggle) navbarToggle.addEventListener('click', toggleSidebar);
    if (overlay) overlay.addEventListener('click', closeMobileSidebar);

    
    document.querySelectorAll('.sidebar-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isMobile()) closeMobileSidebar();
      });
    });

    
    if (themeToggle) {
      themeToggle.addEventListener('click', toggleTheme);
    }

    
    initProfileDropdown();
    initNotifDropdown();
    initSidePanel();
    initNavbarSearch();

    
    setInterval(updateClock, 1000);
    updateClock();

    
    window.addEventListener('resize', () => {
      if (!isMobile()) {
        closeMobileSidebar();
        
        const saved = localStorage.getItem(LS_SIDEBAR);
        if (portalRoot) portalRoot.classList.toggle('sidebar-collapsed', saved === '1');
      }
    });
  });

})();
