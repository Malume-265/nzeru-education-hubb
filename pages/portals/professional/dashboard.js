(function () {
  'use strict';

  let professionalProfile = null;
  let cachedData = null;
  let currentTab = 'dashboard-home';
  let initPromise = null;

  const NAV_CONFIG = [
    { group: 'MAIN', items: [
      { id: 'dashboard-home', label: 'Dashboard',   icon: '<i data-lucide="home" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'LEARNING', items: [
      { id: 'classes',      label: 'My Classes',   icon: '<i data-lucide="school" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'lessons',      label: 'Lessons',      icon: '<i data-lucide="book-open" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'ACCOUNT', items: [
      { id: 'invoices',     label: 'Invoices',     icon: '<i data-lucide="file" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'notifications', label: 'Notifications', icon: '<i data-lucide="bell" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'profile',      label: 'My Profile',   icon: '<i data-lucide="user" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'settings',     label: 'Settings',     icon: '<i data-lucide="settings" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'COMMUNITY', items: [
      { id: 'whatsapp',     label: 'Community',    icon: '<i data-lucide="message-circle" style="width:22px;height:22px;vertical-align:middle;"></i>', link: 'https://chat.whatsapp.com/DLuBc1zP2rbIglTKbT7ONb' },
    ]},
  ];

  
  document.addEventListener('DOMContentLoaded', () => {
    if (window.__nzeruProfessionalPortalInitialized) return;
    window.__nzeruProfessionalPortalInitialized = true;

    
    NzeruPermissions.guardPortalPage('professional', false, async (profile) => {
      professionalProfile = profile;
      setupUserProfileUI(profile);
      renderSidebarNav();
      setupEventListeners();
      await loadProfessionalData();
      setupRealtimeStatusListener();
    });
  });

  function setupUserProfileUI(profile) {
    const nameEl = document.getElementById('sidebarUserName');
    const roleEl = document.getElementById('sidebarUserRole');
    const navNameEl = document.getElementById('navProfileName');
    const dpNameEl = document.getElementById('dropdownProfileName');
    const dpEmailEl = document.getElementById('dropdownProfileEmail');

    if (nameEl) nameEl.textContent = profile.name || profile.email;
    if (roleEl) roleEl.textContent = 'Professional';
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
          if (_proStatusUnsub) { _proStatusUnsub(); _proStatusUnsub = null; }
          await NzeruAuthModule.signOutUser();
          window.location.href = NzeruRouter.getLoginPath();
        });
      }
    });
  }

  async function loadProfessionalData() {
    if (initPromise) return initPromise;

    const area = document.getElementById('tabContentArea');
    NzeruUtils.renderLoadingState(area);

    initPromise = (async () => {
      try {
        if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getDashboardData === 'function') {
          cachedData = await NzeruAPI.getDashboardData({ quick: true, tab: currentTab, profile: professionalProfile });
        } else if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.fetchAllData === 'function') {
          cachedData = await NzeruAPI.fetchAllData();
        } else {
          cachedData = { courses: [], modules: [], invoices: [], profile: professionalProfile || {} };
        }
        if (!cachedData || typeof cachedData !== 'object') {
          throw new Error('No dashboard data returned from Firebase.');
        }
        try { window.ProfessionalPortal = window.ProfessionalPortal || {}; window.ProfessionalPortal.cachedData = cachedData; window.cachedData = cachedData; } catch (_) {}
        evaluateProfessionalStatus();
      } catch (err) {
        const message = err?.message || 'Failed to fetch data from Firebase';
        NzeruUtils.showToast(message, 'error');
        if (area) {
          area.innerHTML = `<div class="portal-empty-state"><div class="empty-icon"><i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">Unable to load professional portal</div><div class="empty-sub">${NzeruUtils.escHtml(message)}</div></div>`;
          lucide.createIcons();
        }
      }
    })();

    return initPromise.finally(() => { initPromise = null; });
  }

  function evaluateProfessionalStatus() {
    const profile = professionalProfile || {};
    const normalizedStatus = (function normalizeAccountStatus(status) {
      if (NzeruRoleManager) return NzeruRoleManager.normalizeAccountStatus(status);
      const value = String(status || 'pending').toLowerCase();
      if (['approved', 'active', 'enrolled'].includes(value)) return 'approved';
      if (['suspended', 'paused'].includes(value)) return 'suspended';
      if (['rejected', 'declined'].includes(value)) return 'rejected';
      if (['deleted', 'removed'].includes(value)) return 'deleted';
      if (['disabled'].includes(value)) return 'disabled';
      if (['incomplete'].includes(value)) return 'pending';
      return 'pending';
    })(profile.status);

    if (normalizedStatus === 'suspended' || normalizedStatus === 'rejected' || normalizedStatus === 'deleted') {
      window.location.href = NzeruRouter.getStatusPagePath(normalizedStatus);
      return;
    }

    const isApproved = profile.approved === true || normalizedStatus === 'approved';
    const applicationComplete = profile.applicationComplete === true;

    if (isApproved) {
      loadTab(currentTab);
    } else if (applicationComplete) {
      loadPendingApprovalScreen();
    } else {
      loadIncompleteApplicationScreen();
    }
  }

  function loadIncompleteApplicationScreen() {
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    area.innerHTML = `
      <div class="portal-welcome-banner" style="margin-bottom:24px; background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 24px; border-radius: 12px; color: #fff;">
        <div class="welcome-copy">
          <div class="welcome-greeting" style="font-size: 22px; font-weight: 700;">Finish your application to unlock your courses.</div>
          <div class="welcome-datetime">${new Date().toLocaleString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
          <div class="welcome-subtitle" style="margin-top: 6px; opacity: 0.9;">Your account is created. Select a training programme and complete your application to gain full access.</div>
        </div>
      </div>
      <div class="dashboard-grid-cards">
        <div class="dashboard-card" style="text-align: center; padding: 40px; grid-column: span 2; background: var(--p-card-bg, #ffffff); border-radius: 12px; border: 1px solid var(--p-border, #e2e8f0);">
          <div style="font-size: 48px; margin-bottom: 12px;"><i data-lucide="lock" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <h3 style="margin-bottom: 8px; font-size: 20px;">Course Content Locked</h3>
          <p style="margin:8px 0 24px; color:var(--p-text-2, #64748b); max-width: 500px; margin-left: auto; margin-right: auto;">
            Modules, certificates, and learning materials will be unlocked once your application is submitted and approved by the admin team.
          </p>
          <button type="button" class="p-btn p-btn-primary" id="finishProApplicationBtn" style="padding: 12px 32px; font-size: 16px; font-weight: 600; border-radius: 8px;">
            <i data-lucide="sparkles" style="width:16px;height:16px;vertical-align:middle;"></i> Finish Application
          </button>
        </div>
      </div>`;
    lucide.createIcons();

    document.getElementById('finishProApplicationBtn')?.addEventListener('click', () => {
      openProApplicationModal(professionalProfile || {});
    });
  }

  function loadPendingApprovalScreen() {
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    area.innerHTML = `
      <div class="portal-welcome-banner" style="margin-bottom:24px; background: linear-gradient(135deg, #d97706, #f59e0b); padding: 24px; border-radius: 12px; color: #fff;">
        <div class="welcome-copy">
          <div class="welcome-greeting" style="font-size: 22px; font-weight: 700;">Application Submitted</div>
          <div class="welcome-subtitle" style="margin-top: 6px; opacity: 0.9;">Awaiting admin review. You will gain full access once approved.</div>
        </div>
      </div>
      <div class="dashboard-grid-cards">
        <div class="dashboard-card" style="text-align: center; padding: 40px; grid-column: span 2;">
          <div style="font-size: 48px; margin-bottom: 12px;"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <h3 style="margin-bottom: 8px; font-size: 20px;">Pending Admin Approval</h3>
          <p style="margin:8px 0 24px; color:var(--p-text-2, #64748b); max-width: 500px; margin-left: auto; margin-right: auto;">
            Your professional development application is under review. We will notify you by email once it is approved.
          </p>
        </div>
      </div>`;
    lucide.createIcons();
  }

  let _proStatusUnsub = null;

  function setupRealtimeStatusListener() {
    if (_proStatusUnsub) { _proStatusUnsub(); _proStatusUnsub = null; }
    const profile = professionalProfile;
    const uid = profile?.uid || (typeof firebase !== 'undefined' && firebase.auth()?.currentUser?.uid);
    if (!uid) return;
    const dbRef = (typeof db !== 'undefined' && db) ? db : firebase.firestore();
    _proStatusUnsub = dbRef.collection('users').doc(uid).onSnapshot(doc => {
      if (!doc.exists) {
        window.location.href = NzeruRouter.getStatusPagePath('suspended');
        return;
      }
      const updated = doc.data() || {};
      professionalProfile = { ...professionalProfile, ...updated };
      const normalizedStatus = NzeruRoleManager ? NzeruRoleManager.normalizeAccountStatus(updated.status) : String(updated.status || '').toLowerCase();
      if (normalizedStatus === 'suspended' || normalizedStatus === 'deleted') {
        window.location.href = NzeruRouter.getStatusPagePath('suspended');
        return;
      } else if (normalizedStatus === 'rejected') {
        window.location.href = NzeruRouter.getStatusPagePath('rejected');
        return;
      }
      evaluateProfessionalStatus();
    }, () => {});
  }

  async function openProApplicationModal(profile) {
    let trainings = [];
    let paymentMethods = [];
    try {
      [trainings, paymentMethods] = await Promise.all([
        typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getTrainings === 'function'
          ? NzeruAPI.getTrainings() : Promise.resolve([]),
        typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getPaymentMethods === 'function'
          ? NzeruAPI.getPaymentMethods() : Promise.resolve([])
      ]);
    } catch (e) {}

    const activeTrainings = trainings.filter(t => t.status !== 'draft');
    const activePayments = paymentMethods.filter(p => p.active !== false);

    if (typeof window.NzeruUIHelpers?.showModal !== 'function') {
      alert('Modal not available. Please contact support.');
      return;
    }

    
    const trainingsListHtml = activeTrainings.length === 0
      ? '<p style="color:var(--p-text-2);">No training programs available at the moment. Please contact support.</p>'
      : activeTrainings.map(t => {
          const fee = Number(t.fees || t.fee || 50000);
          const tId = t.id || t.trainingId || t.slug;
          return `
            <label style="display:flex;align-items:flex-start;gap:12px;padding:14px;border:1px solid var(--p-border,#e2e8f0);border-radius:8px;margin-bottom:10px;cursor:pointer;background:var(--p-card-bg,#fff);">
              <input type="checkbox" name="proTrainings" value="${NzeruUtils.escHtml(tId)}" data-title="${NzeruUtils.escHtml(t.title || t.name)}" data-fee="${fee}" style="margin-top:3px;transform:scale(1.2);">
              <div style="flex:1;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:15px;color:var(--p-text-1,#1e293b);">${NzeruUtils.escHtml(t.title || t.name)}</strong>
                  <span style="font-weight:700;color:#4f46e5;font-size:14px;">MWK ${fee.toLocaleString()}</span>
                </div>
                <p style="font-size:13px;color:var(--p-text-2,#64748b);margin:4px 0 0;">${NzeruUtils.escHtml(t.description || 'Professional training program.')}</p>
              </div>
            </label>`;
        }).join('');

    const step1Html = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="background:var(--p-card-sub,#f8fafc);padding:12px;border-radius:8px;font-size:13px;">
          <strong>Applicant:</strong> ${NzeruUtils.escHtml(profile.name || profile.email)} (${NzeruUtils.escHtml(profile.email || '')})
        </div>
        <div>
          <label style="font-weight:700;font-size:14px;display:block;margin-bottom:8px;">Select Professional Training Programme(s):</label>
          <div style="max-height:260px;overflow-y:auto;padding-right:4px;">${trainingsListHtml}</div>
        </div>
        <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:14px;border-radius:8px;color:#fff;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:12px;opacity:0.9;">Total Payable</div>
            <div id="proTotalFeeLabel" style="font-size:22px;font-weight:800;">MWK 0</div>
          </div>
          <div id="proCountBadge" style="font-size:12px;background:rgba(255,255,255,0.2);padding:4px 10px;border-radius:20px;font-weight:600;">0 Courses Selected</div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="p-btn p-btn-secondary" id="cancelProAppBtn">Cancel</button>
          <button type="button" class="p-btn p-btn-primary" id="proPayBtn" disabled>Pay &rarr;</button>
        </div>
      </div>`;

    window.NzeruUIHelpers.showModal('Complete Your Application', step1Html);

    const totalFeeEl = document.getElementById('proTotalFeeLabel');
    const countBadge = document.getElementById('proCountBadge');
    const proPayBtn = document.getElementById('proPayBtn');

    function updateProFee() {
      const checked = Array.from(document.querySelectorAll('input[name="proTrainings"]:checked'));
      const total = checked.reduce((sum, cb) => sum + Number(cb.dataset.fee || 0), 0);
      if (totalFeeEl) totalFeeEl.textContent = `MWK ${total.toLocaleString()}`;
      if (countBadge) countBadge.textContent = `${checked.length} Course${checked.length === 1 ? '' : 's'} Selected`;
      if (proPayBtn) proPayBtn.disabled = checked.length === 0;
      return { checked, total };
    }

    document.querySelectorAll('input[name="proTrainings"]').forEach(cb => cb.addEventListener('change', updateProFee));

    document.getElementById('cancelProAppBtn')?.addEventListener('click', () => {
      document.getElementById('nzeruDynamicModalBackdrop')?.remove();
    });

    proPayBtn?.addEventListener('click', () => {
      const { checked, total } = updateProFee();
      if (checked.length === 0) { alert('Please select at least one training course.'); return; }

      const selectedTrainings = checked.map(cb => ({
        id: cb.value,
        title: cb.dataset.title,
        fee: Number(cb.dataset.fee || 0)
      }));

      
      const paymentHtml = NzeruAPI.renderPaymentDetailsHtml(activePayments);
      const step2Html = `
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div style="background:rgba(79,70,229,0.08);padding:14px;border-radius:8px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-weight:600;color:var(--p-text-2,#64748b);">Amount Due:</span>
              <strong style="font-size:18px;color:#4f46e5;">MWK ${total.toLocaleString()}</strong>
            </div>
            <div style="font-size:12px;color:var(--p-text-2,#64748b);margin-top:4px;">
              ${NzeruUtils.escHtml(selectedTrainings.map(t => t.title).join(', '))}
            </div>
          </div>
          ${paymentHtml}
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" class="p-btn p-btn-secondary" id="proBackBtn">&larr; Back</button>
            <button type="button" class="p-btn p-btn-primary" id="proSubmitBtn">Submit Application</button>
          </div>
        </div>`;

      window.NzeruUIHelpers.showModal('Complete Your Application', step2Html);

      document.getElementById('proBackBtn')?.addEventListener('click', () => {
        openProApplicationModal(profile);
      });

      document.getElementById('proSubmitBtn')?.addEventListener('click', async () => {
        const submitBtn = document.getElementById('proSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting…';
        try {
          const dbRef = (typeof db !== 'undefined' && db) ? db : firebase.firestore();
          const uid = profile.uid || profile.email;
          const userEmail = profile.email;
          const applicationNumber = 'NZR-PRO-' + Date.now().toString(36).toUpperCase();
          const selectedTrainingIds = selectedTrainings.map(t => t.id);

          const applicationData = {
            uid,
            studentEmail: userEmail,
            studentName: profile.name || userEmail,
            email: userEmail,
            role: 'professional',
            programme: 'Professional Development',
            programmeType: 'Professional Development',
            selectedTrainings,
            selectedTrainingIds,
            fee: total,
            totalFee: total,
            paymentMethod: 'Direct Submission',
            paymentStatus: 'Pending',
            status: 'Pending',
            applicationStatus: 'Pending',
            applicationNumber,
            applicationComplete: true,
            submittedAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          await dbRef.collection('applications').add(applicationData);

          const profileUpdates = {
            applicationComplete: true,
            applicationNumber,
            applicationStatus: 'pending',
            status: 'pending',
            selectedTrainings,
            selectedTrainingIds,
            enrolledCourses: selectedTrainings.map(t => t.title),
            totalFee: total,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          await Promise.all([
            dbRef.collection('professionals').doc(userEmail).set(profileUpdates, { merge: true }),
            dbRef.collection('users').doc(uid).set(profileUpdates, { merge: true })
          ]);

          if (typeof window.NzeruNotifications?.createNotification === 'function') {
            await window.NzeruNotifications.createNotification({
              audience: 'admin',
              type: 'approval-request',
              title: 'New applicant pending approval',
              message: `${profile.name || userEmail} applied for ${selectedTrainings.map(t => t.title).join(', ')} (Total: MWK ${total.toLocaleString()}) and is awaiting approval.`,
              userId: null
            }).catch(() => {});
          }

          document.getElementById('nzeruDynamicModalBackdrop')?.remove();
          NzeruUtils.showToast('Application submitted! Awaiting admin approval.', 'success');
          professionalProfile = { ...professionalProfile, applicationComplete: true };
          loadPendingApprovalScreen();
        } catch (err) {
          alert('Error submitting application: ' + (err.message || err));
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Application';
        }
      });
    });
  }

  
  let lessonsUnsub = null;
  function setupRealtimeLessonsListener() {
    if (lessonsUnsub) return; 
    const dbRef = (typeof db !== 'undefined' && db) ? db : firebase.firestore();
    lessonsUnsub = dbRef.collection('lessons').onSnapshot(snap => {
      if (!cachedData) return;
      const allLessons = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const enrolledClassIds = (cachedData.classes || []).map(c => c.id);
      cachedData.lessons = enrolledClassIds.length > 0
        ? allLessons.filter(l => enrolledClassIds.includes(l.classId))
        : allLessons;
      
      if (currentTab === 'lessons' || currentTab === 'dashboard-home') {
        loadTab(currentTab);
      }
    }, () => {});
  }

  
  let classesUnsub = null;
  function setupRealtimeClassesListener() {
    if (classesUnsub) return;
    const dbRef = (typeof db !== 'undefined' && db) ? db : firebase.firestore();
    const currentUser = firebase.auth().currentUser;
    if (!currentUser) return;
    classesUnsub = dbRef.collection('classes').onSnapshot(snap => {
      if (!cachedData) return;
      const allClasses = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const profile = professionalProfile || {};
      const classIds = Array.isArray(profile.classIds) ? profile.classIds
        : (profile.classId && profile.classId !== 'unassigned' ? [profile.classId] : []);
      const uid = currentUser.uid;
      const email = (currentUser.email || '').toLowerCase().trim();
      cachedData.classes = classIds.length > 0
        ? allClasses.filter(c => classIds.includes(c.id))
        : allClasses.filter(c => {
            const ids = (c.studentIds || c.students || []).map(s => String(s).toLowerCase().trim());
            return ids.includes(uid) || ids.includes(email);
          });
      if (currentTab === 'classes' || currentTab === 'dashboard-home') {
        loadTab(currentTab);
      }
    }, () => {});
  }

  function loadTab(tabId) {
    currentTab = tabId;
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    const escHtml = NzeruUtils.escHtml;

    
    setupRealtimeLessonsListener();
    setupRealtimeClassesListener();

    
    if (tabId === 'dashboard-home') {
      const classes = cachedData?.classes || [];
      const lessons = cachedData?.lessons || [];
      const classCount = classes.length;
      const lessonCount = lessons.length;

      var profName = professionalProfile?.name || 'Professional';
      var greetingBanner = (typeof NzeruPortalV2 !== 'undefined' && NzeruPortalV2.buildGreetingBannerHTML)
        ? NzeruPortalV2.buildGreetingBannerHTML(profName)
        : '<div class="portal-welcome-banner"><div class="welcome-copy"><div class="welcome-greeting">Welcome back, ' + escHtml(profName) + '!</div><div class="welcome-datetime">--:-- -- \u00b7 ---</div><div class="welcome-subtitle">Continue your Professional Development track & research training.</div></div></div>';

      area.innerHTML = ''
        + greetingBanner
        + '<div class="portal-stats-grid" style="margin-top:24px;">'
          + '<div class="portal-stat-card" style="--stat-color:var(--p-grad);--stat-bg:rgba(138,43,226,0.1)">'
            + '<div class="stat-card-icon"><i data-lucide="school" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
            + '<div class="stat-card-value">' + classCount + '</div>'
            + '<div class="stat-card-label">Enrolled Class' + (classCount !== 1 ? 'es' : '') + '</div>'
          + '</div>'
          + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#60a5fa);--stat-bg:rgba(59,130,246,0.1)">'
            + '<div class="stat-card-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
            + '<div class="stat-card-value">' + lessonCount + '</div>'
            + '<div class="stat-card-label">Available Lesson' + (lessonCount !== 1 ? 's' : '') + '</div>'
          + '</div>'
        + '</div>'
        + (classes.length > 0
          ? '<div style="margin-top:28px;"><div class="portal-page-title" style="font-size:18px; margin-bottom:12px;"><i data-lucide="school" style="width:16px;height:16px;vertical-align:middle;"></i> My Classes</div><div class="dashboard-grid-cards">'
            + classes.slice(0, 4).map(function (c) {
              var teacherNames = (c.teacherNames || c.teachers || []).join(', ') || c.teacherId || 'Pending assignment';
              var status = c.status || 'Active';
              var badgeClass = status.toLowerCase() === 'completed' ? 'badge-approved' : 'badge-active';
              var _proImg = c.image || c.thumbnail;
              var _proThumb = _proImg ? "background-image:url('" + escHtml(resolveAssetPath('class', _proImg, c.programme || c.programmeType || c.type || '')) + "');background-size:cover;background-position:center;" : "background-color:#e2e8f0;display:flex;align-items:center;justify-content:center;";
              return '<div class="class-card">'
                + '<div class="class-card-thumb" style="' + _proThumb + '">'
                  + (_proImg ? '' : '<i data-lucide="school" style="width:28px;height:28px;color:#94a3b8;"></i>')
                + '</div>'
                + '<div class="class-card-content">'
                  + '<div class="class-name">' + escHtml(c.name || c.id) + '</div>'
                  + '<div class="class-active-badge"><span class="stat-badge ' + badgeClass + '">' + escHtml(status) + '</span></div>'
                  + '<div class="class-meta-row">'
                    + '<div class="class-meta-item"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> ' + escHtml(teacherNames) + '</div>'
                  + '</div>'
                  + '<button class="p-btn p-btn-primary p-btn-sm pro-view-class-lessons-btn" data-class-id="' + escHtml(c.id) + '" style="margin-top:8px;">View Lessons</button>'
                + '</div>'
              + '</div>';
            }).join('')
          + '</div></div>'
          : '')
        + (lessons.length > 0
          ? '<div style="margin-top:28px;"><div class="portal-page-title" style="font-size:18px; margin-bottom:12px;"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Recent Lessons</div><div class="dashboard-grid-cards">'
            + lessons.slice(0, 4).map(function (les) {
              var videoUrl = String(les.videoUrl || '').trim();
              var className = String(les.classId || '').toUpperCase();
              var dateStr = les.createdAt && les.createdAt.toDate ? les.createdAt.toDate().toLocaleDateString() : (les.date || '');
              return '<div class="lesson-card">'
                + '<div class="lesson-card-body">'
                  + '<div class="lesson-title">' + escHtml(les.title || 'Untitled lesson') + '</div>'
                  + '<div class="lesson-meta">Class: ' + escHtml(className || 'Unassigned') + ' \u00b7 ' + (dateStr ? escHtml(dateStr) : 'Recently added') + '</div>'
                  + (videoUrl
                    ? '<a href="' + escHtml(videoUrl) + '" target="_blank" rel="noopener" class="p-btn p-btn-primary p-btn-sm" style="margin-top:10px;"><i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i> Open Lesson</a>'
                    : '<span class="p-btn p-btn-secondary p-btn-sm" style="margin-top:10px;display:inline-flex;">No video link yet</span>')
                + '</div>'
              + '</div>';
            }).join('')
          + '</div></div>'
          : '');
      if (typeof NzeruPortalV2 !== 'undefined' && NzeruPortalV2.startLiveClock) NzeruPortalV2.startLiveClock(area);
      lucide.createIcons();

      
      area.querySelectorAll('.pro-view-class-lessons-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (window.NzeruUIHelpers?.setClassFilter) {
            window.NzeruUIHelpers.setClassFilter(btn.dataset.classId);
          }
          document.querySelectorAll('.sidebar-nav-item').forEach(b => b.classList.remove('active'));
          const lessonsBtn = document.querySelector('.sidebar-nav-item[data-tab="lessons"]');
          if (lessonsBtn) lessonsBtn.classList.add('active');
          loadTab('lessons');
        });
      });
      return;
    }

    
    if (tabId === 'classes') {
      const classes = cachedData?.classes || [];
      const teachers = cachedData?.teachers || [];

      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="school" style="width:16px;height:16px;vertical-align:middle;"></i> My Classes</div>
        <div class="dashboard-grid-cards">
          ${classes.map(c => {
            // Resolve teacher name(s) for this class
            let teacherLabel = '';
            if (c.teacherNames && c.teacherNames.length) {
              teacherLabel = c.teacherNames.join(', ');
            } else if (c.teacherId) {
              const teacherDoc = teachers.find(t => t.id === c.teacherId || t.uid === c.teacherId);
              teacherLabel = teacherDoc ? (teacherDoc.name || teacherDoc.email) : c.teacherId;
            } else {
              // Check teacherAssignments via class teacherIds array
              const tIds = c.teacherIds || [];
              const tNames = tIds.map(tid => {
                const t = teachers.find(td => td.id === tid || td.uid === tid);
                return t ? (t.name || t.email) : tid;
              });
              teacherLabel = tNames.length > 0 ? tNames.join(', ') : 'Pending assignment';
            }

            const status = c.status || 'Active';
            const badgeClass = status.toLowerCase() === 'completed' ? 'badge-approved' : 'badge-active';
            const studentCount = (c.studentIds || c.students || []).length;
            const lessonCount = (cachedData?.lessons || []).filter(l => l.classId === c.id).length;

            var _proImg2 = c.image || c.thumbnail;
            var _proThumb2 = _proImg2 ? "background-image:url('" + escHtml(resolveAssetPath('class', _proImg2, c.programme || c.programmeType || c.type || '')) + "');background-size:cover;background-position:center;" : "background-color:#e2e8f0;display:flex;align-items:center;justify-content:center;";
            return `<div class="class-card">
              <div class="class-card-thumb" style="${_proThumb2}">
                ${_proImg2 ? '' : '<i data-lucide="school" style="width:28px;height:28px;color:#94a3b8;"></i>'}
              </div>
              <div class="class-card-content">
                <div class="class-name">${escHtml(c.name || c.id)}</div>
                <div class="class-active-badge"><span class="stat-badge ${badgeClass}">${escHtml(status)}</span></div>
                <div class="class-meta-row">
                  <div class="class-meta-item"><i data-lucide="fingerprint" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml((c.id || '').toUpperCase())}</div>
                  <div class="class-meta-item"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(teacherLabel)}</div>
                </div>
                ${(() => { const prof = professionalProfile || {}; const tr = Array.isArray(prof.enrolledCourses) ? prof.enrolledCourses : Array.isArray(prof.selectedTrainings) ? prof.selectedTrainings.map(t => t.title || t) : []; return tr.length > 0 ? `<div class="class-meta-row" style="margin-top:4px;"><div class="class-meta-item" style="color:#059669;font-weight:600;font-size:12px;"><i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(tr.slice(0,2).join(', '))}${tr.length > 2 ? ' +' + (tr.length-2) + ' more' : ''}</div></div>` : ''; })()}
                <div class="class-meta-row" style="margin-top:4px;">
                  <div class="class-meta-item"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> ${lessonCount} Lesson${lessonCount !== 1 ? 's' : ''}</div>
                </div>
                <button class="p-btn p-btn-primary p-btn-sm pro-view-class-lessons-btn" data-class-id="${escHtml(c.id)}" style="margin-top:10px;">View Lessons</button>
              </div>
            </div>`;
          }).join('')}
          ${classes.length === 0 ? `
            <div class="p-card" style="grid-column:1/-1;">
              <div class="portal-empty-state">
                <div class="empty-icon"><i data-lucide="school" style="width:16px;height:16px;vertical-align:middle;"></i></div>
                <div class="empty-title">No classes assigned</div>
                <div class="empty-sub">You haven't been allocated to any classes yet. Class assignments will appear here once admin completes your enrollment.</div>
              </div>
            </div>` : ''}
        </div>`;
      lucide.createIcons();

      // Wire View Lessons buttons
      area.querySelectorAll('.pro-view-class-lessons-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (window.NzeruUIHelpers?.setClassFilter) {
            window.NzeruUIHelpers.setClassFilter(btn.dataset.classId);
          }
          document.querySelectorAll('.sidebar-nav-item').forEach(b => b.classList.remove('active'));
          const lessonsBtn = document.querySelector('.sidebar-nav-item[data-tab="lessons"]');
          if (lessonsBtn) lessonsBtn.classList.add('active');
          loadTab('lessons');
        });
      });
      return;
    }

    /* ── Lessons ── */
    if (tabId === 'lessons') {
      // Respect class filter if set
      const activeFilter = window.NzeruUIHelpers?.getClassFilter ? window.NzeruUIHelpers.getClassFilter() : null;
      const allLessons = cachedData?.lessons || [];
      const lessons = activeFilter
        ? allLessons.filter(l => String(l.classId || '').toLowerCase() === String(activeFilter).toLowerCase())
        : allLessons;
      const classes = cachedData?.classes || [];
      const teachers = cachedData?.teachers || [];

      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Lessons</div>
        ${activeFilter ? `<div class="dashboard-card" style="margin-bottom:12px;">Showing lessons for <strong>${escHtml(activeFilter.toUpperCase())}</strong> <button class="p-btn p-btn-secondary p-btn-sm" id="proClearLessonFilter">Show all</button></div>` : ''}
        <div class="dashboard-grid-cards">
          ${lessons.map(les => {
            const videoUrl = String(les.videoUrl || '').trim();
            const isYT = videoUrl.includes('youtube') || videoUrl.includes('youtu.be');
            const className = classes.find(c => c.id === les.classId)?.name || String(les.classId || '').toUpperCase();

            // Resolve teacher
            let teacherName = les.teacherName || '';
            if (!teacherName && les.teacherId) {
              const t = teachers.find(td => td.id === les.teacherId || td.uid === les.teacherId);
              teacherName = t ? (t.name || t.email) : les.teacherId;
            }

            const dateStr = les.createdAt?.toDate ? les.createdAt.toDate().toLocaleDateString() : (les.date || '');
            const completed = les.completed === true;

            return `<div class="lesson-card">
              <div class="lesson-card-body">
                <div class="lesson-title">${escHtml(les.title || 'Untitled lesson')}</div>
                <div class="lesson-meta">
                  Class: ${escHtml(className || 'Unassigned')}
                  ${teacherName ? ' · <i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> ' + escHtml(teacherName) : ''}
                  ${dateStr ? ' · <i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i> ' + escHtml(dateStr) : ''}
                  · ${isYT ? 'YouTube' : 'Video'}
                </div>
                <div style="display:flex; gap:8px; align-items:center; margin-top:10px; flex-wrap:wrap;">
                  ${videoUrl ? `<a href="${escHtml(videoUrl)}" target="_blank" rel="noopener" class="p-btn p-btn-primary p-btn-sm"><i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i> Open Lesson</a>` : `<span class="p-btn p-btn-secondary p-btn-sm" style="display:inline-flex;">No video link yet</span>`}
                  <span class="stat-badge ${completed ? 'badge-approved' : 'badge-pending'}" style="font-size:11px;">${completed ? '<i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i> Completed' : '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Not started'}</span>
                </div>
              </div>
              ${les.resources && les.resources.length > 0 ? `
              <div class="lesson-resources">
                ${les.resources.map(res => `<a href="${escHtml(res.url || '#')}" class="lesson-resource-chip" target="_blank" rel="noopener"><i data-lucide="file" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(res.title)}</a>`).join('')}
              </div>` : ''}
            </div>`;
          }).join('')}
          ${lessons.length === 0 ? `
            <div class="p-card" style="grid-column:1/-1;">
              <div class="portal-empty-state">
                <div class="empty-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div>
                <div class="empty-title">No lessons available</div>
                <div class="empty-sub">Lessons published by your teachers will appear here automatically.</div>
              </div>
            </div>` : ''}
        </div>`;

      // Wire clear filter button
      document.getElementById('proClearLessonFilter')?.addEventListener('click', () => {
        if (window.NzeruUIHelpers?.clearClassFilter) {
          window.NzeruUIHelpers.clearClassFilter();
        }
        loadTab('lessons');
      });
      return;
    }

    /* Profile — delegate to shared editable profile in portal-ui.js */
    if (tabId === 'profile') {
      if (typeof window.loadTabOriginal === 'function') {
        window.loadTabOriginal(tabId, area, cachedData, 'professional');
      } else {
        area.innerHTML = `<div class="portal-page-title"><i data-lucide="user" style="width:16px;height:16px;vertical-align:middle;"></i> My Profile</div><div class="p-card"><p>Profile section unavailable.</p></div>`;
        lucide.createIcons();
      }
      return;
    }

        /* ── Delegate remaining tabs to shared portal-ui.js ── */
    if (typeof window.loadTabOriginal === 'function') {
      window.loadTabOriginal(tabId, area, cachedData, 'professional');
    } else {
      area.innerHTML = `<div class="portal-page-title">${tabId.replace('-', ' ').toUpperCase()}</div><div class="p-card"><p>Professional section loaded.</p></div>`;
    }
  }

  window.ProfessionalPortal = {
    loadTab,
    refreshData: loadProfessionalData
  };
})();
