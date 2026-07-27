(function () {
  'use strict';

  let adminProfile = null;
  let cachedData = null;
  let currentTab = 'dashboard-home';
  let initPromise = null;
  let _chatUnsub = null;

  function _startChatUnreadListener() {
    if (!adminProfile) return;
    const uid = adminProfile.uid || adminProfile.id;
    if (!uid) return;
    if (_chatUnsub) { _chatUnsub(); _chatUnsub = null; }
    const d = (typeof db !== 'undefined' && db) ? db : (typeof firebase !== 'undefined' ? firebase.firestore() : null);
    if (!d) return;
    _chatUnsub = d.collection('chats').onSnapshot(snap => {
      let totalUnread = 0;
      snap.forEach(doc => {
        const data = doc.data();
        if (data.unreadCounts && data.unreadCounts[uid]) totalUnread += data.unreadCounts[uid];
      });
      _updateChatBadge(totalUnread);
    }, () => {});
  }

  function _updateChatBadge(count) {
    const label = count > 99 ? '99+' : count;
    
    document.querySelectorAll('.sidebar-nav-item[data-tab="chat"] .sidebar-nav-badge').forEach(el => el.remove());
    if (count > 0) {
      document.querySelectorAll('.sidebar-nav-item[data-tab="chat"]').forEach(btn => {
        const badge = document.createElement('span');
        badge.className = 'sidebar-nav-badge';
        badge.textContent = label;
        btn.appendChild(badge);
      });
    }
  }

  function getNavConfig() {
    const icons = window.NzeruIcons || {};
    return [
      { group: 'MAIN', items: [
        { id: 'dashboard-home', label: 'Dashboard',    icon: icons.dashboard || '<i data-lucide="home" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'chat',          label: 'Chat',          icon: icons.community || '<i data-lucide="message-circle" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      ]},
      { group: 'ACADEMICS', items: [
        { id: 'analytics',                label: 'Analytics',           icon: icons.analytics || '<i data-lucide="bar-chart-2" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'applications',             label: 'Applications',         icon: icons.applications || '<i data-lucide="clipboard-list" style="width:22px;height:22px;vertical-align:middle;"></i>', badge: true },
        { id: 'teacher-applications',     label: 'Teacher Applications', icon: icons.teacherApp || '<i data-lucide="book-open" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'students-admin',           label: 'Students',             icon: icons.students || '<i data-lucide="graduation-cap" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'teachers-admin',           label: 'Teachers',             icon: icons.teachers || '<i data-lucide="book-open" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'classes-admin',            label: 'Classes',              icon: icons.classes || '<i data-lucide="school" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'lessons-admin',            label: 'Lessons',              icon: icons.lessons || '<i data-lucide="video" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'trainings-admin',          label: 'Training Management', icon: icons.trainings || '<i data-lucide="book-open" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      ]},
      { group: 'FINANCE', items: [
        { id: 'invoices-admin', label: 'Invoices', icon: icons.invoices || '<i data-lucide="dollar-sign" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      ]},
      { group: 'SYSTEM', items: [
        { id: 'admin-profile',        label: 'My Profile',     icon: icons.profile || '<i data-lucide="user" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'notifications',        label: 'Notifications',  icon: icons.notifications || '<i data-lucide="bell" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'user-approvals',       label: 'User Approvals', icon: icons.approvals || '<i data-lucide="check-circle" style="width:22px;height:22px;vertical-align:middle;"></i>' },
        { id: 'settings',             label: 'Settings',       icon: icons.settings || '<i data-lucide="settings" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      ]},
      { group: 'COMMUNITY', items: [
        { id: 'whatsapp',       label: 'Community',    icon: icons.community || '<i data-lucide="message-circle" style="width:22px;height:22px;vertical-align:middle;"></i>', link: 'https://chat.whatsapp.com/DLuBc1zP2rbIglTKbT7ONb' },
      ]},
    ];
  }

  
  document.addEventListener('DOMContentLoaded', () => {
    if (window.__nzeruAdminPortalInitialized) return;
    window.__nzeruAdminPortalInitialized = true;

    
    NzeruPermissions.guardPortalPage('administrator', true, async (profile) => {
      adminProfile = profile;
      setupUserProfileUI(profile);
      renderSidebarNav();
      setupEventListeners();
      _startChatUnreadListener();
      await loadAdminData();
    });
  });

  function setupUserProfileUI(profile) {
    const nameEl = document.getElementById('sidebarUserName');
    const roleEl = document.getElementById('sidebarUserRole');
    const navNameEl = document.getElementById('navProfileName');
    const dpNameEl = document.getElementById('dropdownProfileName');
    const dpEmailEl = document.getElementById('dropdownProfileEmail');

    if (nameEl) nameEl.textContent = profile.name || profile.email;
    if (roleEl) roleEl.textContent = 'Administrator';
    if (navNameEl) navNameEl.textContent = profile.name || profile.email;
    if (dpNameEl) dpNameEl.textContent = profile.name || profile.email;
    if (dpEmailEl) dpEmailEl.textContent = profile.email || '';
  }

  function renderSidebarNav() {
    const nav = document.getElementById('sidebarNav');
    if (!nav) return;
    nav.innerHTML = '';

    const pendingCount = (cachedData?.applications || []).filter(a => a.status === 'Pending' || a.status === 'Under Review').length;
    const navConfig = getNavConfig();

    navConfig.forEach(group => {
      const groupEl = document.createElement('div');
      groupEl.className = 'sidebar-group';

      const label = document.createElement('div');
      label.className = 'sidebar-group-label';
      label.textContent = group.group;
      groupEl.appendChild(label);

      group.items.forEach(item => {
        const btn = document.createElement('button');
        btn.className = 'sidebar-nav-item' + (item.id === currentTab ? ' active' : '');
        btn.dataset.tab = item.id;
        btn.setAttribute('data-tooltip', item.label);
        btn.setAttribute('type', 'button');

        const hasBadge = item.badge && pendingCount > 0;
        btn.innerHTML = `
          <span class="sidebar-nav-icon">${item.icon}</span>
          <span class="sidebar-nav-label">${NzeruUtils.escHtml(item.label)}</span>
          ${hasBadge ? `<span class="sidebar-nav-badge">${pendingCount}</span>` : ''}
        `;

        btn.addEventListener('click', () => {
          if (item.link) {
            window.open(item.link, '_blank');
          } else {
            document.querySelectorAll('.sidebar-nav-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadTab(item.id);
          }
        });

        groupEl.appendChild(btn);
      });

      nav.appendChild(groupEl);
    });

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function setupEventListeners() {
    if (typeof window.NzeruPortalV2?.initPortalShellUI === 'function') {
      window.NzeruPortalV2.initPortalShellUI();
    }
    const logoutBtns = [document.getElementById('portalLogoutBtn'), document.getElementById('dropdownLogoutBtn')].filter(Boolean);
    logoutBtns.forEach(btn => {
      if (!btn.__nzeruBound) {
        btn.__nzeruBound = true;
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          await NzeruAuthModule.signOutUser();
          window.location.href = NzeruRouter.getLoginPath();
        });
      }
    });
  }

  let _lastFetch = 0;
  async function loadAdminData(force = false) {
    const now = Date.now();
    if (!force && cachedData && (now - _lastFetch) < 60000) {
      loadTab(currentTab);
      return;
    }
    if (force) initPromise = null;
    if (initPromise) return initPromise;

    const area = document.getElementById('tabContentArea');
    NzeruUtils.renderLoadingState(area);

    initPromise = (async () => {
      try {
        if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getDashboardData === 'function') {
          cachedData = await NzeruAPI.getDashboardData({ quick: true, tab: currentTab, forceRefresh: force, profile: adminProfile, role: 'administrator' });
        } else if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.fetchAllData === 'function') {
          cachedData = await NzeruAPI.fetchAllData();
        } else {
          cachedData = { applications: [], teachers: [], students: [], classes: [], lessons: [], users: [], profile: adminProfile || {} };
        }
        
        try { window.AdminPortal = window.AdminPortal || {}; window.AdminPortal.cachedData = cachedData; window.cachedData = cachedData; } catch (_) {}

        if (!cachedData || typeof cachedData !== 'object') {
          throw new Error('No dashboard data returned from Firebase.');
        }
        _lastFetch = Date.now();
        renderSidebarNav();
        loadTab(currentTab);

        
        NzeruChat.ensureLoaded().then(function() {
          if (typeof NzeruChat.ensureAllClassGroups === 'function') {
            NzeruChat.ensureAllClassGroups();
          }
        });
      } catch (err) {
        const message = err?.message || 'Failed to fetch data from Firebase';
        NzeruUtils.showToast(message, 'error');
        if (area) {
          area.innerHTML = `<div class="portal-empty-state"><div class="empty-icon">${window.NzeruIcons?.approvals || '<i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;"></i>'}</div><div class="empty-title">Unable to load admin portal</div><div class="empty-sub">${NzeruUtils.escHtml(message)}</div></div>`;
          if (typeof lucide !== 'undefined') lucide.createIcons();
        }
      } finally {
        initPromise = null; 
      }
    })();

    return initPromise;
  }

  function loadTab(tabId) {
    currentTab = tabId;
    const area = document.getElementById('tabContentArea');
    if (!area) return;

    if (tabId === 'dashboard-home') {
      if (!window.NzeruPortalV2?.buildAdminDashboardHome) {
        area.innerHTML = `<div class="portal-empty-state"><div class="empty-icon"><i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">Portal UI not loaded</div><div class="empty-sub">Refresh the page to try again.</div></div>`;
        if (typeof lucide !== 'undefined') lucide.createIcons();
        return;
      }
      window.NzeruPortalV2.buildAdminDashboardHome(cachedData, area);
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } else if (tabId === 'analytics') {
      renderAnalyticsTab(area);
    } else if (tabId === 'trainings-admin') {
      renderTrainingsAdminTab(area, cachedData);
    } else if (tabId === 'teacher-applications') {
      if (typeof NzeruTeacherApps !== 'undefined') {
        NzeruTeacherApps.renderTab(area, cachedData);
      } else {
        area.innerHTML = `<div class="portal-page-title">${window.NzeruIcons?.teacherApp || '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>'} Teacher Applications</div><div class="p-card"><p>Teacher Applications Manager Ready.</p></div>`;
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    } else if (tabId === 'invoices-admin') {
      renderInvoicesAdminTab(area, cachedData);
    } else if (tabId === 'admin-profile') {
      renderAdminProfileTab(area);
    } else if (tabId === 'chat') {
      NzeruChat.ensureLoaded().then(function() {
        NzeruChat.renderChatTab(area, 'administrator', adminProfile, cachedData);
      });
    } else {
      
      if (typeof window.loadTabOriginal === 'function') {
        window.loadTabOriginal(tabId, area, cachedData, 'administrator');
      } else {
        area.innerHTML = `<div class="portal-page-title">${tabId.replace('-', ' ').toUpperCase()}</div><div class="p-card"><p>Admin section loaded.</p></div>`;
      }
    }
  }

  async function renderAdminProfileTab(area) {
    const profile = adminProfile || {};
    const uid = profile.uid || '';
    const photo = profile.photo || profile.photoUrl || profile.imageUrl || '';

    area.innerHTML = `
      <div class="portal-page-title" style="display:flex;align-items:center;gap:12px;">
        <div style="display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;background:rgba(138,43,226,0.1);color:#8a2be2;">
          <i data-lucide="user" style="width:16px;height:16px;vertical-align:middle;"></i>
        </div>
        <div>
          <div style="font-size:20px;font-weight:700;color:var(--p-text,#1e293b);">My Profile</div>
          <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2,#64748b);margin-top:2px;">Manage your administrator account details.</div>
        </div>
      </div>
      <div class="dashboard-grid-cards" style="grid-template-columns:1fr 1fr;gap:24px;">
        <div class="p-card">
          <div class="p-card-header"><div class="p-card-title">Personal Information</div></div>
          <div class="p-card-body">
            <div style="display:flex;align-items:center;gap:20px;margin-bottom:24px;">
              ${photo
                ? `<img src="${NzeruUtils.escHtml(photo)}" alt="Profile" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid #8a2be2;">`
                : `<div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,#8a2be2,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;flex-shrink:0;">${NzeruUtils.initials(profile.name || profile.email || '?')}</div>`
              }
              <div>
                <div style="font-size:18px;font-weight:700;color:var(--p-text);">${NzeruUtils.escHtml(profile.name || profile.email || 'Admin')}</div>
                <div style="font-size:13px;color:var(--p-text-2);margin-top:2px;">${NzeruUtils.escHtml(profile.email || '')}</div>
                <div style="margin-top:6px;"><span class="stat-badge badge-approved">Administrator</span></div>
              </div>
            </div>
            <form id="adminProfileForm" style="display:flex;flex-direction:column;gap:16px;">
              <div class="p-form-group">
                <label class="p-form-label" style="font-weight:600;font-size:13px;">Full Name</label>
                <input class="p-form-input" type="text" id="apName" value="${NzeruUtils.escHtml(profile.name || '')}" placeholder="Your full name" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;">
              </div>
              <div class="p-form-group">
                <label class="p-form-label" style="font-weight:600;font-size:13px;">Email Address</label>
                <input class="p-form-input" type="email" value="${NzeruUtils.escHtml(profile.email || '')}" disabled style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;opacity:0.7;">
                <small style="color:var(--p-text-2);font-size:11px;">Email cannot be changed.</small>
              </div>
              <div class="p-form-group">
                <label class="p-form-label" style="font-weight:600;font-size:13px;">Phone Number</label>
                <input class="p-form-input" type="tel" id="apPhone" value="${NzeruUtils.escHtml(profile.phone || '')}" placeholder="+265 xxx xxx xxx" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;">
              </div>
              <div class="p-form-group">
                <label class="p-form-label" style="font-weight:600;font-size:13px;">Photo URL</label>
                <input class="p-form-input" type="url" id="apPhoto" value="${NzeruUtils.escHtml(photo)}" placeholder="https://example.com/photo.jpg" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;">
                <small style="color:var(--p-text-2);font-size:11px;">Paste a link to your profile photo.</small>
              </div>
              <div class="dashboard-form-actions">
                <button type="submit" class="p-btn p-btn-primary" id="saveAdminProfileBtn">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
        <div class="p-card">
          <div class="p-card-header"><div class="p-card-title">Account Details</div></div>
          <div class="p-card-body">
            <div style="display:flex;flex-direction:column;gap:16px;">
              <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Role</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Administrator</div>
              </div>
              <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Status</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Active</div>
              </div>
              <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">System Access</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Full Admin</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    document.getElementById('adminProfileForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveAdminProfileBtn');
      const updates = {
        name:  document.getElementById('apName').value.trim(),
        phone: document.getElementById('apPhone').value.trim(),
        photo: document.getElementById('apPhoto').value.trim(),
      };
      if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
      try {
        if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.updateProfile === 'function') {
          await NzeruAPI.updateProfile(uid, updates, 'administrator');
        } else if (typeof db !== 'undefined' && uid) {
          await db.collection('users').doc(uid).set(updates, { merge: true });
        }
        Object.assign(adminProfile, updates);
        setupUserProfileUI(adminProfile);
        NzeruUtils.showToast('Profile updated successfully!', 'success');
      } catch (err) {
        NzeruUtils.showToast('Failed to save profile: ' + (err.message || err), 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Save Profile'; }
      }
    });
  }

  async function renderInvoicesAdminTab(area, data) {
    const icons = window.NzeruIcons || {};
    let invoices = data?.invoices || [];
    let applications = data?.applications || [];

    
    if (typeof db !== 'undefined') {
      try {
        const snap = await db.collection('invoices').get();
        invoices = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (data) data.invoices = invoices;
      } catch (_) {  }
    }

    
    const existingInvoiceIds = new Set(invoices.map(inv => inv.invoiceId || inv.applicationNumber || inv.id));
    const pendingApps = applications.filter(a => {
      const appNum = a.applicationNumber || a.id;
      return a.status !== 'Rejected' && !existingInvoiceIds.has(appNum);
    }).map(a => ({
      invoiceId: a.applicationNumber || ('INV-' + a.id),
      applicationNumber: a.applicationNumber,
      studentName: a.studentName || a.applicantName || a.fullName || '',
      studentEmail: a.studentEmail || a.applicantEmail || a.email || '',
      studentUid: a.uid || a.studentUid || '',
      programmeType: a.programme || a.programmeType || 'MSCE',
      classId: a.classId || '',
      classes: a.classes || [],
      selectedSubjects: a.selectedSubjects || [],
      selectedTrainings: a.selectedTrainings || [],
      totalAmount: a.fee || a.amount || 0,
      paymentStatus: 'Pending',
      applicationDateStr: a.date || (a.submittedAt ? String(a.submittedAt).slice(0, 10) : ''),
      approvalDateStr: '',
      paymentDateStr: '',
      _isPendingApplication: true
    }));

    const allInvoices = [...invoices, ...pendingApps];

    const stats = {
      total: allInvoices.length,
      paid: allInvoices.filter(i => String(i.paymentStatus || i.status || '').toLowerCase() === 'paid').length,
      pending: allInvoices.filter(i => String(i.paymentStatus || i.status || '').toLowerCase() === 'pending').length,
      totalRevenue: allInvoices.filter(i => String(i.paymentStatus || i.status || '').toLowerCase() === 'paid').reduce((s, i) => s + Number(i.totalAmount || i.amount || 0), 0)
    };

    area.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:16px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;background:rgba(234,179,8,0.1);color:#ca8a04;">
            ${icons.invoices || '<i data-lucide="dollar-sign" style="width:16px;height:16px;vertical-align:middle;"></i>'}
          </div>
          <div>
            <div class="portal-page-title" style="margin-bottom:2px;font-size:20px;font-weight:700;">Invoice Management</div>
            <p style="color:var(--p-text-2,#64748b);font-size:13px;margin:0;">View, search, and manage all student invoices.</p>
          </div>
        </div>
      </div>

      <div class="portal-stats-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:24px;">
        <div class="p-card" style="padding:18px;">
          <div style="font-size:11px;color:var(--p-text-2,#64748b);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Total Invoices</div>
          <div style="font-size:28px;font-weight:800;color:var(--p-text,#1e293b);margin-top:6px;">${stats.total}</div>
        </div>
        <div class="p-card" style="padding:18px;">
          <div style="font-size:11px;color:var(--p-text-2,#64748b);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Paid</div>
          <div style="font-size:28px;font-weight:800;color:#059669;margin-top:6px;">${stats.paid}</div>
        </div>
        <div class="p-card" style="padding:18px;">
          <div style="font-size:11px;color:var(--p-text-2,#64748b);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Pending</div>
          <div style="font-size:28px;font-weight:800;color:#f59e0b;margin-top:6px;">${stats.pending}</div>
        </div>
        <div class="p-card" style="padding:18px;">
          <div style="font-size:11px;color:var(--p-text-2,#64748b);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Total Revenue</div>
          <div style="font-size:28px;font-weight:800;color:#8a2be2;margin-top:6px;">MWK ${stats.totalRevenue.toLocaleString()}</div>
        </div>
      </div>

      <div class="p-card">
        <div class="p-card-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div class="p-card-title">All Invoices</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input type="text" id="adminInvoiceSearch" placeholder="Search by name, email, invoice #…" style="padding:8px 12px;border:1px solid var(--p-border,#cbd5e1);border-radius:6px;font-size:13px;width:240px;" />
            <select id="adminInvoiceStatusFilter" style="padding:8px 12px;border:1px solid var(--p-border,#cbd5e1);border-radius:6px;font-size:13px;">
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
            </select>
            <select id="adminInvoiceProgrammeFilter" style="padding:8px 12px;border:1px solid var(--p-border,#cbd5e1);border-radius:6px;font-size:13px;">
              <option value="">All Programmes</option>
              <option value="MSCE">MSCE</option>
              <option value="IGSCE">IGSCE</option>
              <option value="Professional">Professional</option>
            </select>
          </div>
        </div>
        <div class="p-card-body" style="padding-top:0;">
          <div class="p-table-wrap">
            <table class="p-table" id="adminInvoicesTable">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Student</th>
                  <th>Programme</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody id="adminInvoicesBody">
                ${renderInvoiceRows(allInvoices)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    
    area.__allInvoices = allInvoices;

    
    const searchInput = document.getElementById('adminInvoiceSearch');
    const statusFilter = document.getElementById('adminInvoiceStatusFilter');
    const programmeFilter = document.getElementById('adminInvoiceProgrammeFilter');

    function applyInvoiceFilters() {
      const q = (searchInput?.value || '').toLowerCase().trim();
      const status = (statusFilter?.value || '').toLowerCase();
      const programme = (programmeFilter?.value || '').toLowerCase();
      const tbody = document.getElementById('adminInvoicesBody');
      const filtered = allInvoices.filter(inv => {
        const name = String(inv.studentName || '').toLowerCase();
        const email = String(inv.studentEmail || '').toLowerCase();
        const invNo = String(inv.invoiceId || inv.applicationNumber || inv.id || '').toLowerCase();
        const st = String(inv.paymentStatus || inv.status || '').toLowerCase();
        const prog = String(inv.programmeType || inv.programme || '').toLowerCase();
        if (q && !name.includes(q) && !email.includes(q) && !invNo.includes(q)) return false;
        if (status && st !== status) return false;
        if (programme && !prog.includes(programme)) return false;
        return true;
      });
      if (tbody) tbody.innerHTML = renderInvoiceRows(filtered);
      bindInvoiceRowButtons();
    }

    searchInput?.addEventListener('input', applyInvoiceFilters);
    statusFilter?.addEventListener('change', applyInvoiceFilters);
    programmeFilter?.addEventListener('change', applyInvoiceFilters);

    bindInvoiceRowButtons();

    function bindInvoiceRowButtons() {
      area.querySelectorAll('.admin-view-invoice-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.invoiceIndex);
          const inv = allInvoices[idx];
          if (inv && typeof NzeruPortalUI?.openAdminInvoiceDetail === 'function') {
            NzeruPortalUI.openAdminInvoiceDetail(inv);
          } else if (inv) {
            window.NzeruPortalUI?.openStudentInvoiceDetail?.(inv);
          }
        });
      });
      area.querySelectorAll('.admin-student-profile-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const uid = btn.dataset.uid;
          const email = btn.dataset.email;
          const student = (cachedData?.students || []).find(s => s.uid === uid || s.email === email)
            || (cachedData?.users || []).find(u => u.uid === uid || u.email === email)
            || { name: btn.dataset.name, email: email, uid: uid };
          if (typeof NzeruPortalUI?.openStudentProfileModal === 'function') {
            NzeruPortalUI.openStudentProfileModal(student, cachedData);
          }
        });
      });
    }

    function renderInvoiceRows(list) {
      if (list.length === 0) {
        return '<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--p-text-2);">No invoices found.</td></tr>';
      }
      return list.map(inv => {
        const invNo = inv.invoiceId || inv.applicationNumber || inv.id || 'N/A';
        const name = inv.studentName || 'Student';
        const email = inv.studentEmail || '';
        const prog = inv.programmeType || inv.programme || 'MSCE';
        const amount = Number(inv.totalAmount || inv.amount || 0);
        const status = String(inv.paymentStatus || inv.status || 'Pending');
        const date = inv.applicationDateStr || inv.date || '—';
        const stClass = status.toLowerCase().replace(/\s+/g, '-');
        const globalIdx = allInvoices.indexOf(inv);
        return `
          <tr>
            <td><strong style="color:var(--p-text);">${NzeruUtils.escHtml(String(invNo))}</strong></td>
            <td>
              <div style="font-weight:600;font-size:13px;">${NzeruUtils.escHtml(name)}</div>
              <div style="font-size:11px;color:var(--p-text-2);">${NzeruUtils.escHtml(email)}</div>
            </td>
            <td><span class="p-badge" style="background:rgba(138,43,226,0.1);color:#8a2be2;font-weight:600;">${NzeruUtils.escHtml(prog)}</span></td>
            <td><strong>MWK ${amount.toLocaleString()}</strong></td>
            <td><span class="stat-badge badge-${stClass}">${NzeruUtils.escHtml(status)}</span></td>
            <td style="font-size:12px;color:var(--p-text-2);">${NzeruUtils.escHtml(date)}</td>
            <td style="text-align:right;white-space:nowrap;">
              <button type="button" class="p-btn p-btn-secondary p-btn-sm admin-view-invoice-btn" data-invoice-index="${globalIdx}" style="margin-right:4px;">View</button>
              <button type="button" class="p-btn p-btn-secondary p-btn-sm admin-student-profile-btn" data-uid="${NzeruUtils.escHtml(inv.studentUid || '')}" data-email="${NzeruUtils.escHtml(email)}" data-name="${NzeruUtils.escHtml(name)}">Student</button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  async function renderTrainingsAdminTab(area, data) {
    NzeruUtils.renderLoadingState(area);

    let trainings = data?.trainings || [];
    if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getTrainings === 'function') {
      try {
        trainings = await NzeruAPI.getTrainings();
        if (data) data.trainings = trainings;
      } catch (err) {
        NzeruUtils.showToast(err.message || 'Failed to fetch latest trainings', 'error');
      }
    }

    const totalCount = trainings.length;
    const customCount = trainings.filter(t => t.isCustomTraining).length;
    const publishedCount = trainings.filter(t => t.status !== 'draft').length;
    const icons = window.NzeruIcons || {};

    area.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px; flex-wrap:wrap; gap:16px;">
        <div style="display:flex; align-items:center; gap:12px;">
          <div style="display:inline-flex; align-items:center; justify-content:center; width:42px; height:42px; border-radius:10px; background:rgba(124,58,237,0.1); color:#7c3aed;">
            ${icons.trainings || '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>'}
          </div>
          <div>
            <div class="portal-page-title" style="margin-bottom:2px; font-size:20px; font-weight:700;">Training Management</div>
            <p style="color:var(--p-text-2, #64748b); font-size:13px; margin:0;">Create custom trainings and update fees across all NZERU Professional Development courses.</p>
          </div>
        </div>
        <button type="button" class="p-btn p-btn-primary" id="openAddTrainingModalBtn" style="display:inline-flex; align-items:center; gap:8px; padding:10px 18px; font-weight:600;">
          ${icons.plus || '<i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i>'} Create Custom Training
        </button>
      </div>

      <div class="portal-stats-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px; margin-bottom:24px;">
        <div class="p-card" style="padding:18px;">
          <div style="font-size:12px; color:var(--p-text-2,#64748b); font-weight:600; text-transform:uppercase;">Total Trainings</div>
          <div style="font-size:28px; font-weight:800; color:var(--p-text,#1e293b); margin-top:6px;">${totalCount}</div>
        </div>
        <div class="p-card" style="padding:18px;">
          <div style="font-size:12px; color:var(--p-text-2,#64748b); font-weight:600; text-transform:uppercase;">Custom Trainings</div>
          <div style="font-size:28px; font-weight:800; color:#7c3aed; margin-top:6px;">${customCount}</div>
        </div>
        <div class="p-card" style="padding:18px;">
          <div style="font-size:12px; color:var(--p-text-2,#64748b); font-weight:600; text-transform:uppercase;">Published</div>
          <div style="font-size:28px; font-weight:800; color:#10b981; margin-top:6px;">${publishedCount}</div>
        </div>
      </div>

      <div class="p-card">
        <div class="p-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div class="p-card-title">All Training Courses & Fees</div>
          <div style="display:flex; gap:12px; align-items:center;">
            <input type="text" id="adminTrainingSearch" placeholder="Search trainings…" style="padding:8px 12px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; font-size:13px; width:220px; background:var(--p-card-bg);" />
            <span style="font-size:12px; color:var(--p-text-2,#64748b);">Prices dynamically sync to enrollment & invoice flow</span>
          </div>
        </div>
        <div class="p-card-body" style="padding-top:0;">
          <div class="p-table-wrap">
            <table class="p-table" id="adminTrainingsTable">
              <thead>
                <tr>
                  <th>Training Name</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th>Training Fee</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody id="adminTrainingsBody">
                ${renderTrainingRows(trainings)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    function renderTrainingRows(list) {
      if (list.length === 0) {
        return '<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--p-text-2);">No trainings found.</td></tr>';
      }
      return list.map(t => {
        const id = t.id || t.trainingId || '';
        const isCustom = !!t.isCustomTraining;
        const feeStr = `MWK ${Number(t.fees || 0).toLocaleString('en-US')}`;
        const isDraft = t.status === 'draft';
        return `
          <tr>
            <td>
              <strong style="color:var(--p-text);">${NzeruUtils.escHtml(t.title || 'Untitled')}</strong>
              ${t.description ? `<div style="font-size:12px; color:var(--p-text-2); max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${NzeruUtils.escHtml(t.description)}</div>` : ''}
            </td>
            <td><span class="p-badge" style="background:rgba(124,58,237,0.1); color:#7c3aed; font-weight:600;">${NzeruUtils.escHtml(t.category || 'Professional Development')}</span></td>
            <td>${NzeruUtils.escHtml(t.duration || 'Flexible')}</td>
            <td><strong style="color:#059669;">${feeStr}</strong></td>
            <td>
              ${isCustom ? `<span class="p-badge" style="background:rgba(16,185,129,0.1); color:#059669; font-weight:600;">Custom</span>` : `<span class="p-badge" style="background:rgba(100,116,139,0.1); color:#475569;">Standard</span>`}
            </td>
            <td>
              ${isDraft ? `<span class="p-badge p-badge-pending">Draft</span>` : `<span class="p-badge p-badge-active">Published</span>`}
            </td>
            <td style="text-align:right; white-space:nowrap;">
              <button type="button" class="p-btn p-btn-secondary p-btn-sm view-training-btn" data-id="${NzeruUtils.escHtml(id)}" style="display:inline-flex; align-items:center; gap:6px; margin-right:6px;">
                <i data-lucide="eye" style="width:16px;height:16px;vertical-align:middle;"></i> View
              </button>
              <button type="button" class="p-btn p-btn-secondary p-btn-sm edit-training-btn" data-id="${NzeruUtils.escHtml(id)}" style="display:inline-flex; align-items:center; gap:6px; margin-right:6px;">
                ${icons.edit || '<i data-lucide="pencil" style="width:16px;height:16px;vertical-align:middle;"></i>'} Edit
              </button>
              ${isCustom ? `
                <button type="button" class="p-btn p-btn-secondary p-btn-sm delete-training-btn" data-id="${NzeruUtils.escHtml(id)}" data-title="${NzeruUtils.escHtml(t.title || '')}" style="display:inline-flex; align-items:center; gap:6px; color:#dc2626; border-color:#fca5a5;">
                  ${icons.delete || '<i data-lucide="trash-2" style="width:16px;height:16px;vertical-align:middle;"></i>'} Delete
                </button>
              ` : ''}
            </td>
          </tr>
        `;
      }).join('');
    }

    
    document.getElementById('adminTrainingSearch')?.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      const filtered = q ? trainings.filter(t => {
        const name = String(t.title || '').toLowerCase();
        const cat = String(t.category || '').toLowerCase();
        const desc = String(t.description || '').toLowerCase();
        return name.includes(q) || cat.includes(q) || desc.includes(q);
      }) : trainings;
      const tbody = document.getElementById('adminTrainingsBody');
      if (tbody) tbody.innerHTML = renderTrainingRows(filtered);
      if (typeof lucide !== 'undefined') lucide.createIcons();
    });

    
    const addBtn = document.getElementById('openAddTrainingModalBtn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        openTrainingFormModal(null, trainings);
      });
    }

    area.querySelectorAll('.edit-training-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.id;
        const target = trainings.find(t => (t.id || t.trainingId) === tid);
        if (target) {
          openTrainingFormModal(target, trainings);
        }
      });
    });

    area.querySelectorAll('.delete-training-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const tid = btn.dataset.id;
        const title = btn.dataset.title;
        const confirmed = confirm(
          `Are you sure you want to delete custom training "${title}"?\n\n` +
          `• Student accounts, user profiles, and submitted applications WILL NOT be deleted.\n` +
          `• Affected students will simply lose this training association (trainingId = null, classId = null).`
        );
        if (!confirmed) return;

        try {
          NzeruUtils.showToast('Deleting training...', 'info');
          await NzeruAPI.deleteTraining(tid, title);
          NzeruUtils.showToast('Training deleted successfully', 'success');
          await loadAdminData();
        } catch (err) {
          NzeruUtils.showToast(err.message || 'Failed to delete training', 'error');
        }
      });
    });

    area.querySelectorAll('.view-training-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.id;
        const t = trainings.find(tr => (tr.id || tr.trainingId) === tid);
        if (!t) return;
        const apps = data?.applications || [];
        const enrolled = apps.filter(a => {
          const selected = Array.isArray(a.selectedTrainings) ? a.selectedTrainings : [];
          return selected.some(st => {
            const stId = typeof st === 'string' ? st : (st.id || st.trainingId || st.title || '');
            return stId === tid || stId === t.title;
          }) || (a.trainingId === tid);
        });
        const approved = enrolled.filter(a => String(a.status || '').toLowerCase() === 'approved');
        const pending = enrolled.filter(a => String(a.status || '').toLowerCase() === 'pending' || a.status === 'Under Review');
        const feeStr = `MWK ${Number(t.fees || 0).toLocaleString('en-US')}`;
        const isCustom = !!t.isCustomTraining;
        const isDraft = t.status === 'draft';

        const detailHtml = `
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:12px;">
              <div>
                <div style="font-size:20px;font-weight:700;color:var(--p-text);">${NzeruUtils.escHtml(t.title || 'Untitled')}</div>
                <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;">
                  <span class="p-badge" style="background:rgba(124,58,237,0.1);color:#7c3aed;font-weight:600;">${NzeruUtils.escHtml(t.category || 'Professional Development')}</span>
                  ${isCustom ? '<span class="p-badge" style="background:rgba(16,185,129,0.1);color:#059669;font-weight:600;">Custom</span>' : '<span class="p-badge" style="background:rgba(100,116,139,0.1);color:#475569;">Standard</span>'}
                  ${isDraft ? '<span class="p-badge p-badge-pending">Draft</span>' : '<span class="p-badge p-badge-active">Published</span>'}
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:24px;font-weight:800;color:#059669;">${feeStr}</div>
                <div style="font-size:12px;color:var(--p-text-2);">Training Fee</div>
              </div>
            </div>
            ${t.description ? `<div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;font-size:13px;color:var(--p-text-2);line-height:1.5;">${NzeruUtils.escHtml(t.description)}</div>` : ''}
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
              <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Duration</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">${NzeruUtils.escHtml(t.duration || 'Flexible')}</div>
              </div>
              <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Enrolled Students</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">${enrolled.length}</div>
              </div>
              <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Approved</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;color:#059669;">${approved.length}</div>
              </div>
            </div>
            ${enrolled.length > 0 ? `
              <div>
                <div style="font-size:14px;font-weight:600;margin-bottom:8px;">Enrolled Students (${enrolled.length})</div>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto;">
                  ${enrolled.map(a => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:1px solid var(--p-border);border-radius:6px;">
                      <div>
                        <div style="font-weight:600;font-size:13px;">${NzeruUtils.escHtml(a.studentName || a.name || a.email || 'Unknown')}</div>
                        <div style="font-size:11px;color:var(--p-text-2);">${NzeruUtils.escHtml(a.email || '')}</div>
                      </div>
                      <span class="p-badge ${String(a.status || '').toLowerCase() === 'approved' ? 'p-badge-active' : 'p-badge-pending'}" style="font-size:11px;">${NzeruUtils.escHtml(a.status || 'pending')}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : '<div style="color:var(--p-text-2);font-size:13px;text-align:center;padding:16px;">No students enrolled in this training yet.</div>'}
          </div>
        `;
        if (window.NzeruUIHelpers && typeof window.NzeruUIHelpers.showModal === 'function') {
          window.NzeruUIHelpers.showModal('Training Details', detailHtml);
        }
      });
    });
  }

  function openTrainingFormModal(existingTraining = null, allTrainings = []) {
    const isEdit = !!existingTraining;
    const modalTitle = isEdit ? `Edit Training: ${existingTraining.title}` : '<i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i> Create Custom Training';

    const formHtml = `
      <form id="adminTrainingForm" style="display:flex; flex-direction:column; gap:14px;">
        <div>
          <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Training Name *</label>
          <input type="text" name="title" value="${NzeruUtils.escHtml(existingTraining?.title || '')}" required placeholder="e.g. Digital Marketing & Analytics" style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">
        </div>

        <div>
          <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Description</label>
          <textarea name="description" rows="3" placeholder="Brief course overview..." style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">${NzeruUtils.escHtml(existingTraining?.description || '')}</textarea>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div>
            <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Duration *</label>
            <input type="text" name="duration" value="${NzeruUtils.escHtml(existingTraining?.duration || '4 weeks')}" required placeholder="e.g. 4 weeks" style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">
          </div>
          <div>
            <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Fee (MWK) *</label>
            <input type="number" name="fees" value="${existingTraining?.fees ?? 50000}" required min="0" step="500" placeholder="75000" style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div>
            <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Category</label>
            <select name="category" style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">
              <option value="Professional Development" ${existingTraining?.category === 'Professional Development' ? 'selected' : ''}>Professional Development</option>
              <option value="business" ${existingTraining?.category === 'business' ? 'selected' : ''}>Business</option>
              <option value="research" ${existingTraining?.category === 'research' ? 'selected' : ''}>Research</option>
              <option value="management" ${existingTraining?.category === 'management' ? 'selected' : ''}>Management</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Status</label>
            <select name="status" style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">
              <option value="published" ${existingTraining?.status !== 'draft' ? 'selected' : ''}>Published</option>
              <option value="draft" ${existingTraining?.status === 'draft' ? 'selected' : ''}>Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label style="display:block; font-size:13px; font-weight:600; margin-bottom:4px; color:var(--p-text);">Image URL (Optional)</label>
          <input type="text" name="imageUrl" value="${NzeruUtils.escHtml(existingTraining?.imageUrl || '')}" placeholder="../assets/images/professional-dev-banner.webp" style="width:100%; padding:10px; border:1px solid var(--p-border,#cbd5e1); border-radius:6px; box-sizing:border-box;">
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px; border-top:1px solid var(--p-border,#e2e8f0); padding-top:14px;">
          <button type="button" class="p-btn p-btn-secondary" id="cancelModalBtn">Cancel</button>
          <button type="submit" class="p-btn p-btn-primary" id="saveTrainingSubmitBtn">Save Training</button>
        </div>
      </form>
    `;

    if (window.NzeruUIHelpers && typeof window.NzeruUIHelpers.showModal === 'function') {
      window.NzeruUIHelpers.showModal(modalTitle, formHtml);
    } else {
      alert('Modal helper unavailable');
      return;
    }

    const form = document.getElementById('adminTrainingForm');
    const cancelBtn = document.getElementById('cancelModalBtn');

    cancelBtn?.addEventListener('click', () => {
      const backdrop = document.getElementById('nzeruDynamicModalBackdrop');
      if (backdrop) backdrop.remove();
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const submitBtn = document.getElementById('saveTrainingSubmitBtn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';
      }

      const payload = {
        id: existingTraining?.id || existingTraining?.trainingId || (String(formData.get('title') || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || ('training_' + Date.now())),
        title: formData.get('title')?.toString().trim(),
        description: formData.get('description')?.toString().trim(),
        duration: formData.get('duration')?.toString().trim(),
        fees: Number(formData.get('fees') || 50000),
        category: formData.get('category')?.toString(),
        status: formData.get('status')?.toString(),
        imageUrl: formData.get('imageUrl')?.toString().trim(),
        isCustomTraining: existingTraining ? existingTraining.isCustomTraining : true
      };

      try {
        await NzeruAPI.saveTraining(payload);
        NzeruUtils.showToast(`Training "${payload.title}" saved successfully!`, 'success');
        const backdrop = document.getElementById('nzeruDynamicModalBackdrop');
        if (backdrop) backdrop.remove();
        await loadAdminData();
      } catch (err) {
        NzeruUtils.showToast(err.message || 'Failed to save training', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Save Training';
        }
      }
    });
  }

  function renderAnalyticsTab(area) {
    const icons = window.NzeruIcons || {};
    area.innerHTML = `
      <div class="portal-page-title" style="display:flex; align-items:center; gap:12px;">
        <div style="display:inline-flex; align-items:center; justify-content:center; width:42px; height:42px; border-radius:10px; background:rgba(37,99,235,0.1); color:#2563eb;">
          ${icons.analytics || '<i data-lucide="bar-chart-2" style="width:16px;height:16px;vertical-align:middle;"></i>'}
        </div>
        <div>
          <div style="font-size:20px; font-weight:700; color:var(--p-text,#1e293b);">Analytics</div>
          <div class="dashboard-page-subtitle" style="font-size:13px; color:var(--p-text-2,#64748b); margin-top:2px;">Overview of growth, enrollments, and revenue metrics.</div>
        </div>
      </div>
      <div class="portal-analytics-grid">
        <div class="p-card">
          <div class="p-card-header"><div class="p-card-title"><i data-lucide="trending-up" style="width:16px;height:16px;vertical-align:middle;"></i> Student Growth</div></div>
          <div class="p-card-body"><div class="chart-container"><canvas id="chartStudentGrowth"></canvas></div></div>
        </div>
        <div class="p-card">
          <div class="p-card-header"><div class="p-card-title"><i data-lucide="trending-up" style="width:16px;height:16px;vertical-align:middle;"></i> Revenue</div></div>
          <div class="p-card-body"><div class="chart-container"><canvas id="chartRevenue"></canvas></div></div>
        </div>
      </div>
      <div class="p-card">
        <div class="p-card-header"><div class="p-card-title"><i data-lucide="pie-chart" style="width:16px;height:16px;vertical-align:middle;"></i> Enrollment</div></div>
        <div class="p-card-body"><div class="chart-container" style="height:200px;"><canvas id="chartEnrollment"></canvas></div></div>
      </div>`;

    if (typeof lucide !== 'undefined') lucide.createIcons();

    const chartData = cachedData || {};

    function _loadChartJs(callback) {
      if (typeof Chart !== 'undefined') { callback(); return; }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js';
      script.onload = callback;
      script.onerror = function () {
      };
      document.head.appendChild(script);
    }

    _loadChartJs(() => {
      window.NzeruPortalV2.initCharts(chartData);
    });
  }

  window.AdminPortal = {
    loadTab,
    refreshData: loadAdminData
  };

  
  let _realtimeUnsubs = [];

  function startRealtimeListeners() {
    if (typeof db === 'undefined' || !db) return;

    
    _realtimeUnsubs.forEach(fn => fn());
    _realtimeUnsubs = [];

    const onErr = () => {};

    
    const teacherUnsub = db.collection('teachers')
      .where('status', '==', 'pending')
      .onSnapshot((snap) => {
        if (!snap.docChanges) return;
        const hasNew = snap.docChanges().some(c => c.type === 'added');
        if (hasNew && cachedData) {
          const updated = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          cachedData.teacherApplications = updated;
          
          renderSidebarNav();
          
          if (currentTab === 'teacher-applications' && typeof NzeruTeacherApps !== 'undefined') {
            NzeruTeacherApps.renderTab(document.getElementById('tabContentArea'), cachedData);
          }
        }
      }, onErr);

    
    const appUnsub = db.collection('applications')
      .where('status', 'in', ['Pending', 'Under Review'])
      .onSnapshot((snap) => {
        if (!snap.docChanges) return;
        const hasNew = snap.docChanges().some(c => c.type === 'added');
        if (hasNew && cachedData) {
          cachedData.applications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          renderSidebarNav();
          if (currentTab === 'applications') {
            loadTab('applications');
          }
        }
      }, onErr);

    _realtimeUnsubs.push(teacherUnsub, appUnsub);
  }

  
  document.addEventListener('DOMContentLoaded', () => {
    
    const waitForInit = setInterval(() => {
      if (window.__nzeruAdminPortalInitialized && cachedData) {
        clearInterval(waitForInit);
        startRealtimeListeners();
      }
    }, 1500);
  });
})();
