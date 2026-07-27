(function () {
  'use strict';

  let teacherProfile = null;
  let cachedData = null;
  let currentTab = 'dashboard-home';
  let initPromise = null;
  let _teacherStatusUnsub = null;
  let _chatUnsub = null;

  function _startChatUnreadListener() {
    if (!teacherProfile) return;
    const uid = teacherProfile.uid || teacherProfile.id;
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

  const NAV_CONFIG = [
    { group: 'MAIN', items: [
      { id: 'dashboard-home', label: 'Dashboard',    icon: '<i data-lucide="home" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'chat',          label: 'Chat',         icon: '<i data-lucide="message-circle" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'CLASSES', items: [
      { id: 'classes',        label: 'My Classes',   icon: '<i data-lucide="school" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'subjects',       label: 'Subjects',     icon: '<i data-lucide="book" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'lessons-mgr',    label: 'Lessons',      icon: '<i data-lucide="video" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'resources',      label: 'Resources',    icon: '<i data-lucide="book-open" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'students',       label: 'Students',     icon: '<i data-lucide="graduation-cap" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'colleagues',     label: 'Other Teachers', icon: '<i data-lucide="users" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'ACCOUNT', items: [
      { id: 'notifications', label: 'Notifications', icon: '<i data-lucide="bell" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'profile',        label: 'My Profile',   icon: '<i data-lucide="user" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'settings',       label: 'Settings',     icon: '<i data-lucide="settings" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'COMMUNITY', items: [
      { id: 'whatsapp',       label: 'Community',    icon: '<i data-lucide="message-circle" style="width:22px;height:22px;vertical-align:middle;"></i>', link: 'https://chat.whatsapp.com/DLuBc1zP2rbIglTKbT7ONb' },
    ]},
  ];

  
  document.addEventListener('DOMContentLoaded', () => {
    if (window.__nzeruTeacherPortalInitialized) return;
    window.__nzeruTeacherPortalInitialized = true;

    
    
    NzeruPermissions.guardPortalPage('teacher', false, async (profile) => {
      teacherProfile = profile;
      setupUserProfileUI(profile);
      renderSidebarNav();
      setupEventListeners();
      _startChatUnreadListener();
      evaluateTeacherStatus();
      setupRealtimeTeacherStatusListener();
    });
  });

  function setupUserProfileUI(profile) {
    const nameEl = document.getElementById('sidebarUserName');
    const roleEl = document.getElementById('sidebarUserRole');
    const navNameEl = document.getElementById('navProfileName');
    const dpNameEl = document.getElementById('dropdownProfileName');
    const dpEmailEl = document.getElementById('dropdownProfileEmail');

    if (nameEl) nameEl.textContent = profile.name || profile.email;
    if (roleEl) roleEl.textContent = 'Teacher';
    if (navNameEl) navNameEl.textContent = profile.name || profile.email;
    if (dpNameEl) dpNameEl.textContent = profile.name || profile.email;
    if (dpEmailEl) dpEmailEl.textContent = profile.email || '';
  }

  function renderSidebarNav() {
    const nav = document.getElementById('sidebarNav');
    if (!nav) return;
    nav.innerHTML = '';

    NAV_CONFIG.forEach(group => {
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

        btn.innerHTML = `
          <span class="sidebar-nav-icon">${item.icon}</span>
          <span class="sidebar-nav-label">${NzeruUtils.escHtml(item.label)}</span>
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

    lucide.createIcons();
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
          if (_teacherStatusUnsub) { _teacherStatusUnsub(); _teacherStatusUnsub = null; }
          await NzeruAuthModule.signOutUser();
          window.location.href = NzeruRouter.getLoginPath();
        });
      }
    });
  }

  let _lastFetch = 0;
  async function loadTeacherData(force = false) {
    const now = Date.now();
    if (!force && cachedData && (now - _lastFetch) < 60000) {
      loadTab(currentTab);
      return;
    }
    if (initPromise && !force) return initPromise;

    const area = document.getElementById('tabContentArea');
    NzeruUtils.renderLoadingState(area);

    initPromise = (async () => {
      try {
        if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getDashboardData === 'function') {
          cachedData = await NzeruAPI.getDashboardData({ quick: true, tab: currentTab, refresh: force, profile: teacherProfile, role: 'teacher' });
        } else if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.fetchAllData === 'function') {
          cachedData = await NzeruAPI.fetchAllData();
        } else {
          cachedData = { classes: [], lessons: [], students: [], profile: teacherProfile || {} };
        }
        
        try { window.TeacherPortal = window.TeacherPortal || {}; window.TeacherPortal.cachedData = cachedData; window.cachedData = cachedData; } catch (_) {}

        if (!cachedData || typeof cachedData !== 'object') {
          throw new Error('No dashboard data returned from Firebase.');
        }
        _lastFetch = Date.now();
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
          area.innerHTML = `<div class="portal-empty-state"><div class="empty-icon"><i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">Unable to load teacher portal</div><div class="empty-sub">${NzeruUtils.escHtml(message)}</div></div>`;
          lucide.createIcons();
        }
      }
    })();

    return initPromise.finally(() => {
      if (!force) {
        initPromise = null;
      }
    });
  }

  function loadTab(tabId) {
    currentTab = tabId;
    const area = document.getElementById('tabContentArea');
    if (!area) return;

    if (tabId === 'dashboard-home') {
      window.NzeruPortalV2.buildTeacherDashboardHome(cachedData, area);
    } else if (tabId === 'profile') {
      renderTeacherProfileTab(area);
    } else if (tabId === 'colleagues') {
      renderColleaguesTab(area);
    } else if (tabId === 'chat') {
      NzeruChat.ensureLoaded().then(function() {
        NzeruChat.renderChatTab(area, 'teacher', teacherProfile, cachedData);
      });
    } else {
      if (typeof window.loadTabOriginal === 'function') {
        window.loadTabOriginal(tabId, area, cachedData, 'teacher');
      } else {
        area.innerHTML = `<div class="portal-page-title">${tabId.replace('-', ' ').toUpperCase()}</div><div class="p-card"><p>Teacher section loaded.</p></div>`;
      }
    }
  }

  
  function renderColleaguesTab(area) {
    const teachers = (cachedData?.teachers || []).filter(t =>
      t.id !== teacherProfile?.id && t.email !== teacherProfile?.email
    );
    const subjects = cachedData?.subjects || [];

    area.innerHTML = `
      <div class="portal-page-title"><i data-lucide="users" style="width:16px;height:16px;vertical-align:middle;"></i> Other Teachers</div>
      <div class="dashboard-grid-cards">
        ${teachers.length === 0 ? `
          <div class="p-card" style="grid-column:span 2;">
            <div class="portal-empty-state">
              <div class="empty-icon"><i data-lucide="users" style="width:16px;height:16px;vertical-align:middle;"></i></div>
              <div class="empty-title">No other teachers found</div>
              <div class="empty-sub">Other approved teachers will appear here.</div>
            </div>
          </div>
        ` : teachers.map(t => {
          const name = t.name || t.teacherName || t.email || 'Teacher';
          const bio = t.bio || t.biography || t.qualification || 'Educator at NZERU Education Hub.';
          const photo = t.photo || t.photoUrl || t.imageUrl;
          const assignedSubs = subjects.filter(s => s.teacherId === t.id || s.teacherUid === t.uid || s.teacherEmail === t.email);
          const subNames = assignedSubs.map(s => s.name || s.id).join(', ') || 'Assigned Educator';

          return `
            <div class="p-card" style="display:flex; gap:16px; align-items:flex-start;">
              ${photo ? `
                <img src="${NzeruUtils.escHtml(photo)}" alt="${NzeruUtils.escHtml(name)}" style="width:64px; height:64px; border-radius:50%; object-fit:cover; border:2px solid #8a2be2;">
              ` : `
                <div style="width:64px; height:64px; border-radius:50%; background:linear-gradient(135deg,#8a2be2,#4f46e5); color:#fff; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700; flex-shrink:0;">
                  ${NzeruUtils.initials(name)}
                </div>
              `}
              <div>
                <h4 style="margin:0 0 4px; font-size:16px; color:var(--p-text);">${NzeruUtils.escHtml(name)}</h4>
                <div style="font-size:12px; font-weight:600; color:#8a2be2; margin-bottom:6px;"><i data-lucide="book" style="width:16px;height:16px;vertical-align:middle;"></i> ${NzeruUtils.escHtml(subNames)}</div>
                <p style="margin:0; font-size:13px; color:var(--p-text-2); line-height:1.4;">${NzeruUtils.escHtml(bio)}</p>
                ${t.phone ? `<p style="margin:4px 0 0; font-size:12px; color:var(--p-text-2);"><i data-lucide="phone" style="width:16px;height:16px;vertical-align:middle;"></i> ${NzeruUtils.escHtml(t.phone)}</p>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    lucide.createIcons();
  }

  
  async function renderTeacherProfileTab(area) {
    NzeruUtils.renderLoadingState(area);

    const profile = teacherProfile || {};
    const uid = profile.uid;
    const allSubjects = cachedData.subjects || [];
    const classes = cachedData.classes || [];
    const mySubjectIds = new Set(
      (Array.isArray(profile.assignedSubjects) ? profile.assignedSubjects : []).concat(
        Array.isArray(profile.subjectIds) ? profile.subjectIds : []
      )
    );
    const subjects = allSubjects.filter(s =>
      s.teacherId === uid ||
      (profile.email && (s.teacherEmail === profile.email)) ||
      mySubjectIds.has(s.id) ||
      mySubjectIds.has(s.name)
    );

    let teacherDoc = {};
    if (uid && typeof db !== 'undefined') {
      try {
        const snap = await db.collection('teachers').doc(uid).get();
        if (snap.exists) teacherDoc = snap.data();
      } catch (_) {}
    }
    const merged = Object.assign({}, profile, {
      bio: teacherDoc.bio || profile.bio || profile.qualification || '',
      phone: teacherDoc.phone || profile.phone || ''
    });

    area.innerHTML = `
      <div class="portal-page-title">
        <span class="portal-page-title-icon"><i data-lucide="user" style="width:16px;height:16px;vertical-align:middle;"></i></span> My Profile
      </div>
      <div class="dashboard-grid-cards" style="grid-template-columns:1fr 1fr;gap:24px;">
        <div class="p-card">
          <div class="p-card-header"><div class="p-card-title">Personal Information</div></div>
          <div class="p-card-body">
            <form id="teacherProfileForm" style="display:flex;flex-direction:column;gap:16px;">
              <div class="p-form-group">
                <label class="p-form-label">Full Name</label>
                <input class="p-form-input" type="text" id="tpName" value="${NzeruUtils.escHtml(merged.name || '')}" placeholder="Your full name" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;">
              </div>
              <div class="p-form-group">
                <label class="p-form-label">Email Address</label>
                <input class="p-form-input" type="email" value="${NzeruUtils.escHtml(merged.email || '')}" disabled style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;opacity:0.7;">
                <small style="color:var(--p-text-2);font-size:12px;">Email cannot be changed here. Contact admin.</small>
              </div>
              <div class="p-form-group">
                <label class="p-form-label">Phone Number</label>
                <input class="p-form-input" type="tel" id="tpPhone" value="${NzeruUtils.escHtml(merged.phone)}" placeholder="+265 xxx xxx xxx" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;">
              </div>
              <div class="p-form-group">
                <label class="p-form-label">Qualification / Bio</label>
                <textarea class="p-form-input" id="tpBio" rows="3" placeholder="Brief bio or qualification summary..." style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;resize:vertical;">${NzeruUtils.escHtml(merged.bio)}</textarea>
              </div>
              <div class="dashboard-form-actions">
                <button type="submit" class="p-btn p-btn-primary" id="saveProfileBtn">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
        <div class="p-card">
          <div class="p-card-header"><div class="p-card-title">My Assignments</div></div>
          <div class="p-card-body">
            <p style="font-size:13px;color:var(--p-text-2);margin-bottom:16px;">Academic programmes, classes, subjects, and trainings currently assigned to you.</p>
            ${(classes.length === 0 && (!merged.assignedProfessionalTrainings || merged.assignedProfessionalTrainings.length === 0)) ? `<div class="portal-empty-state" style="padding:20px 0;"><div class="empty-icon"><i data-lucide="clipboard" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No assignments yet</div><div class="empty-sub">Contact admin to be assigned to classes or trainings.</div></div>` : `
              ${classes.map(c => `
                <div style="border:1px solid var(--p-border);border-radius:8px;padding:14px;margin-bottom:12px;">
                  <div style="font-weight:700;font-size:14px;display:flex;justify-content:space-between;align-items:center;">
                    <span><i data-lucide="school" style="width:16px;height:16px;vertical-align:middle;"></i> ${NzeruUtils.escHtml(c.name || c.id)}</span>
                    <span style="font-size:11px;background:#e2e8f0;color:#475569;padding:2px 6px;border-radius:4px;font-weight:600;">${NzeruUtils.escHtml(c.programme || c.type || 'Academic')}</span>
                  </div>
                  <div style="font-size:12px;color:var(--p-text-2);margin-top:6px;">
                    ${subjects.filter(s => s.classId === c.id).map(s => `<span style="background:rgba(138,43,226,0.1);color:#8A2BE2;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;margin-right:4px;display:inline-block;margin-bottom:4px;"><i data-lucide="book" style="width:16px;height:16px;vertical-align:middle;"></i> ${NzeruUtils.escHtml(s.name || s.id)}</span>`).join('') || '<span style="color:var(--p-text-3);">No subjects listed</span>'}
                  </div>
                </div>`).join('')}

              ${(merged.assignedProfessionalTrainings && merged.assignedProfessionalTrainings.length > 0) ? `
                <div style="border:1px solid #a78bfa;border-radius:8px;padding:14px;margin-top:16px;background:rgba(167,139,250,0.05);">
                  <div style="font-weight:700;font-size:14px;color:#6d28d9;margin-bottom:8px;"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> Professional Development Trainings</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${merged.assignedProfessionalTrainings.map(t => `<span style="background:#6d28d9;color:#ffffff;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:600;"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> ${NzeruUtils.escHtml(String(t))}</span>`).join('')}
                  </div>
                </div>
              ` : ''}
            `}
          </div>
        </div>
      </div>`;
    lucide.createIcons();

    document.getElementById('teacherProfileForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = document.getElementById('saveProfileBtn');
      const updates = {
        name:  document.getElementById('tpName').value.trim(),
        phone: document.getElementById('tpPhone').value.trim(),
        bio:   document.getElementById('tpBio').value.trim(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
      try {
        if (typeof db === 'undefined' || !uid) throw new Error('Not authenticated.');
        await db.collection('teachers').doc(uid).set(updates, { merge: true });
        await db.collection('users').doc(uid).set({ name: updates.name, updatedAt: updates.updatedAt }, { merge: true });
        Object.assign(teacherProfile, updates);
        NzeruUtils.showToast('Profile updated successfully!', 'success');
      } catch (err) {
        NzeruUtils.showToast('Failed to save profile: ' + (err.message || err), 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Save Profile'; }
      }
    });
  }

  function normalizeAccountStatus(status) {
    if (NzeruRoleManager) return NzeruRoleManager.normalizeAccountStatus(status);
    const value = String(status || 'pending').toLowerCase();
    if (['approved', 'active', 'enrolled'].includes(value)) return 'approved';
    if (['suspended', 'paused'].includes(value)) return 'suspended';
    if (['rejected', 'declined'].includes(value)) return 'rejected';
    if (['deleted', 'removed'].includes(value)) return 'deleted';
    if (['disabled'].includes(value)) return 'disabled';
    if (['incomplete'].includes(value)) return 'pending';
    return 'pending';
  }

  function evaluateTeacherStatus() {
    const profile = teacherProfile || {};
    const normalizedStatus = normalizeAccountStatus(profile.status);

    if (normalizedStatus === 'suspended' || normalizedStatus === 'rejected' || normalizedStatus === 'deleted') {
      window.location.href = NzeruRouter.getStatusPagePath(normalizedStatus);
      return;
    }

    const isApproved = profile.approved === true || normalizedStatus === 'approved';
    const registrationComplete = profile.registrationComplete === true;

    if (isApproved) {
      loadTeacherData();
      if (typeof window.NzeruPortalV2 !== 'undefined' && window.NzeruPortalV2.listenForRealtimeContentUpdates) {
        window.NzeruPortalV2.listenForRealtimeContentUpdates(function() {
          loadTeacherData();
        });
      }
      return;
    }

    if (registrationComplete) {
      loadTeacherPendingApprovalScreen();
    } else {
      loadTeacherIncompleteScreen();
    }
  }

  function loadTeacherPendingApprovalScreen() {
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    area.innerHTML = ''
      + '<div class="portal-welcome-banner" style="margin-bottom:24px;background:linear-gradient(135deg,#d97706,#f59e0b);padding:24px;border-radius:12px;color:#fff;">'
        + '<div class="welcome-copy">'
          + '<div class="welcome-greeting" style="font-size:22px;font-weight:700;">Teacher Application Submitted</div>'
          + '<div class="welcome-subtitle" style="margin-top:6px;opacity:0.9;">Awaiting admin review. You will gain full access once approved.</div>'
        + '</div>'
      + '</div>'
      + '<div class="dashboard-grid-cards">'
        + '<div class="dashboard-card" style="text-align:center;padding:40px;grid-column:span 2;background:var(--p-card-bg,#fff);border-radius:12px;border:1px solid var(--p-border,#e2e8f0);">'
          + '<div style="font-size:48px;margin-bottom:12px;"><i data-lucide="clock" style="width:48px;height:48px;"></i></div>'
          + '<h3 style="margin-bottom:8px;font-size:20px;">Pending Admin Approval</h3>'
          + '<p style="margin:8px 0 24px;color:var(--p-text-2,#64748b);max-width:500px;margin-left:auto;margin-right:auto;">'
            + 'Your teacher application has been received and is under review by the administration team. '
            + 'You will be notified once your account is approved. Class management, lesson uploads, '
            + 'and all teaching features will become available at that time.'
          + '</p>'
        + '</div>'
      + '</div>';
    if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
  }

  function loadTeacherIncompleteScreen() {
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    area.innerHTML = ''
      + '<div class="portal-welcome-banner" style="margin-bottom:24px;background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:24px;border-radius:12px;color:#fff;">'
        + '<div class="welcome-copy">'
          + '<div class="welcome-greeting" style="font-size:22px;font-weight:700;">Complete Your Teacher Profile</div>'
          + '<div class="welcome-subtitle" style="margin-top:6px;opacity:0.9;">Provide your details to complete registration and submit for admin approval.</div>'
        + '</div>'
      + '</div>'
      + '<div class="dashboard-grid-cards">'
        + '<div class="dashboard-card" style="text-align:center;padding:40px;grid-column:span 2;">'
          + '<div style="font-size:48px;margin-bottom:12px;"><i data-lucide="user-check" style="width:48px;height:48px;"></i></div>'
          + '<h3 style="margin-bottom:8px;font-size:20px;">Registration Incomplete</h3>'
          + '<p style="margin:8px 0 24px;color:var(--p-text-2,#64748b);max-width:500px;margin-left:auto;margin-right:auto;">'
            + 'Please complete your teacher profile to proceed. Your application will be reviewed '
            + 'by the administration team once submitted.'
          + '</p>'
        + '</div>'
      + '</div>';
    if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
  }

  function setupRealtimeTeacherStatusListener() {
    if (_teacherStatusUnsub) { _teacherStatusUnsub(); _teacherStatusUnsub = null; }
    const profile = teacherProfile;
    const uid = profile?.uid || (typeof firebase !== 'undefined' && firebase.auth()?.currentUser?.uid);
    if (!uid) return;
    const dbRef = (typeof db !== 'undefined' && db) ? db : firebase.firestore();
    _teacherStatusUnsub = dbRef.collection('users').doc(uid).onSnapshot(doc => {
      if (!doc.exists) {
        window.location.href = NzeruRouter.getStatusPagePath('suspended');
        return;
      }
      const updated = doc.data() || {};
      teacherProfile = Object.assign({}, teacherProfile, updated);
      evaluateTeacherStatus();
    }, function() {});
  }

  window.TeacherPortal = {
    loadTab,
    refreshData: loadTeacherData
  };
})();
