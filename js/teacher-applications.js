

(function() {
  'use strict';

  
  window.buildTeacherApplicationsTab = function(data, container) {
    if (!container) return;

    
    const teacherApps = (data && data.teacherApplications) ? data.teacherApplications : [];
    const pendingApps = teacherApps.filter(app => !app.approved && (
      String(app.status || '').toLowerCase() === 'pending' ||
      String(app.status || '').toLowerCase() === 'under review' ||
      !app.status
    ));

    
    
    const allTeachers = (data && data.teachers) ? data.teachers : [];
    const approvedFromApps = teacherApps.filter(app =>
      app.approved ||
      String(app.status || '').toLowerCase() === 'approved'
    );
    
    const approvedMap = new Map();
    [...allTeachers, ...approvedFromApps].forEach(t => {
      if (t && t.id) approvedMap.set(t.id, t);
    });
    const approvedApps = Array.from(approvedMap.values());

    console.log('[NZERU Teacher Applications] Pending:', pendingApps.length, 'Approved:', approvedApps.length);
    console.log('[NZERU Teacher Applications] teacherApplications raw:', teacherApps);
    console.log('[NZERU Teacher Applications] teachers raw:', allTeachers);

    if (!pendingApps.length && !approvedApps.length) {
      container.innerHTML = `
        <div class="portal-page-title"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Teacher Applications</div>
        <div class="portal-empty-state">
          <div class="empty-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="empty-title">No Teacher Applications</div>
          <div class="empty-sub">No teacher accounts have been registered yet. Teachers appear here once they sign up.</div>
        </div>`;
      lucide.createIcons();
      return;
    }

    let html = `
      <div class="portal-page-title"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Teacher Applications</div>
      <div class="teacher-apps-container">
        <div class="teacher-apps-header">
          <div class="app-tabs">
            <button class="app-tab active" data-tab="pending">
              <i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> Pending <span class="badge">${pendingApps.length}</span>
            </button>
            <button class="app-tab" data-tab="approved">
              <i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i> Approved <span class="badge">${approvedApps.length}</span>
            </button>
          </div>
        </div>

        <!-- Pending Applications -->
        <div id="pending-apps-section" class="app-section active">`;

    if (pendingApps.length === 0) {
      html += `
          <div class="portal-empty-state" style="padding:40px;">
            <div class="empty-icon"><i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i></div>
            <div class="empty-title">All applications processed!</div>
            <div class="empty-sub">No pending teacher applications at this time.</div>
          </div>`;
    } else {
      html += `<div class="applications-grid">`;
      pendingApps.forEach(app => {
        html += `
          <div class="teacher-app-card">
            <div class="app-card-header">
              <div class="app-card-avatar" style="background:hsl(${Math.abs(hashCode(app.name||app.id||'')) % 360},70%,60%)">${getInitials(app.name)}</div>
              <div class="app-card-info">
                <div class="app-card-name">${escapeHtml(app.name || 'Unknown')}</div>
                <div class="app-card-email">${escapeHtml(app.email || '')}</div>
              </div>
              <span class="app-status-badge pending">Pending</span>
            </div>
            <div class="app-card-details">
              <div class="detail-row">
                <span class="detail-label">Email:</span>
                <span class="detail-value">${escapeHtml(app.email || '—')}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Phone:</span>
                <span class="detail-value">${escapeHtml(app.phone || '—')}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Registration Date:</span>
                <span class="detail-value">${formatDate(app.createdAt)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Status:</span>
                <span class="detail-value">${escapeHtml(app.status || 'pending')}</span>
              </div>
            </div>
            <div class="app-card-actions">
              <button class="btn btn-primary" onclick="window.approveTeacherHandler('${app.id || app.uid}', '${escapeHtml(app.email || '')}', '${escapeHtml(app.name || '')}')">
                <i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Approve
              </button>
              <button class="btn btn-danger" onclick="window.rejectTeacherHandler('${app.id || app.uid}', '${escapeHtml(app.email || '')}')">
                <i data-lucide="x" style="width:16px;height:16px;vertical-align:middle;"></i> Reject
              </button>
            </div>
          </div>`;
      });
      html += `</div>`;
    }

    html += `</div>`;

    
    html += `<div id="approved-apps-section" class="app-section">`;
    if (approvedApps.length === 0) {
      html += `
        <div class="portal-empty-state" style="padding:40px;">
          <div class="empty-icon"><i data-lucide="inbox" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="empty-title">No approved teachers yet</div>
          <div class="empty-sub">Once teachers are approved, they'll appear here.</div>
        </div>`;
    } else {
      html += `<div class="applications-grid">`;
      approvedApps.forEach(app => {
        html += `
          <div class="teacher-app-card approved">
            <div class="app-card-header">
              <div class="app-card-avatar" style="background:hsl(${Math.abs(hashCode(app.name||app.id||'')) % 360},70%,60%)">${getInitials(app.name)}</div>
              <div class="app-card-info">
                <div class="app-card-name">${escapeHtml(app.name || 'Unknown')}</div>
                <div class="app-card-email">${escapeHtml(app.email || '')}</div>
              </div>
              <span class="app-status-badge approved">Approved</span>
            </div>
            <div class="app-card-details">
              <div class="detail-row">
                <span class="detail-label">Email:</span>
                <span class="detail-value">${escapeHtml(app.email || '—')}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Assigned Classes:</span>
                <span class="detail-value">${(app.assignedClasses && app.assignedClasses.length > 0) ? app.assignedClasses.join(', ') : (app.classIds && app.classIds.length > 0 ? app.classIds.join(', ') : 'None yet')}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Assigned Subjects:</span>
                <span class="detail-value">${(app.assignedSubjects && app.assignedSubjects.length > 0) ? app.assignedSubjects.join(', ') : (app.subjectIds && app.subjectIds.length > 0 ? app.subjectIds.join(', ') : 'None yet')}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Approved:</span>
                <span class="detail-value">${formatDate(app.updatedAt || app.approvedAt)}</span>
              </div>
            </div>
            <div class="app-card-actions">
              <button class="btn btn-secondary" onclick="window.editTeacherAssignmentsHandler('${app.id || app.uid}', '${escapeHtml(app.name || '')}')">
                <i data-lucide="settings" style="width:16px;height:16px;vertical-align:middle;"></i> Edit Assignments
              </button>
              ${app.status === 'suspended' ? `
                <button class="btn btn-success" onclick="window.reactivateTeacherHandler('${app.id || app.uid}')">
                  <i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i> Reactivate
                </button>
              ` : `
                <button class="btn btn-warning" onclick="window.suspendTeacherHandler('${app.id || app.uid}', '${escapeHtml(app.email || '')}')">
                  <i data-lucide="pause" style="width:16px;height:16px;vertical-align:middle;"></i> Suspend
                </button>
              `}
              <button class="btn btn-danger" onclick="window.deleteTeacherHandler('${app.id || app.uid}', '${escapeHtml(app.email || '')}')">
                <i data-lucide="trash-2" style="width:16px;height:16px;vertical-align:middle;"></i> Delete
              </button>
            </div>
          </div>`;
      });
      html += `</div>`;
    }
    html += `</div></div>`;

    container.innerHTML = html;

    
    container.querySelectorAll('.app-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        container.querySelectorAll('.app-tab').forEach(t => t.classList.remove('active'));
        container.querySelectorAll('.app-section').forEach(s => s.classList.remove('active'));
        tab.classList.add('active');
        const tabId = tab.dataset.tab + '-apps-section';
        const section = container.querySelector('#' + tabId);
        if (section) section.classList.add('active');
      });
    });
  };

  
  function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }

  
  window.openTeacherAssignmentModal = async function(teacherId, name, isApproval = false) {
    if (!window.NzeruAPI || typeof db === 'undefined') {
      alert('API or Firebase unavailable');
      return;
    }

    
    const backdropId = 'teacherAssignmentModalBackdrop';
    let backdrop = document.getElementById(backdropId);
    if (backdrop) backdrop.remove();

    
    backdrop = document.createElement('div');
    backdrop.id = backdropId;
    backdrop.className = 'teacher-assignment-modal-backdrop';
    backdrop.innerHTML = `
      <div class="teacher-assignment-modal-card" role="dialog" aria-modal="true" aria-labelledby="teacherAssignmentModalTitle">
        <div class="teacher-assignment-modal-header">
          <div>
            <h3 id="teacherAssignmentModalTitle">${isApproval ? '<i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Approve & Assign Teacher' : '<i data-lucide="settings" style="width:16px;height:16px;vertical-align:middle;"></i> Edit Teacher Assignments'} — ${escapeHtml(name || teacherId)}</h3>
            <div class="teacher-assignment-subtitle" id="teacherAssignmentSubtitle">Loading teacher profile & Firestore academic structure...</div>
          </div>
          <button type="button" class="teacher-assignment-modal-close" id="closeTeacherAssignmentModal" aria-label="Close modal">×</button>
        </div>

        <!-- Global Toolbar -->
        <div class="assignment-modal-toolbar">
          <div class="assignment-search-box">
            <span class="search-icon"><i data-lucide="search" style="width:16px;height:16px;vertical-align:middle;"></i></span>
            <input type="text" id="assignmentSearchInput" placeholder="Search forms, grades, subjects, or trainings..." autocomplete="off">
          </div>
          <div class="assignment-toolbar-actions">
            <button type="button" class="btn-tool" id="expandAllAccordionsBtn" title="Expand all sections"><i data-lucide="folder-open" style="width:16px;height:16px;vertical-align:middle;"></i> Expand All</button>
            <button type="button" class="btn-tool" id="collapseAllAccordionsBtn" title="Collapse all sections"><i data-lucide="folder" style="width:16px;height:16px;vertical-align:middle;"></i> Collapse All</button>
            <button type="button" class="btn-tool" id="selectAllTabBtn" title="Select all in active tab"><i data-lucide="check-square" style="width:16px;height:16px;vertical-align:middle;"></i> Select All Tab</button>
            <button type="button" class="btn-tool" id="clearAllTabBtn" title="Clear selection in active tab"><i data-lucide="square" style="width:16px;height:16px;vertical-align:middle;"></i> Clear Tab</button>
          </div>
        </div>

        <!-- Programme Tabs -->
        <div class="assignment-programme-tabs">
          <button type="button" class="programme-tab active" data-tab="msce">
            <i data-lucide="globe" style="width:16px;height:16px;vertical-align:middle;"></i> MSCE <span class="tab-badge" id="msceCountBadge">0</span>
          </button>
          <button type="button" class="programme-tab" data-tab="igcse">
            <i data-lucide="globe" style="width:16px;height:16px;vertical-align:middle;"></i> IGSCE <span class="tab-badge" id="igcseCountBadge">0</span>
          </button>
          <button type="button" class="programme-tab" data-tab="professional">
            <i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> Professional Development <span class="tab-badge" id="pdCountBadge">0</span>
          </button>
        </div>

        <!-- Tab Body Container -->
        <div class="teacher-assignment-modal-body" id="teacherAssignmentModalBody">
          <div class="assignment-modal-loading" id="assignmentModalLoading">
            <div class="assignment-spinner"></div>
            <span>Fetching real-time data from Firestore...</span>
          </div>

          <!-- Tab 1: MSCE -->
          <div id="tabMsceSection" class="programme-section active"></div>

          <!-- Tab 2: IGSCE -->
          <div id="tabIgcseSection" class="programme-section"></div>

          <!-- Tab 3: Professional Development -->
          <div id="tabProfessionalSection" class="programme-section"></div>
        </div>

        <!-- Footer Actions -->
        <div class="teacher-assignment-actions-bar">
          <div class="assignment-total-indicator">
            Total Assigned: <strong id="totalAssignedCounter">0 items</strong>
          </div>
          <div class="assignment-action-btns">
            <button type="button" class="btn btn-secondary" id="cancelTeacherAssignmentBtn">Cancel</button>
            <button type="button" class="btn btn-primary" id="saveTeacherAssignmentsBtn">
              ${isApproval ? '<i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Approve Teacher & Save' : '<i data-lucide="save" style="width:16px;height:16px;vertical-align:middle;"></i> SAVE ASSIGNMENTS'}
            </button>
          </div>
        </div>
      </div>`;

    document.body.appendChild(backdrop);

    const closeModal = () => { backdrop.remove(); };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
    document.getElementById('closeTeacherAssignmentModal')?.addEventListener('click', closeModal);
    document.getElementById('cancelTeacherAssignmentBtn')?.addEventListener('click', closeModal);

    
    let teacherData = {};
    let classesList = [];
    let subjectsList = [];
    let trainingsList = [];

    try {
      const [teacherDoc, userDoc, classesSnap, subjectsSnap, fetchedTrainings] = await Promise.all([
        db.collection('teachers').doc(teacherId).get().catch(() => null),
        db.collection('users').doc(teacherId).get().catch(() => null),
        db.collection('classes').get().catch(() => ({ docs: [] })),
        db.collection('subjects').get().catch(() => ({ docs: [] })),
        window.NzeruAPI.getTrainings ? window.NzeruAPI.getTrainings().catch(() => []) : Promise.resolve([])
      ]);

      if (teacherDoc && teacherDoc.exists) {
        teacherData = teacherDoc.data() || {};
      } else if (userDoc && userDoc.exists) {
        teacherData = userDoc.data() || {};
      }

      classesList = (classesSnap.docs || []).map(doc => ({ id: doc.id, ...doc.data() }));
      subjectsList = (subjectsSnap.docs || []).map(doc => ({ id: doc.id, ...doc.data() }));
      trainingsList = fetchedTrainings || [];
    } catch (err) {
      console.error('[NZERU Assignment Modal] Error loading Firestore data:', err);
    }

    
    const teacherName = teacherData.name || name || teacherId;
    const teacherEmail = teacherData.email || 'No email provided';
    const subtitleEl = document.getElementById('teacherAssignmentSubtitle');
    if (subtitleEl) {
      subtitleEl.textContent = `${escapeHtml(teacherName)} (${escapeHtml(teacherEmail)})`;
    }

    
    const existingProgrammes = teacherData.assignedProgrammes || {};
    const existingClasses = new Set(Array.isArray(teacherData.assignedClasses) ? teacherData.assignedClasses : (teacherData.classIds || []));
    const existingSubjects = new Set(Array.isArray(teacherData.assignedSubjects) ? teacherData.assignedSubjects : (teacherData.subjectIds || []));
    const existingPDTrainings = new Set(Array.isArray(teacherData.assignedProfessionalTrainings) ? teacherData.assignedProfessionalTrainings : []);

    

    
    const DEFAULT_MSCE_SUBJECTS = ['Mathematics', 'English', 'Biology', 'Chemistry', 'Physics', 'Geography', 'Agriculture', 'History', 'Chichewa', 'Life Skills', 'Computer Studies', 'Social Studies'];
    
    const DEFAULT_IGCSE_SUBJECTS = ['Mathematics', 'English', 'ICT', 'Biology', 'Chemistry', 'Physics', 'Economics', 'Business Studies', 'Accounting', 'Geography', 'History', 'Art & Design'];

    
    const msceForms = [
      { id: 'form1', name: 'Form 1' },
      { id: 'form2', name: 'Form 2' },
      { id: 'form3', name: 'Form 3' },
      { id: 'form4', name: 'Form 4' }
    ];
    
    classesList.filter(c => String(c.programme || c.type || '').toUpperCase() === 'MSCE').forEach(c => {
      if (!msceForms.some(f => f.id.toLowerCase() === c.id.toLowerCase())) {
        msceForms.push({ id: c.id, name: c.name || c.title || c.id.toUpperCase() });
      }
    });

    
    const igcseGrades = [
      { id: 'grade7', name: 'Grade 7' },
      { id: 'grade8', name: 'Grade 8' },
      { id: 'grade9', name: 'Grade 9' }
    ];
    
    classesList.filter(c => String(c.programme || c.type || '').toUpperCase().includes('IGS')).forEach(c => {
      if (!igcseGrades.some(g => g.id.toLowerCase() === c.id.toLowerCase())) {
        igcseGrades.push({ id: c.id, name: c.name || c.title || c.id.toUpperCase() });
      }
    });

    
    const msceSubjectsFromDb = subjectsList
      .filter(s => String(s.programmeType || s.programme || 'MSCE').toUpperCase() === 'MSCE')
      .map(s => String(s.name || s.title || s.id).trim());
    const allMsceSubjectNames = Array.from(new Set([...DEFAULT_MSCE_SUBJECTS, ...msceSubjectsFromDb]));

    const igcseSubjectsFromDb = subjectsList
      .filter(s => String(s.programmeType || s.programme || '').toUpperCase().includes('IGS'))
      .map(s => String(s.name || s.title || s.id).trim());
    const allIgcseSubjectNames = Array.from(new Set([...DEFAULT_IGCSE_SUBJECTS, ...igcseSubjectsFromDb]));

    
    const loadingEl = document.getElementById('assignmentModalLoading');
    if (loadingEl) loadingEl.style.display = 'none';

    
    const msceContainer = document.getElementById('tabMsceSection');
    let msceHtml = `<div class="accordion-group">`;
    msceForms.forEach(form => {
      
      const existingFormEntry = (existingProgrammes.msce || []).find(e => e.classId === form.id);
      const selectedFormSubjects = new Set(existingFormEntry ? (existingFormEntry.subjects || []) : []);

      msceHtml += `
        <div class="accordion-item" data-form-id="${escapeHtml(form.id)}" data-programme="msce">
          <div class="accordion-header">
            <div class="accordion-title">
              <span class="chevron"><i data-lucide="chevron-down" style="width:16px;height:16px;vertical-align:middle;"></i></span>
              <strong>${escapeHtml(form.name)}</strong>
              <span class="badge form-selected-badge" id="badge-msce-${escapeHtml(form.id)}">0 selected</span>
            </div>
            <div class="accordion-actions">
              <button type="button" class="btn-xs select-section-btn" data-form-id="${escapeHtml(form.id)}" data-programme="msce">Select All</button>
              <button type="button" class="btn-xs clear-section-btn" data-form-id="${escapeHtml(form.id)}" data-programme="msce">Clear</button>
            </div>
          </div>
          <div class="accordion-content">
            <div class="subjects-grid">`;
      allMsceSubjectNames.forEach(sub => {
        const isChecked = selectedFormSubjects.has(sub) || (existingClasses.has(form.id) && existingSubjects.has(sub));
        const inputId = `chk-msce-${form.id}-${sub.replace(/\s+/g, '_')}`;
        msceHtml += `
              <label class="subject-checkbox-label" for="${escapeHtml(inputId)}">
                <input type="checkbox" id="${escapeHtml(inputId)}" class="assignment-checkbox msce-cb" data-form-id="${escapeHtml(form.id)}" data-form-name="${escapeHtml(form.name)}" data-subject="${escapeHtml(sub)}" ${isChecked ? 'checked' : ''}>
                <span class="checkbox-title">${escapeHtml(sub)}</span>
              </label>`;
      });
      msceHtml += `
            </div>
          </div>
        </div>`;
    });
    msceHtml += `</div>`;
    if (msceContainer) msceContainer.innerHTML = msceHtml;

    
    const igcseContainer = document.getElementById('tabIgcseSection');
    let igcseHtml = `<div class="accordion-group">`;
    igcseGrades.forEach(grade => {
      const existingGradeEntry = (existingProgrammes.igcse || []).find(e => e.classId === grade.id);
      const selectedGradeSubjects = new Set(existingGradeEntry ? (existingGradeEntry.subjects || []) : []);

      igcseHtml += `
        <div class="accordion-item" data-form-id="${escapeHtml(grade.id)}" data-programme="igcse">
          <div class="accordion-header">
            <div class="accordion-title">
              <span class="chevron"><i data-lucide="chevron-down" style="width:16px;height:16px;vertical-align:middle;"></i></span>
              <strong>${escapeHtml(grade.name)}</strong>
              <span class="badge form-selected-badge" id="badge-igcse-${escapeHtml(grade.id)}">0 selected</span>
            </div>
            <div class="accordion-actions">
              <button type="button" class="btn-xs select-section-btn" data-form-id="${escapeHtml(grade.id)}" data-programme="igcse">Select All</button>
              <button type="button" class="btn-xs clear-section-btn" data-form-id="${escapeHtml(grade.id)}" data-programme="igcse">Clear</button>
            </div>
          </div>
          <div class="accordion-content">
            <div class="subjects-grid">`;
      allIgcseSubjectNames.forEach(sub => {
        const isChecked = selectedGradeSubjects.has(sub) || (existingClasses.has(grade.id) && existingSubjects.has(sub));
        const inputId = `chk-igcse-${grade.id}-${sub.replace(/\s+/g, '_')}`;
        igcseHtml += `
              <label class="subject-checkbox-label" for="${escapeHtml(inputId)}">
                <input type="checkbox" id="${escapeHtml(inputId)}" class="assignment-checkbox igcse-cb" data-form-id="${escapeHtml(grade.id)}" data-form-name="${escapeHtml(grade.name)}" data-subject="${escapeHtml(sub)}" ${isChecked ? 'checked' : ''}>
                <span class="checkbox-title">${escapeHtml(sub)}</span>
              </label>`;
      });
      igcseHtml += `
            </div>
          </div>
        </div>`;
    });
    igcseHtml += `</div>`;
    if (igcseContainer) igcseContainer.innerHTML = igcseHtml;

    
    const pdContainer = document.getElementById('tabProfessionalSection');
    let pdHtml = `<div class="pd-trainings-list">`;
    if (trainingsList.length === 0) {
      pdHtml += `
        <div class="portal-empty-state" style="padding:30px;">
          <div class="empty-icon"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="empty-title">No Professional Development Programmes Found</div>
          <div class="empty-sub">Add training courses in Admin -> Training Management to assign them to teachers.</div>
        </div>`;
    } else {
      trainingsList.forEach(t => {
        const tId = t.id || t.trainingId || t.slug || t.title;
        const isChecked = existingPDTrainings.has(tId) || existingPDTrainings.has(t.title) || (existingProgrammes.professional || []).includes(tId) || (existingProgrammes.professional || []).includes(t.title);
        const inputId = `chk-pd-${String(tId).replace(/\s+/g, '_')}`;
        const modules = Array.isArray(t.modules) ? t.modules : [];

        pdHtml += `
          <div class="pd-training-card accordion-item" data-training-id="${escapeHtml(tId)}">
            <div class="pd-card-header accordion-header">
              <label class="pd-label-wrap" onclick="event.stopPropagation();">
                <input type="checkbox" id="${escapeHtml(inputId)}" class="assignment-checkbox pd-cb" data-training-id="${escapeHtml(tId)}" data-training-title="${escapeHtml(t.title || t.name)}" ${isChecked ? 'checked' : ''}>
                <div class="pd-card-info">
                  <div class="pd-card-title">${escapeHtml(t.title || t.name)}</div>
                  <div class="pd-card-meta">
                    <span class="pd-meta-tag">${escapeHtml(t.category || 'Professional Development')}</span>
                    ${t.duration ? `<span class="pd-meta-tag"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> ${escapeHtml(t.duration)}</span>` : ''}
                    ${t.fees ? `<span class="pd-meta-tag">MWK ${Number(t.fees).toLocaleString()}</span>` : ''}
                  </div>
                </div>
              </label>
              ${modules.length > 0 ? `<div class="accordion-title"><span class="chevron"><i data-lucide="chevron-down" style="width:16px;height:16px;vertical-align:middle;"></i></span> <span class="modules-count">${modules.length} Modules</span></div>` : ''}
            </div>
            ${modules.length > 0 ? `
            <div class="accordion-content">
              <div class="modules-list">
                ${modules.map((m, idx) => `
                  <div class="module-item">
                    <div class="module-name"><i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i> Module ${idx + 1}: ${escapeHtml(m.title || m.name || 'Module')}</div>
                    ${Array.isArray(m.lessons) && m.lessons.length > 0 ? `
                      <div class="lessons-list">
                        ${m.lessons.map(l => `<div class="lesson-chip"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> ${escapeHtml(l.title || l.name || 'Lesson')}</div>`).join('')}
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            </div>` : ''}
          </div>`;
      });
    }
    pdHtml += `</div>`;
    if (pdContainer) pdContainer.innerHTML = pdHtml;

    

    
    backdrop.querySelectorAll('.accordion-header').forEach(header => {
      header.addEventListener('click', (e) => {
        if (e.target.closest('.select-section-btn') || e.target.closest('.clear-section-btn') || e.target.closest('input[type="checkbox"]')) {
          return;
        }
        const item = header.closest('.accordion-item');
        if (item) item.classList.toggle('expanded');
      });
    });

    
    backdrop.querySelectorAll('.programme-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        backdrop.querySelectorAll('.programme-tab').forEach(b => b.classList.remove('active'));
        backdrop.querySelectorAll('.programme-section').forEach(s => s.classList.remove('active'));

        tabBtn.classList.add('active');
        const targetTab = tabBtn.dataset.tab;
        const targetSection = backdrop.querySelector('#tab' + targetTab.charAt(0).toUpperCase() + targetTab.slice(1) + 'Section');
        if (targetSection) targetSection.classList.add('active');
      });
    });

    
    function updateAssignmentCounts() {
      let msceCount = 0;
      let igcseCount = 0;
      let pdCount = 0;

      
      msceForms.forEach(form => {
        const checked = backdrop.querySelectorAll(`.msce-cb[data-form-id="${form.id}"]:checked`).length;
        const badge = backdrop.querySelector(`#badge-msce-${form.id}`);
        if (badge) badge.textContent = `${checked} selected`;
        msceCount += checked;
      });

      igcseGrades.forEach(grade => {
        const checked = backdrop.querySelectorAll(`.igcse-cb[data-form-id="${grade.id}"]:checked`).length;
        const badge = backdrop.querySelector(`#badge-igcse-${grade.id}`);
        if (badge) badge.textContent = `${checked} selected`;
        igcseCount += checked;
      });

      pdCount = backdrop.querySelectorAll('.pd-cb:checked').length;

      
      const msceBadge = backdrop.querySelector('#msceCountBadge');
      if (msceBadge) msceBadge.textContent = msceCount;

      const igcseBadge = backdrop.querySelector('#igcseCountBadge');
      if (igcseBadge) igcseBadge.textContent = igcseCount;

      const pdBadge = backdrop.querySelector('#pdCountBadge');
      if (pdBadge) pdBadge.textContent = pdCount;

      
      const totalCounter = backdrop.querySelector('#totalAssignedCounter');
      const total = msceCount + igcseCount + pdCount;
      if (totalCounter) totalCounter.textContent = `${total} item${total === 1 ? '' : 's'}`;
    }

    
    backdrop.querySelectorAll('.assignment-checkbox').forEach(cb => {
      cb.addEventListener('change', updateAssignmentCounts);
    });
    updateAssignmentCounts();

    
    backdrop.querySelectorAll('.select-section-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const formId = btn.dataset.formId;
        const prog = btn.dataset.programme;
        backdrop.querySelectorAll(`.${prog}-cb[data-form-id="${formId}"]`).forEach(cb => cb.checked = true);
        updateAssignmentCounts();
      });
    });

    backdrop.querySelectorAll('.clear-section-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const formId = btn.dataset.formId;
        const prog = btn.dataset.programme;
        backdrop.querySelectorAll(`.${prog}-cb[data-form-id="${formId}"]`).forEach(cb => cb.checked = false);
        updateAssignmentCounts();
      });
    });

    
    const searchInput = backdrop.querySelector('#assignmentSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLowerCase();
        const activeSection = backdrop.querySelector('.programme-section.active');
        if (!activeSection) return;

        if (!query) {
          activeSection.querySelectorAll('.accordion-item, .subject-checkbox-label').forEach(el => el.style.display = '');
          return;
        }

        activeSection.querySelectorAll('.subject-checkbox-label').forEach(label => {
          const text = label.textContent.toLowerCase();
          const match = text.includes(query);
          label.style.display = match ? '' : 'none';
        });

        activeSection.querySelectorAll('.accordion-item').forEach(item => {
          const text = item.textContent.toLowerCase();
          const match = text.includes(query);
          item.style.display = match ? '' : 'none';
          if (match && query.length >= 2) item.classList.add('expanded');
        });
      });
    }

    backdrop.querySelector('#expandAllAccordionsBtn')?.addEventListener('click', () => {
      const activeSection = backdrop.querySelector('.programme-section.active');
      if (activeSection) activeSection.querySelectorAll('.accordion-item').forEach(item => item.classList.add('expanded'));
    });

    backdrop.querySelector('#collapseAllAccordionsBtn')?.addEventListener('click', () => {
      const activeSection = backdrop.querySelector('.programme-section.active');
      if (activeSection) activeSection.querySelectorAll('.accordion-item').forEach(item => item.classList.remove('expanded'));
    });

    backdrop.querySelector('#selectAllTabBtn')?.addEventListener('click', () => {
      const activeSection = backdrop.querySelector('.programme-section.active');
      if (activeSection) {
        activeSection.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = true);
        updateAssignmentCounts();
      }
    });

    backdrop.querySelector('#clearAllTabBtn')?.addEventListener('click', () => {
      const activeSection = backdrop.querySelector('.programme-section.active');
      if (activeSection) {
        activeSection.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
        updateAssignmentCounts();
      }
    });

    
    const saveBtn = backdrop.querySelector('#saveTeacherAssignmentsBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        
        const msceAssignments = [];
        msceForms.forEach(form => {
          const selected = Array.from(backdrop.querySelectorAll(`.msce-cb[data-form-id="${form.id}"]:checked`))
            .map(cb => cb.dataset.subject).filter(Boolean);
          if (selected.length > 0) {
            msceAssignments.push({ classId: form.id, className: form.name, subjects: selected });
          }
        });

        
        const igcseAssignments = [];
        igcseGrades.forEach(grade => {
          const selected = Array.from(backdrop.querySelectorAll(`.igcse-cb[data-form-id="${grade.id}"]:checked`))
            .map(cb => cb.dataset.subject).filter(Boolean);
          if (selected.length > 0) {
            igcseAssignments.push({ classId: grade.id, className: grade.name, subjects: selected });
          }
        });

        
        const professionalAssignments = Array.from(backdrop.querySelectorAll('.pd-cb:checked'))
          .map(cb => cb.dataset.trainingId || cb.dataset.trainingTitle).filter(Boolean);

        const assignmentsPayload = {
          msce: msceAssignments,
          igcse: igcseAssignments,
          professional: professionalAssignments
        };

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving Assignments…';

        try {
          
          await window.NzeruAPI.saveTeacherProgrammeAssignments(teacherId, assignmentsPayload, {
            name: teacherName,
            email: teacherEmail,
            uid: teacherId
          });

          
          if (isApproval) {
            const allAssignedClasses = [...msceAssignments.map(e => e.classId), ...igcseAssignments.map(e => e.classId)];
            const allAssignedSubjects = [...msceAssignments.flatMap(e => e.subjects), ...igcseAssignments.flatMap(e => e.subjects)];
            await window.NzeruAPI.approveTeacher(teacherId, allAssignedClasses, allAssignedSubjects);
          }

          alert('✓ Teacher assignments updated successfully!');
          closeModal();

          if (typeof window.AdminPortal !== 'undefined' && typeof window.AdminPortal.refreshData === 'function') {
            window.AdminPortal.refreshData(true);
          } else {
            location.reload();
          }
        } catch (error) {
          console.error('[NZERU Save Assignments Error]:', error);
          alert('Failed to save assignments: ' + (error.message || error));
          saveBtn.disabled = false;
          saveBtn.innerHTML = isApproval ? '<i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Approve Teacher & Save' : '<i data-lucide="save" style="width:16px;height:16px;vertical-align:middle;"></i> SAVE ASSIGNMENTS';
        }
      });
    }
  };

  window.editTeacherAssignmentsHandler = window.openTeacherAssignmentModal;

  
  window.NzeruTeacherApps = {
    renderTab: function(container, data) {
      if (typeof window.buildTeacherApplicationsTab === 'function') {
        window.buildTeacherApplicationsTab(data || {}, container);
      }
    }
  };

  
  window.reactivateTeacherHandler = async function(teacherId) {
    if (!window.NzeruAPI) {
      alert('API not available');
      return;
    }
    const confirmed = confirm('Reactivate this teacher account?');
    if (!confirmed) return;
    try {
      await window.NzeruAPI.reactivateTeacher(teacherId);
      alert('Teacher reactivated successfully');
      location.reload();
    } catch (error) {
      alert('Error: ' + (error.message || error));
    }
  };

  
  window.approveTeacherHandler = function(teacherId, email, name) {
    if (typeof window.openTeacherAssignmentModal === 'function') {
      window.openTeacherAssignmentModal(teacherId, name || email || teacherId, true);
    }
  };

  
  window.rejectTeacherHandler = async function(teacherId, email) {
    if (!window.NzeruAPI) {
      alert('API not available');
      return;
    }
    const confirmed = confirm(`Reject teacher application (${email})? This will permanently delete their account.`);
    if (!confirmed) return;
    try {
      await window.NzeruAPI.rejectTeacher(teacherId);
      alert('Teacher application rejected and account removed.');
      location.reload();
    } catch (error) {
      alert('Error: ' + (error.message || error));
    }
  };

  
  window.deleteTeacherHandler = async function(teacherId, email) {
    if (!window.NzeruAPI) {
      alert('API not available');
      return;
    }
    const confirmed = confirm(`Permanently delete teacher (${email})? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await window.NzeruAPI.deleteTeacherPermanently(teacherId);
      alert('Teacher permanently deleted.');
      location.reload();
    } catch (error) {
      alert('Error: ' + (error.message || error));
    }
  };

  
  window.suspendTeacherHandler = async function(teacherId, email) {
    if (!window.NzeruAPI) {
      alert('API not available');
      return;
    }

    const confirmed = confirm(`Suspend teacher (${email})?`);
    if (!confirmed) return;

    try {
      const result = await window.NzeruAPI.suspendTeacher(teacherId);
      alert('Teacher suspended');
      location.reload();
    } catch (error) {
      alert('Error: ' + (error.message || error));
    }
  };

  
  function getInitials(name) {
    if (!name) return '?';
    const parts = String(name).trim().split(' ');
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(date) {
    if (!date) return '—';
    if (typeof date.toDate === 'function') {
      date = date.toDate();
    }
    if (!(date instanceof Date)) {
      date = new Date(date);
    }
    return date.toLocaleDateString();
  }
})();


const styleSheet = document.createElement('style');
styleSheet.textContent = `
  .teacher-apps-container {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .teacher-apps-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
  }

  .app-tabs {
    display: flex;
    gap: 8px;
  }

  .app-tab {
    padding: 8px 16px;
    background: transparent;
    border: 1px solid #ddd;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.3s ease;
  }

  .app-tab:hover {
    border-color: #6d28d9;
    color: #6d28d9;
  }

  .app-tab.active {
    background: #6d28d9;
    color: white;
    border-color: #6d28d9;
  }

  .app-tab .badge {
    display: inline-block;
    background: rgba(255,255,255,0.3);
    padding: 2px 6px;
    border-radius: 12px;
    font-size: 12px;
    margin-left: 6px;
  }

  .app-section {
    display: none;
  }

  .app-section.active {
    display: block;
  }

  .applications-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 16px;
  }

  .teacher-app-card {
    background: white;
    border: 1px solid #eee;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    transition: all 0.3s ease;
  }

  .teacher-app-card:hover {
    box-shadow: 0 8px 24px rgba(0,0,0,0.12);
    border-color: #ddd;
  }

  .teacher-app-card.approved {
    border-left: 4px solid #22c55e;
  }

  .app-card-header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    border-bottom: 1px solid #eee;
  }

  .app-card-avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: 700;
    flex-shrink: 0;
  }

  .app-card-info {
    flex: 1;
  }

  .app-card-name {
    font-weight: 600;
    color: #230340;
    margin-bottom: 2px;
  }

  .app-card-email {
    font-size: 12px;
    color: #6b7280;
  }

  .app-status-badge {
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
  }

  .app-status-badge.pending {
    background: #fef3c7;
    color: #92400e;
  }

  .app-status-badge.approved {
    background: #dcfce7;
    color: #166534;
  }

  .app-card-details {
    padding: 12px 16px;
    background: #f9fafb;
  }

  .detail-row {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    padding: 6px 0;
  }

  .detail-label {
    font-weight: 600;
    color: #4b5563;
  }

  .detail-value {
    color: #6b7280;
    text-align: right;
    flex: 1;
    margin-left: 8px;
  }

  .app-card-actions {
    display: flex;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid #eee;
  }

  .btn {
    flex: 1;
    padding: 8px 12px;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    transition: all 0.3s ease;
  }

  .btn-primary {
    background: #6d28d9;
    color: white;
  }

  .btn-primary:hover {
    background: #4c0f8c;
  }

  .btn-danger {
    background: #ef4444;
    color: white;
  }

  .btn-danger:hover {
    background: #dc2626;
  }

  .btn-secondary {
    background: #e5e7eb;
    color: #1f2937;
  }

  .btn-secondary:hover {
    background: #d1d5db;
  }

  .btn-warning {
    background: #f59e0b;
    color: white;
  }

  .btn-warning:hover {
    background: #d97706;
  }

  .section-title {
    font-size: 20px;
    font-weight: 700;
    color: #230340;
    margin: 0;
  }

  .teacher-assignment-modal-backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(15, 23, 42, 0.75);
    backdrop-filter: blur(10px);
    z-index: 9999;
  }

  .teacher-assignment-modal-card {
    width: min(880px, 98vw);
    max-height: min(92vh, 1000px);
    overflow: hidden;
    background: #ffffff;
    border-radius: 20px;
    box-shadow: 0 25px 80px rgba(0, 0, 0, 0.25);
    border: 1px solid rgba(226, 232, 240, 0.8);
    display: flex;
    flex-direction: column;
  }

  .teacher-assignment-modal-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 20px 24px;
    background: linear-gradient(135deg, #1e1b4b, #312e81);
    color: #ffffff;
  }

  .teacher-assignment-modal-header h3 {
    margin: 0 0 4px;
    font-size: 20px;
    font-weight: 700;
    color: #ffffff;
  }

  .teacher-assignment-subtitle {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.8);
  }

  .teacher-assignment-modal-close {
    border: none;
    background: rgba(255, 255, 255, 0.15);
    color: #ffffff;
    font-size: 24px;
    line-height: 1;
    cursor: pointer;
    padding: 4px 10px;
    border-radius: 10px;
    transition: background 0.2s ease;
  }

  .teacher-assignment-modal-close:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  /* Global Toolbar */
  .assignment-modal-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 12px 24px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    flex-wrap: wrap;
  }

  .assignment-search-box {
    display: flex;
    align-items: center;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 6px 12px;
    flex: 1;
    min-width: 220px;
  }

  .assignment-search-box .search-icon {
    font-size: 14px;
    margin-right: 8px;
    color: #64748b;
  }

  .assignment-search-box input {
    border: none;
    outline: none;
    width: 100%;
    font-size: 13.5px;
    color: #1e293b;
  }

  .assignment-toolbar-actions {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .btn-tool {
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    color: #334155;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-tool:hover {
    background: #6d28d9;
    color: #ffffff;
    border-color: #6d28d9;
  }

  /* Programme Tabs */
  .assignment-programme-tabs {
    display: flex;
    background: #f1f5f9;
    padding: 8px 24px;
    border-bottom: 2px solid #e2e8f0;
    gap: 8px;
    overflow-x: auto;
  }

  .programme-tab {
    padding: 10px 18px;
    font-size: 14px;
    font-weight: 700;
    color: #475569;
    background: transparent;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    transition: all 0.2s ease;
    white-space: nowrap;
  }

  .programme-tab:hover {
    color: #6d28d9;
    background: rgba(109, 40, 217, 0.08);
  }

  .programme-tab.active {
    background: #6d28d9;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(109, 40, 217, 0.3);
  }

  .tab-badge {
    background: rgba(0, 0, 0, 0.15);
    color: currentColor;
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 12px;
    font-weight: 800;
  }

  .programme-tab.active .tab-badge {
    background: rgba(255, 255, 255, 0.25);
    color: #ffffff;
  }

  /* Modal Body & Sections */
  .teacher-assignment-modal-body {
    flex: 1;
    overflow-y: auto;
    padding: 20px 24px;
    background: #ffffff;
    max-height: 52vh;
  }

  .programme-section {
    display: none;
  }

  .programme-section.active {
    display: block;
  }

  /* Accordions */
  .accordion-group {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .accordion-item {
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    overflow: hidden;
    background: #ffffff;
    transition: border-color 0.2s ease;
  }

  .accordion-item.expanded {
    border-color: #a78bfa;
    box-shadow: 0 4px 16px rgba(109, 40, 217, 0.06);
  }

  .accordion-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 18px;
    background: #f8fafc;
    cursor: pointer;
    user-select: none;
    transition: background 0.2s ease;
  }

  .accordion-header:hover {
    background: #f1f5f9;
  }

  .accordion-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    color: #1e293b;
  }

  .accordion-title .chevron {
    font-size: 11px;
    transition: transform 0.2s ease;
    color: #64748b;
  }

  .accordion-item.expanded .accordion-title .chevron {
    transform: rotate(180deg);
  }

  .form-selected-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 12px;
    background: #e2e8f0;
    color: #475569;
  }

  .accordion-actions {
    display: flex;
    gap: 6px;
  }

  .btn-xs {
    padding: 3px 8px;
    font-size: 11px;
    font-weight: 600;
    border-radius: 6px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    cursor: pointer;
    color: #475569;
  }

  .btn-xs:hover {
    background: #6d28d9;
    color: #ffffff;
    border-color: #6d28d9;
  }

  .accordion-content {
    display: none;
    padding: 16px 18px;
    background: #ffffff;
    border-top: 1px solid #f1f5f9;
  }

  .accordion-item.expanded .accordion-content {
    display: block;
  }

  /* Subjects Grid */
  .subjects-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 10px;
  }

  .subject-checkbox-label {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13.5px;
    color: #334155;
    background: #f8fafc;
    transition: all 0.2s ease;
  }

  .subject-checkbox-label:hover {
    background: #f1f5f9;
    border-color: #cbd5e1;
  }

  .subject-checkbox-label input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: #6d28d9;
    cursor: pointer;
  }

  /* Professional Development Cards */
  .pd-trainings-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .pd-training-card {
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    overflow: hidden;
  }

  .pd-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 18px;
    background: #f8fafc;
  }

  .pd-label-wrap {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    cursor: pointer;
  }

  .pd-label-wrap input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: #6d28d9;
  }

  .pd-card-title {
    font-weight: 700;
    font-size: 15px;
    color: #1e293b;
  }

  .pd-card-meta {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }

  .pd-meta-tag {
    font-size: 11px;
    background: #e2e8f0;
    color: #475569;
    padding: 2px 7px;
    border-radius: 6px;
    font-weight: 600;
  }

  .modules-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .module-item {
    background: #f8fafc;
    padding: 10px 14px;
    border-radius: 8px;
    border-left: 3px solid #6d28d9;
  }

  .module-name {
    font-weight: 600;
    font-size: 13px;
    color: #334155;
  }

  .lessons-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }

  .lesson-chip {
    font-size: 11.5px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    padding: 2px 8px;
    border-radius: 6px;
    color: #64748b;
  }

  /* Actions Bar Footer */
  .teacher-assignment-actions-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    flex-wrap: wrap;
    gap: 12px;
  }

  .assignment-total-indicator {
    font-size: 14px;
    color: #475569;
  }

  .assignment-total-indicator strong {
    color: #6d28d9;
    font-size: 15px;
  }

  .assignment-action-btns {
    display: flex;
    gap: 10px;
  }

  /* Loading state */
  .assignment-modal-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px;
    gap: 12px;
    color: #64748b;
  }

  .assignment-spinner {
    width: 32px;
    height: 32px;
    border: 3px solid rgba(109, 40, 217, 0.2);
    border-top-color: #6d28d9;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  @media (max-width: 768px) {
    .teacher-assignment-modal-card {
      width: 100%;
      max-height: 100vh;
      border-radius: 0;
    }
    .assignment-modal-toolbar {
      flex-direction: column;
      align-items: stretch;
    }
    .subjects-grid {
      grid-template-columns: 1fr;
    }
  }
`;

if (document.head) {
  document.head.appendChild(styleSheet);
}

