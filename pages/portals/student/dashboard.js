(function () {
  'use strict';

  let studentProfile = null;
  let cachedData = null;
  let currentTab = 'dashboard-home';
  let initPromise = null;
  let _chatUnsub = null;

  function _startChatUnreadListener() {
    if (!studentProfile) return;
    const uid = studentProfile.uid || studentProfile.id;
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
      { id: 'dashboard-home', label: 'Dashboard',  icon: '<i data-lucide="home" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'chat',          label: 'Chat',         icon: '<i data-lucide="message-circle" style="width:22px;height:22px;vertical-align:middle;"></i>' },
    ]},
    { group: 'LEARNING', items: [
      { id: 'classes',      label: 'My Classes',   icon: '<i data-lucide="school" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'lessons',      label: 'Lessons',      icon: '<i data-lucide="video" style="width:22px;height:22px;vertical-align:middle;"></i>' },
      { id: 'my-teachers',  label: 'My Teachers',  icon: '<i data-lucide="book-open" style="width:22px;height:22px;vertical-align:middle;"></i>' },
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
    if (window.__nzeruStudentPortalInitialized) return;
    window.__nzeruStudentPortalInitialized = true;

    
    NzeruPermissions.guardPortalPage('student', false, async (profile) => {
      studentProfile = profile;
      setupUserProfileUI(profile);
      renderSidebarNav();
      setupEventListeners();
      _startChatUnreadListener();
      await loadStudentData();
      setupRealtimeStudentStatusListener();
      if (typeof window.NzeruPortalV2 !== 'undefined' && window.NzeruPortalV2.listenForRealtimeContentUpdates) {
        window.NzeruPortalV2.listenForRealtimeContentUpdates(() => {
          loadStudentData();
        });
      }
    });
  });

  function setupUserProfileUI(profile) {
    const nameEl = document.getElementById('sidebarUserName');
    const roleEl = document.getElementById('sidebarUserRole');
    const navNameEl = document.getElementById('navProfileName');
    const dpNameEl = document.getElementById('dropdownProfileName');
    const dpEmailEl = document.getElementById('dropdownProfileEmail');

    if (nameEl) nameEl.textContent = profile.name || profile.email;
    if (roleEl) roleEl.textContent = 'Student';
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
          await NzeruAuthModule.signOutUser();
          window.location.href = NzeruRouter.getLoginPath();
        });
      }
    });
  }

  let _lastFetch = 0;
  async function loadStudentData(force = false) {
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
          cachedData = await NzeruAPI.getDashboardData({ quick: true, tab: currentTab, refresh: force, profile: studentProfile, role: 'student' });
        } else if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.fetchAllData === 'function') {
          cachedData = await NzeruAPI.fetchAllData();
        } else {
          cachedData = { classes: [], lessons: [], invoices: [], profile: studentProfile || {} };
        }
        
        try { window.StudentPortal = window.StudentPortal || {}; window.StudentPortal.cachedData = cachedData; window.cachedData = cachedData; } catch (_) {}

        if (!cachedData || typeof cachedData !== 'object') {
          throw new Error('No dashboard data returned from Firebase.');
        }
        if (cachedData.profile && typeof cachedData.profile === 'object') {
          studentProfile = { ...studentProfile, ...cachedData.profile };
        }
        _lastFetch = Date.now();
        evaluateStudentStatus();

        
        NzeruChat.ensureLoaded().then(function() {
          if (typeof NzeruChat.ensureAllClassGroups === 'function') {
            NzeruChat.ensureAllClassGroups();
          }
        });
      } catch (err) {
        const message = err?.message || 'Failed to fetch data from Firebase';
        NzeruUtils.showToast(message, 'error');
        if (area) {
          area.innerHTML = `<div class="portal-empty-state"><div class="empty-icon"><i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">Unable to load student portal</div><div class="empty-sub">${NzeruUtils.escHtml(message)}</div></div>`;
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

  function evaluateStudentStatus() {
    const profile = studentProfile || {};
    const rawStatus = String(profile.status || '').toLowerCase();
    const normalizedStatus = normalizeAccountStatus(profile.status);

    if (normalizedStatus === 'suspended' || normalizedStatus === 'rejected' || normalizedStatus === 'deleted') {
      window.location.href = NzeruRouter.getStatusPagePath(normalizedStatus);
      return;
    }

    if (normalizedStatus === 'approved') {
      if (!cachedData || !cachedData.classes || cachedData.classes.length === 0) {
        loadStudentData(true);
      } else {
        loadTab(currentTab);
      }
      return;
    }

    if (rawStatus === 'pending') {
      loadPendingApprovalScreen();
      return;
    }

    loadIncompleteEnrollmentScreen();
  }

  function loadIncompleteEnrollmentScreen() {
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    area.innerHTML = `
      <div class="portal-welcome-banner" style="margin-bottom:24px; background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 24px; border-radius: 12px; color: #fff;">
        <div class="welcome-copy">
          <div class="welcome-greeting" style="font-size: 22px; font-weight: 700;">Complete your enrollment to access learning.</div>
          <div class="welcome-subtitle" style="margin-top: 6px; opacity: 0.9;">Your account is created! Select your subjects/trainings and submit your enrollment to unlock your learning materials.</div>
        </div>
      </div>
      <div class="dashboard-grid-cards">
        <div class="dashboard-card" style="text-align: center; padding: 40px; grid-column: span 2; background: var(--p-card-bg, #ffffff); border-radius: 12px; border: 1px solid var(--p-border, #e2e8f0);">
          <div style="font-size: 48px; margin-bottom: 12px;"><i data-lucide="lock" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <h3 style="margin-bottom: 8px; font-size: 20px;">Learning Content Locked</h3>
          <p style="margin:8px 0 24px; color:var(--p-text-2, #64748b); max-width: 500px; margin-left: auto; margin-right: auto;">
            Subjects, Lessons, Assignments, Assessments, Resources, Results, and Teacher Directory will be unlocked automatically once your enrollment is approved by administration.
          </p>
          <button type="button" class="p-btn p-btn-primary" id="finishEnrollmentBtn" style="padding: 12px 32px; font-size: 16px; font-weight: 600; border-radius: 8px;">
            <i data-lucide="sparkles" style="width:16px;height:16px;vertical-align:middle;"></i> Finish Enrollment
          </button>
        </div>
      </div>`;
    lucide.createIcons();

    document.getElementById('finishEnrollmentBtn')?.addEventListener('click', () => {
      openInPortalEnrollmentModal(studentProfile || {});
    });
  }

  function loadPendingApprovalScreen() {
    const area = document.getElementById('tabContentArea');
    if (!area) return;
    area.innerHTML = `
      <div class="portal-welcome-banner" style="margin-bottom:24px; background: linear-gradient(135deg, #d97706, #f59e0b); padding: 24px; border-radius: 12px; color: #fff;">
        <div class="welcome-copy">
          <div class="welcome-greeting" style="font-size: 22px; font-weight: 700;">Enrollment Submitted Successfully</div>
          <div class="welcome-subtitle" style="margin-top: 6px; opacity: 0.9;">Waiting for Admin Approval. Learning features remain locked until approval is complete.</div>
        </div>
      </div>
      <div class="dashboard-grid-cards">
        <div class="dashboard-card" style="text-align: center; padding: 40px; grid-column: span 2; background: var(--p-card-bg, #ffffff); border-radius: 12px; border: 1px solid var(--p-border, #e2e8f0);">
          <div style="font-size: 48px; margin-bottom: 12px;"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <h3 style="margin-bottom: 8px; font-size: 20px;">Enrollment Pending Approval</h3>
          <p style="margin:8px 0 24px; color:var(--p-text-2, #64748b); max-width: 500px; margin-left: auto; margin-right: auto;">
            Application Reference: <strong>${NzeruUtils.escHtml(studentProfile.applicationNumber || 'NZR-PENDING')}</strong><br>
            Your enrollment application has been received and is being verified by the admissions team. You will gain full access immediately upon approval.
          </p>
        </div>
      </div>`;
    lucide.createIcons();
  }  function setupRealtimeStudentStatusListener() {
    const profile = studentProfile;
    if (!profile || !profile.uid) return;
    const dbRef = (typeof db !== 'undefined' && db) ? db : firebase.firestore();
    dbRef.collection('users').doc(profile.uid).onSnapshot(doc => {
      if (doc.exists) {
        const updated = doc.data();
        studentProfile = { ...studentProfile, ...updated };
        evaluateStudentStatus();
      }
    }, () => {});
  }

  async function openInPortalEnrollmentModal(profile) {
    const programme = profile.programme || profile.programmeType || 'MSCE';
    const isPro = programme === 'Professional Training';

    let paymentMethods = [], liveTrainings = [];
    try {
      const fetches = [NzeruAPI.getPaymentMethods().catch(() => [])];
      if (isPro) fetches.push(NzeruAPI.getTrainings().catch(() => []));
      const results = await Promise.all(fetches);
      paymentMethods = results[0];
      if (isPro) liveTrainings = results[1].filter(t => t.status !== 'draft');
    } catch (e) {}
    const activePayments = paymentMethods.filter(p => p.active !== false);

    if (typeof window.NzeruUIHelpers?.showModal !== 'function') {
      alert('Modal controller not available');
      return;
    }

    if (isPro) {
      
      
      const trainingsListHtml = liveTrainings.length === 0
        ? '<p style="color:var(--p-text-2);">No training programmes available. Please contact support.</p>'
        : liveTrainings.map(t => {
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
                  <p style="font-size:13px;color:var(--p-text-2,#64748b);margin:4px 0 0;">${NzeruUtils.escHtml(t.description || 'Professional training programme.')}</p>
                </div>
              </label>`;
          }).join('');

      const proStep1Html = `
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div style="background:var(--p-card-sub,#f8fafc);padding:12px;border-radius:8px;font-size:13px;">
            <strong>Applicant:</strong> ${NzeruUtils.escHtml(profile.name || profile.email)}<br>
            <strong>Programme:</strong> Professional Training
          </div>
          <div>
            <label style="font-weight:700;font-size:14px;display:block;margin-bottom:8px;">Select Training Programme(s):</label>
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
            <button type="button" class="p-btn p-btn-secondary" id="cancelEnrollmentBtn">Cancel</button>
            <button type="button" class="p-btn p-btn-primary" id="enrollPayBtn" disabled>Pay &rarr;</button>
          </div>
        </div>`;

      window.NzeruUIHelpers.showModal('Complete Your Application', proStep1Html);

      const totalFeeEl = document.getElementById('proTotalFeeLabel');
      const countBadge = document.getElementById('proCountBadge');
      const proPayBtn  = document.getElementById('enrollPayBtn');

      function updateProFee() {
        const checked = Array.from(document.querySelectorAll('input[name="proTrainings"]:checked'));
        const total = checked.reduce((sum, cb) => sum + Number(cb.dataset.fee || 0), 0);
        if (totalFeeEl) totalFeeEl.textContent = `MWK ${total.toLocaleString()}`;
        if (countBadge) countBadge.textContent = `${checked.length} Course${checked.length === 1 ? '' : 's'} Selected`;
        if (proPayBtn) proPayBtn.disabled = checked.length === 0;
        return { checked, total };
      }
      document.querySelectorAll('input[name="proTrainings"]').forEach(cb => cb.addEventListener('change', updateProFee));

      document.getElementById('cancelEnrollmentBtn')?.addEventListener('click', () => {
        document.getElementById('nzeruDynamicModalBackdrop')?.remove();
      });

      proPayBtn?.addEventListener('click', () => {
        const { checked, total } = updateProFee();
        if (checked.length === 0) { alert('Please select at least one training.'); return; }
        const selectedTrainings = checked.map(cb => ({ id: cb.value, title: cb.dataset.title, fee: Number(cb.dataset.fee || 0) }));

        const paymentHtml = NzeruAPI.renderPaymentDetailsHtml(activePayments);
        const proStep2Html = `
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div style="background:rgba(79,70,229,0.08);padding:14px;border-radius:8px;font-size:13px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:600;color:var(--p-text-2,#64748b);">Amount Due:</span>
                <strong style="font-size:18px;color:#4f46e5;">MWK ${total.toLocaleString()}</strong>
              </div>
              <div style="font-size:12px;color:var(--p-text-2,#64748b);margin-top:4px;">${NzeruUtils.escHtml(selectedTrainings.map(t => t.title).join(', '))}</div>
            </div>
            ${paymentHtml}
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button type="button" class="p-btn p-btn-secondary" id="enrollBackBtn">&larr; Back</button>
              <button type="button" class="p-btn p-btn-primary" id="enrollSubmitBtn">Submit Application</button>
            </div>
          </div>`;

        window.NzeruUIHelpers.showModal('Complete Your Application', proStep2Html);

        document.getElementById('enrollBackBtn')?.addEventListener('click', () => openInPortalEnrollmentModal(profile));

        document.getElementById('enrollSubmitBtn')?.addEventListener('click', async () => {
          const submitBtn = document.getElementById('enrollSubmitBtn');
          submitBtn.disabled = true;
          submitBtn.textContent = 'Submitting…';
          try {
            const result = await NzeruAPI.submitStudentEnrollment({
              selectedSubjects: selectedTrainings.map(t => t.title),
              selectedTrainings,
              fee: total,
              paymentMethod: 'Direct Submission',
              programme: 'Professional Training',
              classId: profile.classId || 'professional'
            });
            studentProfile = {
              ...studentProfile,
              status: 'pending',
              applicationComplete: true,
              applicationNumber: result.applicationNumber,
              enrollmentStatus: 'pending_approval'
            };
            document.getElementById('nzeruDynamicModalBackdrop')?.remove();
            await loadStudentData(true);
          } catch (err) {
            alert('Failed to submit. Please try again.');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Application';
          }
        });
      });

      return; 
    }

    
    const isIgsce = programme === 'IGSCE';
    const names = isIgsce
      ? ['English Language', 'English Literature', 'Mathematics', 'Additional Mathematics',
         'Biology', 'Physics', 'Chemistry', 'Combined Science',
         'ICT', 'Computer Science', 'Business Studies', 'Economics',
         'Accounting', 'Commerce', 'Geography', 'History',
         'Sociology', 'Psychology', 'Religious Studies', 'French',
         'Art & Design', 'Physical Education', 'Environmental Management']
      : ['Mathematics', 'English', 'Biology', 'Chemistry', 'Physics', 'Agriculture',
         'Geography', 'History', 'Computer Studies', 'Chichewa', 'Social Studies', 'Bible Knowledge'];

    const step1Html = `
      <div id="enrollStep1" style="display:flex;flex-direction:column;gap:16px;">
        <div style="background:var(--p-card-sub,#f8fafc);padding:12px;border-radius:8px;font-size:13px;line-height:1.5;">
          <strong>Applicant:</strong> ${NzeruUtils.escHtml(profile.name || profile.email)}<br>
          <strong>Programme:</strong> ${NzeruUtils.escHtml(programme)} &nbsp;|&nbsp; <strong>Class:</strong> ${NzeruUtils.escHtml(profile.classId || 'Form 1')}
        </div>
        <div>
          <label style="font-weight:600;font-size:14px;margin-bottom:6px;display:block;">Select Subjects <span style="color:var(--p-text-2,#64748b);font-weight:400;">(choose at least 6 compulsory)</span>:</label>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;max-height:260px;overflow-y:auto;border:1px solid var(--p-border,#e2e8f0);padding:10px;border-radius:8px;">
            ${names.map(name => `
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
                <input type="checkbox" name="enrolledSubjects" value="${NzeruUtils.escHtml(name)}">
                <span>${NzeruUtils.escHtml(name)}</span>
              </label>`).join('')}
          </div>
        </div>
        <div style="background:rgba(138,43,226,0.08);padding:14px;border-radius:8px;font-size:13px;line-height:1.6;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="color:var(--p-text-2,#64748b);font-weight:600;">Tuition Fee:</span>
            <strong style="font-size:18px;color:#8a2be2;" id="calcFeeLabel">MWK 30,000 / month</strong>
          </div>
          <div id="subjectFeeBreakdown" style="font-size:12px;color:var(--p-text-2,#64748b);">6 Subjects selected (Base fee: MWK 30,000)</div>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="p-btn p-btn-secondary" id="cancelEnrollmentBtn">Cancel</button>
          <button type="button" class="p-btn p-btn-primary" id="enrollPayBtn">Pay &rarr;</button>
        </div>
      </div>`;

    window.NzeruUIHelpers.showModal('Complete Your Application', step1Html);

    const feeLabel = document.getElementById('calcFeeLabel');
    const breakdownEl = document.getElementById('subjectFeeBreakdown');

    function calcFee() {
      const checked = Array.from(document.querySelectorAll('input[name="enrolledSubjects"]:checked'));
      const extra = Math.max(0, checked.length - 6);
      const totalFee = 30000 + extra * 10000;
      const feeObj = { totalFee, additionalCount: extra, additionalFee: extra * 10000 };
      if (feeLabel) feeLabel.textContent = `MWK ${totalFee.toLocaleString()} / month`;
      if (breakdownEl) {
        breakdownEl.textContent = checked.length <= 6
          ? `${checked.length} Subject${checked.length === 1 ? '' : 's'} selected (Base fee: MWK 30,000)`
          : `${checked.length} Subjects: 6 Base (MWK 30,000) + ${extra} Additional (+MWK ${(extra * 10000).toLocaleString()})`;
      }
      return feeObj;
    }

    document.querySelectorAll('input[name="enrolledSubjects"]').forEach(cb => cb.addEventListener('change', calcFee));
    calcFee();

    document.getElementById('cancelEnrollmentBtn')?.addEventListener('click', () => {
      document.getElementById('nzeruDynamicModalBackdrop')?.remove();
    });

    document.getElementById('enrollPayBtn')?.addEventListener('click', () => {
      const checked = Array.from(document.querySelectorAll('input[name="enrolledSubjects"]:checked'));
      if (checked.length < 6) { alert('Please select at least 6 subjects.'); return; }
      const feeObj = calcFee();
      const selectedSubjects = checked.map(cb => cb.value);

      const paymentHtml = NzeruAPI.renderPaymentDetailsHtml(activePayments);
      const step2Html = `
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div style="background:rgba(138,43,226,0.08);padding:14px;border-radius:8px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-weight:600;color:var(--p-text-2,#64748b);">Amount Due:</span>
              <strong style="font-size:18px;color:#8a2be2;">MWK ${feeObj.totalFee.toLocaleString()} / month</strong>
            </div>
            <div style="font-size:12px;color:var(--p-text-2,#64748b);margin-top:4px;">
              ${NzeruUtils.escHtml(selectedSubjects.join(', '))}
            </div>
          </div>
          ${paymentHtml}
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" class="p-btn p-btn-secondary" id="enrollBackBtn">&larr; Back</button>
            <button type="button" class="p-btn p-btn-primary" id="enrollSubmitBtn">Submit Application</button>
          </div>
        </div>`;

      window.NzeruUIHelpers.showModal('Complete Your Application', step2Html);

      document.getElementById('enrollBackBtn')?.addEventListener('click', () => {
        openInPortalEnrollmentModal(profile);
      });

      document.getElementById('enrollSubmitBtn')?.addEventListener('click', async () => {
        const submitBtn = document.getElementById('enrollSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting…';
        try {
          const result = await NzeruAPI.submitStudentEnrollment({
            selectedSubjects,
            fee: feeObj.totalFee,
            paymentMethod: 'Direct Submission',
            programme,
            classId: profile.classId || 'form1'
          });
          studentProfile = {
            ...studentProfile,
            status: 'pending',
            applicationComplete: true,
            applicationNumber: result.applicationNumber,
            enrollmentStatus: 'pending_approval'
          };
          document.getElementById('nzeruDynamicModalBackdrop')?.remove();
          await loadStudentData(true);
        } catch (err) {
          alert('Failed to submit enrollment. Please try again.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Application';
        }
      });
    });
  }

  function renderMyTeachersTab(area) {
    const teachers = cachedData?.teachers || [];
    const subjects = cachedData?.subjects || [];
    const lessons = cachedData?.lessons || [];
    var _lessonCounts = {};
    lessons.forEach(function(l) { if (l.teacherId) _lessonCounts[l.teacherId] = (_lessonCounts[l.teacherId] || 0) + 1; });

    area.innerHTML = ''
      + '<div class="portal-page-title"><i data-lucide="book-open" style="width:18px;height:18px;vertical-align:middle;"></i> My Teachers</div>'
      + '<div class="nz-teacher-grid">'
        + (teachers.length === 0 ? ''
          + '<div class="p-card" style="grid-column:1/-1;">'
            + '<div class="portal-empty-state" style="padding:36px 20px;">'
              + '<div class="empty-icon" style="font-size:40px;"><i data-lucide="book-open" style="width:40px;height:40px;"></i></div>'
              + '<div class="empty-title">No assigned teachers found</div>'
              + '<div class="empty-sub" style="font-size:13px;">Your subject teachers will appear here once assigned to your class.</div>'
            + '</div>'
          + '</div>'
        : teachers.map(function(t) {
          const name = t.name || t.teacherName || t.email || 'Teacher';
          const qual = t.qualifications || t.qualification || t.bio || t.biography || '';
          const photo = t.photo || t.photoUrl || t.imageUrl;
          const assignedSubs = subjects.filter(function(s) { return s.teacherId === t.id || s.teacherUid === t.uid || s.teacherEmail === t.email; });
          const subNames = assignedSubs.map(function(s) { return s.name || s.id; });
          const lCount = _lessonCounts[t.id] || 0;

          var html = ''
            + '<div class="nz-teacher-card">'
              + (photo ? '<img src="' + NzeruUtils.escHtml(photo) + '" alt="' + NzeruUtils.escHtml(name) + '" class="nz-teacher-avatar">'
                : '<div class="nz-teacher-avatar-placeholder">' + NzeruUtils.escHtml(NzeruUtils.initials(name)) + '</div>')
              + '<div class="nz-teacher-body">'
                + '<div class="nz-teacher-name-row">'
                  + '<h4 class="nz-teacher-name">' + NzeruUtils.escHtml(name) + '</h4>'
                  + (lCount > 0 ? '<span class="nz-teacher-lesson-count">' + lCount + ' lesson' + (lCount !== 1 ? 's' : '') + '</span>' : '')
                + '</div>'
                + (qual ? '<div class="nz-teacher-qual">' + NzeruUtils.escHtml(qual) + '</div>' : '')
                + (subNames.length > 0
                  ? '<div class="nz-teacher-subjects">' + subNames.map(function(s) { return '<span class="nz-teacher-subject-tag">' + NzeruUtils.escHtml(s) + '</span>'; }).join('') + '</div>'
                  : '<div class="nz-teacher-role-tag">Assigned Educator</div>')
                + (t.phone ? '<div class="nz-teacher-phone"><i data-lucide="phone" style="width:14px;height:14px;"></i> ' + NzeruUtils.escHtml(t.phone) + '</div>' : '')
                + '<button type="button" class="p-btn p-btn-secondary p-btn-sm view-teacher-profile-btn" data-teacher-id="' + NzeruUtils.escHtml(t.id) + '">View Profile</button>'
              + '</div>'
            + '</div>';
          return html;
        }).join(''))
      + '</div>';
    if (typeof lucide !== 'undefined' && lucide.createIcons) { lucide.createIcons(); }
    if (typeof window.NzeruUIHelpers?.bindDynamicEvents === 'function') {
      window.NzeruUIHelpers.bindDynamicEvents();
    }
  }

  function loadTab(tabId) {
    currentTab = tabId;
    const area = document.getElementById('tabContentArea');
    if (!area) return;

    const profile = studentProfile || {};
    const normalizedStatus = normalizeAccountStatus(profile.status);
    const isApproved = profile.approved === true || normalizedStatus === 'approved';

    if (!isApproved) {
      if (normalizedStatus === 'suspended' || normalizedStatus === 'rejected' || normalizedStatus === 'deleted') {
        window.location.href = NzeruRouter.getStatusPagePath(normalizedStatus);
        return;
      }
      const enrollmentStatus = String(profile.enrollmentStatus || '').toLowerCase();
      if (enrollmentStatus === 'pending_approval' || (profile.status === 'pending' && profile.applicationNumber)) {
        loadPendingApprovalScreen();
      } else {
        loadIncompleteEnrollmentScreen();
      }
      return;
    }

    if (tabId === 'dashboard-home') {
      window.NzeruPortalV2.buildStudentDashboardHome(cachedData, area);
    } else if (tabId === 'my-teachers') {
      renderMyTeachersTab(area);
    } else if (tabId === 'chat') {
      NzeruChat.ensureLoaded().then(function() {
        NzeruChat.renderChatTab(area, 'student', studentProfile, cachedData);
      });
    } else {
      if (typeof window.loadTabOriginal === 'function') {
        window.loadTabOriginal(tabId, area, cachedData, 'student');
      } else {
        area.innerHTML = `<div class="portal-page-title">${tabId.replace('-', ' ').toUpperCase()}</div><div class="p-card"><p>Student section loaded.</p></div>`;
      }
    }
  }

  window.StudentPortal = {
    loadTab,
    refreshData: loadStudentData
  };
})();
