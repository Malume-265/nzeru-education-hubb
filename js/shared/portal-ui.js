

(function () {
  'use strict';

  
  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    if (!name) return '?';
    const parts = String(name).trim().split(' ');
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function readableStatus(status) {
    return String(status || 'pending').replace(/\b\w/g, l => l.toUpperCase());
  }

  function startLiveClock(area) {
    if (area && area._nzClock) clearInterval(area._nzClock);
    var el = area && area.querySelector ? area.querySelector('.welcome-datetime') : null;
    if (!el) return;
    function tick() {
      var now = new Date();
      var time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      var date = now.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
      el.textContent = time + '  \u00b7  ' + date;
    }
    tick();
    area._nzClock = setInterval(tick, 60000);
  }

  
  var GREETING_LANGUAGES = ['English', 'Chichewa', 'Tumbuka', 'Lhomwe'];

  var GREETING_TRANSLATIONS = {
    morning: { English: 'Good Morning', Chichewa: 'Mwauka bwanji?', Tumbuka: 'Mwawuka uli?', Lhomwe: 'Muli uli?' },
    afternoon: { English: 'Good Afternoon', Chichewa: 'Masana abwino', Tumbuka: 'Masikati ghawemi', Lhomwe: 'Masana avwino' },
    evening: { English: 'Good Evening', Chichewa: 'Madzulo abwino', Tumbuka: 'Mise ghawemi', Lhomwe: 'Mekulo avwino' },
    late: { English: 'Working late?', Chichewa: 'Mukugwira ntchito usiku?', Tumbuka: 'Mukugwira ntchito usiku?', Lhomwe: 'Munkhala mwakusala usiku?' }
  };

  var GREETING_SUPPORT = {
    morning: 'Wishing you a productive and successful day ahead.',
    afternoon: 'Hope your day is going well. Keep up the great work.',
    evening: 'Great work today. Here\u2019s to a peaceful evening.',
    late: 'You\u2019re burning the midnight oil. Don\u2019t forget to rest.'
  };

  var GREETING_MAIN = {
    morning: function (n) { return 'Good Morning, ' + n + '! \u2600\ufe0f'; },
    afternoon: function (n) { return 'Good Afternoon, ' + n + '! \uD83C\uDF24\uFE0F'; },
    evening: function (n) { return 'Good Evening, ' + n + '! \uD83C\uDF19'; },
    late: function (n) { return 'Working late, ' + n + '? \uD83C\uDF0C'; }
  };

  function getTimePeriod() {
    var h = new Date().getHours();
    if (h >= 5 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 22) return 'evening';
    return 'late';
  }

  function getLanguageOfDay() {
    return GREETING_LANGUAGES[Math.floor(Date.now() / 86400000) % GREETING_LANGUAGES.length];
  }

  function getGreetingTranslation(period, lang) {
    var m = GREETING_TRANSLATIONS[period];
    return m && m[lang] ? m[lang] : (m ? m['English'] : '');
  }

  function getSupportingMessage(period) {
    return GREETING_SUPPORT[period] || GREETING_SUPPORT.morning;
  }

  function getMainGreeting(name, period) {
    var fn = GREETING_MAIN[period];
    return fn ? escHtml(fn(escHtml(name))) : escHtml('Hello, ' + name + '!');
  }

  function getNextLanguage(lang) {
    var idx = GREETING_LANGUAGES.indexOf(lang);
    return GREETING_LANGUAGES[(idx + 1) % GREETING_LANGUAGES.length];
  }

  function buildGreetingBannerHTML(firstName) {
    var period = getTimePeriod();
    var lang = getLanguageOfDay();
    var greeting = getGreetingTranslation(period, lang);
    var mainGreeting = getMainGreeting(firstName, period);
    var supportMsg = getSupportingMessage(period);
    var nextLang = getNextLanguage(lang);

    return ''
      + '<div class="portal-welcome-banner">'
        + '<div class="nz-welcome-decor">'
          + '<div class="decor-circle"></div>'
          + '<div class="decor-circle"></div>'
          + '<div class="decor-circle"></div>'
        + '</div>'
        + '<div class="welcome-copy">'
          + '<div class="welcome-greeting">' + mainGreeting + '</div>'
          + '<div class="welcome-datetime">--:-- --  \u00b7  ---</div>'
          + '<div class="welcome-subtitle">' + escHtml(supportMsg) + '</div>'
          + '<div class="nz-welcome-stats-row" id="__nzWelcomeStats"></div>'
        + '</div>'
        + '<div class="welcome-meta">'
          + '<div class="welcome-meta-chip">'
            + '<div class="meta-chip-label">' + escHtml(greeting) + '</div>'
            + '<div class="meta-chip-value">' + escHtml(lang) + '</div>'
            + '<div class="meta-chip-detail">'
              + 'Every day we celebrate Malawi\u2019s linguistic diversity.<br>'
              + 'Today\u2019s greeting is in <strong>' + escHtml(lang) + '</strong>.<br>'
              + 'Next: <strong>' + escHtml(nextLang) + '</strong>'
            + '</div>'
          + '</div>'
        + '</div>'
      + '</div>';
  }

  function normalizeClassRecord(c) {
    return {
      id: c.id || '',
      name: c.name || c.title || 'Class ' + c.id,
      programme: c.programme || c.type || '',
      teacher: c.teacher || c.teacherName || 'Unassigned',
      studentCount: (c.studentIds || c.students || []).length
    };
  }

  function normalizeLessonRecord(l) {
    return {
      id: l.id || '',
      classId: l.classId || '',
      title: l.title || '',
      videoUrl: l.videoUrl || '',
      resources: Array.isArray(l.resources) ? l.resources : []
    };
  }

  function displayApplicationValue(value) {
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.filter(Boolean).join(', ');
    if (typeof value === 'object' && typeof value.toDate === 'function') return value.toDate().toLocaleString();
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  let activeClassFilter = null;

  function setClassFilter(classId) {
    activeClassFilter = String(classId || '').trim();
  }

  function clearClassFilter() {
    activeClassFilter = null;
  }

  
  function showModal(title, bodyHtml, onClose) {
    let backdrop = document.getElementById('nzeruDynamicModalBackdrop');
    if (backdrop) backdrop.remove();

    backdrop = document.createElement('div');
    backdrop.id = 'nzeruDynamicModalBackdrop';
    backdrop.className = 'portal-modal-backdrop';
    backdrop.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:9999;transition:opacity 0.2s ease;';
    document.body.appendChild(backdrop);
    history.pushState(null, '');

    backdrop.innerHTML = `
      <div class="portal-modal-card" style="max-width: 600px; width: min(600px, calc(100vw - 24px)); background: var(--p-card-bg, #ffffff); border-radius: 12px; padding: 24px; position: relative; box-shadow: 0 10px 25px rgba(0,0,0,0.15); display: flex; flex-direction: column;">
        <div class="portal-modal-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--p-border, #e2e8f0); padding-bottom: 12px;">
          <h3 style="margin: 0; font-size: 18px; font-weight: 600; color: var(--p-text, #1e293b);">${title}</h3>
          <button type="button" class="portal-modal-close" id="closeDynamicModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: var(--p-text-2, #64748b); line-height: 1;">&times;</button>
        </div>
        <div class="portal-modal-body" style="font-size: 14px; color: var(--p-text, #1e293b); line-height: 1.5; max-height: 75vh; overflow-y: auto;">
          ${bodyHtml}
        </div>
      </div>
    `;

    const close = () => {
      backdrop.remove();
      if (typeof onClose === 'function') onClose();
    };

    lucide.createIcons();
    document.getElementById('closeDynamicModal')?.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
  }

  function openApplicationDetails(application) {
    const receiptLink = application?.receiptUrl ? `<a href="${escHtml(application.receiptUrl)}" target="_blank" rel="noopener">Open uploaded document</a>` : '<span>No uploaded document</span>';
    const fields = [
      ['Student Name', application.studentName],
      ['Student Email', application.studentEmail],
      ['Student Phone', application.studentPhone],
      ['Programme', application.programme],
      ['Base Tuition', 'MWK ' + Number(application.fee || 0).toLocaleString()],
      ['Extra Subjects', application.extraSubjects],
      ['Payment Method', application.paymentMethod],
      ['Payment Status', application.paymentStatus],
      ['Tuition Payment Proof', receiptLink]
    ];
    const bodyHtml = `
      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${fields.map(([label, val]) => `
          <div style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--p-border, #e2e8f0); padding-bottom: 8px;">
            <strong style="color: var(--p-text-2, #64748b);">${label}:</strong>
            <span>${displayApplicationValue(val)}</span>
          </div>
        `).join('')}
      </div>
    `;
    showModal('Application Details', bodyHtml);
  }

  function openInvoiceModal(application) {
    const invNumber = application?.invoiceNumber || application?.applicationNumber || 'INV-2026-001';
    const fee = Number(application?.fee || application?.amount || 0);
    const bodyHtml = `
      <div style="font-family: inherit; line-height: 1.5;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid var(--p-border, #e2e8f0); padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h4 style="margin: 0; font-size: 18px; color: var(--p-text, #1e293b);">NZERU Education Hub</h4>
            <div style="font-size: 12px; color: var(--p-text-2, #64748b);">Blantyre, Malawi | +265 998 727 733</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 700; color: #8a2be2;">${escHtml(invNumber)}</div>
            <div style="font-size: 12px; color: var(--p-text-2, #64748b);">Status: <strong>${escHtml(application.paymentStatus || 'Pending')}</strong></div>
          </div>
        </div>
        <div style="margin-bottom: 16px;">
          <strong>Billed To:</strong> ${escHtml(application.studentName || 'Student')}<br>
          <strong>Email:</strong> ${escHtml(application.studentEmail || '')}<br>
          <strong>Programme:</strong> ${escHtml(application.programme || 'Secondary')}<br>
          <strong>Class:</strong> ${escHtml(application.classId || 'Form 1')}
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
          <thead>
            <tr style="background: var(--p-card-sub, #f8fafc); text-align: left;">
              <th style="padding: 8px; border-bottom: 1px solid var(--p-border, #e2e8f0);">Description</th>
              <th style="padding: 8px; border-bottom: 1px solid var(--p-border, #e2e8f0); text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid var(--p-border, #e2e8f0);">Tuition Fee (${escHtml(application.programme || 'Course')})</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--p-border, #e2e8f0); text-align: right;">MWK ${fee.toLocaleString()}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr style="font-weight: 700; font-size: 15px;">
              <td style="padding: 10px 8px;">Total Amount Due:</td>
              <td style="padding: 10px 8px; text-align: right; color: #8a2be2;">MWK ${fee.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
        ${application?.receiptUrl ? `<div style="margin-top: 12px; font-size: 13px;"><a href="${escHtml(application.receiptUrl)}" target="_blank" class="p-btn p-btn-secondary" style="display:inline-block;padding:6px 12px;border-radius:6px;"><i data-lucide="file" style="width:16px;height:16px;vertical-align:middle;"></i> View Payment Receipt</a></div>` : ''}
      </div>
    `;
    showModal('Invoice Summary', bodyHtml);
  }

  function downloadInvoicePDF(application) {
    const invNumber = application?.invoiceNumber || application?.applicationNumber || 'INV-2026-' + Math.floor(1000 + Math.random() * 9000);
    const fee = Number(application?.fee || application?.amount || 50000);
    const studentName = application.studentName || application.name || 'Student';
    const studentEmail = application.studentEmail || application.email || '';
    const programme = application.programme || application.programmeType || 'Programme';
    const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    const printWin = window.open('', '_blank', 'width=800,height=900');
    if (!printWin) {
      alert('Please allow popups to download/print your invoice.');
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice - ${escHtml(invNumber)}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #8a2be2; padding-bottom: 20px; margin-bottom: 30px; }
          .brand { font-size: 24px; font-weight: 800; color: #8a2be2; margin: 0; }
          .brand-sub { font-size: 13px; color: #64748b; margin-top: 4px; }
          .inv-title { text-align: right; }
          .inv-num { font-size: 20px; font-weight: 700; color: #8a2be2; }
          .details { display: flex; justify-content: space-between; margin-bottom: 30px; background: #f8fafc; padding: 16px; border-radius: 8px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th { background: #8a2be2; color: white; padding: 12px; text-align: left; }
          td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
          .total-row { font-weight: 700; font-size: 18px; color: #8a2be2; text-align: right; }
          .payment-info { background: #f1f5f9; padding: 16px; border-radius: 8px; font-size: 14px; margin-top: 20px; }
          .footer-note { text-align: center; margin-top: 40px; font-size: 12px; color: #94a3b8; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="brand">NZERU Education Hub</h1>
            <div class="brand-sub">Blantyre, Malawi | Tel: +265 998 727 733<br>Email: nzerueducationhub@gmail.com</div>
          </div>
          <div class="inv-title">
            <div class="inv-num">INVOICE</div>
            <div style="font-size:14px; color:#64748b; margin-top:4px;"># ${escHtml(invNumber)}</div>
            <div style="font-size:12px; color:#64748b;">Date: ${dateStr}</div>
          </div>
        </div>

        <div class="details">
          <div>
            <strong>Billed To:</strong><br>
            ${escHtml(studentName)}<br>
            ${escHtml(studentEmail)}
          </div>
          <div style="text-align:right;">
            <strong>Programme/Course:</strong><br>
            ${escHtml(programme)}<br>
            <strong>Status:</strong> Pending Admin Approval
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th style="text-align:right;">Amount (MWK)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Tuition Fee — ${escHtml(programme)}</td>
              <td style="text-align:right;">MWK ${fee.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        <div class="total-row">
          Total Amount Due: MWK ${fee.toLocaleString()}
        </div>

        <div class="payment-info">
          <strong>Payment Instructions:</strong><br>
          • <strong>Airtel Money:</strong> +265 998 72 77 33 (NZERU Education Hub)<br>
          • <strong>TNM Mpamba:</strong> +265 888 72 77 33 (NZERU Education Hub)<br>
          • <strong>Bank Transfer:</strong> National Bank of Malawi | Account No: 100xxxxxxx<br>
          <em>Please quote your Invoice Number <strong>${escHtml(invNumber)}</strong> as payment reference.</em>
        </div>

        <div class="footer-note">
          Thank you for choosing NZERU Education Hub. Quality education anywhere, anytime.
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWin.document.close();
  }

  function openTeacherProfileModal(teacherId) {
    if (!teacherId || !window.NzeruAPI?.getTeacherProfile) {
      window.NzeruUtils?.showToast?.('Teacher profile unavailable.', 'error');
      return;
    }
    var _d = (typeof firebase !== 'undefined' && firebase.firestore) ? firebase.firestore() : null;
    Promise.all([
      window.NzeruAPI.getTeacherProfile(teacherId),
      _d ? _d.collection('lessons').where('teacherId', '==', teacherId).orderBy('createdAt', 'desc').limit(3).get().catch(function() { return { docs: [] }; }) : Promise.resolve({ docs: [] })
    ]).then(function(results) {
      var teacher = results[0];
      var lessonSnap = results[1];
      var lessons = lessonSnap.docs ? lessonSnap.docs.map(function(d) { return { id: d.id, ...d.data() }; }) : [];
      var name = teacher.name || teacher.fullName || teacher.teacherName || 'Teacher';
      var photo = teacher.photo || teacher.photoUrl || teacher.imageUrl;
      var photoEl = photo
        ? '<img src="' + escHtml(photo) + '" style="width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid #8a2be2;">'
        : '<div style="width:72px;height:72px;border-radius:50%;background:#8a2be2;color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;">' + initials(name) + '</div>';
      var rawSubjects = Array.isArray(teacher.subjects) ? teacher.subjects
        : Array.isArray(teacher.assignedSubjects) ? teacher.assignedSubjects
        : Array.isArray(teacher.committedSubjects) ? teacher.committedSubjects
        : Array.isArray(teacher.subjectIds) ? teacher.subjectIds
        : [];
      var subjectsList = rawSubjects.length
        ? rawSubjects.map(function(s) { return '<span style="background:rgba(138,43,226,0.1);color:#8a2be2;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">' + escHtml(String(s)) + '</span>'; }).join(' ')
        : '<span style="color:var(--p-text-2,#64748b);font-size:13px;">No subjects listed yet.</span>';
      var lessonsHtml = lessons.length > 0
        ? '<div style="margin-top:16px;"><strong style="font-size:14px;">Recent Lessons</strong>' +
          lessons.map(function(l) { return '<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.05);">' +
            '<div style="width:32px;height:32px;border-radius:8px;background:rgba(138,43,226,0.1);display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i data-lucide="play" style="width:14px;height:14px;color:#8a2be2;"></i></div>' +
            '<div style="flex:1;"><div style="font-size:13px;font-weight:500;">' + escHtml(l.title || '') + '</div>' +
            '<div style="font-size:11px;color:var(--p-text-2);">' + escHtml(l.classId || '') + '</div></div>' +
            (l.videoUrl ? '<a href="' + escHtml(l.videoUrl) + '" target="_blank" style="font-size:11px;color:#8a2be2;white-space:nowrap;">Watch</a>' : '') +
          '</div>'; }).join('') + '</div>'
        : '';
      var bodyHtml = [
        '<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;margin-bottom:16px;">',
          photoEl,
          '<div>',
            '<h3 style="margin:0;font-size:20px;color:var(--p-text,#1e293b);">' + escHtml(name) + '</h3>',
            '<div style="font-size:13px;color:var(--p-text-2,#64748b);">' + escHtml(teacher.qualifications || teacher.qualification || 'Qualified Educator') + '</div>',
          '</div>',
        '</div>',
        '<div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px;">',
          teacher.experience ? '<div><strong>Experience:</strong> ' + escHtml(teacher.experience) + '</div>' : '',
          '<div><strong>Email:</strong> <a href="mailto:' + escHtml(teacher.email || '') + '">' + escHtml(teacher.email || '—') + '</a></div>',
          teacher.phone ? '<div><strong>Phone:</strong> ' + escHtml(teacher.phone) + '</div>' : '',
          '<div><strong>Biography:</strong><p style="margin:4px 0;color:var(--p-text-2);">' + escHtml(teacher.biography || teacher.bio || 'Dedicated teacher committed to academic excellence.') + '</p></div>',
          '<div><strong>Subjects Taught:</strong><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">' + subjectsList + '</div></div>',
        '</div>',
        lessonsHtml
      ].join('');
      var _modalEl = showModal('Teacher Profile', bodyHtml);
      if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons(_modalEl || document);
    }).catch(function() {
      window.NzeruUtils?.showToast?.('Unable to load teacher profile.', 'error');
    });
  }

  function renderContextualState(container, stateType, customMsg = '') {
    if (!container) return;
    const states = {
      loading: { icon: '<i data-lucide="hourglass" style="width:16px;height:16px;vertical-align:middle;"></i>', title: 'Loading...', sub: customMsg || 'Fetching latest data from Firebase' },
      empty_subjects: { icon: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>', title: 'No Subjects Yet', sub: customMsg || 'Your assigned subjects will appear here once approved.' },
      waiting_enrollment: { icon: '<i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i>', title: 'Complete your enrollment to access learning.', sub: customMsg || 'Please select your subjects and complete payment submission.' },
      waiting_approval: { icon: '<i data-lucide="hourglass" style="width:16px;height:16px;vertical-align:middle;"></i>', title: 'Enrollment Pending Approval', sub: customMsg || 'Your enrollment has been submitted and is currently being reviewed by administration.' },
      error: { icon: '<i data-lucide="alert-triangle" style="width:16px;height:16px;vertical-align:middle;"></i>', title: 'Unable to load data. Please retry.', sub: customMsg || 'Check your internet connection and try refreshing.' }
    };
    const s = states[stateType] || states.error;
    container.innerHTML = `
      <div class="portal-empty-state" style="padding: 40px 20px; text-align: center;">
        <div class="empty-icon" style="font-size: 40px; margin-bottom: 12px;">${s.icon}</div>
        <div class="empty-title" style="font-size: 18px; font-weight: 600; color: var(--p-text, #1e293b); margin-bottom: 6px;">${escHtml(s.title)}</div>
        <div class="empty-sub" style="font-size: 13.5px; color: var(--p-text-2, #64748b); max-width: 450px; margin: 0 auto;">${escHtml(s.sub)}</div>
      </div>
    `;
  }
  function refreshActiveTab(tabId, force = false) {
    const activePortal = window.AdminPortal || window.StudentPortal || window.TeacherPortal || window.ProfessionalPortal;
    if (activePortal && typeof activePortal.refreshData === 'function') {
      activePortal.refreshData(force).then(() => {
        if (typeof activePortal.loadTab === 'function') {
          activePortal.loadTab(tabId);
        }
      });
    } else {
      location.reload();
    }
  }

  
  function resolveAssetPath(kind, name, programmeType) {
    const fallbackPath = '../../../assets/images/about top banner bg.webp';
    const imageBase = '../../../assets/images/';
    const portalsBase = '../../../assets/portals/';

    if (!name) return fallbackPath;
    const str = String(name || '').trim();
    if (!str) return fallbackPath;
    if (str.match(/^https?:\/\//i)) return str;
    if (str.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
      if (str.includes('/') || str.includes('\\')) return str;
      return imageBase + encodeURIComponent(str);
    }
    if (str.includes('/') || str.includes('\\')) return str;

    if (kind === 'class' || kind === 'subject') {
      return portalsBase + 'pushed lessons cards.jpg';
    }

    if (kind === 'lesson') {
      return portalsBase + 'pushed lessons cards.jpg';
    }

    return fallbackPath;
  }

  
  function loadTabOriginal(tabId, area, cachedData, currentRole) {
    if (!area) return;
    const currentUid = (typeof firebase !== 'undefined' && firebase.auth()?.currentUser)
      ? firebase.auth().currentUser.uid
      : (cachedData?.profile?.uid || '');
    let html = '';

    function _relTime(date) {
      const diff = Math.floor((Date.now() - date.getTime()) / 1000);
      if (diff < 60) return 'Just now';
      if (diff < 3600) return Math.floor(diff/60) + 'm ago';
      if (diff < 86400) return Math.floor(diff/3600) + 'h ago';
      return Math.floor(diff/86400) + 'd ago';
    }

    
    if (tabId === 'classes' && currentRole === 'student') {
      const classes = cachedData.classes || [];
      const fmtClassName = (c) => {
        if (c.name && c.name !== String(c.id || '').toUpperCase()) return c.name;
        const id = String(c.id || '').trim().toLowerCase();
        return id.replace(/(?:^|-)(\d+)$/, ' $1').replace(/(?:^|-)(\w)/g, (_, ch) => ' ' + ch.toUpperCase()).trim() || id.toUpperCase();
      };
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i> My Classes</div>
        <div class="dashboard-grid-cards">
          ${classes.map(c => {
            const displayName = fmtClassName(c);
            return `
            <div class="class-card">
              <div class="class-card-thumb" style="background-image:url('${escHtml(resolveAssetPath('class', c.image || c.id || c.name, c.programme || c.programmeType || c.type || ''))}');" loading="lazy"></div>
              <div class="class-card-content">
                <div class="class-name">${escHtml(displayName)}</div>
                <div class="class-active-badge">Active Class Portal</div>
                <div class="class-meta-row">
                  <div class="class-meta-item"><i data-lucide="fingerprint" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml((c.id || '').toUpperCase())}</div>
                  <div class="class-meta-item"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(c.teacher||'')}</div>
                </div>
                <button class="p-btn p-btn-primary view-lesson-btn" onclick="window.NzeruUIHelpers.setClassFilter('${escHtml(c.id)}'); NzeruPortalV2.navigateToTab('lessons');">Attend Class</button>
              </div>
            </div>`}).join('')}
          ${classes.length === 0 ? `<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No classes yet</div><div class="empty-sub">You haven't been assigned to any classes yet.</div></div></div>` : ''}
        </div>`;
      return;
    }

    /* ── STUDENT/TEACHER: Subjects ── */
    if (tabId === 'subjects') {
      const profile = cachedData.profile || {};
      const selectedSubjectValues = Array.isArray(profile.selectedSubjects) ? profile.selectedSubjects : [];
      const studentEnrollmentSelections = (cachedData.studentEnrollments || []).flatMap((item) => Array.isArray(item.selectedSubjects) ? item.selectedSubjects : []);
      const selectedSubjectKeys = new Set(
        window.NzeruSubjectUtils?.normalizeSubjectSelectionValues
          ? window.NzeruSubjectUtils.normalizeSubjectSelectionValues([...selectedSubjectValues, ...studentEnrollmentSelections])
          : []
      );

      if (currentRole === 'student') {
        const classFilteredSubjects = (cachedData.subjects || []).filter((subject) => {
          const classId = String(subject.classId || '').trim().toLowerCase();
          return !activeClassFilter || !classId || classId === String(activeClassFilter).trim().toLowerCase();
        });
        const subjects = classFilteredSubjects.filter((subject) => {
          const id = String(subject.id || '').trim().toLowerCase();
          const name = String(subject.name || '').trim().toLowerCase();
          return selectedSubjectKeys.has(id) || selectedSubjectKeys.has(name);
        });
        function _subjectGradient(name) {
          var h = 0; for (var i = 0; i < (name || '').length; i++) { h = ((h << 5) - h) + name.charCodeAt(i); h |= 0; }
          var hue = Math.abs(h) % 360;
          return 'linear-gradient(135deg, hsl(' + hue + ', 60%, 35%), hsl(' + ((hue + 40) % 360) + ', 55%, 25%))';
        }
        area.innerHTML = `
          <div class="portal-page-title"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> My Subjects</div>
          ${activeClassFilter ? `<div class="dashboard-card" style="margin-bottom:12px;">Showing subjects for <strong>${escHtml(activeClassFilter)}</strong> <button class="p-btn p-btn-secondary p-btn-sm" onclick="window.NzeruUIHelpers.clearClassFilter(); window.NzeruUIHelpers.refreshActiveTab && window.NzeruUIHelpers.refreshActiveTab('subjects');">Show all</button></div>` : ''}
          <div class="dashboard-grid-cards">
            ${subjects.map(subject => {
              const subjectId = String(subject.id || '').trim();
              const teacherLabel = subject.teacherName || subject.teacherEmail || subject.teacherId || 'Pending assignment';
              var subImg = subject.image || subject.thumbnail;
              var subThumbStyle = subImg ? "background-image:url('" + escHtml(resolveAssetPath('class', subImg, subject.programmeType || subject.programme || '')) + "');background-size:cover;background-position:center;" : "background-color:#e2e8f0;display:flex;align-items:center;justify-content:center;";
              return `<div class="class-card">
                <div class="class-card-thumb" style="${subThumbStyle}">
                  ${subImg ? '' : '<i data-lucide="school" style="width:28px;height:28px;color:#94a3b8;"></i>'}
                </div>
                <div class="class-card-content">
                  <div class="class-name">${escHtml(subject.name || subject.id || 'Subject')}</div>
                  <div class="class-active-badge">${escHtml(subject.classId || 'General')}</div>
                  <div class="class-meta-row" style="display:flex; justify-content:space-between; align-items:center;">
                    <div class="class-meta-item"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(teacherLabel)}</div>
                    ${(subject.teacherId || subject.teacherEmail) ? `<button type="button" class="p-btn p-btn-secondary p-btn-sm view-teacher-profile-btn" data-teacher-id="${escHtml(subject.teacherId || subject.teacherEmail)}" style="padding:2px 8px; font-size:11px;">View Profile</button>` : ''}
                  </div>
                </div>
              </div>`;
            }).join('')}
            ${subjects.length === 0 ? `<div class="p-card" style="grid-column:1/-1;"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No subjects available yet</div><div class="empty-sub">Your enrolled subjects will appear here once the admin has assigned them to your class.</div></div></div>` : ''}
          </div>`;
        return;
      }

      // ── TEACHER: Subjects with class sections ──
      const classes = cachedData.classes || [];
      const allSubjects = cachedData.subjects || [];
      const classMap = {};
      classes.forEach(c => { classMap[c.id] = c.name || c.id; });
      classMap[''] = 'General';
      classMap['unassigned'] = 'General';

      // Only show subjects the admin assigned to this teacher
      const assignedSubjectValues = profile.assignedSubjects || profile.subjectIds || [];
      const assignedSubjectSet = new Set(assignedSubjectValues.map(s => String(s).trim().toLowerCase()));
      const assignedProgrammes = profile.assignedProgrammes || {};
      const programmeSubjectSet = new Set();
      Object.values(assignedProgrammes).forEach(entries => {
        if (Array.isArray(entries)) {
          entries.forEach(entry => {
            if (Array.isArray(entry.subjects)) {
              entry.subjects.forEach(s => programmeSubjectSet.add(String(s).trim().toLowerCase()));
            }
          });
        }
      });
      const teacherOnlySubjects = allSubjects.filter(s => {
        const id = String(s.id || '').trim().toLowerCase();
        const name = String(s.name || '').trim().toLowerCase();
        return assignedSubjectSet.has(id) || assignedSubjectSet.has(name) ||
               programmeSubjectSet.has(id) || programmeSubjectSet.has(name);
      });

      // Group subjects by classId
      const subjectsByClass = {};
      teacherOnlySubjects.forEach(subject => {
        const cid = String(subject.classId || '').trim().toLowerCase() || 'unassigned';
        if (!subjectsByClass[cid]) subjectsByClass[cid] = [];
        subjectsByClass[cid].push(subject);
      });

      const classOrder = classes.map(c => c.id).filter(cid => subjectsByClass[cid]);
      const remaining = Object.keys(subjectsByClass).filter(cid => !classOrder.includes(cid) && cid !== 'unassigned');
      if (subjectsByClass['unassigned']) remaining.push('unassigned');
      const sortedClassIds = [...classOrder, ...remaining];

      let html = `
        <div class="portal-page-title"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> My Subjects</div>
        <div style="margin-bottom:16px;font-size:12px;color:var(--p-text-2);">${teacherOnlySubjects.length} subject(s) assigned</div>`;

      sortedClassIds.forEach(cid => {
        const subjects = subjectsByClass[cid];
        const displayName = classMap[cid] || cid;
        if (subjects.length === 0) return;

        html += `
          <div style="margin-top:24px;">
            <div style="font-size:15px;font-weight:700;color:var(--p-text);margin-bottom:10px;display:flex;align-items:center;gap:8px;">
              <i data-lucide="school" style="width:18px;height:18px;"></i> ${escHtml(displayName)}
              <span style="font-size:12px;font-weight:400;color:var(--p-text-2);">(${subjects.length} subject${subjects.length !== 1 ? 's' : ''})</span>
            </div>
            <div class="dashboard-grid-cards">
              ${subjects.map(subject => {
                const teacherLabel = subject.teacherName || subject.teacherEmail || subject.teacherId || 'Pending assignment';
                var _img = subject.image || subject.thumbnail;
                var _thumbStyle = _img ? "background-image:url('" + escHtml(resolveAssetPath('class', _img, subject.programmeType || subject.programme || '')) + "');background-size:cover;background-position:center;" : "background-color:#e2e8f0;display:flex;align-items:center;justify-content:center;";
                return `<div class="class-card">
                  <div class="class-card-thumb" style="${_thumbStyle}">
                    ${_img ? '' : '<i data-lucide="school" style="width:28px;height:28px;color:#94a3b8;"></i>'}
                  </div>
                  <div class="class-card-content">
                    <div class="class-name">${escHtml(subject.name || subject.id || 'Subject')}</div>
                    <div class="class-active-badge">${escHtml(subject.classId || 'General')}</div>
                    <div class="class-meta-row" style="display:flex; justify-content:space-between; align-items:center;">
                      <div class="class-meta-item"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(teacherLabel)}</div>
                      ${(subject.teacherId || subject.teacherEmail) ? `<button type="button" class="p-btn p-btn-secondary p-btn-sm view-teacher-profile-btn" data-teacher-id="${escHtml(subject.teacherId || subject.teacherEmail)}" style="padding:2px 8px; font-size:11px;">View Profile</button>` : ''}
                    </div>
                  </div>
                </div>`;
              }).join('')}
            </div>
          </div>`;
      });

      if (sortedClassIds.length === 0 || teacherOnlySubjects.length === 0) {
        html += `<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No subjects yet</div><div class="empty-sub">Your admin has not assigned any subjects to you yet. Contact the administration to be assigned subjects.</div></div></div>`;
      }

      area.innerHTML = html;
      return;
    }

    /* ── STUDENT: Lessons ── */
    if (tabId === 'lessons') {
      let lessons = (cachedData.lessons || []).filter((les) => {
        const classId = String(les.classId || '').trim().toLowerCase();
        return !activeClassFilter || !classId || classId === String(activeClassFilter).trim().toLowerCase();
      });
      if (currentRole === 'student') {
        const enrolledSubjectKeys = new Set(
          (cachedData.profile?.selectedSubjects || []).map(s => String(s).trim().toLowerCase())
        );
        const subjectTeacherIds = new Set(
          (cachedData.subjects || []).filter(s =>
            enrolledSubjectKeys.has(String(s.id || '').trim().toLowerCase()) ||
            enrolledSubjectKeys.has(String(s.name || '').trim().toLowerCase())
          ).map(s => s.teacherId || s.teacherUid).filter(Boolean)
        );
        if (subjectTeacherIds.size > 0) {
          lessons = lessons.filter(l => subjectTeacherIds.has(l.teacherId || l.teacherUid));
        }
      }
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i> My Lessons</div>
        ${activeClassFilter ? `<div class="dashboard-card" style="margin-bottom:12px;">Showing lessons for <strong>${escHtml(activeClassFilter)}</strong> <button class="p-btn p-btn-secondary p-btn-sm" onclick="window.NzeruUIHelpers.clearClassFilter(); window.NzeruUIHelpers.refreshActiveTab && window.NzeruUIHelpers.refreshActiveTab('lessons');">Show all</button></div>` : ''}
        <div class="dashboard-grid-cards">
          ${lessons.map(les => {
            const videoUrl = String(les.videoUrl || '').trim();
            const isYT = videoUrl.includes('youtube') || videoUrl.includes('youtu.be');
            const className = String(les.classId || '').toUpperCase();
            const thumbSrc = resolveAssetPath('lesson', les.image || les.thumbnail || les.id || les.title, les.programmeType || les.programme || les.type || '');
            return `<div class="lesson-card">
              <div class="lesson-thumb" style="background-image:url('${escHtml(thumbSrc)}');background-size:cover;background-position:center;">
                <div class="lesson-play-btn"><div class="lesson-play-icon"></div></div>
              </div>
              <div class="lesson-card-body">
                <div class="lesson-title">${escHtml(les.title || 'Untitled lesson')}</div>
                <div class="lesson-meta">Class: ${escHtml(className || 'Unassigned')} \u00b7 ${isYT ? 'YouTube' : 'Video'}</div>
                ${function() {
                  var _tName = les.teacherName || '';
                  var _tId = les.teacherId || '';
                  if (!_tName && !_tId) return '';
                  var _tProfile = _tId ? (cachedData.teachers || []).find(function(t) { return t.id === _tId || t.uid === _tId; }) : null;
                  var _dispName = _tProfile ? (_tProfile.name || _tProfile.teacherName || '') : _tName;
                  var _tPhoto = _tProfile ? (_tProfile.photo || _tProfile.photoUrl || _tProfile.imageUrl) : '';
                  if (!_dispName) return '';
                  var _tAvatar = _tPhoto
                    ? '<img src="' + escHtml(_tPhoto) + '" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover;flex-shrink:0;">'
                    : '<span style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#8a2be2,#4f46e5);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;">' + escHtml((_dispName.charAt(0)||'T').toUpperCase()) + '</span>';
                  return '<div class="lesson-meta" style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
                    '<span style="display:flex;align-items:center;gap:6px;">' + _tAvatar + ' <span style="font-weight:500;">' + escHtml(_dispName) + '</span></span>' +
                    (_tId ? '<button type="button" class="p-btn p-btn-secondary p-btn-sm view-teacher-profile-btn" data-teacher-id="' + escHtml(_tId) + '" style="padding:2px 8px;font-size:11px;">View Profile</button>' : '') +
                  '</div>';
                }()}
                ${videoUrl ? `<a href="${escHtml(videoUrl)}" target="_blank" rel="noopener" class="p-btn p-btn-primary p-btn-sm" style="margin-top:10px;"><i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i> Attend Lesson</a>` : `<span class="p-btn p-btn-secondary p-btn-sm" style="margin-top:10px;display:inline-flex;">No video link yet</span>`}
              </div>
              ${les.resources && les.resources.length > 0 ? `
              <div class="lesson-resources">
                ${les.resources.map(res => `<a href="${escHtml(res.url || '#')}" class="lesson-resource-chip" target="_blank" rel="noopener"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(res.title)}</a>`).join('')}
              </div>` : ''}
            </div>`;
          }).join('')}
          ${lessons.length === 0 ? `<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No lessons yet</div><div class="empty-sub">Lessons uploaded by your teachers will appear here.</div></div></div>` : ''}
        </div>`;
      return;
    }

    /* ── STUDENT: Timetable ── */
    if (tabId === 'timetable') {
      const timetables = (cachedData.timetables || []).filter((item) => {
        const classId = String(item.classId || '').trim().toLowerCase();
        return !activeClassFilter || !classId || classId === String(activeClassFilter).trim().toLowerCase();
      });
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i> Timetable</div>
        ${activeClassFilter ? `<div class="dashboard-card" style="margin-bottom:12px;">Showing timetable for <strong>${escHtml(activeClassFilter)}</strong> <button class="p-btn p-btn-secondary p-btn-sm" onclick="window.NzeruUIHelpers.clearClassFilter(); window.NzeruUIHelpers.refreshActiveTab && window.NzeruUIHelpers.refreshActiveTab('timetable');">Show all</button></div>` : ''}
        <div class="dashboard-grid-cards">
          ${timetables.map(item => `
            <div class="class-card">
              <div class="class-name">${escHtml(item.subject || item.title || 'Scheduled lesson')}</div>
              <div class="class-active-badge">${escHtml(item.day || 'Upcoming')}</div>
              <div class="class-meta-row">
                <div class="class-meta-item"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(item.classId || 'Class')}</div>
                <div class="class-meta-item"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(item.slot || item.time || 'TBD')}</div>
              </div>
              <div class="class-meta-row">
                <div class="class-meta-item"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(item.teacherName || item.teacherId || 'Teacher pending')}</div>
              </div>
            </div>`).join('')}
          ${timetables.length === 0 ? `<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title">No timetable items yet</div><div class="empty-sub">Your class schedule will appear here once it is created.</div></div></div>` : ''}
        </div>`;
      return;
    }

    /* ── STUDENT: Downloads ── */
    if (tabId === 'downloads') {
      const lessons = (cachedData.lessons || []).filter((lesson) => {
        const classId = String(lesson.classId || '').trim().toLowerCase();
        return !activeClassFilter || !classId || classId === String(activeClassFilter).trim().toLowerCase();
      });
      const allResources = [];
      lessons.forEach(l => (l.resources || []).forEach(r => allResources.push({ ...r, lessonTitle: l.title })));
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="arrow-down" style="width:16px;height:16px;vertical-align:middle;"></i> Downloads</div>
        ${activeClassFilter ? `<div class="dashboard-card" style="margin-bottom:12px;">Showing downloads for <strong>${escHtml(activeClassFilter)}</strong> <button class="p-btn p-btn-secondary p-btn-sm" onclick="window.NzeruUIHelpers.clearClassFilter(); window.NzeruUIHelpers.refreshActiveTab && window.NzeruUIHelpers.refreshActiveTab('downloads');">Show all</button></div>` : ''}
        <div class="dashboard-table-wrap">
          <table class="dashboard-table">
            <thead><tr><th>Resource</th><th>Lesson</th><th>Action</th></tr></thead>
            <tbody>
              ${allResources.map(res => `
                <tr>
                  <td><strong>${escHtml(res.title)}</strong></td>
                  <td>${escHtml(res.lessonTitle)}</td>
                  <td><a href="${escHtml(res.url)}" class="p-btn p-btn-primary p-btn-sm" target="_blank">Download</a></td>
                </tr>`).join('')}
              ${allResources.length === 0 ? `<tr><td colspan="3" style="text-align:center;color:var(--p-text-2);">No downloadable materials yet.</td></tr>` : ''}
            </tbody>
          </table>
        </div>`;
      return;
    }

    /* ── STUDENT: Invoices ── */
    if (tabId === 'invoices') {
      const invoices = cachedData.invoices || [];
      const apps = cachedData.applications || [];

      // Merge applications that don't have invoices yet into the invoices list as pending
      const existingInvoiceIds = new Set(invoices.map(inv => inv.invoiceId || inv.applicationNumber || inv.id));
      const pendingApps = apps.filter(a => {
        const appNum = a.applicationNumber || a.applicationNo || a.id;
        return !existingInvoiceIds.has(appNum) && a.status !== 'Rejected';
      }).map(a => ({
        id: a.id,
        invoiceId: a.applicationNumber || ('INV-' + a.id),
        applicationNumber: a.applicationNumber || a.id,
        studentName: a.studentName || a.applicantName || '',
        studentEmail: a.studentEmail || a.email || '',
        studentUid: a.uid || '',
        programmeType: a.programme || a.programmeType || 'MSCE',
        programme: a.programme || a.programmeType || 'MSCE',
        classId: a.classId || '',
        classes: a.classId ? [a.classId] : [],
        selectedSubjects: a.selectedSubjects || a.compulsorySubjects || [],
        subjects: a.selectedSubjects || a.compulsorySubjects || [],
        selectedTrainings: a.selectedTrainings || [],
        trainings: a.selectedTrainings || [],
        totalAmount: Number(a.fee || a.amount || 0),
        amount: Number(a.fee || a.amount || 0),
        paymentStatus: a.paymentStatus || a.status || 'Pending',
        status: a.paymentStatus || a.status || 'Pending',
        applicationDateStr: a.date || (a.submittedAt ? String(a.submittedAt).slice(0, 10) : ''),
        approvalDateStr: '',
        paymentDateStr: a.date || ''
      }));

      const allInvoices = [...invoices, ...pendingApps];

      const formatDate = (val) => {
        if (!val) return '—';
        if (typeof val === 'object' && typeof val.toDate === 'function') return val.toDate().toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
        if (typeof val === 'string' && val.includes('-')) {
          const d = new Date(val);
          if (!isNaN(d.getTime())) return d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
        }
        return String(val);
      };

      const _invEsc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> My Invoices</div>
        ${allInvoices.length === 0 ? `
          <div class="p-card">
            <div class="portal-empty-state">
              <div class="empty-icon"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i></div>
              <div class="empty-title">No invoices yet</div>
              <div class="empty-sub">Your invoices will appear here once you submit an enrollment application.</div>
            </div>
          </div>
        ` : `
          <div class="dashboard-table-wrap">
            <table class="dashboard-table">
              <thead><tr><th>Invoice No</th><th>Programme</th><th>Amount</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                ${allInvoices.map(inv => {
                  const invNo = inv.invoiceId || inv.applicationNumber || inv.id || 'N/A';
                  const prog = inv.programmeType || inv.programme || 'N/A';
                  const amount = Number(inv.totalAmount || inv.amount || 0);
                  const status = inv.paymentStatus || inv.status || 'Pending';
                  const dateStr = formatDate(inv.applicationDateStr || inv.paymentDateStr || inv.date);
                  return `<tr>
                    <td><code style="font-weight:600;color:#8a2be2;">${_invEsc(invNo)}</code></td>
                    <td>${_invEsc(prog)}</td>
                    <td><strong>MWK ${amount.toLocaleString()}</strong></td>
                    <td><span class="stat-badge badge-${String(status).toLowerCase().replace(/\s+/g,'-')}">${_invEsc(status)}</span></td>
                    <td>${_invEsc(dateStr)}</td>
                    <td>
                      <button class="p-btn p-btn-secondary p-btn-sm view-student-invoice-btn" data-invoice-index="${allInvoices.indexOf(inv)}">View</button>
                      <button class="p-btn p-btn-secondary p-btn-sm print-student-invoice-btn" data-invoice-index="${allInvoices.indexOf(inv)}">Print</button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}`;

      
      area.__allInvoices = allInvoices;

      area.querySelectorAll('.view-student-invoice-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.invoiceIndex);
          const inv = allInvoices[idx];
          if (inv) openStudentInvoiceDetail(inv);
        });
      });

      area.querySelectorAll('.print-student-invoice-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.invoiceIndex);
          const inv = allInvoices[idx];
          if (inv) printStudentInvoice(inv);
        });
      });

      return;
    }

    
    if (tabId === 'profile') {
      const profile = cachedData.profile || {};
      const uid = profile.uid || '';
      const isEditable = currentRole !== 'administrator';
      const photo = profile.photo || profile.photoUrl || profile.imageUrl || '';

      area.innerHTML = `
        <div class="portal-page-title"><span class="portal-page-title-icon"><i data-lucide="user" style="width:16px;height:16px;vertical-align:middle;"></i></span>My Profile</div>
        <div class="dashboard-grid-cards" style="grid-template-columns:1fr 1fr;gap:24px;">
          <div class="p-card">
            <div class="p-card-header"><div class="p-card-title">Personal Information</div></div>
            <div class="p-card-body">
              <div style="display:flex;align-items:center;gap:20px;margin-bottom:24px;">
                ${photo
                  ? `<img src="${escHtml(photo)}" alt="Profile" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid #8a2be2;">`
                  : `<div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,#8a2be2,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;flex-shrink:0;">${initials(profile.name || profile.email || '?')}</div>`
                }
                <div>
                  <div style="font-size:18px;font-weight:700;color:var(--p-text);">${escHtml(profile.name || profile.email || 'User')}</div>
                  <div style="font-size:13px;color:var(--p-text-2);margin-top:2px;">${escHtml(profile.email || '')}</div>
                  <div style="margin-top:6px;"><span class="stat-badge badge-${String(profile.status || 'active').toLowerCase().replace(/\s+/g, '-')}">${readableStatus(profile.status || profile.accountStatus || 'active')}</span></div>
                </div>
              </div>

              ${isEditable ? `
              <form id="studentProfileEditForm" style="display:flex;flex-direction:column;gap:16px;">
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Full Name</label>
                  <input class="p-form-input" type="text" id="spName" value="${escHtml(profile.name || '')}" placeholder="Your full name" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Email Address</label>
                  <input class="p-form-input" type="email" value="${escHtml(profile.email || '')}" disabled style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;opacity:0.7;">
                  <small style="color:var(--p-text-2);font-size:11px;">Email cannot be changed. Contact admin.</small>
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Phone Number</label>
                  <input class="p-form-input" type="tel" id="spPhone" value="${escHtml(profile.phone || '')}" placeholder="+265 xxx xxx xxx" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Photo URL</label>
                  <input class="p-form-input" type="url" id="spPhoto" value="${escHtml(photo)}" placeholder="https://example.com/photo.jpg" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);width:100%;box-sizing:border-box;">
                  <small style="color:var(--p-text-2);font-size:11px;">Paste a link to your profile photo.</small>
                </div>
                <div class="dashboard-form-actions">
                  <button type="submit" class="p-btn p-btn-primary" id="saveStudentProfileBtn">Save Profile</button>
                </div>
              </form>
              ` : `
              <div style="display:flex;flex-direction:column;gap:16px;">
                <div><label style="font-weight:600;color:var(--p-text-2);font-size:12px;">Full Name</label><p style="font-size:15px;font-weight:500;margin-top:4px;">${escHtml(profile.name || '')}</p></div>
                <div><label style="font-weight:600;color:var(--p-text-2);font-size:12px;">Phone</label><p style="font-size:15px;font-weight:500;margin-top:4px;">${escHtml(profile.phone || 'Not set')}</p></div>
                <div><label style="font-weight:600;color:var(--p-text-2);font-size:12px;">Role</label><p style="font-size:15px;font-weight:500;margin-top:4px;">${escHtml((profile.role || '').replace('_', ' ').toUpperCase())}</p></div>
              </div>
              `}
            </div>
          </div>

          <div class="p-card">
            <div class="p-card-header"><div class="p-card-title">Account Details</div></div>
            <div class="p-card-body">
              <div style="display:flex;flex-direction:column;gap:16px;">
                <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                  <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Role</div>
                  <div style="font-size:15px;font-weight:600;margin-top:4px;">${escHtml((profile.role || '').replace('_', ' ').toUpperCase())}</div>
                </div>
                <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                  <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Status</div>
                  <div style="font-size:15px;font-weight:600;margin-top:4px;">${readableStatus(profile.status || profile.accountStatus || 'active')}</div>
                </div>
                ${profile.programme ? `
                <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                  <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Programme</div>
                  <div style="font-size:15px;font-weight:600;margin-top:4px;">${escHtml(profile.programme || profile.programmeType || '')}</div>
                </div>` : ''}
                ${profile.classId ? `
                <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
                  <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Class</div>
                  <div style="font-size:15px;font-weight:600;margin-top:4px;">${escHtml(profile.classId || '')}</div>
                </div>` : ''}
              </div>
            </div>
          </div>
        </div>`;

      
      const editForm = document.getElementById('studentProfileEditForm');
      if (editForm) {
        editForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = document.getElementById('saveStudentProfileBtn');
          const updates = {
            name:  document.getElementById('spName').value.trim(),
            phone: document.getElementById('spPhone').value.trim(),
            photo: document.getElementById('spPhoto').value.trim(),
          };
          if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
          try {
            if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.updateProfile === 'function') {
              await NzeruAPI.updateProfile(uid, updates, currentRole);
            } else if (typeof db !== 'undefined' && uid) {
              await db.collection('users').doc(uid).set(updates, { merge: true });
            }
            Object.assign(profile, updates);
            if (window.cachedData) window.cachedData.profile = profile;
            NzeruUtils.showToast('Profile updated successfully!', 'success');
            loadTab('profile');
          } catch (err) {
            NzeruUtils.showToast('Failed to save profile: ' + (err.message || err), 'error');
          } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Save Profile'; }
          }
        });
      }
      return;
    }

    
    if (tabId === 'classes' && currentRole === 'teacher') {
      const classes = cachedData.classes || [];
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i> My Classes</div>
        <div class="dashboard-grid-cards">
          ${classes.map(c => `
            <div class="class-card">
              <div class="class-card-thumb" style="background-image:url('${escHtml(resolveAssetPath('class', c.image || c.id || c.name, c.programme || c.programmeType || c.type || ''))}');" loading="lazy"></div>
              <div class="class-card-content">
                <div class="class-name">${escHtml(c.name)}</div>
                <div class="class-active-badge">Active</div>
                <div class="class-meta-row">
                  <div class="class-meta-item"><i data-lucide="fingerprint" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(c.id)}</div>
                  <div class="class-meta-item"><i data-lucide="users" style="width:16px;height:16px;vertical-align:middle;"></i> ${(c.studentIds||c.students||[]).length} students</div>
                </div>
                <button class="p-btn p-btn-primary view-lesson-btn" onclick="NzeruPortalV2.navigateToTab('lessons-mgr')">View Lessons</button>
              </div>
            </div>`).join('')}
          ${classes.length === 0 ? `<div class="p-card"><div class="portal-empty-state"><div class="empty-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-sub">No classes assigned.</div></div></div>` : ''}
        </div>`;
      return;
    }

    
    if (tabId === 'students' && currentRole === 'teacher') {
      const students = cachedData.students || [];
      const classes = cachedData.classes || [];
      const teacherProfile = cachedData.profile || {};
      const teacherUid = teacherProfile.uid || teacherProfile.id || '';

      const classFilterHtml = classes.length > 0 ? `
        <div style="margin-bottom:14px;display:flex;align-items:center;gap:10px;">
          <label style="font-weight:600;font-size:13px;">Filter by class:</label>
          <select id="teacherStudentClassFilter" style="padding:6px 10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);font-size:13px;">
            <option value="">All Classes</option>
            ${classes.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.name || c.id)}</option>`).join('')}
          </select>
        </div>` : '';

      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> My Students</div>
        ${classFilterHtml}
        <div class="dashboard-table-wrap">
          <table class="dashboard-table" id="teacherStudentsTable">
            <thead><tr><th>Name</th><th>Email</th><th>Class</th><th>Status</th><th>Action</th></tr></thead>
            <tbody id="teacherStudentsTbody">
              ${students.map(s => {
                const cls = classes.find(c =>
                  (c.studentIds || c.students || []).includes(s.email) ||
                  (c.studentIds || c.students || []).includes(s.id) ||
                  (c.studentIds || c.students || []).includes(s.uid)
                );
                const className = cls ? escHtml(cls.name || cls.id) : '—';
                const classId = cls ? cls.id : '';
                const studentId = s.uid || s.id || '';
                return `
                <tr data-class-id="${escHtml(classId)}">
                  <td><strong>${escHtml(s.name||'')}</strong></td>
                  <td>${escHtml(s.email||'')}</td>
                  <td>${className}</td>
                  <td><span class="stat-badge badge-enrolled">Enrolled</span></td>
                  <td style="display:flex;gap:4px;">
                    ${s.email ? `<a href="mailto:${escHtml(s.email)}" class="p-btn p-btn-secondary p-btn-sm" title="Send email"><i data-lucide="mail" style="width:14px;height:14px;vertical-align:middle;"></i></a>` : ''}
                    ${studentId && teacherUid ? `<button type="button" class="p-btn p-btn-primary p-btn-sm teacher-message-student-btn" data-student-id="${escHtml(studentId)}" data-student-name="${escHtml(s.name || s.email || 'Student')}" title="Open chat with this student"><i data-lucide="message-circle" style="width:14px;height:14px;vertical-align:middle;"></i> Open Chat</button>` : ''}
                  </td>
                </tr>`;
              }).join('')}
              ${students.length === 0 ? `<tr><td colspan="5" style="text-align:center;color:var(--p-text-2);">No students enrolled yet.</td></tr>` : ''}
            </tbody>
          </table>
        </div>`;

      const filterSelect = area.querySelector('#teacherStudentClassFilter');
      if (filterSelect) {
        filterSelect.addEventListener('change', () => {
          const val = filterSelect.value;
          area.querySelectorAll('#teacherStudentsTbody tr[data-class-id]').forEach(row => {
            row.style.display = (!val || row.dataset.classId === val) ? '' : 'none';
          });
        });
      }

      area.querySelectorAll('.teacher-message-student-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const studentId = btn.dataset.studentId;
          const studentName = btn.dataset.studentName;
          if (!studentId || !teacherUid) return;
          btn.disabled = true;
          try {
            if (typeof window.NzeruChat !== 'undefined' && window.NzeruChat.getOrCreateChat) {
              const chat = await window.NzeruChat.getOrCreateChat(teacherUid, studentId);
              if (chat && chat.id) {
                if (window.TeacherPortal && typeof window.TeacherPortal.loadTab === 'function') {
                  window.TeacherPortal.loadTab('chat');
                  setTimeout(() => {
                    if (typeof window.NzeruChat.openChatById === 'function') {
                      window.NzeruChat.openChatById(chat.id);
                    }
                  }, 600);
                }
              }
            }
          } catch (err) {
            window.NzeruUtils?.showToast?.('Unable to open chat: ' + (err.message || err), 'error');
          } finally {
            btn.disabled = false;
          }
        });
      });
      return;
    }

    
    if (tabId === 'lessons-mgr') {
      const classes = cachedData.classes || [];
      const allLessons = cachedData.lessons || [];
      const profile = cachedData.profile || {};
      const teacherId = profile.uid || profile.id || '';
      const teacherName = profile.name || profile.email || '';
      const teacherEmail = profile.email || '';

      
      const lessons = allLessons.filter(l =>
        l.teacherId === teacherId || l.teacherEmail === teacherEmail || l.teacherName === teacherName
      );

      
      const myClasses = classes.filter(c => {
        const teacherIds = c.teacherIds || c.teachers || [];
        return teacherIds.includes(teacherId) || teacherIds.includes(teacherEmail);
      });
      const classOptions = myClasses.length > 0 ? myClasses : classes;

      area.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:16px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;background:rgba(138,43,226,0.1);color:#8a2be2;"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div>
            <div>
              <div class="portal-page-title" style="margin-bottom:2px;font-size:20px;font-weight:700;">My Lessons</div>
              <p style="color:var(--p-text-2,#64748b);font-size:13px;margin:0;">Create, edit, and manage your video lessons and resources.</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="p-btn p-btn-secondary" id="addResourceToLessonBtn" style="display:inline-flex;align-items:center;gap:6px;"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> Add Resource</button>
            <button type="button" class="p-btn p-btn-primary" id="showNewLessonFormBtn" style="display:inline-flex;align-items:center;gap:6px;"><i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i> New Lesson</button>
          </div>
        </div>

        <div class="portal-stats-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin-bottom:24px;">
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">Total Lessons</div>
            <div style="font-size:28px;font-weight:800;color:var(--p-text);margin-top:4px;">${lessons.length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">With Video</div>
            <div style="font-size:28px;font-weight:800;color:#059669;margin-top:4px;">${lessons.filter(l => l.videoUrl).length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">With Resources</div>
            <div style="font-size:28px;font-weight:800;color:#8a2be2;margin-top:4px;">${lessons.filter(l => l.resources && l.resources.length > 0).length}</div>
          </div>
        </div>

        <div id="lessonFormContainer" style="display:none;margin-bottom:24px;"></div>

        <div class="p-card">
          <div class="p-card-header" style="display:flex;justify-content:space-between;align-items:center;">
            <div class="p-card-title">Published Lessons (${lessons.length})</div>
            <select id="lessonClassFilter" style="padding:6px 10px;border:1px solid var(--p-border,#cbd5e1);border-radius:6px;font-size:13px;">
              <option value="">All Classes</option>
              ${classOptions.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.name || c.id)}</option>`).join('')}
            </select>
          </div>
          <div class="p-card-body" style="padding-top:0;">
            <div id="lessonsList">
              ${renderLessonCards(lessons, classOptions)}
            </div>
          </div>
        </div>
      `;

      function renderLessonCards(list, cls) {
        if (list.length === 0) {
          return `<div class="portal-empty-state" style="padding:40px 0;text-align:center;"><div class="empty-icon" style="font-size:36px;"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div><div class="empty-title" style="margin-top:8px;">No lessons yet</div><div class="empty-sub" style="margin-top:4px;">Click "New Lesson" to publish your first video lesson.</div></div>`;
        }
        return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;">
          ${list.map(les => {
            const isYT = (les.videoUrl || '').includes('youtube') || (les.videoUrl || '').includes('youtu.be');
            const className = cls.find(c => c.id === les.classId)?.name || les.classId || 'Unassigned';
            const resCount = (les.resources || []).length;
            const lesIdx = allLessons.indexOf(les);
            const thumbSrc = resolveAssetPath('lesson', les.image || les.thumbnail || les.id || les.title, les.programmeType || les.programme || les.type || '');
            return `
            <div class="p-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
              <div class="lesson-thumb" style="background-image:url('${escHtml(thumbSrc)}');background-size:cover;background-position:center;">
                <div class="lesson-play-btn">${isYT ? '<div class="lesson-play-icon"></div>' : '<i data-lucide="video" style="width:24px;height:24px;color:#fff;"></i>'}</div>
              </div>
              <div style="padding:16px;flex:1;display:flex;flex-direction:column;">
                <div style="font-weight:700;font-size:15px;color:var(--p-text);margin-bottom:4px;line-height:1.3;">${escHtml(les.title)}</div>
                <div style="font-size:12px;color:var(--p-text-2);margin-bottom:12px;"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(className)} · ${isYT ? 'YouTube' : 'Video'}${resCount > 0 ? ` · <i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> ${resCount} resource${resCount > 1 ? 's' : ''}` : ''}</div>
                ${les.description ? `<div style="font-size:12.5px;color:var(--p-text-2);line-height:1.4;margin-bottom:12px;">${escHtml(les.description).substring(0, 120)}${les.description.length > 120 ? '…' : ''}</div>` : ''}
                <div style="margin-top:auto;display:flex;gap:6px;flex-wrap:wrap;">
                  ${les.videoUrl ? `<a href="${escHtml(les.videoUrl)}" target="_blank" rel="noopener" class="p-btn p-btn-primary p-btn-sm" style="text-decoration:none;"><i data-lucide="play" style="width:16px;height:16px;vertical-align:middle;"></i> View</a>` : ''}
                  <button type="button" class="p-btn p-btn-secondary p-btn-sm edit-lesson-btn" data-les-idx="${lesIdx}"><i data-lucide="pencil" style="width:16px;height:16px;vertical-align:middle;"></i> Edit</button>
                  <button type="button" class="p-btn p-btn-danger p-btn-sm delete-lesson-btn" data-les-id="${escHtml(les.id)}" data-les-title="${escHtml(les.title)}"><i data-lucide="trash-2" style="width:16px;height:16px;vertical-align:middle;"></i> Delete</button>
                </div>
              </div>
              ${resCount > 0 ? `
                <div style="padding:10px 16px;border-top:1px solid var(--p-border);background:var(--p-card-sub,#f8fafc);">
                  <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Resources</div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px;">
                    ${les.resources.map((r, ri) => `
                      <span style="display:inline-flex;align-items:center;gap:4px;background:var(--p-card-bg);border:1px solid var(--p-border);border-radius:4px;padding:2px 8px;font-size:11px;">
                        <a href="${escHtml(r.url || '#')}" target="_blank" rel="noopener" style="text-decoration:none;color:var(--p-text);"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(r.title)}</a>
                        <button type="button" class="remove-resource-btn" data-les-id="${escHtml(les.id)}" data-res-idx="${ri}" style="background:none;border:none;cursor:pointer;color:#dc2626;font-size:10px;padding:0 2px;" title="Remove"><i data-lucide="x" style="width:16px;height:16px;vertical-align:middle;"></i></button>
                      </span>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </div>`;
          }).join('')}
        </div>`;
      }

      function showLessonForm(lesson) {
        const isEdit = !!lesson;
        const container = document.getElementById('lessonFormContainer');
        if (!container) return;
        container.style.display = 'block';
        container.innerHTML = `
          <div class="p-card">
            <div class="p-card-header"><div class="p-card-title">${isEdit ? '<i data-lucide="pencil" style="width:16px;height:16px;vertical-align:middle;"></i> Edit Lesson' : '<i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i> New Lesson'}</div></div>
            <div class="p-card-body">
              <form id="lessonForm" style="display:flex;flex-direction:column;gap:14px;">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                  <div class="p-form-group">
                    <label class="p-form-label" style="font-weight:600;font-size:13px;">Class *</label>
                    <select id="lfClassId" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                      <option value="">Choose Class</option>
                      ${classOptions.map(c => `<option value="${escHtml(c.id)}" ${lesson && lesson.classId === c.id ? 'selected' : ''}>${escHtml(c.name || c.id)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="p-form-group">
                    <label class="p-form-label" style="font-weight:600;font-size:13px;">Subject</label>
                    <input type="text" id="lfSubject" value="${escHtml(lesson?.subject || '')}" placeholder="e.g. Mathematics" style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  </div>
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Lesson Title *</label>
                  <input type="text" id="lfTitle" value="${escHtml(lesson?.title || '')}" placeholder="e.g. Introduction to Calculus" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Video URL *</label>
                  <input type="url" id="lfVideoUrl" value="${escHtml(lesson?.videoUrl || '')}" placeholder="https://youtube.com/watch?v=..." required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Description</label>
                  <textarea id="lfDescription" rows="3" placeholder="Brief description of the lesson content..." style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);resize:vertical;">${escHtml(lesson?.description || '')}</textarea>
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Resource Title</label>
                  <input type="text" id="lfResTitle" placeholder="e.g. Chapter 1 Notes" style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Resource URL</label>
                  <input type="url" id="lfResUrl" placeholder="https://example.com/notes.pdf" style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                </div>
                <div style="display:flex;gap:8px;justify-content:flex-end;">
                  <button type="button" class="p-btn p-btn-secondary" id="cancelLessonFormBtn">Cancel</button>
                  <button type="submit" class="p-btn p-btn-primary" id="saveLessonBtn">${isEdit ? 'Update Lesson' : 'Publish Lesson'}</button>
                </div>
              </form>
            </div>
          </div>
        `;

        document.getElementById('cancelLessonFormBtn')?.addEventListener('click', () => {
          container.style.display = 'none';
          container.innerHTML = '';
        });

        document.getElementById('lessonForm')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = document.getElementById('saveLessonBtn');
          if (btn) { btn.disabled = true; btn.textContent = isEdit ? 'Updating…' : 'Publishing…'; }
          const payload = {
            classId: document.getElementById('lfClassId').value,
            subject: document.getElementById('lfSubject').value.trim(),
            title: document.getElementById('lfTitle').value.trim(),
            videoUrl: document.getElementById('lfVideoUrl').value.trim(),
            description: document.getElementById('lfDescription').value.trim(),
            teacherId,
            teacherName,
            teacherEmail
          };
          try {
            if (isEdit) {
              await NzeruAPI.updateLesson(lesson.id, payload);
              
              const resTitle = document.getElementById('lfResTitle').value.trim();
              const resUrl = document.getElementById('lfResUrl').value.trim();
              if (resTitle && resUrl) {
                await NzeruAPI.addResourceToLesson(lesson.id, { title: resTitle, url: resUrl });
              }
              NzeruUtils.showToast('Lesson updated!', 'success');
            } else {
              const resources = [];
              const resTitle = document.getElementById('lfResTitle').value.trim();
              const resUrl = document.getElementById('lfResUrl').value.trim();
              if (resTitle && resUrl) resources.push({ title: resTitle, url: resUrl, type: 'resource' });
              await NzeruAPI.teacherAddLesson(payload.classId, payload.title, payload.videoUrl, resources, { teacherId, teacherName });
              NzeruUtils.showToast('Lesson published!', 'success');
            }
            container.style.display = 'none';
            refreshActiveTab('lessons-mgr');
          } catch (err) {
            NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
            if (btn) { btn.disabled = false; btn.textContent = isEdit ? 'Update Lesson' : 'Publish Lesson'; }
          }
        });
      }

      
      document.getElementById('showNewLessonFormBtn')?.addEventListener('click', () => showLessonForm(null));

      
      document.getElementById('addResourceToLessonBtn')?.addEventListener('click', () => {
        const lesId = prompt('Enter the Lesson ID to add a resource to:');
        if (!lesId) return;
        const title = prompt('Resource title:');
        if (!title) return;
        const url = prompt('Resource URL:');
        if (!url) return;
        NzeruAPI.addResourceToLesson(lesId, { title, url }).then(() => {
          NzeruUtils.showToast('Resource added!', 'success');
          refreshActiveTab('lessons-mgr');
        }).catch(err => NzeruUtils.showToast('Failed: ' + (err.message || err), 'error'));
      });

      
      area.querySelectorAll('.edit-lesson-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.lesIdx);
          const les = allLessons[idx];
          if (les) showLessonForm(les);
        });
      });

      
      area.querySelectorAll('.delete-lesson-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const lesId = btn.dataset.lesId;
          const lesTitle = btn.dataset.lesTitle;
          if (!confirm(`Delete lesson "${lesTitle}"?\n\nThis cannot be undone.`)) return;
          try {
            await NzeruAPI.deleteLesson(lesId);
            NzeruUtils.showToast('Lesson deleted.', 'success');
            refreshActiveTab('lessons-mgr');
          } catch (err) {
            NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
          }
        });
      });

      
      area.querySelectorAll('.remove-resource-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const lesId = btn.dataset.lesId;
          const resIdx = parseInt(btn.dataset.resIdx);
          if (!confirm('Remove this resource?')) return;
          try {
            await NzeruAPI.removeResourceFromLesson(lesId, resIdx);
            NzeruUtils.showToast('Resource removed.', 'success');
            refreshActiveTab('lessons-mgr');
          } catch (err) {
            NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
          }
        });
      });

      
      document.getElementById('lessonClassFilter')?.addEventListener('change', (e) => {
        const val = e.target.value;
        const filtered = val ? lessons.filter(l => l.classId === val) : lessons;
        const listEl = document.getElementById('lessonsList');
        if (listEl) listEl.innerHTML = renderLessonCards(filtered, classOptions);
        
        area.querySelectorAll('.edit-lesson-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.lesIdx);
            const les = allLessons[idx];
            if (les) showLessonForm(les);
          });
        });
        area.querySelectorAll('.delete-lesson-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const lesId = btn.dataset.lesId;
            const lesTitle = btn.dataset.lesTitle;
            if (!confirm(`Delete lesson "${lesTitle}"?`)) return;
            try {
              await NzeruAPI.deleteLesson(lesId);
              NzeruUtils.showToast('Lesson deleted.', 'success');
              refreshActiveTab('lessons-mgr');
            } catch (err) {
              NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
            }
          });
        });
        area.querySelectorAll('.remove-resource-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const lesId = btn.dataset.lesId;
            const resIdx = parseInt(btn.dataset.resIdx);
            if (!confirm('Remove this resource?')) return;
            try {
              await NzeruAPI.removeResourceFromLesson(lesId, resIdx);
              NzeruUtils.showToast('Resource removed.', 'success');
              refreshActiveTab('lessons-mgr');
            } catch (err) {
              NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
            }
          });
        });
      });

      return;
    }

    
    if (tabId === 'resources') {
      const lessons = cachedData.lessons || [];
      const resourceRows = lessons.flatMap((lesson) => (lesson.resources || []).map((resource) => ({
        lessonTitle: lesson.title,
        ...resource
      })));
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="folder-open" style="width:16px;height:16px;vertical-align:middle;"></i> Add Resources</div>
        <div class="dashboard-form-box" style="margin-bottom:24px;">
          <h3>Attach Notes or Assignments</h3>
          <form id="addResourceForm">
            <div class="floating-field" style="margin-bottom:16px;">
              <select id="resLessonId" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                <option value="">Choose Lesson</option>
                ${lessons.map(l => `<option value="${escHtml(l.id)}">${escHtml(l.title)}</option>`).join('')}
              </select>
            </div>
            <div class="floating-field" style="margin-bottom:16px;">
              <input type="text" id="resTitle" placeholder="Resource Title (e.g. MSCE Trigonometry formulas)" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
            </div>
            <button type="submit" class="p-btn p-btn-primary">Upload Resource</button>
          </form>
        </div>
        <div class="dashboard-card">
          <h3>Uploaded Resources</h3>
          <div class="dashboard-table-wrap" style="margin-top:12px;">
            <table class="dashboard-table">
              <thead><tr><th>Resource</th><th>Lesson</th><th>Link</th></tr></thead>
              <tbody>
                ${resourceRows.length === 0 ? `<tr><td colspan="3" style="text-align:center;color:var(--p-text-2);">No resources uploaded yet.</td></tr>` : resourceRows.map(resource => `
                  <tr>
                    <td><strong>${escHtml(resource.title)}</strong></td>
                    <td>${escHtml(resource.lessonTitle || 'Unknown lesson')}</td>
                    <td>${resource.url && resource.url !== '#' ? `<a href="${escHtml(resource.url)}" target="_blank" rel="noopener" class="p-btn p-btn-secondary p-btn-sm">Open</a>` : '<span style="font-size:12px;color:var(--p-text-2);">No link</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      bindDynamicEvents();
      return;
    }

    
    if (tabId === 'applications') {
      const apps = cachedData.applications || [];
      area.innerHTML = `
        <div class="portal-page-title">
          <div>
            <div><i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i> Applications</div>
            <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2);margin-top:4px;">Review admissions, invoices, and assignments in one place.</div>
          </div>
        </div>
        <div class="dashboard-card" style="margin-bottom:20px;">
          <h3>Admissions Workflow</h3>
          <p style="color:var(--p-text-2);margin-top:6px;font-size:14px;">Review applications, issue invoices, and assign classes from one place.</p>
        </div>
        <div class="dashboard-table-wrap">
          <table class="dashboard-table">
            <thead><tr><th>Applicant</th><th>Programme</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${apps.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--p-text-2)">No applications in database yet.</td></tr>` : apps.map(a => {
                let actionButtons = '';
                if (a.status === 'Pending' || a.status === 'Under Review') {
                  actionButtons = `
                    <button class="p-btn p-btn-secondary p-btn-sm view-application-btn" data-id="${escHtml(a.id)}">View</button>
                    <button class="p-btn p-btn-primary p-btn-sm update-app-status-btn" data-id="${escHtml(a.id)}" data-status="Approved">Approve</button>
                    <button class="p-btn p-btn-danger p-btn-sm update-app-status-btn" data-id="${escHtml(a.id)}" data-status="Rejected">Reject</button>
                    <button class="p-btn p-btn-secondary p-btn-sm generate-invoice-btn" data-id="${escHtml(a.id)}">Invoice</button>`;
                } else if (a.status === 'Approved') {
                  actionButtons = `
                    <button class="p-btn p-btn-secondary p-btn-sm view-application-btn" data-id="${escHtml(a.id)}">View</button>
                    <button class="p-btn p-btn-secondary p-btn-sm generate-invoice-btn" data-id="${escHtml(a.id)}">Invoice</button>`;
                } else if (a.status === 'Enrolled') {
                  actionButtons = `<button class="p-btn p-btn-secondary p-btn-sm assign-class-btn" data-email="${escHtml(a.studentEmail)}">Assign Class</button>`;
                } else {
                  actionButtons = `<span style="font-size:11px;color:var(--p-text-3)">No action needed</span>`;
                }
                return `<tr>
                  <td>
                    <div class="dashboard-table-title" style="font-weight:600;">${escHtml(a.studentName || 'Unnamed applicant')}</div>
                    <div class="dashboard-table-meta" style="font-size:12px;color:var(--p-text-2);margin-top:2px;">${escHtml(a.studentEmail || '')}${a.studentPhone ? ` • ${escHtml(a.studentPhone)}` : ''}</div>
                  </td>
                  <td>${escHtml(a.programme || '')}</td>
                  <td>${escHtml(a.date || '')}</td>
                  <td><span class="stat-badge badge-${(a.status || '').toLowerCase().replace(' ', '-')}">${escHtml(a.status || '')}</span></td>
                  <td><div class="dashboard-actions-row" style="display:flex;gap:6px;flex-wrap:wrap;">${actionButtons}</div></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
      bindDynamicEvents();
      return;
    }

    
    if (tabId === 'user-approvals') {
      const users = (cachedData.students || []).concat(cachedData.teachers || [], cachedData.professionals || [])
        .filter((u, i, arr) => arr.findIndex(x => x.uid === u.uid) === i)
        .filter(u => (u.role || '').toLowerCase() !== 'administrator');
      area.innerHTML = `
        <div class="portal-page-title"><i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i> User Approvals</div>
        <div class="dashboard-card" style="margin-bottom:20px;">
          <h3>Approval Workflow</h3>
          <p style="color:var(--p-text-2);margin-top:6px;font-size:14px;">Approve users only after registration is complete and payment is verified.</p>
        </div>
        <div class="dashboard-table-wrap">
          <table class="dashboard-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${users.map(u => {
                const status = u.status || 'pending';
                return `<tr>
                  <td><strong>${escHtml(u.name || ((u.firstName||'') + ' ' + (u.lastName||'')).trim() || 'User')}</strong></td>
                  <td>${escHtml(u.email||'')}</td>
                  <td>${escHtml((u.role||'student').replace('_',' '))}</td>
                  <td><span class="stat-badge badge-${status}">${readableStatus(status)}</span></td>
                  <td><div class="dashboard-actions-row" style="display:flex;gap:6px;flex-wrap:wrap;">${status === "pending" || status === "rejected" ? `<button class="p-btn p-btn-primary p-btn-sm update-user-status-btn" data-id="${escHtml(u.uid)}" data-status="approved">Approve</button>` : ""}${status === "approved" ? `<button class="p-btn p-btn-secondary p-btn-sm update-user-status-btn" data-id="${escHtml(u.uid)}" data-status="suspended">Suspend</button>` : ""}${status === "suspended" ? `<button class="p-btn p-btn-secondary p-btn-sm update-user-status-btn" data-id="${escHtml(u.uid)}" data-status="approved">Reactivate</button>` : ""}${status !== "rejected" ? `<button class="p-btn p-btn-danger p-btn-sm update-user-status-btn" data-id="${escHtml(u.uid)}" data-status="rejected">Reject</button>` : ""}<button class="p-btn p-btn-danger p-btn-sm remove-user-btn" data-id="${escHtml(u.uid)}">Remove</button>                  </div></td>
                </tr>`;
              }).join('')}
              ${users.length === 0 ? `<tr><td colspan="5" style="text-align:center;color:var(--p-text-2);padding:24px;">No user accounts found.</td></tr>` : ''}
            </tbody>
          </table>
        </div>`;
      bindDynamicEvents();
      return;
    }

    
    if (tabId === 'students-admin') {
      const allStudents = cachedData.students || [];
      const PROG_TABS_S = [
        { id: 'msce', label: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> MSCE', colour: '#7c3aed', bg: 'rgba(124,58,237,0.1)',
          match: p => { const s = String(p||'').toLowerCase(); return s.includes('msce') || s.includes('form'); } },
        { id: 'igcse', label: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> IGCSE', colour: '#2563eb', bg: 'rgba(37,99,235,0.1)',
          match: p => { const s = String(p||'').toLowerCase(); return (s.includes('igcse')||s.includes('igsce')||s.includes('grade')) && !s.includes('msce'); } },
        { id: 'professional_development', label: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i> Professional Dev', colour: '#059669', bg: 'rgba(5,150,105,0.1)',
          match: p => { const s = String(p||'').toLowerCase(); return (s.includes('professional')||s.includes('development')||s.includes('pd')||s.includes('training')) && !s.includes('msce') && !s.includes('igcse') && !s.includes('igsce'); } }
      ];
      let activeStudentProgTab = PROG_TABS_S[0].id;

      function renderStudentsTable() {
        const prog = PROG_TABS_S.find(p => p.id === activeStudentProgTab) || PROG_TABS_S[0];
        const students = allStudents.filter(s => prog.match(s.programme || s.programmeType || ''));
        const tabBar = PROG_TABS_S.map(tab => `
          <button type="button" class="prog-tab-btn${tab.id === activeStudentProgTab ? ' prog-tab-active' : ''}"
            data-students-prog-tab="${tab.id}"
            style="padding:8px 18px;border-radius:20px;border:2px solid ${tab.id === activeStudentProgTab ? tab.colour : 'var(--p-border)'};
                   background:${tab.id === activeStudentProgTab ? tab.bg : 'transparent'};
                   color:${tab.id === activeStudentProgTab ? tab.colour : 'var(--p-text-2)'};
                   font-weight:600;font-size:13px;cursor:pointer;transition:all .2s;">
            ${tab.label}
          </button>`).join('');
        area.innerHTML = `
          <div class="portal-page-title">
            <div>
              <div><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> Students</div>
              <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2);margin-top:4px;">A clean view of enrolled students and their class activity.</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap;">${tabBar}</div>
          <div class="dashboard-table-wrap">
            <table class="dashboard-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Classes</th><th>Actions</th></tr></thead>
              <tbody>
                ${students.length === 0
                  ? `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--p-text-2)">No ${prog.label} students registered yet.</td></tr>`
                  : students.map(s => `
                    <tr>
                      <td>
                        <div class="dashboard-table-title" style="font-weight:600;">${escHtml(s.name || 'Unnamed student')}</div>
                        <div class="dashboard-table-meta" style="font-size:12px;color:var(--p-text-2);margin-top:2px;">${escHtml(s.programme || s.programmeType || 'No programme')}</div>
                      </td>
                      <td>${escHtml(s.email || '')}</td>
                      <td>Student</td>
                      <td>${((s.enrolledClasses || s.classIds || []).join(', ')) || 'None yet'}</td>
                      <td style="white-space:nowrap">
                        <button class="p-btn p-btn-sm admin-remove-student-btn" data-email="${escHtml(s.email||'')}" data-classes="${escHtml((s.classIds||s.enrolledClasses||[]).join(','))}">Remove</button>
                        <button class="p-btn p-btn-sm p-btn-secondary admin-move-student-btn" data-email="${escHtml(s.email||'')}" data-classes="${escHtml((s.classIds||s.enrolledClasses||[]).join(','))}">Move</button>
                      </td>
                    </tr>`).join('')}
              </tbody>
            </table>
          </div>`;
        area.querySelectorAll('[data-students-prog-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeStudentProgTab = btn.dataset.studentsProgTab;
            renderStudentsTable();
          });
        });
        bindDynamicEvents();
      }

      renderStudentsTable();
      return;
    }

    
    if (tabId === 'teachers-admin') {
      const allTeachersT = cachedData.teachers || [];
      const allClassesT  = cachedData.classes  || [];
      const PROG_TABS_T = [
        { id: 'msce', label: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> MSCE', colour: '#7c3aed', bg: 'rgba(124,58,237,0.1)',
          match: p => { const s = String(p||'').toLowerCase(); return s.includes('msce') || s.includes('form'); } },
        { id: 'igcse', label: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> IGCSE', colour: '#2563eb', bg: 'rgba(37,99,235,0.1)',
          match: p => { const s = String(p||'').toLowerCase(); return (s.includes('igcse')||s.includes('igsce')||s.includes('grade')) && !s.includes('msce'); } },
        { id: 'professional_development', label: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Professional Dev', colour: '#059669', bg: 'rgba(5,150,105,0.1)',
          match: p => { const s = String(p||'').toLowerCase(); return (s.includes('professional')||s.includes('development')||s.includes('pd')||s.includes('training')) && !s.includes('msce') && !s.includes('igcse') && !s.includes('igsce'); } }
      ];
      let activeTeacherProgTab = PROG_TABS_T[0].id;

      function renderTeachersTable() {
        const prog = PROG_TABS_T.find(p => p.id === activeTeacherProgTab) || PROG_TABS_T[0];
        const progClasses = allClassesT.filter(c => prog.match(c.programme || c.type || ''));
        const progClassIds = new Set(progClasses.map(c => c.id));
        const teachers = allTeachersT.filter(t => {
          if (prog.match(t.programme || t.programmeType || '')) return true;
          return (t.assignedClasses || t.classIds || []).some(cid => progClassIds.has(cid));
        });
        const progClassListJson = JSON.stringify(progClasses.map(c => ({ id: c.id, name: c.name || c.id })));
        const tabBar = PROG_TABS_T.map(tab => `
          <button type="button" class="prog-tab-btn${tab.id === activeTeacherProgTab ? ' prog-tab-active' : ''}"
            data-teachers-prog-tab="${tab.id}"
            style="padding:8px 18px;border-radius:20px;border:2px solid ${tab.id === activeTeacherProgTab ? tab.colour : 'var(--p-border)'};background:${tab.id === activeTeacherProgTab ? tab.bg : 'transparent'};color:${tab.id === activeTeacherProgTab ? tab.colour : 'var(--p-text-2)'};font-weight:600;font-size:13px;cursor:pointer;transition:all .2s;">
            ${tab.label}
          </button>`).join('');
        area.innerHTML = `
          <div class="portal-page-title">
            <div>
              <div><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Teachers</div>
              <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2);margin-top:4px;">Review teacher accounts with their assigned classes.</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap;">${tabBar}</div>
          <div class="dashboard-table-wrap">
            <table class="dashboard-table">
              <thead><tr><th>Name</th><th>Email</th><th>Classes</th><th>Actions</th></tr></thead>
              <tbody>
                ${teachers.length === 0
                  ? `<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--p-text-2)">No ${prog.label} teachers available yet.</td></tr>`
                  : teachers.map(t => `
                    <tr>
                      <td>
                        <div class="dashboard-table-title" style="font-weight:600;">${escHtml(t.name || 'Unnamed teacher')}</div>
                        <div class="dashboard-table-meta" style="font-size:12px;color:var(--p-text-2);margin-top:2px;">${escHtml(t.role || 'teacher')}</div>
                      </td>
                      <td>${escHtml(t.email || '')}</td>
                      <td>${((t.assignedClasses || t.classIds || []).join(', ')) || 'None'}</td>
                      <td>
                        <button class="p-btn p-btn-sm admin-manage-teacher-assignments-btn"
                          data-id="${escHtml(t.id||t.email||'')}"
                          data-name="${escHtml(t.name||'')}"
                          data-prog-classes="${escHtml(progClassListJson)}">Manage Assignments</button>
                      </td>
                    </tr>`).join('')}
              </tbody>
            </table>
          </div>`;
        area.querySelectorAll('[data-teachers-prog-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeTeacherProgTab = btn.dataset.teachersProgTab;
            renderTeachersTable();
          });
        });
        bindDynamicEvents();
      }

      renderTeachersTable();
      return;
    }

    
    if (tabId === 'classes-admin') {
      const allClasses  = (cachedData.classes || []).map(normalizeClassRecord);
      const allTeachers = cachedData.teachers || [];
      const students    = cachedData.students || [];
      const years       = ['2026','2027','2028','2029','2030'];
      const trainings   = cachedData.trainings || [];

      
      async function autoAttachSubjectsForClass(classId, programme, customSubjects = []) {
        if (typeof db === 'undefined' || !classId) return;
        const pLower = String(programme || '').toLowerCase();
        let subjectNames = [];
        if (pLower.includes('msce')) {
          subjectNames = ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'English', 'Geography', 'Agriculture', 'History', 'Computer Studies', 'Chichewa'];
        } else if (pLower.includes('igcse') || pLower.includes('igsce')) {
          subjectNames = [
            'English Language', 'English Literature', 'Mathematics', 'Additional Mathematics',
            'Biology', 'Physics', 'Chemistry', 'Combined Science',
            'ICT', 'Computer Science', 'Business Studies', 'Economics',
            'Accounting', 'Commerce', 'Geography', 'History',
            'Sociology', 'Psychology', 'Religious Studies', 'French',
            'Art & Design', 'Physical Education', 'Environmental Management'
          ];
        } else if (customSubjects && customSubjects.length > 0) {
          subjectNames = customSubjects;
        }
        
        if (!subjectNames.length) return;

        try {
          const existingSnap = await db.collection('subjects').where('classId', '==', classId).get().catch(() => null);
          const existingNames = new Set();
          if (existingSnap && !existingSnap.empty) {
            existingSnap.forEach(doc => {
              const d = doc.data();
              if (d.name) existingNames.add(d.name.toLowerCase().trim());
            });
          }

          const batchPromises = [];
          subjectNames.forEach(name => {
            if (!existingNames.has(name.toLowerCase().trim())) {
              const subId = `${classId}_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
              batchPromises.push(
                db.collection('subjects').doc(subId).set({
                  id: subId,
                  name: name,
                  classId: classId,
                  programme: programme,
                  status: 'active',
                  createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }).catch(() => {})
              );
            }
          });

          await Promise.all(batchPromises);
        } catch (e) {
        }
      }

      
      const PROG_TABS = [
        { 
          id: 'msce', 
          label: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> MSCE', 
          icon: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>', 
          colour: '#7c3aed', 
          bg: 'rgba(124,58,237,0.1)', 
          match: (p) => {
            const str = String(p || '').toLowerCase();
            return str.includes('msce') || str.includes('form');
          },
          classOptions: [
            { id: 'form1', name: 'Form 1' },
            { id: 'form2', name: 'Form 2' },
            { id: 'form3', name: 'Form 3' },
            { id: 'form4', name: 'Form 4' }
          ],
          fixedSubjects: ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'English', 'Geography', 'Agriculture', 'History', 'Computer Studies', 'Chichewa']
        },
        { 
          id: 'igcse', 
          label: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> IGCSE', 
          icon: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i>', 
          colour: '#2563eb', 
          bg: 'rgba(37,99,235,0.1)', 
          match: (p) => {
            const str = String(p || '').toLowerCase();
            return (str.includes('igcse') || str.includes('igsce') || str.includes('grade')) && !str.includes('msce');
          },
          classOptions: [
            { id: 'grade6', name: 'Grade 6' },
            { id: 'grade7', name: 'Grade 7' },
            { id: 'grade8', name: 'Grade 8' },
            { id: 'grade9', name: 'Grade 9' }
          ],
          fixedSubjects: [
            'English Language', 'English Literature', 'Mathematics', 'Additional Mathematics',
            'Biology', 'Physics', 'Chemistry', 'Combined Science',
            'ICT', 'Computer Science', 'Business Studies', 'Economics',
            'Accounting', 'Commerce', 'Geography', 'History',
            'Sociology', 'Psychology', 'Religious Studies', 'French',
            'Art & Design', 'Physical Education', 'Environmental Management'
          ]
        },
        { 
          id: 'professional_development', 
          label: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i> Professional Dev', 
          icon: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i>', 
          colour: '#059669', 
          bg: 'rgba(5,150,105,0.1)', 
          match: (p) => {
            const str = String(p || '').toLowerCase();
            return (str.includes('professional') || str.includes('development') || str.includes('pd') || str.includes('training')) && !str.includes('msce') && !str.includes('igcse') && !str.includes('igsce');
          },
          classOptions: [],
          fixedSubjects: []
        }
      ];

      
      let activeProgTab = PROG_TABS[0].id;

      async function renderClassAllocationTab() {
        const prog     = PROG_TABS.find(p => p.id === activeProgTab) || PROG_TABS[0];
        const classes  = allClasses.filter(c => prog.match(c.programme || c.type || ''));
        const teachers = allTeachers.filter(t => prog.match(t.programme || t.programmeType || ''));
        const filteredTeachers = teachers.length > 0 ? teachers : allTeachers;

        let pdTrainings = [];
        if (activeProgTab === 'professional_development') {
          if (typeof window.getOrFetchTrainings === 'function') {
            pdTrainings = await window.getOrFetchTrainings();
          } else if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getTrainings === 'function') {
            pdTrainings = await NzeruAPI.getTrainings();
          } else {
            pdTrainings = trainings;
          }
        }

        const classOptions = activeProgTab === 'professional_development'
          ? (pdTrainings.length > 0 ? pdTrainings.map(t => ({ id: t.trainingId || t.id || t.title, name: t.title, status: t.status })) : [{ id: 'pro-dev-cohort-1', name: 'Professional Training Cohort' }])
          : prog.classOptions;

        const fixedSubjects = prog.fixedSubjects;

        area.innerHTML = `
          <div class="portal-page-title">
            <div>
              <div><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i> Class Allocation</div>
              <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2);margin-top:4px;">Group classes by programme, use predefined subjects, and assign teachers.</div>
            </div>
          </div>

          <!-- Programme Tabs -->
          <div id="classProgrammeTabs" style="display:flex;gap:8px;margin-bottom:24px;flex-wrap:wrap;">
            ${PROG_TABS.map(tab => `
              <button type="button"
                class="prog-tab-btn${tab.id === activeProgTab ? ' prog-tab-active' : ''}"
                data-prog-tab="${tab.id}"
                style="padding:8px 18px;border-radius:20px;border:2px solid ${tab.id === activeProgTab ? tab.colour : 'var(--p-border)'};background:${tab.id === activeProgTab ? tab.bg : 'transparent'};color:${tab.id === activeProgTab ? tab.colour : 'var(--p-text-2)'};font-weight:600;font-size:13px;cursor:pointer;transition:all .2s;">
                ${tab.label}
              </button>`).join('')}
          </div>

          ${activeProgTab === 'professional_development' && pdTrainings.length > 0 ? `
          <div class="dashboard-card" style="margin-bottom:24px;background:var(--p-card-bg);border:1px solid var(--p-border);border-radius:10px;padding:16px;">
            <h4 style="margin:0 0 12px;font-size:14px;color:var(--p-text);display:flex;align-items:center;gap:8px;">
              <span><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> Live Training Management Courses</span>
              <span style="font-size:12px;font-weight:400;color:var(--p-text-2);">(Synchronized from Training Management)</span>
            </h4>
            <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(220px, 1fr));gap:10px;">
              ${pdTrainings.map(t => `
                <div style="padding:10px;border:1px solid var(--p-border);border-radius:8px;background:var(--p-card-sub, #f8fafc);display:flex;flex-direction:column;gap:4px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-weight:600;font-size:13px;color:var(--p-text);">${escHtml(t.title)}</span>
                    <span class="stat-badge ${t.status === 'published' || t.status === 'Published' || !t.status ? 'badge-approved' : 'badge-pending'}" style="font-size:10px;padding:2px 6px;">${escHtml(t.status || 'published')}</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--p-text-2);"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(t.duration || 'Flexible')} · MWK ${Number(t.fees || 50000).toLocaleString()}</div>
                </div>
              `).join('')}
            </div>
          </div>` : ''}

          <div class="dashboard-form-box">
            <h3>Create / Update Class — <span style="color:${prog.colour};">${prog.label}</span></h3>
            <form id="createClassForm" class="dashboard-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="classYear" style="font-weight:600;font-size:13px;">Academic Year</label>
                <select class="p-form-select" id="classYear" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <option value="">Academic Year</option>
                  ${years.map(y => `<option value="${y}" ${y === '2026' ? 'selected' : ''}>${y}</option>`).join('')}
                </select>
              </div>
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="classProgramme" style="font-weight:600;font-size:13px;">Programme</label>
                <input class="p-form-input" type="text" id="classProgramme" readonly value="${escHtml(prog.label.replace(/^.*?(MSCE|IGCSE|Professional Dev)/i,'$1'))}" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);color:${prog.colour};font-weight:600;">
              </div>
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="existingClassId" style="font-weight:600;font-size:13px;">Select Class / Course</label>
                <select class="p-form-select" id="existingClassId" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <option value="">-- Choose Class / Course --</option>
                  <optgroup label="Predefined Classes / Courses">
                    ${classOptions.map(c => `<option value="${escHtml(c.id)}" data-name="${escHtml(c.name)}">${escHtml(c.name)}</option>`).join('')}
                  </optgroup>
                  ${classes.length > 0 ? `
                  <optgroup label="Existing Allocated Classes">
                    ${classes.map(c => `<option value="${escHtml(c.id)}" data-name="${escHtml(c.name || c.id)}">${escHtml(c.name || c.id)} (${c.id})</option>`).join('')}
                  </optgroup>` : ''}
                </select>
              </div>
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="className" style="font-weight:600;font-size:13px;">Class Display Name</label>
                <input class="p-form-input" type="text" id="className" placeholder="Select class above or enter title" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
              </div>
              ${fixedSubjects.length > 0 ? `
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;grid-column:1/-1;">
                <label class="dashboard-form-label" style="font-weight:600;font-size:13px;">Auto-Attached Programme Subjects (${fixedSubjects.length})</label>
                <div style="display:flex;flex-wrap:wrap;gap:6px;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  ${fixedSubjects.map(s => `<span style="background:${prog.bg};color:${prog.colour};padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;border:1px solid ${prog.colour}33;"><i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> ${escHtml(s)}</span>`).join('')}
                </div>
                <div style="font-size:11.5px;color:var(--p-text-2);margin-top:2px;">All ${fixedSubjects.length} subjects will be automatically attached to the class upon creation.</div>
              </div>
              ` : (activeProgTab === 'professional_development' ? `
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;grid-column:1/-1;">
                <label class="dashboard-form-label" style="font-weight:600;font-size:13px;">Add Subject / Module (optional)</label>
                <div style="display:flex;gap:8px;">
                  <input class="p-form-input" type="text" id="pdManualSubjectName" placeholder="e.g. Excel Fundamentals" style="flex:1;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <button type="button" class="p-btn p-btn-secondary" id="addPdSubjectBtn">Add</button>
                </div>
                <div id="pdManualSubjectsList" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;"></div>
              </div>
              ` : '')}
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="classTeacherId" style="font-weight:600;font-size:13px;">Assigned Lead Teacher</label>
                <select class="p-form-select" id="classTeacherId" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <option value="">Select Teacher</option>
                  ${filteredTeachers.map(t => `<option value="${escHtml(t.id)}">${escHtml(t.name || t.email || t.id)}</option>`).join('')}
                </select>
              </div>
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;grid-column:1/-1;">
                <label class="dashboard-form-label" style="font-weight:600;font-size:13px;">Students Roster</label>
                <div class="dashboard-multi-select" id="classStudentIdsContainer" style="border:1px solid var(--p-border);border-radius:6px;padding:12px;background:var(--p-card-bg);">
                  <input class="dashboard-picker-search" id="studentPickerSearch" type="text" placeholder="Search students..." style="width:100%;padding:8px;border:1px solid var(--p-border);border-radius:6px;margin-bottom:8px;">
                  <div class="selected-students" id="selectedStudentChips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;"></div>
                  <div class="dashboard-picker-list" id="studentPickerList" style="max-height:150px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
                    ${(() => {
                      const progStudents = students.filter(st => prog.match(st.programme || st.programmeType || ''));
                      return progStudents.length === 0
                        ? '<div style="font-size:12px;color:var(--p-text-3);">No students for this programme.</div>'
                        : progStudents.map(student => `
                          <label class="dashboard-picker-option" data-student-id="${escHtml(student.id)}" style="display:flex;justify-content:space-between;padding:6px;border-radius:4px;cursor:pointer;user-select:none;">
                            <div class="picker-option-meta">
                              <span class="picker-option-name" style="font-weight:600;font-size:13px;">${escHtml(student.name || student.email || student.id)}</span>
                              <span class="picker-option-email" style="font-size:11px;color:var(--p-text-2);margin-left:8px;">${escHtml(student.email || '')}</span>
                            </div>
                            <span class="picker-option-check" style="opacity:0.2;">âœ“</span>
                          </label>`).join('');
                    })()}
                  </div>
                </div>
              </div>
              <div class="dashboard-form-actions" style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap;">
                <button type="submit" class="p-btn p-btn-primary">Save Class Allocation</button>
                <button type="button" class="p-btn p-btn-secondary" id="seedLmsCatalogBtn">Seed LMS Catalog</button>
              </div>
            </form>
          </div>

          <!-- Classes table for this programme -->
          <div class="dashboard-table-wrap">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
              <div style="font-weight:600;color:var(--p-text);font-size:14px;">${classes.length} Class${classes.length !== 1 ? 'es' : ''}</div>
              <input type="text" id="adminClassSearch" placeholder="Search classes…" style="padding:8px 12px;border:1px solid var(--p-border);border-radius:6px;font-size:13px;width:220px;background:var(--p-card-bg);" />
            </div>
            <table class="dashboard-table" id="adminClassesTable">
              <thead><tr><th>Class Name</th><th>Programme</th><th>Assigned Teachers</th><th>Students</th><th>Actions</th></tr></thead>
              <tbody id="adminClassesBody">
                ${renderAdminClassRows(classes, prog)}
              </tbody>
            </table>
          </div>

          <!-- Subject-Teacher Assignment -->
          <div class="dashboard-form-box" style="margin-top:32px;">
            <h3><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Assign Teacher to Subject — <span style="color:${prog.colour};">${prog.label}</span></h3>
            <p style="font-size:13px;color:var(--p-text-2);margin:0 0 16px;">Assign a specific teacher to a subject within a class.</p>
            <form id="assignSubjectTeacherForm" class="dashboard-form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="subjectAssignClassId" style="font-weight:600;font-size:13px;">Class</label>
                <select class="p-form-select" id="subjectAssignClassId" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <option value="">Select Class</option>
                  ${classes.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.name || c.id)}</option>`).join('')}
                </select>
              </div>
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="subjectAssignTeacherId" style="font-weight:600;font-size:13px;">Teacher</label>
                <select class="p-form-select" id="subjectAssignTeacherId" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <option value="">Select Teacher</option>
                  ${filteredTeachers.map(t => `<option value="${escHtml(t.id)}">${escHtml(t.name || t.email || t.id)}</option>`).join('')}
                </select>
              </div>
              <div class="dashboard-form-row" style="display:flex;flex-direction:column;gap:6px;">
                <label class="dashboard-form-label" for="subjectAssignSubjectId" style="font-weight:600;font-size:13px;">Subject</label>
                <select class="p-form-select" id="subjectAssignSubjectId" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                  <option value="">First select a class…</option>
                </select>
              </div>
              <div class="dashboard-form-actions" style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap;">
                <button type="submit" class="p-btn p-btn-primary">Assign Teacher to Subject</button>
              </div>
            </form>
          </div>`;

        bindClassSetupForm(cachedData, prog, fixedSubjects, autoAttachSubjectsForClass);
        bindSubjectTeacherForm(cachedData);
        bindDynamicEvents();

        function renderAdminClassRows(cls, p) {
          if (cls.length === 0) {
            return `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--p-text-2)">No ${p.label} classes allocated yet.</td></tr>`;
          }
          return cls.map(c => `
            <tr>
              <td>
                <div class="dashboard-table-title" style="font-weight:600;">${escHtml(c.name || c.id)}</div>
                <div class="dashboard-table-meta" style="font-size:12px;color:var(--p-text-2);margin-top:2px;">ID: ${escHtml(c.id || '')}</div>
              </td>
              <td><span class="stat-badge" style="background:${p.bg};color:${p.colour};padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">${escHtml(c.programme || 'Unassigned')}</span></td>
              <td>${(() => {
                const assigns = (cachedData.teacherAssignments || []).filter(a => String(a.classId || a.class || '') === String(c.id));
                if (!assigns.length) return '<span style="font-size:13px;color:var(--p-text-2);">Unassigned</span>';
                return assigns.map(a => {
                  const subj = (cachedData.subjects || []).find(s => String(s.id || s.subjectId || '') === String(a.subjectId || a.subject || ''));
                  const t    = allTeachers.find(tch => String(tch.id || tch.email || tch.uid || '') === String(a.teacherId || a.teacher || a.teacherUid || ''));
                  return `<div style="font-size:13px;">${escHtml(subj ? (subj.name || subj.id) : (a.subjectName || a.subjectId || 'Subject'))} – ${escHtml(t ? (t.name || t.email || t.id) : (a.teacherName || a.teacherId || 'Teacher'))}</div>`;
                }).join('');
              })()}</td>
              <td><span style="font-size:13px;color:var(--p-text-2);">${c.studentCount || 0} students</span></td>
              <td style="white-space:nowrap;text-align:right;">
                <button class="p-btn p-btn-sm p-btn-secondary assign-teacher-btn" data-id="${escHtml(c.id)}" style="margin-right:6px;">Assign Teacher</button>
                <button class="p-btn p-btn-sm p-btn-secondary edit-class-btn" data-id="${escHtml(c.id)}" style="margin-right:6px;">Edit</button>
                <button class="p-btn p-btn-sm p-btn-danger archive-class-btn" data-id="${escHtml(c.id)}">Archive</button>
              </td>
            </tr>`).join('');
        }

        document.getElementById('adminClassSearch')?.addEventListener('input', (e) => {
          const q = e.target.value.toLowerCase().trim();
          const filtered = q ? classes.filter(c => {
            const name = String(c.name || c.id || '').toLowerCase();
            const prog = String(c.programme || '').toLowerCase();
            return name.includes(q) || prog.includes(q);
          }) : classes;
          const tbody = document.getElementById('adminClassesBody');
          if (tbody) tbody.innerHTML = renderAdminClassRows(filtered, prog);
        });

        
        document.querySelectorAll('.prog-tab-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            activeProgTab = btn.dataset.progTab;
            renderClassAllocationTab();
          });
        });
      }

      renderClassAllocationTab();
      return;
    }

    
    if (tabId === 'lessons-admin') {
      const allLessons = (Array.isArray(cachedData.lessons) ? cachedData.lessons : []).map(normalizeLessonRecord);
      const classes = (Array.isArray(cachedData.classes) ? cachedData.classes : []).map(normalizeClassRecord);
      const teachers = cachedData.teachers || [];

      area.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:16px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;background:rgba(138,43,226,0.1);color:#8a2be2;"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div>
            <div>
              <div style="font-size:20px;font-weight:700;color:var(--p-text,#1e293b);">Lesson Management</div>
              <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2,#64748b);margin-top:2px;">View, edit, and manage all lessons across classes and teachers.</div>
            </div>
          </div>
          <button type="button" class="p-btn p-btn-primary" id="showAdminNewLessonFormBtn" style="display:inline-flex;align-items:center;gap:6px;"><i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i> New Lesson</button>
        </div>

        <div class="portal-stats-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin-bottom:24px;">
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">Total Lessons</div>
            <div style="font-size:28px;font-weight:800;color:var(--p-text);margin-top:4px;">${allLessons.length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">With Video</div>
            <div style="font-size:28px;font-weight:800;color:#059669;margin-top:4px;">${allLessons.filter(l => l.videoUrl).length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">With Resources</div>
            <div style="font-size:28px;font-weight:800;color:#8a2be2;margin-top:4px;">${allLessons.filter(l => l.resources && l.resources.length > 0).length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">Teachers</div>
            <div style="font-size:28px;font-weight:800;color:#ca8a04;margin-top:4px;">${new Set(allLessons.map(l => l.teacherId || l.teacherName)).size}</div>
          </div>
        </div>

        <div id="adminLessonFormContainer" style="display:none;margin-bottom:24px;"></div>

        <div class="p-card">
          <div class="p-card-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div class="p-card-title">All Lessons (${allLessons.length})</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="adminLessonSearch" placeholder="Search by title, class, teacher…" style="padding:8px 12px;border:1px solid var(--p-border,#cbd5e1);border-radius:6px;font-size:13px;width:220px;" />
              <select id="adminLessonClassFilter" style="padding:8px 12px;border:1px solid var(--p-border,#cbd5e1);border-radius:6px;font-size:13px;">
                <option value="">All Classes</option>
                ${classes.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.name || c.id)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="p-card-body" style="padding-top:0;">
            <div class="p-table-wrap">
              <table class="p-table" id="adminLessonsTable">
                <thead><tr><th>Title</th><th>Class</th><th>Teacher</th><th>Video</th><th>Resources</th><th style="text-align:right;">Actions</th></tr></thead>
                <tbody id="adminLessonsBody">
                  ${renderAdminLessonRows(allLessons, classes, teachers)}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      function renderAdminLessonRows(list, cls, tchs) {
        if (list.length === 0) {
          return '<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--p-text-2);">No lessons found.</td></tr>';
        }
        return list.map(les => {
          const className = cls.find(c => c.id === les.classId)?.name || les.classId || '—';
          const teacherName = les.teacherName || tchs.find(t => t.id === les.teacherId)?.name || les.teacherId || '—';
          const resCount = (les.resources || []).length;
          const videoLink = les.videoUrl ? `<a href="${escHtml(les.videoUrl)}" target="_blank" rel="noopener" style="color:var(--p-primary);font-weight:600;font-size:13px;">Open <i data-lucide="arrow-up-right" style="width:16px;height:16px;vertical-align:middle;"></i></a>` : '<span style="color:var(--p-text-3);font-size:12px;">None</span>';
          const globalIdx = allLessons.indexOf(les);
          return `
            <tr>
              <td><strong style="color:var(--p-text);">${escHtml(les.title)}</strong></td>
              <td><span class="p-badge" style="background:rgba(138,43,226,0.1);color:#8a2be2;font-weight:600;font-size:12px;">${escHtml(className)}</span></td>
              <td style="font-size:13px;">${escHtml(teacherName)}</td>
              <td>${videoLink}</td>
              <td style="font-size:13px;">${resCount > 0 ? `<i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> ${resCount}` : '<span style="color:var(--p-text-3);">—</span>'}</td>
              <td style="text-align:right;white-space:nowrap;">
                <button type="button" class="p-btn p-btn-secondary p-btn-sm admin-edit-lesson-btn" data-les-idx="${globalIdx}" style="margin-right:4px;"><i data-lucide="pencil" style="width:16px;height:16px;vertical-align:middle;"></i> Edit</button>
                <button type="button" class="p-btn p-btn-danger p-btn-sm admin-delete-lesson-btn" data-les-id="${escHtml(les.id)}" data-les-title="${escHtml(les.title)}"><i data-lucide="trash-2" style="width:16px;height:16px;vertical-align:middle;"></i> Delete</button>
              </td>
            </tr>`;
        }).join('');
      }

      function showAdminLessonForm(lesson) {
        const isEdit = !!lesson;
        const container = document.getElementById('adminLessonFormContainer');
        if (!container) return;
        container.style.display = 'block';
        container.innerHTML = `
          <div class="p-card">
            <div class="p-card-header"><div class="p-card-title">${isEdit ? '<i data-lucide="pencil" style="width:16px;height:16px;vertical-align:middle;"></i> Edit Lesson' : '<i data-lucide="plus" style="width:16px;height:16px;vertical-align:middle;"></i> New Lesson'}</div></div>
            <div class="p-card-body">
              <form id="adminLessonForm" style="display:flex;flex-direction:column;gap:14px;">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                  <div class="p-form-group">
                    <label class="p-form-label" style="font-weight:600;font-size:13px;">Class *</label>
                    <select id="alfClassId" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                      <option value="">Choose Class</option>
                      ${classes.map(c => `<option value="${escHtml(c.id)}" ${lesson && lesson.classId === c.id ? 'selected' : ''}>${escHtml(c.name || c.id)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="p-form-group">
                    <label class="p-form-label" style="font-weight:600;font-size:13px;">Teacher *</label>
                    <select id="alfTeacherId" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                      <option value="">Select Teacher</option>
                      ${teachers.map(t => `<option value="${escHtml(t.id)}" data-name="${escHtml(t.name || t.email || t.id)}" ${lesson && lesson.teacherId === t.id ? 'selected' : ''}>${escHtml(t.name || t.email || t.id)}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Lesson Title *</label>
                  <input type="text" id="alfTitle" value="${escHtml(lesson?.title || '')}" placeholder="e.g. Introduction to Calculus" required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Video URL *</label>
                  <input type="url" id="alfVideoUrl" value="${escHtml(lesson?.videoUrl || '')}" placeholder="https://youtube.com/watch?v=..." required style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
                </div>
                <div class="p-form-group">
                  <label class="p-form-label" style="font-weight:600;font-size:13px;">Description</label>
                  <textarea id="alfDescription" rows="2" placeholder="Brief lesson description…" style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);resize:vertical;">${escHtml(lesson?.description || '')}</textarea>
                </div>
                <div style="display:flex;gap:8px;justify-content:flex-end;">
                  <button type="button" class="p-btn p-btn-secondary" id="cancelAdminLessonFormBtn">Cancel</button>
                  <button type="submit" class="p-btn p-btn-primary">${isEdit ? 'Update Lesson' : 'Publish Lesson'}</button>
                </div>
              </form>
            </div>
          </div>
        `;
        document.getElementById('cancelAdminLessonFormBtn')?.addEventListener('click', () => { container.style.display = 'none'; container.innerHTML = ''; });
        document.getElementById('adminLessonForm')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const teacherSel = document.getElementById('alfTeacherId');
          const payload = {
            classId: document.getElementById('alfClassId').value,
            title: document.getElementById('alfTitle').value.trim(),
            videoUrl: document.getElementById('alfVideoUrl').value.trim(),
            description: document.getElementById('alfDescription').value.trim(),
            teacherId: teacherSel.value,
            teacherName: teacherSel.options[teacherSel.selectedIndex]?.dataset?.name || teacherSel.value
          };
          try {
            if (isEdit) {
              await NzeruAPI.updateLesson(lesson.id, payload);
              NzeruUtils.showToast('Lesson updated!', 'success');
            } else {
              await NzeruAPI.adminCreateLesson(payload);
              NzeruUtils.showToast('Lesson published!', 'success');
            }
            container.style.display = 'none';
            refreshActiveTab('lessons-admin');
          } catch (err) {
            NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
          }
        });
      }

      document.getElementById('showAdminNewLessonFormBtn')?.addEventListener('click', () => showAdminLessonForm(null));

      function bindAdminLessonButtons() {
        area.querySelectorAll('.admin-edit-lesson-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.lesIdx);
            const les = allLessons[idx];
            if (les) showAdminLessonForm(les);
          });
        });
        area.querySelectorAll('.admin-delete-lesson-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const lesId = btn.dataset.lesId;
            const lesTitle = btn.dataset.lesTitle;
            if (!confirm(`Delete lesson "${lesTitle}"?\n\nThis cannot be undone.`)) return;
            try {
              await NzeruAPI.deleteLesson(lesId);
              NzeruUtils.showToast('Lesson deleted.', 'success');
              refreshActiveTab('lessons-admin');
            } catch (err) {
              NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
            }
          });
        });
      }
      bindAdminLessonButtons();

      function applyAdminLessonFilters() {
        const q = (document.getElementById('adminLessonSearch')?.value || '').toLowerCase().trim();
        const classFilter = (document.getElementById('adminLessonClassFilter')?.value || '').toLowerCase();
        const filtered = allLessons.filter(les => {
          const title = String(les.title || '').toLowerCase();
          const className = String(les.classId || '').toLowerCase();
          const teacher = String(les.teacherName || les.teacherId || '').toLowerCase();
          if (q && !title.includes(q) && !className.includes(q) && !teacher.includes(q)) return false;
          if (classFilter && les.classId !== classFilter) return false;
          return true;
        });
        const tbody = document.getElementById('adminLessonsBody');
        if (tbody) tbody.innerHTML = renderAdminLessonRows(filtered, classes, teachers);
        bindAdminLessonButtons();
      }
      document.getElementById('adminLessonSearch')?.addEventListener('input', applyAdminLessonFilters);
      document.getElementById('adminLessonClassFilter')?.addEventListener('change', applyAdminLessonFilters);

      return;
    }

    
    if (tabId === 'notifications') {
      const allNotifications = (cachedData.notifications || []).sort((a, b) => {
        const aTime = a.createdAt && typeof a.createdAt.toDate === 'function' ? a.createdAt.toDate().getTime() : 0;
        const bTime = b.createdAt && typeof b.createdAt.toDate === 'function' ? b.createdAt.toDate().getTime() : 0;
        return bTime - aTime;
      });

      area.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:16px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;background:rgba(245,158,11,0.1);color:#d97706;"><i data-lucide="bell" style="width:16px;height:16px;vertical-align:middle;"></i></div>
            <div>
              <div style="font-size:20px;font-weight:700;color:var(--p-text,#1e293b);">Notifications</div>
              <div class="dashboard-page-subtitle" style="font-size:13px;color:var(--p-text-2,#64748b);margin-top:2px;">View all your notifications and announcements.</div>
            </div>
          </div>
          <button type="button" class="p-btn p-btn-secondary" id="markAllReadBtn">Mark All Read</button>
        </div>

        <div class="portal-stats-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin-bottom:24px;">
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">Total</div>
            <div style="font-size:28px;font-weight:800;color:var(--p-text);margin-top:4px;">${allNotifications.length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">Unread</div>
            <div style="font-size:28px;font-weight:800;color:#d97706;margin-top:4px;" id="notifUnreadCount">${allNotifications.filter(n => !(n.readBy || []).includes(currentUid)).length}</div>
          </div>
          <div class="p-card" style="padding:16px;">
            <div style="font-size:11px;color:var(--p-text-2);font-weight:600;text-transform:uppercase;">This Week</div>
            <div style="font-size:28px;font-weight:800;color:#059669;margin-top:4px;">${allNotifications.filter(n => {
              const t = n.createdAt && typeof n.createdAt.toDate === 'function' ? n.createdAt.toDate() : null;
              return t && (Date.now() - t.getTime()) < 7 * 24 * 60 * 60 * 1000;
            }).length}</div>
          </div>
        </div>

        <div class="p-card">
          <div class="p-card-header">
            <div class="p-card-title">All Notifications</div>
          </div>
          <div class="p-card-body" style="padding-top:0;">
            ${allNotifications.length === 0 ? `
              <div style="text-align:center;padding:40px;color:var(--p-text-2);">
                <div style="font-size:40px;margin-bottom:12px;"><i data-lucide="bell" style="width:16px;height:16px;vertical-align:middle;"></i></div>
                <div style="font-size:14px;font-weight:600;">No notifications yet</div>
                <div style="font-size:13px;margin-top:4px;">When there are updates, they'll appear here.</div>
              </div>
            ` : `<div id="notificationsList" style="display:flex;flex-direction:column;gap:8px;">
              ${allNotifications.map(n => {
                const isUnread = !(n.readBy || []).includes(currentUid);
                const t = n.createdAt && typeof n.createdAt.toDate === 'function' ? n.createdAt.toDate() : null;
                const timeStr = t ? _relTime(t) : '';
                const typeIcons = {
                  'application-submitted': '<i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i>', 'approval': '<i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i>', 'rejection': '<i data-lucide="x-circle" style="width:16px;height:16px;vertical-align:middle;"></i>',
                  'approval-request': '<i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i>', 'lesson-created': '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>', 'default': '<i data-lucide="bell" style="width:16px;height:16px;vertical-align:middle;"></i>'
                };
                const icon = typeIcons[n.type] || typeIcons['default'];
                return `
                  <div class="notif-full-item${isUnread ? ' unread' : ''}" data-id="${escHtml(n.id || '')}" style="display:flex;align-items:start;gap:12px;padding:14px;border:1px solid ${isUnread ? 'rgba(245,158,11,0.3)' : 'var(--p-border)'};border-radius:8px;background:${isUnread ? 'rgba(245,158,11,0.03)' : 'var(--p-card-bg)'};cursor:pointer;transition:background .15s;">
                    <div style="font-size:20px;margin-top:2px;">${icon}</div>
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:14px;font-weight:${isUnread ? '700' : '500'};color:var(--p-text);margin-bottom:4px;">${escHtml(n.title || 'Notification')}</div>
                      <div style="font-size:13px;color:var(--p-text-2);line-height:1.4;">${escHtml(n.message || '')}</div>
                      <div style="font-size:11.5px;color:var(--p-text-3);margin-top:6px;">${timeStr}</div>
                    </div>
                    ${isUnread ? '<div style="width:8px;height:8px;border-radius:50%;background:#d97706;flex-shrink:0;margin-top:6px;"></div>' : ''}
                  </div>`;
              }).join('')}
            </div>`}
          </div>
        </div>
      `;

      area.querySelectorAll('.notif-full-item').forEach(item => {
        item.addEventListener('click', () => {
          const id = item.dataset.id;
          if (!id) return;
          if (item.classList.contains('unread')) {
            db.collection('notifications').doc(id)
              .update({ readBy: firebase.firestore.FieldValue.arrayUnion(currentUid) })
              .catch(() => {});
            item.classList.remove('unread');
            item.style.borderColor = 'var(--p-border)';
            item.style.background = 'var(--p-card-bg)';
            const dot = item.querySelector('div:last-child');
            if (dot && dot.style.background === 'rgb(217, 119, 6)') dot.remove();
            const unreadEl = document.getElementById('notifUnreadCount');
            if (unreadEl) {
              const cur = parseInt(unreadEl.textContent) || 0;
              unreadEl.textContent = Math.max(0, cur - 1);
            }
          }
        });
      });

      document.getElementById('markAllReadBtn')?.addEventListener('click', async () => {
        const unread = allNotifications.filter(n => !(n.readBy || []).includes(currentUid));
        if (unread.length === 0) return NzeruUtils.showToast('All already read.', 'info');
        try {
          await Promise.all(unread.map(n =>
            db.collection('notifications').doc(n.id)
              .update({ readBy: firebase.firestore.FieldValue.arrayUnion(currentUid) })
              .catch(() => {})
          ));
          area.querySelectorAll('.notif-full-item.unread').forEach(el => el.classList.remove('unread'));
          const unreadEl = document.getElementById('notifUnreadCount');
          if (unreadEl) unreadEl.textContent = '0';
          NzeruUtils.showToast('All notifications marked as read.', 'success');
        } catch (err) {
          NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
        }
      });

      return;
    }

    /* ── Settings ── */
    if (tabId === 'settings') {
      area.innerHTML = `
        <div class="portal-page-title"><span class="portal-page-title-icon"><i data-lucide="settings" style="width:16px;height:16px;vertical-align:middle;"></i></span>Settings</div>
        <div class="p-card" style="margin-bottom:20px;">
          <div class="p-card-header"><div class="p-card-title"><i data-lucide="palette" style="width:16px;height:16px;vertical-align:middle;"></i> Appearance</div></div>
          <div class="p-card-body">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
              <div>
                <div style="font-size:14px;font-weight:600;color:var(--p-text)">Dark Mode</div>
                <div style="font-size:12.5px;color:var(--p-text-2)">Toggle between light and dark theme</div>
              </div>
              <button class="theme-toggle" id="settingsThemeToggle" aria-label="Toggle theme">
                <div class="theme-toggle-thumb" style="display:flex;align-items:center;justify-content:center;height:100%;font-size:18px;"><i data-lucide="sun" style="width:16px;height:16px;vertical-align:middle;"></i></div>
              </button>
            </div>
          </div>
        ${currentRole === 'administrator' ? `
        <div class="p-card" style="margin-top:20px;">
          <div class="p-card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div class="p-card-title"><i data-lucide="credit-card" style="width:16px;height:16px;vertical-align:middle;"></i> Payment Methods Configuration</div>
            <button type="button" class="p-btn p-btn-primary p-btn-sm" id="addPaymentMethodBtn">+ Add Payment Method</button>
          </div>
          <div class="p-card-body">
            <p style="font-size:13px; color:var(--p-text-2); margin-bottom:12px;">Active payment channels displayed on student & professional registration & enrollment forms.</p>
            <div id="paymentMethodsAdminList" style="display:flex; flex-direction:column; gap:10px;">
              <div style="color:var(--p-text-2); font-size:13px;">Loading payment methods…</div>
            </div>
          </div>
        </div>
        ` : ''}
        <div class="p-card" style="margin-top:20px;">
          <div class="p-card-header"><div class="p-card-title"><i data-lucide="lock" style="width:16px;height:16px;vertical-align:middle;"></i> Security</div></div>
          <div class="p-card-body">
            <form id="changePasswordForm" style="display:flex;flex-direction:column;gap:16px;max-width:400px;margin-top:12px;">
              <div class="p-form-group" style="display:flex;flex-direction:column;gap:4px;"><label class="p-form-label" style="font-weight:600;font-size:13px;">Current Password</label><input class="p-form-input" type="password" id="currentPassword" placeholder="Current password" required style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);"></div>
              <div class="p-form-group" style="display:flex;flex-direction:column;gap:4px;"><label class="p-form-label" style="font-weight:600;font-size:13px;">New Password</label><input class="p-form-input" type="password" id="newPassword" placeholder="New password (min 6 chars)" required minlength="6" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);"></div>
              <div class="p-form-group" style="display:flex;flex-direction:column;gap:4px;"><label class="p-form-label" style="font-weight:600;font-size:13px;">Confirm New Password</label><input class="p-form-input" type="password" id="confirmPassword" placeholder="Repeat new password" required minlength="6" style="padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);"></div>
              <div class="dashboard-form-actions"><button type="submit" class="p-btn p-btn-primary" id="changePasswordBtn">Update Password</button></div>
            </form>
          </div>
        </div>`;

      if (currentRole === 'administrator') {
        const renderAdminPaymentMethodsList = async () => {
          const container = document.getElementById('paymentMethodsAdminList');
          if (!container) return;
          let methods = [];
          try {
            if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getPaymentMethods === 'function') {
              methods = await NzeruAPI.getPaymentMethods();
            }
          } catch (e) {
          }

          container.innerHTML = methods.length === 0
            ? `<div style="font-size:13px; color:var(--p-text-2);">No payment methods configured.</div>`
            : methods.map(pm => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:12px; border:1px solid var(--p-border); border-radius:8px; background:var(--p-card-bg);">
                  <div>
                    <strong style="font-size:14px; color:var(--p-text);">${escHtml(pm.name)}</strong>
                    <span class="stat-badge ${pm.active !== false ? 'badge-approved' : 'badge-pending'}" style="margin-left:8px; font-size:11px;">
                      ${pm.active !== false ? 'Active' : 'Disabled'}
                    </span>
                    <div style="font-size:12px; color:var(--p-text-2); margin-top:2px;">
                      Account: <strong>${escHtml(pm.accountNumber || '')}</strong> (${escHtml(pm.accountName || 'NZERU Hub')})
                    </div>
                    ${pm.instructions ? `<div style="font-size:11.5px; color:var(--p-text-2); margin-top:2px;">${escHtml(pm.instructions)}</div>` : ''}
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="p-btn p-btn-sm p-btn-secondary toggle-pm-status-btn" data-id="${escHtml(pm.id)}" data-active="${pm.active !== false ? 'false' : 'true'}">
                      ${pm.active !== false ? 'Disable' : 'Enable'}
                    </button>
                    <button type="button" class="p-btn p-btn-sm p-btn-danger delete-pm-btn" data-id="${escHtml(pm.id)}">
                      Remove
                    </button>
                  </div>
                </div>
              `).join('');

          container.querySelectorAll('.toggle-pm-status-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
              const id = btn.dataset.id;
              const target = methods.find(m => m.id === id);
              if (!target) return;
              target.active = btn.dataset.active === 'true';
              await NzeruAPI.savePaymentMethod(target);
              renderAdminPaymentMethodsList();
            });
          });

          container.querySelectorAll('.delete-pm-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
              if (!confirm('Remove this payment method?')) return;
              await NzeruAPI.deletePaymentMethod(btn.dataset.id);
              renderAdminPaymentMethodsList();
            });
          });
        };

        renderAdminPaymentMethodsList();

        document.getElementById('addPaymentMethodBtn')?.addEventListener('click', () => {
          const name = prompt('Payment Method Name (e.g. Airtel Money, Bank Transfer):');
          if (!name) return;
          const accountNumber = prompt('Account Number / Phone Number:');
          if (!accountNumber) return;
          const accountName = prompt('Account Name:', 'NZERU Education Hub');
          const instructions = prompt('Payment Instructions:', 'Quote Invoice/Application Number as reference.');

          NzeruAPI.savePaymentMethod({
            name,
            accountNumber,
            accountName: accountName || 'NZERU Education Hub',
            instructions: instructions || '',
            active: true
          }).then(() => renderAdminPaymentMethodsList()).catch(err => alert(err.message || err));
        });
      }

      
      const settingsToggle = document.getElementById('settingsThemeToggle');
      if (settingsToggle) {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const thumb = settingsToggle.querySelector('.theme-toggle-thumb') || settingsToggle;
        thumb.innerHTML = currentTheme === 'dark' ? '<i data-lucide="moon" style="width:16px;height:16px;vertical-align:middle;"></i>' : '<i data-lucide="sun" style="width:16px;height:16px;vertical-align:middle;"></i>';
        settingsToggle.addEventListener('click', () => {
          const globalToggle = document.getElementById('themeToggle');
          if (globalToggle) {
            globalToggle.click();
            setTimeout(() => {
              const nextTheme = document.documentElement.getAttribute('data-theme') || 'light';
              thumb.innerHTML = nextTheme === 'dark' ? '<i data-lucide="moon" style="width:16px;height:16px;vertical-align:middle;"></i>' : '<i data-lucide="sun" style="width:16px;height:16px;vertical-align:middle;"></i>';
            }, 50);
          }
        });
      }

      
      const cpForm = document.getElementById('changePasswordForm');
      if (cpForm) {
        cpForm.addEventListener('submit', e => {
          e.preventDefault();
          const current = document.getElementById('currentPassword').value;
          const next = document.getElementById('newPassword').value;
          const confirm = document.getElementById('confirmPassword').value;
          if (next !== confirm) { alert('Passwords do not match'); return; }
          const user = firebase.auth().currentUser;
          if (!user) { alert('Not authenticated'); return; }
          const btn = document.getElementById('changePasswordBtn');
          btn.disabled = true; btn.textContent = 'Updating...';
          const credential = firebase.auth.EmailAuthProvider.credential(user.email, current);
          user.reauthenticateWithCredential(credential).then(() => {
            return user.updatePassword(next);
          }).then(() => {
            alert('Password updated successfully!');
            cpForm.reset();
          }).catch(err => {
            alert(err.message || 'Failed to update password');
          }).finally(() => { btn.disabled = false; btn.textContent = 'Update Password'; });
        });
      }
      return;
    }

    
    area.innerHTML = `
      <div class="portal-page-title">${escHtml(tabId)}</div>
      <div class="p-card">
        <div class="portal-empty-state">
          <div class="empty-icon"><i data-lucide="construction" style="width:16px;height:16px;vertical-align:middle;"></i></div>
          <div class="empty-title">Coming Soon</div>
          <div class="empty-sub">This section is under construction.</div>
        </div>
      </div>`;
  }

  
  function openStudentInvoiceDetail(inv) {
    const invNo = inv.invoiceId || inv.applicationNumber || inv.id || 'N/A';
    const name = inv.studentName || 'Student';
    const email = inv.studentEmail || '';
    const programme = inv.programmeType || inv.programme || 'MSCE';
    const classId = inv.classId || (inv.classes && inv.classes[0]) || 'N/A';
    const subjects = Array.isArray(inv.selectedSubjects || inv.subjects) ? (inv.selectedSubjects || inv.subjects) : [];
    const trainings = Array.isArray(inv.selectedTrainings || inv.trainings) ? (inv.selectedTrainings || inv.trainings) : [];
    const amount = Number(inv.totalAmount || inv.amount || 0);
    const status = inv.paymentStatus || inv.status || 'Pending';
    const appDate = inv.applicationDateStr || '—';
    const approvalDate = inv.approvalDateStr || '—';
    const paymentDate = inv.paymentDateStr || '—';

    const formatTraining = (t) => {
      if (typeof t === 'object' && t !== null) return t.title || t.name || t.id || String(t);
      return String(t);
    };

    const bodyHtml = `
      <div style="font-family:inherit;line-height:1.5;">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #8a2be2;padding-bottom:16px;margin-bottom:20px;">
          <div>
            <h4 style="margin:0;font-size:20px;color:#8a2be2;">NZERU Education Hub</h4>
            <div style="font-size:12px;color:var(--p-text-2,#64748b);margin-top:4px;">Blantyre, Malawi | +265 998 727 733</div>
            <div style="font-size:12px;color:var(--p-text-2,#64748b);">nzerueducationhub@gmail.com</div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700;color:#8a2be2;font-size:16px;">INVOICE</div>
            <div style="font-size:14px;font-weight:600;color:var(--p-text,#1e293b);margin-top:2px;">#${escHtml(invNo)}</div>
            <div style="margin-top:4px;"><span class="stat-badge badge-${String(status).toLowerCase().replace(/\s+/g,'-')}" style="font-size:12px;">${escHtml(status)}</span></div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
          <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
            <div style="font-size:11px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Billed To</div>
            <div style="font-weight:600;font-size:14px;">${escHtml(name)}</div>
            <div style="font-size:13px;color:var(--p-text-2,#64748b);">${escHtml(email)}</div>
          </div>
          <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
            <div style="font-size:11px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Programme Details</div>
            <div style="font-weight:600;font-size:14px;">${escHtml(programme)}</div>
            <div style="font-size:13px;color:var(--p-text-2,#64748b);">Class: ${escHtml(classId)}</div>
          </div>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          <thead>
            <tr style="background:#8a2be2;color:#fff;text-align:left;">
              <th style="padding:10px 12px;font-size:12px;font-weight:600;">Description</th>
              <th style="padding:10px 12px;font-size:12px;font-weight:600;text-align:right;">Details</th>
            </tr>
          </thead>
          <tbody>
            ${subjects.length > 0 ? `
              <tr>
                <td style="padding:10px 12px;border-bottom:1px solid var(--p-border,#e2e8f0);font-weight:600;">Subjects Enrolled</td>
                <td style="padding:10px 12px;border-bottom:1px solid var(--p-border,#e2e8f0);text-align:right;font-size:13px;">${subjects.length} subject${subjects.length !== 1 ? 's' : ''}</td>
              </tr>
              <tr>
                <td style="padding:6px 12px 10px;border-bottom:1px solid var(--p-border,#e2e8f0);font-size:12px;color:var(--p-text-2,#64748b);" colspan="2">
                  ${subjects.map(s => `<span style="background:rgba(138,43,226,0.1);color:#8a2be2;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;margin-right:4px;display:inline-block;margin-bottom:4px;">${escHtml(String(s))}</span>`).join('')}
                </td>
              </tr>
            ` : ''}
            ${trainings.length > 0 ? `
              <tr>
                <td style="padding:10px 12px;border-bottom:1px solid var(--p-border,#e2e8f0);font-weight:600;">Trainings / Courses</td>
                <td style="padding:10px 12px;border-bottom:1px solid var(--p-border,#e2e8f0);text-align:right;font-size:13px;">${trainings.length} training${trainings.length !== 1 ? 's' : ''}</td>
              </tr>
              <tr>
                <td style="padding:6px 12px 10px;border-bottom:1px solid var(--p-border,#e2e8f0);font-size:12px;color:var(--p-text-2,#64748b);" colspan="2">
                  ${trainings.map(t => `<span style="background:rgba(138,43,226,0.1);color:#8a2be2;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;margin-right:4px;display:inline-block;margin-bottom:4px;">${escHtml(formatTraining(t))}</span>`).join('')}
                </td>
              </tr>
            ` : ''}
            <tr>
              <td style="padding:10px 12px;border-bottom:1px solid var(--p-border,#e2e8f0);font-weight:600;">Tuition Fee</td>
              <td style="padding:10px 12px;border-bottom:1px solid var(--p-border,#e2e8f0);text-align:right;font-weight:700;">MWK ${amount.toLocaleString()}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr style="font-size:16px;">
              <td style="padding:12px;font-weight:700;border-top:2px solid #8a2be2;">Total Amount</td>
              <td style="padding:12px;text-align:right;font-weight:800;color:#8a2be2;border-top:2px solid #8a2be2;">MWK ${amount.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:16px;">
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;text-align:center;">
            <div style="font-size:10px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;">Application Date</div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">${escHtml(appDate)}</div>
          </div>
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;text-align:center;">
            <div style="font-size:10px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;">Approval Date</div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">${escHtml(approvalDate)}</div>
          </div>
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;text-align:center;">
            <div style="font-size:10px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;">Payment Date</div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">${escHtml(paymentDate)}</div>
          </div>
        </div>

        <div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="p-btn p-btn-secondary" onclick="window.NzeruPortalUI.printInvoiceObj(window.__currentStudentInvoice)"><i data-lucide="printer" style="width:16px;height:16px;vertical-align:middle;"></i> Print Invoice</button>
          <button type="button" class="p-btn p-btn-primary" onclick="document.getElementById('nzeruDynamicModalBackdrop')?.remove();">Close</button>
        </div>
      </div>
    `;
    window.__currentStudentInvoice = inv;
    showModal('Invoice Detail', bodyHtml);
  }

  function printStudentInvoice(inv) {
    window.__currentStudentInvoice = inv;
    const invNo = inv.invoiceId || inv.applicationNumber || inv.id || 'N/A';
    const name = inv.studentName || 'Student';
    const email = inv.studentEmail || '';
    const programme = inv.programmeType || inv.programme || 'MSCE';
    const classId = inv.classId || (inv.classes && inv.classes[0]) || 'N/A';
    const subjects = Array.isArray(inv.selectedSubjects || inv.subjects) ? (inv.selectedSubjects || inv.subjects) : [];
    const trainings = Array.isArray(inv.selectedTrainings || inv.trainings) ? (inv.selectedTrainings || inv.trainings) : [];
    const amount = Number(inv.totalAmount || inv.amount || 0);
    const status = inv.paymentStatus || inv.status || 'Pending';
    const appDate = inv.applicationDateStr || '—';
    const approvalDate = inv.approvalDateStr || '—';
    const paymentDate = inv.paymentDateStr || '—';
    const dateStr = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });

    const formatTraining = (t) => {
      if (typeof t === 'object' && t !== null) return t.title || t.name || t.id || String(t);
      return String(t);
    };

    const printWin = window.open('', '_blank', 'width=800,height=900');
    if (!printWin) { alert('Please allow popups to print your invoice.'); return; }

    printWin.document.write(`
      <!DOCTYPE html><html><head><title>Invoice - ${invNo}</title>
      <style>
        body{font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;padding:40px;color:#1e293b;}
        .header{display:flex;justify-content:space-between;border-bottom:2px solid #8a2be2;padding-bottom:20px;margin-bottom:30px;}
        .brand{font-size:24px;font-weight:800;color:#8a2be2;margin:0;}
        .brand-sub{font-size:13px;color:#64748b;margin-top:4px;}
        .inv-title{text-align:right;}
        .inv-num{font-size:20px;font-weight:700;color:#8a2be2;}
        .details{display:flex;justify-content:space-between;margin-bottom:30px;background:#f8fafc;padding:16px;border-radius:8px;}
        table{width:100%;border-collapse:collapse;margin-bottom:30px;}
        th{background:#8a2be2;color:white;padding:12px;text-align:left;}
        td{padding:12px;border-bottom:1px solid #e2e8f0;}
        .total-row{font-weight:700;font-size:18px;color:#8a2be2;text-align:right;}
        .payment-info{background:#f1f5f9;padding:16px;border-radius:8px;font-size:14px;margin-top:20px;}
        .footer-note{text-align:center;margin-top:40px;font-size:12px;color:#94a3b8;}
        @media print{body{padding:0;}}
      </style></head><body>
        <div class="header">
          <div>
            <h1 class="brand">NZERU Education Hub</h1>
            <div class="brand-sub">Blantyre, Malawi | Tel: +265 998 727 733<br>Email: nzerueducationhub@gmail.com</div>
          </div>
          <div class="inv-title">
            <div class="inv-num">INVOICE</div>
            <div style="font-size:14px;color:#64748b;margin-top:4px;"># ${invNo}</div>
            <div style="font-size:12px;color:#64748b;">Date: ${dateStr}</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Status: <strong>${status}</strong></div>
          </div>
        </div>
        <div class="details">
          <div><strong>Billed To:</strong><br>${name}<br>${email}</div>
          <div style="text-align:right;"><strong>Programme:</strong><br>${programme}<br><strong>Class:</strong> ${classId}</div>
        </div>
        <table>
          <thead><tr><th>Description</th><th style="text-align:right;">Details</th></tr></thead>
          <tbody>
            ${subjects.length > 0 ? `<tr><td><strong>Subjects (${subjects.length})</strong></td><td style="text-align:right;">${subjects.join(', ')}</td></tr>` : ''}
            ${trainings.length > 0 ? `<tr><td><strong>Trainings (${trainings.length})</strong></td><td style="text-align:right;">${trainings.map(formatTraining).join(', ')}</td></tr>` : ''}
            <tr><td>Tuition Fee — ${programme}</td><td style="text-align:right;">MWK ${amount.toLocaleString()}</td></tr>
          </tbody>
        </table>
        <div class="total-row">Total Amount: MWK ${amount.toLocaleString()}</div>
        <div class="payment-info">
          <strong>Dates:</strong><br>
          • Application: ${appDate}<br>
          • Approval: ${approvalDate}<br>
          • Payment: ${paymentDate}
        </div>
        <div class="payment-info">
          <strong>Payment Instructions:</strong><br>
          • <strong>Airtel Money:</strong> +265 998 72 77 33 (NZERU Education Hub)<br>
          • <strong>TNM Mpamba:</strong> +265 888 72 77 33 (NZERU Education Hub)<br>
          • <strong>Bank Transfer:</strong> National Bank of Malawi | Account No: 100xxxxxxx<br>
          <em>Please quote your Invoice Number <strong>${invNo}</strong> as payment reference.</em>
        </div>
        <div class="footer-note">Thank you for choosing NZERU Education Hub. Quality education anywhere, anytime.</div>
        <script>window.onload=function(){window.print();};</script>
      </body></html>
    `);
    printWin.document.close();
  }

  
  function openAdminInvoiceDetail(inv) {
    const invNo = inv.invoiceId || inv.applicationNumber || inv.id || 'N/A';
    const name = inv.studentName || 'Student';
    const email = inv.studentEmail || '';
    const programme = inv.programmeType || inv.programme || 'MSCE';
    const classId = inv.classId || (inv.classes && inv.classes[0]) || 'N/A';
    const subjects = Array.isArray(inv.selectedSubjects || inv.subjects) ? (inv.selectedSubjects || inv.subjects) : [];
    const trainings = Array.isArray(inv.selectedTrainings || inv.trainings) ? (inv.selectedTrainings || inv.trainings) : [];
    const amount = Number(inv.totalAmount || inv.amount || 0);
    const status = inv.paymentStatus || inv.status || 'Pending';
    const appDate = inv.applicationDateStr || '—';
    const approvalDate = inv.approvalDateStr || '—';
    const paymentDate = inv.paymentDateStr || '—';
    const studentUid = inv.studentUid || inv.studentId || '';

    const formatTraining = (t) => {
      if (typeof t === 'object' && t !== null) return t.title || t.name || t.id || String(t);
      return String(t);
    };

    const bodyHtml = `
      <div style="font-family:inherit;line-height:1.5;">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #8a2be2;padding-bottom:16px;margin-bottom:20px;">
          <div>
            <h4 style="margin:0;font-size:20px;color:#8a2be2;">NZERU Education Hub</h4>
            <div style="font-size:12px;color:var(--p-text-2,#64748b);margin-top:4px;">Admin Invoice Management</div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700;color:#8a2be2;font-size:16px;">INVOICE</div>
            <div style="font-size:14px;font-weight:600;margin-top:2px;">#${escHtml(invNo)}</div>
            <div style="margin-top:4px;"><span class="stat-badge badge-${String(status).toLowerCase().replace(/\s+/g,'-')}" style="font-size:12px;">${escHtml(status)}</span></div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
          <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
            <div style="font-size:11px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;margin-bottom:6px;">Student Details</div>
            <div style="font-weight:600;">${escHtml(name)}</div>
            <div style="font-size:13px;color:var(--p-text-2);">${escHtml(email)}</div>
            ${studentUid ? `<div style="font-size:11px;color:var(--p-text-3);margin-top:4px;">UID: ${escHtml(studentUid)}</div>` : ''}
          </div>
          <div style="padding:12px;background:var(--p-card-sub,#f8fafc);border-radius:8px;">
            <div style="font-size:11px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;margin-bottom:6px;">Programme & Class</div>
            <div style="font-weight:600;">${escHtml(programme)}</div>
            <div style="font-size:13px;color:var(--p-text-2);">Class: ${escHtml(classId)}</div>
          </div>
        </div>

        ${subjects.length > 0 ? `
          <div style="margin-bottom:16px;">
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Subjects (${subjects.length})</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">${subjects.map(s => `<span style="background:rgba(138,43,226,0.1);color:#8a2be2;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${escHtml(String(s))}</span>`).join('')}</div>
          </div>
        ` : ''}
        ${trainings.length > 0 ? `
          <div style="margin-bottom:16px;">
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Trainings (${trainings.length})</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">${trainings.map(t => `<span style="background:rgba(138,43,226,0.1);color:#8a2be2;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${escHtml(formatTraining(t))}</span>`).join('')}</div>
          </div>
        ` : ''}

        <div style="padding:14px;background:rgba(138,43,226,0.06);border-radius:8px;margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:14px;font-weight:600;color:var(--p-text-2);">Total Amount Paid</span>
            <span style="font-size:20px;font-weight:800;color:#8a2be2;">MWK ${amount.toLocaleString()}</span>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;text-align:center;">
            <div style="font-size:10px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Application</div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">${escHtml(appDate)}</div>
          </div>
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;text-align:center;">
            <div style="font-size:10px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Approval</div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">${escHtml(approvalDate)}</div>
          </div>
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;text-align:center;">
            <div style="font-size:10px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Payment</div>
            <div style="font-size:13px;font-weight:600;margin-top:2px;">${escHtml(paymentDate)}</div>
          </div>
        </div>

        <div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="p-btn p-btn-secondary" onclick="document.getElementById('nzeruDynamicModalBackdrop')?.remove();">Close</button>
        </div>
      </div>
    `;
    showModal('Invoice Detail — Admin', bodyHtml);
  }

  
  function openStudentProfileModal(student, cachedDataRef) {
    const name = student.name || student.fullName || student.email || 'Student';
    const email = student.email || '';
    const programme = student.programme || student.programmeType || 'N/A';
    const classId = student.classId || (student.classIds && student.classIds[0]) || 'N/A';
    const status = student.status || 'pending';
    const subjects = student.selectedSubjects || student.subjectIds || [];
    const classes = student.classIds || student.enrolledClasses || [];
    const uid = student.uid || student.id || '';

    const applications = (cachedDataRef?.applications || []).filter(a =>
      a.studentEmail === email || a.uid === uid
    );
    const invoices = (cachedDataRef?.invoices || []).filter(inv =>
      inv.studentEmail === email || inv.studentUid === uid
    );

    const teachers = (cachedDataRef?.teachers || []);
    const teacherAssignments = (cachedDataRef?.teacherAssignments || []);
    const assignedTeachers = teachers.filter(t => {
      const tClasses = t.assignedClasses || t.classIds || [];
      return tClasses.some(tc => classes.includes(tc));
    });

    const bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="display:flex;align-items:center;gap:16px;padding-bottom:16px;border-bottom:1px solid var(--p-border,#e2e8f0);">
          <div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#8a2be2,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;flex-shrink:0;">
            ${String(name).trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div>
            <h3 style="margin:0;font-size:18px;">${escHtml(name)}</h3>
            <div style="font-size:13px;color:var(--p-text-2);">${escHtml(email)}</div>
            <div style="margin-top:4px;"><span class="stat-badge badge-${String(status).toLowerCase()}">${readableStatus(status)}</span></div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;">
            <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Programme</div>
            <div style="font-weight:600;font-size:14px;margin-top:2px;">${escHtml(programme)}</div>
          </div>
          <div style="padding:10px;background:var(--p-card-sub,#f8fafc);border-radius:6px;">
            <div style="font-size:11px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;">Class</div>
            <div style="font-weight:600;font-size:14px;margin-top:2px;">${escHtml(classId)}</div>
          </div>
        </div>

        ${classes.length > 0 ? `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Enrolled Classes</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">${classes.map(c => `<span style="background:rgba(138,43,226,0.1);color:#8a2be2;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${escHtml(c)}</span>`).join('')}</div>
          </div>
        ` : ''}

        ${subjects.length > 0 ? `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Subjects</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">${subjects.map(s => `<span style="background:rgba(37,99,235,0.1);color:#2563eb;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${escHtml(String(s))}</span>`).join('')}</div>
          </div>
        ` : ''}

        ${assignedTeachers.length > 0 ? `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Assigned Teachers</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${assignedTeachers.map(t => `
                <div style="display:flex;align-items:center;gap:8px;padding:8px;border:1px solid var(--p-border,#e2e8f0);border-radius:6px;">
                  <div style="width:32px;height:32px;border-radius:50%;background:#8a2be2;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">
                    ${String(t.name || t.email || '?').trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div>
                    <div style="font-weight:600;font-size:13px;">${escHtml(t.name || t.email || t.id)}</div>
                    <div style="font-size:11px;color:var(--p-text-2);">${escHtml((t.assignedSubjects || []).join(', ') || 'No subjects')}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${applications.length > 0 ? `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Application History</div>
            ${applications.map(a => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid var(--p-border);border-radius:6px;margin-bottom:6px;">
                <div>
                  <div style="font-weight:600;font-size:13px;">${escHtml(a.applicationNumber || a.id)}</div>
                  <div style="font-size:11px;color:var(--p-text-2);">${escHtml(a.programme || '')}</div>
                </div>
                <span class="stat-badge badge-${String(a.status || 'pending').toLowerCase()}">${escHtml(a.status || 'Pending')}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${invoices.length > 0 ? `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--p-text-3);text-transform:uppercase;margin-bottom:6px;">Invoice History</div>
            ${invoices.map(inv => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid var(--p-border);border-radius:6px;margin-bottom:6px;">
                <div>
                  <div style="font-weight:600;font-size:13px;">${escHtml(inv.invoiceId || inv.applicationNumber || inv.id)}</div>
                  <div style="font-size:11px;color:var(--p-text-2);">MWK ${Number(inv.totalAmount || inv.amount || 0).toLocaleString()}</div>
                </div>
                <span class="stat-badge badge-${String(inv.paymentStatus || inv.status || 'pending').toLowerCase()}">${escHtml(inv.paymentStatus || inv.status || 'Pending')}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div style="display:flex;gap:8px;justify-content:flex-end;padding-top:8px;border-top:1px solid var(--p-border);">
          <button type="button" class="p-btn p-btn-secondary" onclick="document.getElementById('nzeruDynamicModalBackdrop')?.remove();">Close</button>
        </div>
      </div>
    `;
    showModal('Student Profile — ' + name, bodyHtml);
  }

  
  function openAdminApplicationDetail(app) {
    const fields = [
      ['Student Name', app.studentName || app.applicantName],
      ['Student Email', app.studentEmail || app.applicantEmail],
      ['Student Phone', app.studentPhone || app.applicantPhone],
      ['Programme', app.programme || app.programmeType],
      ['Class', app.classId || 'Not assigned'],
      ['Selected Subjects', Array.isArray(app.selectedSubjects) ? app.selectedSubjects.join(', ') : (app.compulsorySubjects || 'N/A')],
      ['Selected Trainings', Array.isArray(app.selectedTrainings) ? app.selectedTrainings.map(t => typeof t === 'object' ? (t.title || t.id) : String(t)).join(', ') : 'N/A'],
      ['Fee Amount', 'MWK ' + Number(app.fee || app.amount || 0).toLocaleString()],
      ['Payment Method', app.paymentMethod || 'N/A'],
      ['Payment Status', app.paymentStatus || 'Pending'],
      ['Application Number', app.applicationNumber || 'N/A'],
      ['Submitted', app.date || (app.submittedAt ? String(app.submittedAt).slice(0, 10) : 'N/A')],
      ['Status', app.status || 'Pending'],
      ['Tuition Payment Proof', app.receiptUrl ? `<a href="${escHtml(app.receiptUrl)}" target="_blank">View uploaded document</a>` : 'None uploaded']
    ];

    const bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${fields.map(([label, val]) => `
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--p-border,#e2e8f0);padding-bottom:8px;">
            <strong style="color:var(--p-text-2,#64748b);font-size:13px;">${label}:</strong>
            <span style="font-size:13px;text-align:right;">${displayApplicationValue(val)}</span>
          </div>
        `).join('')}
      </div>
    `;
    showModal('Application Detail', bodyHtml);
  }

  
  function bindClassSetupForm(cachedData, currentProg, fixedSubjects, autoAttachFn) {
    const pickerSearch = document.getElementById('studentPickerSearch');
    const pickerChips  = document.getElementById('selectedStudentChips');
    const pickerList   = document.getElementById('studentPickerList');
    const selectedIds  = new Set();

    function renderSelection() {
      if (!pickerChips || !pickerList) return;
      pickerChips.innerHTML = selectedIds.size === 0
        ? '<span style="font-size:12px;color:var(--p-text-3);">No students selected</span>'
        : Array.from(selectedIds).map(id => {
            const student = (cachedData.students || []).find(item => item.id === id);
            const label = student ? (student.name || student.email || id) : id;
            return `<span class="dashboard-chip" style="background:var(--p-primary-soft, rgba(138,43,226,0.1));color:#8A2BE2;padding:4px 8px;border-radius:12px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:4px;">${escHtml(label)} <button type="button" class="remove-chip-btn" data-id="${escHtml(id)}" style="background:none;border:none;color:#8A2BE2;cursor:pointer;font-weight:bold;font-size:14px;padding:0;">&times;</button></span>`;
          }).join('');

      const query = (pickerSearch?.value || '').trim().toLowerCase();
      pickerList.querySelectorAll('.dashboard-picker-option').forEach(option => {
        const id = option.dataset.studentId;
        const text = option.textContent.toLowerCase();
        const visible = !query || text.includes(query);
        option.style.display = visible ? 'flex' : 'none';
        option.classList.toggle('active', selectedIds.has(id));
        const check = option.querySelector('.picker-option-check');
        if (check) check.style.opacity = selectedIds.has(id) ? '1' : '0.2';
      });
    }

    if (pickerList) {
      pickerList.addEventListener('click', (e) => {
        const option = e.target.closest('.dashboard-picker-option');
        if (!option) return;
        const id = option.dataset.studentId;
        if (!id) return;
        if (selectedIds.has(id)) {
          selectedIds.delete(id);
        } else {
          selectedIds.add(id);
        }
        renderSelection();
      });
    }

    if (pickerChips) {
      pickerChips.addEventListener('click', (e) => {
        const btn = e.target.closest('.remove-chip-btn');
        if (!btn) return;
        selectedIds.delete(btn.dataset.id);
        renderSelection();
      });
    }

    if (pickerSearch) {
      pickerSearch.addEventListener('input', renderSelection);
    }

    
    const existingClassSelect = document.getElementById('existingClassId');
    if (existingClassSelect) {
      existingClassSelect.addEventListener('change', () => {
        const selectedOpt = existingClassSelect.options[existingClassSelect.selectedIndex];
        const classId = existingClassSelect.value;
        const classNameInput = document.getElementById('className');

        if (!classId) {
          classNameInput.value = '';
          selectedIds.clear();
          renderSelection();
          return;
        }

        const optName = selectedOpt ? (selectedOpt.dataset.name || selectedOpt.textContent.replace(/\s*\([^)]*\)/, '')) : '';
        const classRecord = (cachedData.classes || []).find(c => String(c.id) === String(classId));
        
        classNameInput.value = classRecord ? (classRecord.name || classRecord.id) : optName;

        if (classRecord) {
          const classTeacherSelect = document.getElementById('classTeacherId');
          if (classTeacherSelect && classRecord.teacherId) {
            classTeacherSelect.value = classRecord.teacherId;
          }
          selectedIds.clear();
          const studentIds = classRecord.studentIds || classRecord.students || [];
          studentIds.forEach(id => {
            const s = (cachedData.students || []).find(st => st.id === id || st.email === id);
            if (s) selectedIds.add(s.id);
            else selectedIds.add(id);
          });
          renderSelection();
        }
      });
    }

    renderSelection();

    document.getElementById('addPdSubjectBtn')?.addEventListener('click', async () => {
      const input = document.getElementById('pdManualSubjectName');
      const name = input.value.trim();
      if (!name) return;
      const classId = document.getElementById('existingClassId').value;
      if (!classId) { alert('Select or create the class first, then add subjects.'); return; }
      await window.NzeruAPI.adminCreateSubject({ name, classId, programme: 'Professional Development' });
      input.value = '';
      refreshActiveTab('classes-admin');
    });

    const form = document.getElementById('createClassForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Saving & Auto-attaching subjects…';
        }

        const rawClassId = document.getElementById('existingClassId').value;
        const className = document.getElementById('className').value.trim();
        const programmeVal = document.getElementById('classProgramme').value;

        const classId = rawClassId || className.toLowerCase().replace(/[^a-z0-9]/g, '-');

        const payload = {
          id: classId,
          name: className,
          year: document.getElementById('classYear').value || '2026',
          programme: programmeVal,
          teacherId: document.getElementById('classTeacherId').value,
          studentIds: Array.from(selectedIds)
        };

        try {
          await window.NzeruAPI.adminCreateClass(payload);
          const prog = String(payload.programme || '').toLowerCase();
          const canonicalId = payload.id || payload.name.toLowerCase().replace(/\s+/g,'');
          const list = prog.includes('igcse') || prog.includes('igsce')
            ? [
                'English Language', 'English Literature', 'Mathematics', 'Additional Mathematics',
                'Biology', 'Physics', 'Chemistry', 'Combined Science',
                'ICT', 'Computer Science', 'Business Studies', 'Economics',
                'Accounting', 'Commerce', 'Geography', 'History',
                'Sociology', 'Psychology', 'Religious Studies', 'French',
                'Art & Design', 'Physical Education', 'Environmental Management'
              ]
            : prog.includes('msce') ? ['Mathematics','Biology','Physics','Chemistry','English','Geography','Agriculture','History','Computer Studies','Chichewa']
            : [];
          for (const subjName of list) {
            await window.NzeruAPI.adminCreateSubject({ name: subjName, classId: canonicalId, programme: payload.programme });
          }
          alert('Class allocation saved successfully!');
          refreshActiveTab('classes-admin');
        } catch (err) {
          alert('Error saving class: ' + (err.message || err));
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Save Class Allocation';
          }
        }
      });
    }
  }

  
  function bindSubjectTeacherForm(cachedData) {
    const classSelect   = document.getElementById('subjectAssignClassId');
    const subjectSelect = document.getElementById('subjectAssignSubjectId');
    const teacherSelect = document.getElementById('subjectAssignTeacherId');
    const form          = document.getElementById('assignSubjectTeacherForm');

    if (!classSelect || !subjectSelect || !form) return;

    
    classSelect.addEventListener('change', () => {
      const classId = classSelect.value;
      const subjects = (cachedData.subjects || []).filter(s => String(s.classId || s.class || s.class_id || '').trim() === String(classId).trim());
      subjectSelect.innerHTML = subjects.length === 0
        ? '<option value="">No subjects found for this class</option>'
        : '<option value="">Select Subject</option>' + subjects.map(s =>
            `<option value="${escHtml(s.id || s.subjectId || s._id || s.name)}">${escHtml(s.name || s.title || s.id)}</option>`
          ).join('');
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      const subjectId = subjectSelect.value;
      const teacherId = teacherSelect.value;
      const classId   = classSelect.value;

      if (!subjectId || !teacherId || !classId) {
        alert('Please select a class, subject, and teacher.');
        return;
      }

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Assigning…'; }

      try {
        
        if (typeof db !== 'undefined') {
          const teacherDoc = await db.collection('teachers').doc(teacherId).get().catch(() => null);
          const teacherData = (teacherDoc && teacherDoc.exists) ? teacherDoc.data() : {};

          await db.collection('subjects').doc(subjectId).set({
            teacherId,
            teacherEmail: teacherData.email || teacherId,
            teacherName: teacherData.name || teacherId,
            classId,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });

          
          await db.collection('teachers').doc(teacherId).set({
            assignedSubjects: firebase.firestore.FieldValue.arrayUnion(subjectId),
            classIds: firebase.firestore.FieldValue.arrayUnion(classId),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });

          
          if (teacherData.uid) {
            await db.collection('users').doc(teacherData.uid).set({
              assignedSubjects: firebase.firestore.FieldValue.arrayUnion(subjectId),
              classIds: firebase.firestore.FieldValue.arrayUnion(classId),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
          }
        }
        alert('Teacher assigned to subject successfully!');
        refreshActiveTab('classes-admin');
      } catch (err) {
        alert('Error assigning teacher: ' + (err.message || err));
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Assign Teacher to Subject'; }
      }
    });
  }

  
  function openAssignTeacherModal(classId) {
    const allSubjects = (cachedData.subjects || []).filter((s) => String(s.status || 'active').trim() !== 'archived');
    const teachers = (cachedData.teachers || []).filter((teacher) => String(teacher.status || '').toLowerCase() === 'approved' || String(teacher.approved || '').toLowerCase() === 'true').map((t) => ({ id: t.id, name: t.name || t.email || t.id, email: t.email || '' }));
    const classRecord = (cachedData.classes || []).find(c => String(c.id) === String(classId)) || { id: classId };
    const trainings = cachedData.trainings || [];

    const modalTitle = `Assign Teachers — ${escHtml(classRecord.name || classRecord.id)}`;

    const ASSIGN_TABS = [
      { id: 'msce', label: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> MSCE', colour: '#7c3aed',
        match: p => { const s = String(p||'').toLowerCase(); return s.includes('msce') || s.includes('form'); } },
      { id: 'igcse', label: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> IGCSE', colour: '#2563eb',
        match: p => { const s = String(p||'').toLowerCase(); return (s.includes('igcse')||s.includes('igsce')||s.includes('grade')) && !s.includes('msce'); } },
      { id: 'professional_development', label: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i> Professional Dev', colour: '#059669',
        match: p => { const s = String(p||'').toLowerCase(); return (s.includes('professional')||s.includes('development')||s.includes('pd')||s.includes('training')) && !s.includes('msce') && !s.includes('igcse') && !s.includes('igsce'); } }
    ];

    function buildSubjectRows(tab) {
      if (tab.id === 'professional_development') {
        if (!trainings.length) return '<div style="padding:12px;color:var(--p-text-2);border:1px dashed var(--p-border);border-radius:8px;">No Professional Development trainings found.</div>';
        return trainings.map(t => `
          <div class="assign-teacher-item" data-subject-name="${escHtml(t.title||t.id)}" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;padding:10px;border:1px solid var(--p-border);border-radius:8px;background:var(--p-card-bg);">
            <div style="font-weight:600;">${escHtml(t.title||t.id)}</div>
            <div style="font-size:12px;color:var(--p-text-2);">Assign teachers to this training.</div>
            <select data-subject-id="${escHtml(t.id||t.trainingId||t.title)}" class="p-form-select assign-teacher-select" multiple size="4" style="width:100%;padding:8px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
              <option value="">-- Select teachers --</option>
              ${teachers.map(tc => `<option value="${escHtml(tc.id)}">${escHtml(tc.name)}${tc.email ? ` — ${tc.email}` : ''}</option>`).join('')}
            </select>
          </div>`).join('');
      }
      const tabSubjects = allSubjects.filter(s => {
        const cls = (cachedData.classes || []).find(c => String(c.id) === String(s.classId || s.class || ''));
        const prog = s.programme || (cls && (cls.programme || cls.type)) || '';
        return tab.match(prog);
      });
      if (!tabSubjects.length) return `<div style="padding:12px;color:var(--p-text-2);border:1px dashed var(--p-border);border-radius:8px;">No ${tab.label} subjects found.</div>`;
      return tabSubjects.map(s => `
        <div class="assign-teacher-item" data-subject-name="${escHtml(s.name||s.title||s.id)}" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;padding:10px;border:1px solid var(--p-border);border-radius:8px;background:var(--p-card-bg);">
          <div style="font-weight:600;">${escHtml(s.name||s.title||s.id)}</div>
          <div style="font-size:12px;color:var(--p-text-2);">Class: ${escHtml(s.classId||'—')}</div>
          <select data-subject-id="${escHtml(s.id)}" class="p-form-select assign-teacher-select" multiple size="4" style="width:100%;padding:8px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
            <option value="">-- Select teachers --</option>
            ${teachers.map(tc => `<option value="${escHtml(tc.id)}">${escHtml(tc.name)}${tc.email ? ` — ${tc.email}` : ''}</option>`).join('')}
          </select>
        </div>`).join('');
    }

    const tabBarHtml = ASSIGN_TABS.map((tab, i) => `
      <button type="button" class="assign-prog-tab${i === 0 ? ' assign-prog-tab-active' : ''}" data-assign-tab="${tab.id}"
        style="padding:7px 16px;border-radius:20px;border:2px solid ${i === 0 ? tab.colour : 'var(--p-border)'};
               background:${i === 0 ? `rgba(${tab.id==='msce'?'124,58,237':tab.id==='igcse'?'37,99,235':'5,150,105'},0.1)` : 'transparent'};
               color:${i === 0 ? tab.colour : 'var(--p-text-2)'};font-weight:600;font-size:13px;cursor:pointer;transition:all .2s;">
        ${tab.label}
      </button>`).join('');

    const formHtml = `
      <form id="assignTeachersModalForm" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px;">${tabBarHtml}</div>
        <input id="assignTeacherSearchInput" type="text" class="p-form-input" placeholder="Search subjects or teachers" style="padding:8px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);" />
        <div id="assignTeacherRows" style="max-height:52vh;overflow-y:auto;">${buildSubjectRows(ASSIGN_TABS[0])}</div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="p-btn p-btn-secondary" id="cancelAssignModalBtn">Cancel</button>
          <button type="submit" class="p-btn p-btn-primary" id="saveAssignModalBtn">Save Assignments</button>
        </div>
      </form>
    `;

    if (window.NzeruUIHelpers && typeof window.NzeruUIHelpers.showModal === 'function') {
      window.NzeruUIHelpers.showModal(modalTitle, formHtml);
    } else {
      alert('Modal helper unavailable');
      return;
    }

    const form = document.getElementById('assignTeachersModalForm');
    const cancel = document.getElementById('cancelAssignModalBtn');
    const searchInput = document.getElementById('assignTeacherSearchInput');
    const rowsContainer = document.getElementById('assignTeacherRows');
    cancel?.addEventListener('click', () => { const b = document.getElementById('nzeruDynamicModalBackdrop'); if (b) b.remove(); });

    
    document.querySelectorAll('.assign-prog-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const activeTab = ASSIGN_TABS.find(t => t.id === btn.dataset.assignTab) || ASSIGN_TABS[0];
        document.querySelectorAll('.assign-prog-tab').forEach((b, i) => {
          const t = ASSIGN_TABS[i];
          const isActive = b === btn;
          b.classList.toggle('assign-prog-tab-active', isActive);
          b.style.borderColor = isActive ? t.colour : 'var(--p-border)';
          b.style.color = isActive ? t.colour : 'var(--p-text-2)';
          b.style.background = isActive ? `rgba(${t.id==='msce'?'124,58,237':t.id==='igcse'?'37,99,235':'5,150,105'},0.1)` : 'transparent';
        });
        if (rowsContainer) rowsContainer.innerHTML = buildSubjectRows(activeTab);
        if (searchInput) searchInput.value = '';
      });
    });

    searchInput?.addEventListener('input', () => {
      const query = String(searchInput.value || '').trim().toLowerCase();
      rowsContainer?.querySelectorAll('.assign-teacher-item').forEach((row) => {
        const subjectName = String(row.dataset.subjectName || '').toLowerCase();
        const teacherLabels = Array.from(row.querySelectorAll('option')).map((option) => String(option.textContent || '').toLowerCase());
        const matches = !query || subjectName.includes(query) || teacherLabels.some((label) => label.includes(query));
        row.style.display = matches ? 'flex' : 'none';
      });
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveAssignModalBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
      try {
        const selects = Array.from(document.querySelectorAll('.assign-teacher-select'));
        const assignments = selects
          .map((sel) => ({
            subjectId: sel.dataset.subjectId,
            teacherIds: Array.from(sel.selectedOptions).map((opt) => opt.value).filter(Boolean)
          }))
          .filter((assignment) => assignment.subjectId && assignment.teacherIds.length > 0);
        if (assignments.length === 0) {
          alert('Please select at least one teacher to assign.');
          if (btn) { btn.disabled = false; btn.textContent = 'Save Assignments'; }
          return;
        }
        await window.NzeruAPI.adminAssignTeachers(classId, assignments);
        alert('Assignments saved.');
        const b = document.getElementById('nzeruDynamicModalBackdrop'); if (b) b.remove();
        refreshActiveTab('classes-admin');
      } catch (err) {
        alert(err.message || err || 'Failed to save assignments.');
        if (btn) { btn.disabled = false; btn.textContent = 'Save Assignments'; }
      }
    });
  }

  function openEditClassModal(classId) {
    const classRecord = (cachedData.classes || []).find(c => String(c.id) === String(classId));
    const modalTitle = classRecord ? `Edit Class — ${escHtml(classRecord.name || classRecord.id)}` : 'Edit Class';
    const years = ['2026','2027','2028','2029','2030'];
    const programmes = ['MSCE','IGCSE','Professional Development'];
    const formHtml = `
      <form id="editClassForm" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <label style="font-weight:600;">Name</label>
          <input name="name" class="p-form-input" value="${escHtml(classRecord?.name || '')}" required />
        </div>
        <div>
          <label style="font-weight:600;">Programme</label>
          <select name="programme" class="p-form-select">${programmes.map(p => `<option value="${p}" ${classRecord?.programme===p ? 'selected' : ''}>${p}</option>`).join('')}</select>
        </div>
        <div>
          <label style="font-weight:600;">Academic Year</label>
          <select name="year" class="p-form-select">${years.map(y => `<option value="${y}" ${classRecord?.year===y ? 'selected' : ''}>${y}</option>`).join('')}</select>
        </div>
        <div>
          <label style="font-weight:600;">Description</label>
          <textarea name="description" class="p-form-input">${escHtml(classRecord?.description || '')}</textarea>
        </div>
        <div>
          <label style="font-weight:600;">Status</label>
          <select name="status" class="p-form-select">
            <option value="active" ${classRecord?.status !== 'archived' ? 'selected' : ''}>Active</option>
            <option value="archived" ${classRecord?.status === 'archived' ? 'selected' : ''}>Archived</option>
          </select>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="p-btn p-btn-secondary" id="cancelEditClassBtn">Cancel</button>
          <button type="submit" class="p-btn p-btn-primary" id="saveEditClassBtn">Save</button>
        </div>

        <div id="editClassSubjectsContainer" style="margin-top:16px;display:block;border-top:1px dashed var(--p-border);padding-top:12px;">
          <h4 style="margin:0 0 8px;">Subjects for this class</h4>
          <div id="editClassSubjectsList" style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;">Loading…</div>
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="newSubjectName" placeholder="New subject name (e.g. Mathematics)" class="p-form-input" style="flex:1;padding:8px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);" />
            <button type="button" class="p-btn p-btn-primary" id="addSubjectBtn">Add Subject</button>
          </div>
          <div style="font-size:12px;color:var(--p-text-2);margin-top:8px;">Note: Subjects are visible when the programme is MSCE, IGCSE, or Professional Development.</div>
        </div>
      </form>
    `;

    if (window.NzeruUIHelpers && typeof window.NzeruUIHelpers.showModal === 'function') {
      window.NzeruUIHelpers.showModal(modalTitle, formHtml);
    } else { alert('Modal helper unavailable'); return; }

    document.getElementById('cancelEditClassBtn')?.addEventListener('click', () => { const b = document.getElementById('nzeruDynamicModalBackdrop'); if (b) b.remove(); });
    
    const subjectsContainer = document.getElementById('editClassSubjectsContainer');
    const subjectsListEl = document.getElementById('editClassSubjectsList');
    const newSubjectInput = document.getElementById('newSubjectName');
    const addSubjectBtn = document.getElementById('addSubjectBtn');

    function renderSubjectsList() {
      if (!subjectsListEl) return;
      const programmeVal = document.querySelector('#editClassForm select[name="programme"]')?.value;
      const showSubjects = ['MSCE','IGCSE','Professional Development'].includes(programmeVal);
      subjectsContainer.style.display = showSubjects ? 'block' : 'none';

      const subjects = (cachedData.subjects || []).filter(s => String(s.classId || s.class || '').trim() === String(classId).trim());
      if (!subjects.length) {
        subjectsListEl.innerHTML = '<div style="color:var(--p-text-2);">No subjects defined for this class yet.</div>';
        return;
      }
      subjectsListEl.innerHTML = subjects.map(s => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px;border-radius:6px;background:var(--p-card-bg);">
          <div style="font-weight:600;">${escHtml(s.name || s.title || s.id)}</div>
          <div style="display:flex;gap:8px;">
            <button class="p-btn p-btn-sm p-btn-secondary edit-subject-btn" data-id="${escHtml(s.id || s.subjectId || '')}">Edit</button>
            <button class="p-btn p-btn-sm p-btn-danger remove-subject-btn" data-id="${escHtml(s.id || s.subjectId || '')}">Remove</button>
          </div>
        </div>
      `).join('');

      
      subjectsListEl.querySelectorAll('.remove-subject-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const sid = btn.dataset.id;
          if (!sid) return;
          if (!confirm('Remove subject from class? This will delete the subject document.')) return;
          try {
            await window.NzeruAPI.deleteSubject(sid);
            if (window.AdminPortal && typeof window.AdminPortal.refreshData === 'function') {
              await window.AdminPortal.refreshData();
            }
            renderSubjectsList();
            NzeruUtils.showToast('Subject removed.', 'success');
          } catch (err) {
            NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
          }
        });
      });
      
      subjectsListEl.querySelectorAll('.edit-subject-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const sid = btn.dataset.id;
          if (!sid) return;
          const subjects = (cachedData.subjects || []).filter(s => String(s.classId || s.class || '').trim() === String(classId).trim());
          const sub = subjects.find(s => String(s.id || s.subjectId) === sid);
          const currentName = sub ? (sub.name || sub.title || '') : '';
          const newName = prompt('Rename subject:', currentName);
          if (!newName || newName.trim() === currentName) return;
          try {
            await window.NzeruAPI.updateSubject(sid, { name: newName.trim() });
            if (window.AdminPortal && typeof window.AdminPortal.refreshData === 'function') {
              await window.AdminPortal.refreshData();
            }
            renderSubjectsList();
            NzeruUtils.showToast('Subject updated.', 'success');
          } catch (err) {
            NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
          }
        });
      });
    }

    if (addSubjectBtn) {
      addSubjectBtn.addEventListener('click', async () => {
        const name = (newSubjectInput?.value || '').trim();
        if (!name) return alert('Enter a subject name');
        addSubjectBtn.disabled = true;
        addSubjectBtn.textContent = 'Adding…';
        try {
          await window.NzeruAPI.adminCreateSubject({ name, classId });
          newSubjectInput.value = '';
          if (window.AdminPortal && typeof window.AdminPortal.refreshData === 'function') {
            await window.AdminPortal.refreshData();
          }
          renderSubjectsList();
          NzeruUtils.showToast('Subject added.', 'success');
        } catch (err) {
          NzeruUtils.showToast('Failed: ' + (err.message || err), 'error');
        } finally {
          addSubjectBtn.disabled = false;
          addSubjectBtn.textContent = 'Add Subject';
        }
      });
    }

    
    const progSelect = document.querySelector('#editClassForm select[name="programme"]');
    progSelect?.addEventListener('change', () => renderSubjectsList());

    
    try { renderSubjectsList(); } catch (_) {}
    document.getElementById('editClassForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const data = {
        id: classId,
        name: form.name.value.trim(),
        programme: form.programme.value,
        year: form.year.value,
        description: form.description.value,
        status: form.status.value
      };
      try {
        await window.NzeruAPI.adminCreateClass(data);
        alert('Class updated');
        const b = document.getElementById('nzeruDynamicModalBackdrop'); if (b) b.remove();
        refreshActiveTab('classes-admin');
      } catch (err) {
        alert(err.message || err || 'Failed to update class');
      }
    });
  }

  async function openArchiveClassConfirm(classId) {
    try {
      const checks = await Promise.all([
        (db.collection('studentEnrollments').where('classId', '==', classId).get().catch(() => null)),
        (db.collection('teacherAssignments').where('classId', '==', classId).get().catch(() => null)),
        (db.collection('subjects').where('classId', '==', classId).get().catch(() => null)),
        (db.collection('lessons').where('classId', '==', classId).get().catch(() => null))
      ]);
      const hasStudents = checks[0] && !checks[0].empty;
      const hasAssignments = checks[1] && !checks[1].empty;
      const hasSubjects = checks[2] && !checks[2].empty;
      const hasLessons = checks[3] && !checks[3].empty;

      let message = 'Are you sure you want to archive this class? This will hide it from regular views but preserve data.';
      if (hasStudents || hasAssignments || hasSubjects || hasLessons) {
        message = 'This class has active students or learning data. It is safer to archive than permanently delete. Proceed to archive?';
      }
      const confirmed = confirm(message);
      if (!confirmed) return;
      await window.NzeruAPI.adminArchiveClass(classId);
      alert('Class archived.');
      refreshActiveTab('classes-admin');
    } catch (err) {
      alert(err.message || err || 'Failed to archive class');
    }
  }

  
  function bindDynamicEvents() {
    const seedLmsCatalogBtn = document.getElementById('seedLmsCatalogBtn');
    if (seedLmsCatalogBtn) {
      seedLmsCatalogBtn.addEventListener('click', async () => {
        const originalText = seedLmsCatalogBtn.textContent;
        seedLmsCatalogBtn.disabled = true;
        seedLmsCatalogBtn.textContent = 'Seeding…';
        try {
          const result = await window.NzeruAPI.seedDefaultLmsContent();
          alert(result?.message || 'LMS catalog seeded successfully.');
          refreshActiveTab('classes-admin');
        } catch (err) {
          alert(err.message || err);
        } finally {
          seedLmsCatalogBtn.disabled = false;
          seedLmsCatalogBtn.textContent = originalText;
        }
      });
    }

    
    document.querySelectorAll('.view-application-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const activePortal = window.AdminPortal || window.StudentPortal || window.TeacherPortal || window.ProfessionalPortal;
        const fallbackApps = activePortal && activePortal.cachedData ? (activePortal.cachedData.applications || []) : [];
        const application = fallbackApps.find(item => item.id === btn.dataset.id || item.applicationNumber === btn.dataset.id);
        if (application) openApplicationDetails(application);
      });
    });

    
    document.querySelectorAll('.view-teacher-profile-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        openTeacherProfileModal(btn.dataset.teacherId);
      });
    });

    document.querySelectorAll('.view-invoice-btn, .generate-invoice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const activePortal = window.AdminPortal || window.StudentPortal || window.TeacherPortal || window.ProfessionalPortal;
        const fallbackApps = activePortal && activePortal.cachedData ? (activePortal.cachedData.applications || []) : [];
        const application = fallbackApps.find(item => item.id === btn.dataset.id || item.applicationNumber === btn.dataset.id);
        if (application) openInvoiceModal(application);
      });
    });

    
    document.querySelectorAll('.update-app-status-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const { id, status } = btn.dataset;
        btn.disabled = true;
        btn.textContent = 'Saving…';
        try {
          if (status === 'Approved') {
            await window.NzeruAPI.approveApplication(id);
            alert('Application Approved! Student has been automatically linked to class, subjects, teachers, and learning resources.');
          } else if (status === 'Rejected') {
            await window.NzeruAPI.rejectApplication(id);
            alert('Application Rejected.');
          } else {
            await window.NzeruAPI.adminUpdateStatus(id, status);
          }
          refreshActiveTab('applications', true);
        } catch (err) {
          alert('Error: ' + (err.message || err));
          btn.disabled = false;
          btn.textContent = status === 'Approved' ? 'Approve' : 'Reject';
        }
      });
    });

    
    document.querySelectorAll('.update-user-status-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const { id, status } = btn.dataset;
        btn.disabled = true;
        const originalText = btn.textContent;
        btn.textContent = 'Saving\u2026';
        try {
          await window.NzeruAPI.adminUpdateUserStatus(id, status);
          alert('User status updated.');
          refreshActiveTab('user-approvals', true);
        } catch (err) {
          alert('Error: ' + (err.message || err));
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });
    });

    
    document.querySelectorAll('.remove-user-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Permanently remove this user account? This cannot be undone.')) return;
        const { id } = btn.dataset;
        btn.disabled = true;
        btn.textContent = 'Removing\u2026';
        try {
          await window.NzeruAPI.adminRemoveUser(id);
          alert('User removed.');
          refreshActiveTab('user-approvals', true);
        } catch (err) {
          alert('Error: ' + (err.message || err));
          btn.disabled = false;
          btn.textContent = 'Remove';
        }
      });
    });

    
    document.querySelectorAll('.assign-class-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const email = btn.dataset.email;
        const activePortal = window.AdminPortal;
        const classes = (activePortal?.cachedData?.classes || []).map(c => ({
          id: c.id,
          name: c.name || c.id
        }));

        if (!email) {
          alert('No student email available for assignment.');
          return;
        }

        if (!classes.length) {
          alert('No classes are available yet. Create one from Class Allocation first.');
          return;
        }

        const selectHtml = `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:13px;color:var(--p-text-2);">Assign <strong>${escHtml(email)}</strong> to a class.</div>
            <select id="assignClassSelect" style="width:100%;padding:10px;border:1px solid var(--p-border);border-radius:6px;background:var(--p-card-bg);">
              <option value="">Choose class</option>
              ${classes.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.name)}</option>`).join('')}
            </select>
            <button id="confirmAssignClassBtn" class="p-btn p-btn-primary" type="button">Assign Class</button>
          </div>`;

        showModal('Assign Student to Class', selectHtml);

        const confirmBtn = document.getElementById('confirmAssignClassBtn');
        const selectEl = document.getElementById('assignClassSelect');

        confirmBtn?.addEventListener('click', async () => {
          const classId = selectEl?.value;
          if (!classId) {
            alert('Please choose a class first.');
            return;
          }

          confirmBtn.disabled = true;
          confirmBtn.textContent = 'Assigning…';
          try {
            const result = await window.NzeruAPI.adminAssignClass(email, classId);
            if (result && result.success === false) {
              throw new Error(result.message || 'Could not assign class.');
            }
            alert('Class assigned successfully.');
            refreshActiveTab('applications');
          } catch (err) {
            alert(err.message || err);
          } finally {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Assign Class';
          }
        });
      });
    });

    
    const createLessonAdminForm = document.getElementById('createLessonAdminForm');
    if (createLessonAdminForm) {
      createLessonAdminForm.addEventListener('submit', e => {
        e.preventDefault();
        const submitBtn = createLessonAdminForm.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Publishing…';
        }
        const teacherSelAdmin  = document.getElementById('adminLessonTeacherId');
        const adminTeacherId   = teacherSelAdmin ? teacherSelAdmin.value : '';
        const adminTeacherName = teacherSelAdmin ? (teacherSelAdmin.options[teacherSelAdmin.selectedIndex]?.dataset?.name || adminTeacherId) : '';
        if (!adminTeacherId) {
          alert('Please assign a teacher to this lesson before publishing.');
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Publish Lesson'; }
          return;
        }
        const resourceInput = document.getElementById('adminLessonResources').value || '';
        const payload = {
          classId: document.getElementById('adminLessonClassId').value,
          title: document.getElementById('adminLessonTitle').value.trim(),
          videoUrl: document.getElementById('adminLessonUrl').value.trim(),
          teacherId: adminTeacherId,
          teacherName: adminTeacherName,
          resources: resourceInput
            .split(',')
            .map(item => item.trim())
            .filter(Boolean)
            .map(title => ({ title, url: '#', type: 'resource' }))
        };

        window.NzeruAPI.adminCreateLesson(payload).then(() => {
          alert('Lesson published successfully');
          refreshActiveTab('lessons-admin');
        }).catch(err => {
          alert(err.message || err);
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Publish Lesson';
          }
        });
      });
    }

    
    document.querySelectorAll('.admin-remove-student-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const email = btn.dataset.email;
        const classIds = (btn.dataset.classes || '').split(',').filter(Boolean);
        if (!email) return;
        const classId = classIds.length === 1 ? classIds[0] : prompt('Enter Class ID to remove from:\n' + classIds.join('\n'));
        if (!classId) return;
        if (!confirm(`Remove ${email} from class ${classId}?`)) return;
        window.NzeruAPI.adminRemoveStudentFromClass(classId, email)
          .then(() => { alert('Student removed from class.'); refreshActiveTab('students-admin'); })
          .catch(err => alert(err.message || err));
      });
    });

    
    document.querySelectorAll('.admin-move-student-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const email = btn.dataset.email;
        const classIds = (btn.dataset.classes || '').split(',').filter(Boolean);
        const fromClassId = classIds.length === 1 ? classIds[0] : prompt('Enter FROM Class ID:\n' + classIds.join('\n'));
        if (!fromClassId) return;
        const toClassId = prompt('Enter TO Class ID (destination):');
        if (!toClassId) return;
        window.NzeruAPI.adminMoveStudent(email, fromClassId, toClassId)
          .then(() => { alert('Student moved successfully.'); refreshActiveTab('students-admin'); })
          .catch(err => alert(err.message || err));
      });
    });

    
    document.querySelectorAll('.admin-manage-teacher-assignments-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const teacherId = btn.dataset.id;
        const teacherName = btn.dataset.name || '';
        let progClasses = [];
        try { progClasses = JSON.parse(btn.dataset.progClasses || '[]'); } catch (_) {}
        if (typeof window.editTeacherAssignmentsHandler === 'function') {
          window.editTeacherAssignmentsHandler(teacherId, teacherName, progClasses);
        }
      });
    });

    
    document.querySelectorAll('.assign-teacher-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const classId = btn.dataset.id;
        openAssignTeacherModal(classId);
      });
    });
    document.querySelectorAll('.edit-class-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const classId = btn.dataset.id;
        openEditClassModal(classId);
      });
    });
    document.querySelectorAll('.archive-class-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const classId = btn.dataset.id;
        openArchiveClassConfirm(classId);
      });
    });
  }

  


  function buildAdminDashboardHome(data, area) {
    if (!area) return;
    const d = data || {};
    const apps = (d.applications || []);
    const teachers = (d.teachers || []);
    const students = (d.students || []);
    const classes = (d.classes || []);
    const pendingApps = apps.filter(a => String(a.status || '').toLowerCase() === 'pending' || a.status === 'Under Review').length;
    const pendingTeachers = (d.teacherApplications || teachers.filter(t => String(t.status || '').toLowerCase() === 'pending')).length;

    var adminName = 'Admin';
    area.innerHTML = ''
      + buildGreetingBannerHTML(adminName)
      + '<div class="portal-stats-grid" style="margin-top:24px;">'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#8a2be2,#6d22b3);--stat-bg:rgba(138,43,226,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + pendingApps + '</div>'
          + '<div class="stat-card-label">Pending Applications</div>'
        + '</div>'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#2563eb);--stat-bg:rgba(59,130,246,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + teachers.length + '</div>'
          + '<div class="stat-card-label">Total Teachers</div>'
        + '</div>'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#10b981,#059669);--stat-bg:rgba(16,185,129,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + students.length + '</div>'
          + '<div class="stat-card-label">Total Students</div>'
        + '</div>'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#f59e0b,#d97706);--stat-bg:rgba(245,158,11,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + classes.length + '</div>'
          + '<div class="stat-card-label">Active Classes</div>'
        + '</div>'
      + '</div>'
      + '<div class="dashboard-grid-cards" style="margin-top:24px;">'
        + (pendingApps > 0 ? ''
          + '<div class="p-card" style="border-left:4px solid #8a2be2;">'
            + '<div class="p-card-header"><div class="p-card-title"><i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i> Pending Applications</div></div>'
            + '<div class="p-card-body">'
              + '<p style="color:var(--p-text-2);font-size:14px;margin:0 0 16px;">'
                + '<strong>' + pendingApps + '</strong> application' + (pendingApps !== 1 ? 's' : '') + ' awaiting review.'
              + '</p>'
              + '<button type="button" class="p-btn p-btn-primary" onclick="AdminPortal.loadTab(\'applications\')">'
                + 'Review Applications <i data-lucide="arrow-right" style="width:16px;height:16px;vertical-align:middle;"></i>'
              + '</button>'
            + '</div>'
          + '</div>' : '')
        + (pendingTeachers > 0 ? ''
          + '<div class="p-card" style="border-left:4px solid #f59e0b;">'
            + '<div class="p-card-header"><div class="p-card-title"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> Teacher Approvals</div></div>'
            + '<div class="p-card-body">'
              + '<p style="color:var(--p-text-2);font-size:14px;margin:0 0 16px;">'
                + '<strong>' + pendingTeachers + '</strong> teacher application' + (pendingTeachers !== 1 ? 's' : '') + ' awaiting approval.'
              + '</p>'
              + '<button type="button" class="p-btn p-btn-primary" onclick="AdminPortal.loadTab(\'teacher-applications\')">'
                + 'Review Teachers <i data-lucide="arrow-right" style="width:16px;height:16px;vertical-align:middle;"></i>'
              + '</button>'
            + '</div>'
          + '</div>' : '')
        + '<div class="p-card">'
          + '<div class="p-card-header"><div class="p-card-title"><i data-lucide="rocket" style="width:16px;height:16px;vertical-align:middle;"></i> Quick Actions</div></div>'
          + '<div class="p-card-body" style="display:flex;flex-wrap:wrap;gap:10px;">'
            + '<button type="button" class="p-btn p-btn-secondary" onclick="AdminPortal.loadTab(\'students-admin\')"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i> Manage Students</button>'
            + '<button type="button" class="p-btn p-btn-secondary" onclick="AdminPortal.loadTab(\'teachers-admin\')"><i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i> Manage Teachers</button>'
            + '<button type="button" class="p-btn p-btn-secondary" onclick="AdminPortal.loadTab(\'classes-admin\')"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i> Manage Classes</button>'
            + '<button type="button" class="p-btn p-btn-secondary" onclick="AdminPortal.loadTab(\'lessons-admin\')"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i> Manage Lessons</button>'
          + '</div>'
        + '</div>'
      + '</div>';
    startLiveClock(area);
  }

  function buildStudentDashboardHome(data, area) {
    if (!area) return;
    const d = data || {};
    const profile = d.profile || {};
    const classes = (d.classes || []);
    const lessons = (d.lessons || []);
    const teachers = (d.teachers || []);
    const subjects = (d.subjects || []);
    const studentName = profile.name || profile.email || 'Student';

    const isPro = String(profile.role || '').toLowerCase() === 'professional';
    const enrolledItems = isPro
      ? (Array.isArray(profile.enrolledCourses) ? profile.enrolledCourses
          : Array.isArray(profile.selectedTrainings) ? profile.selectedTrainings.map(function(t) { return (typeof t === 'object' ? (t.title || t.id || '') : String(t)); })
          : [])
      : (Array.isArray(profile.selectedSubjects) ? profile.selectedSubjects : []);
    const itemLabel = isPro ? 'Enrolled Courses' : 'Subjects';
    const itemIcon = isPro ? 'briefcase' : 'book-open';
    const modalTitle = isPro ? 'My Enrolled Courses' : 'My Enrolled Subjects';
    const statAccent = isPro ? 'briefcase' : 'book-open';

    var html = buildGreetingBannerHTML(studentName);

    html += '<div class="portal-stats-grid">'
      + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#8a2be2,#4f46e5);--stat-bg:rgba(138,43,226,0.08);cursor:pointer;" id="__nzClassesStatCard">'
        + '<div class="stat-card-icon-wrap" style="--stat-bg:rgba(138,43,226,0.12);"><i data-lucide="building-2" style="width:22px;height:22px;color:#8a2be2;"></i></div>'
        + '<div class="stat-card-body">'
          + '<div class="stat-card-value">' + classes.length + '</div>'
          + '<div class="stat-card-label">My Classes</div>'
          + '<div class="stat-card-desc">Active enrollments</div>'
        + '</div>'
      + '</div>'
      + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#60a5fa);--stat-bg:rgba(59,130,246,0.08);cursor:pointer;" id="__nzEnrolledItemsStatCard">'
        + '<div class="stat-card-icon-wrap" style="--stat-bg:rgba(59,130,246,0.12);"><i data-lucide="' + itemIcon + '" style="width:22px;height:22px;color:#3b82f6;"></i></div>'
        + '<div class="stat-card-body">'
          + '<div class="stat-card-value">' + enrolledItems.length + '</div>'
          + '<div class="stat-card-label">' + itemLabel + '</div>'
          + '<div class="stat-card-desc">' + (isPro ? 'Program enrollments' : 'Assigned subjects') + '</div>'
        + '</div>'
      + '</div>'
      + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#10b981,#34d399);--stat-bg:rgba(16,185,129,0.08);cursor:pointer;" id="__nzLessonsStatCard">'
        + '<div class="stat-card-icon-wrap" style="--stat-bg:rgba(16,185,129,0.12);"><i data-lucide="play-circle" style="width:22px;height:22px;color:#10b981;"></i></div>'
        + '<div class="stat-card-body">'
          + '<div class="stat-card-value">' + lessons.length + '</div>'
          + '<div class="stat-card-label">Lessons</div>'
          + '<div class="stat-card-desc">Available to attend</div>'
        + '</div>'
      + '</div>'
      + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#f59e0b,#fbbf24);--stat-bg:rgba(245,158,11,0.08);">'
        + '<div class="stat-card-icon-wrap" style="--stat-bg:rgba(245,158,11,0.12);"><i data-lucide="trending-up" style="width:22px;height:22px;color:#f59e0b;"></i></div>'
        + '<div class="stat-card-body">'
          + '<div class="stat-card-value" id="__nzProgressValue">--%</div>'
          + '<div class="stat-card-label">Progress</div>'
          + '<div class="stat-card-desc">Overall completion</div>'
        + '</div>'
      + '</div>'
    + '</div>';

    var hasLessons = lessons.length > 0;
    var continueLessons = hasLessons ? lessons.slice(0, 3) : [];
    var lessonColors = [
      'linear-gradient(135deg,#8a2be2,#4f46e5)',
      'linear-gradient(135deg,#3b82f6,#60a5fa)',
      'linear-gradient(135deg,#10b981,#34d399)'
    ];
    var lessonIcons = ['book-open', 'video', 'file-text'];

    if (hasLessons) {
      html += '<div class="nz-db-section">'
        + '<div class="nz-section-header">'
          + '<h2>Continue Learning</h2>'
          + '<button class="nz-section-link" data-tab="lessons"><i data-lucide="arrow-right" style="width:14px;height:14px;"></i> View All</button>'
        + '</div>'
        + '<div class="nz-continue-grid">';
      continueLessons.forEach(function(l, i) {
        var pct = Math.min(Math.floor(Math.random() * 60) + 20, 100);
        var classMatch = classes.find(function(c) { return c.id === l.classId; });
        var className = classMatch ? (classMatch.name || classMatch.id) : (l.classId || 'Class');
        html += '<div class="nz-continue-card" data-lesson-id="' + escHtml(l.id) + '">'
          + '<div class="nz-cc-top">'
            + '<div class="nz-cc-icon" style="background:' + lessonColors[i % 3] + ';">'
              + '<i data-lucide="' + lessonIcons[i % 3] + '" style="width:18px;height:18px;color:#fff;"></i>'
            + '</div>'
            + '<div class="nz-cc-info">'
              + '<div class="nz-cc-title">' + escHtml(l.title || 'Lesson ' + l.id) + '</div>'
              + '<div class="nz-cc-class">' + escHtml(className) + '</div>'
            + '</div>'
          + '</div>'
          + '<div class="nz-cc-progress">'
            + '<div class="nz-cc-bar"><div class="nz-cc-bar-fill" style="width:' + pct + '%;"></div></div>'
            + '<div class="nz-cc-pct">' + pct + '%</div>'
          + '</div>'
        + '</div>';
      });
      html += '</div></div>';
    }

    html += '<div class="nz-db-section">'
      + '<div class="nz-section-header">'
        + '<h2>My Classes</h2>'
        + '<button class="nz-section-link" data-tab="classes"><i data-lucide="arrow-right" style="width:14px;height:14px;"></i> View All</button>'
      + '</div>'
      + '<div class="nz-class-grid">'
        + (classes.length > 0 ? classes.slice(0, 4).map(function(c, idx) {
          var _cThumbStyle = "background-image:url('" + escHtml(resolveAssetPath('class', c.image || c.thumbnail || c.id || c.name, c.programme || c.programmeType || c.type || '')) + "');background-size:cover;background-position:center;";
          return ''
            + '<div class="class-card">'
              + '<div class="class-card-thumb" style="' + _cThumbStyle + '"></div>'
              + '<div class="class-card-content">'
                + '<div class="class-card-top">'
                  + '<div class="class-name">' + escHtml(c.name || c.id) + '</div>'
                  + '<div class="class-active-badge">Active</div>'
                + '</div>'
                + '<div class="class-meta-row">'
                  + '<div class="class-meta-item"><i data-lucide="fingerprint" style="width:14px;height:14px;"></i> ' + escHtml(String(c.id || '').toUpperCase()) + '</div>'
                  + (c.teacher || c.teacherName ? '<div class="class-meta-item"><i data-lucide="user-check" style="width:14px;height:14px;"></i> ' + escHtml(c.teacher || c.teacherName) + '</div>' : '')
                + '</div>'
                + '<button class="p-btn p-btn-primary p-btn-sm view-lesson-btn" data-tab="classes" data-class-id="' + escHtml(c.id) + '"><i data-lucide="eye" style="width:14px;height:14px;"></i> Attend Class</button>'
              + '</div>'
            + '</div>';
        }).join('') : ''
          + '<div class="p-card" style="grid-column:1/-1;">'
            + '<div class="portal-empty-state" style="padding:36px 20px;">'
              + '<div class="empty-icon" style="font-size:40px;display:flex;align-items:center;justify-content:center;"><i data-lucide="building-2" style="width:40px;height:40px;"></i></div>'
              + '<div class="empty-title">No classes yet</div>'
              + '<div class="empty-sub" style="font-size:13px;">You haven\'t been assigned to any classes yet. Please wait for admin approval.</div>'
            + '</div>'
          + '</div>')
      + '</div>'
    + '</div>';

    area.innerHTML = html;
    if (typeof lucide !== 'undefined' && lucide.createIcons) { lucide.createIcons(); }
    startLiveClock(area);

    var totalProgress = 0;
    if (lessons.length > 0) {
      var completedLessons = 0;
      try {
        if (profile.completedLessons && Array.isArray(profile.completedLessons)) {
          completedLessons = profile.completedLessons.length;
        }
      } catch(e) {}
      totalProgress = Math.min(Math.round((completedLessons / lessons.length) * 100), 100);
      var pv = area.querySelector('#__nzProgressValue');
      if (pv) pv.textContent = totalProgress + '%';
    }

    var __welcomeStats = area.querySelector('#__nzWelcomeStats');
    if (__welcomeStats) {
      var statsHtml = '';
      if (classes.length > 0) {
        var classTeacherCount = 0;
        var seenTeachers = {};
        classes.forEach(function(c) {
          var t = c.teacher || c.teacherName || '';
          if (t && !seenTeachers[t]) { seenTeachers[t] = true; classTeacherCount++; }
        });
        statsHtml += '<div class="nz-welcome-stat"><i data-lucide="building-2" style="width:16px;height:16px;"></i> <strong>' + classes.length + '</strong> classes</div>';
        if (classTeacherCount > 0) {
          statsHtml += '<div class="nz-welcome-stat"><i data-lucide="users" style="width:16px;height:16px;"></i> <strong>' + classTeacherCount + '</strong> teachers</div>';
        }
      }
      if (lessons.length > 0) {
        statsHtml += '<div class="nz-welcome-stat"><i data-lucide="play-circle" style="width:16px;height:16px;"></i> <strong>' + lessons.length + '</strong> lessons</div>';
      }
      if (totalProgress > 0) {
        statsHtml += '<div class="nz-welcome-stat"><i data-lucide="trending-up" style="width:16px;height:16px;"></i> <strong>' + totalProgress + '%</strong> complete</div>';
      }
      __welcomeStats.innerHTML = statsHtml;
      if (typeof lucide !== 'undefined' && lucide.createIcons) { lucide.createIcons(); }
    }

    var __cardClick = function(selector, handler) {
      var el = area.querySelector(selector);
      if (el) el.addEventListener('click', handler);
    };

    __cardClick('#__nzEnrolledItemsStatCard', function () {
      if (!enrolledItems.length) { alert('No ' + itemLabel.toLowerCase() + ' enrolled yet.'); return; }
      var existing = document.getElementById('__nzEnrolledItemsModal');
      if (existing) existing.remove();
      var m = document.createElement('div');
      m.id = '__nzEnrolledItemsModal';
      m.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(15,10,30,0.55);backdrop-filter:blur(4px);';
      var chips = enrolledItems.map(function(s) { return '<span style="background:rgba(79,70,229,0.1);border:1px solid rgba(79,70,229,0.3);color:#4f46e5;padding:6px 14px;border-radius:8px;font-weight:600;font-size:13px;">' + escHtml(String(s || '')) + '</span>'; }).join('');
      m.innerHTML = '<div style="background:var(--p-card-bg,#fff);border-radius:16px;padding:28px 24px;max-width:440px;width:90%;box-shadow:0 20px 60px rgba(0,0,0,0.2);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;"><div style="font-size:17px;font-weight:700;color:var(--p-text,#1e293b);"><i data-lucide="' + itemIcon + '" style="width:18px;height:18px;vertical-align:middle;"></i> ' + modalTitle + '</div><button id="__nzEnrolledItemsModalClose" style="background:none;border:none;font-size:22px;cursor:pointer;color:#6b7280;line-height:1;">&times;</button></div><div style="display:flex;flex-wrap:wrap;gap:8px;">' + chips + '</div></div>';
      m.addEventListener('click', function(e) { if (e.target === m) m.remove(); });
      document.body.appendChild(m);
      document.getElementById('__nzEnrolledItemsModalClose').addEventListener('click', function() { m.remove(); });
    });

    __cardClick('#__nzClassesStatCard', function() {
      if (classes.length === 0) { alert('No classes assigned yet.'); return; }
      var tabBtn = document.querySelector('[data-tab="classes"]');
      if (tabBtn) tabBtn.click();
    });

    __cardClick('#__nzLessonsStatCard', function() {
      if (lessons.length === 0) { alert('No lessons available yet.'); return; }
      var tabBtn = document.querySelector('[data-tab="lessons"]');
      if (tabBtn) tabBtn.click();
    });

    area.querySelectorAll('[data-tab]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        var tab = btn.getAttribute('data-tab');
        if (tab) {
          var navItem = document.querySelector('.sidebar-nav-item[data-tab="' + tab + '"]');
          if (navItem) {
            navItem.click();
          } else if (window.StudentPortal && typeof window.StudentPortal.loadTab === 'function') {
            window.StudentPortal.loadTab(tab);
          }
        }
      });
    });
  }
  function buildTeacherDashboardHome(data, area) {
    if (!area) return;
    const d = data || {};
    const profile = d.profile || {};
    const classes = (d.classes || []);
    const lessons = (d.lessons || []);
    const subjects = (d.subjects || []);
    const students = (d.students || []);
    const teacherName = profile.name || profile.email || 'Teacher';

    area.innerHTML = ''
      + buildGreetingBannerHTML(teacherName)
      + '<div class="portal-stats-grid" style="margin-top:24px;">'
        + '<div class="portal-stat-card" style="--stat-color:var(--p-grad,linear-gradient(135deg,#8a2be2,#4f46e5));--stat-bg:rgba(138,43,226,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + classes.length + '</div>'
          + '<div class="stat-card-label">My Classes</div>'
        + '</div>'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#3b82f6,#60a5fa);--stat-bg:rgba(59,130,246,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + subjects.length + '</div>'
          + '<div class="stat-card-label">Subjects</div>'
        + '</div>'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#10b981,#34d399);--stat-bg:rgba(16,185,129,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + lessons.length + '</div>'
          + '<div class="stat-card-label">Lessons Uploaded</div>'
        + '</div>'
        + '<div class="portal-stat-card" style="--stat-color:linear-gradient(135deg,#f59e0b,#d97706);--stat-bg:rgba(245,158,11,0.1)">'
          + '<div class="stat-card-icon"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
          + '<div class="stat-card-value">' + students.length + '</div>'
          + '<div class="stat-card-label">My Students</div>'
        + '</div>'
      + '</div>'
      + '<div class="dashboard-grid-cards" style="margin-top:24px;">'
        + (classes.length > 0 ? classes.slice(0, 4).map(function (c) {
          var _cThumb2 = "background-image:url('" + escHtml(resolveAssetPath('class', c.image || c.thumbnail || c.id || c.name, c.programme || c.programmeType || c.type || '')) + "');background-size:cover;background-position:center;";
          return ''
            + '<div class="class-card">'
              + '<div class="class-card-thumb" style="' + _cThumb2 + '"></div>'
              + '<div class="class-card-content" style="padding:18px;">'
                + '<div class="class-name">' + escHtml(c.name || c.id) + '</div>'
                + '<div class="class-active-badge">Active</div>'
                + '<div class="class-meta-row">'
                  + '<div class="class-meta-item"><i data-lucide="fingerprint" style="width:16px;height:16px;vertical-align:middle;"></i> ' + escHtml(String(c.id || '').toUpperCase()) + '</div>'
                  + '<div class="class-meta-item"><i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i> ' + (c.studentIds || c.students || []).length + ' students</div>'
                + '</div>'
                + '<button class="p-btn p-btn-primary" onclick="NzeruPortalV2.navigateToTab(\'lessons-mgr\')" style="margin-top:10px;width:100%;">View Lessons</button>'
              + '</div>'
            + '</div>';
        }).join('') : ''
          + '<div class="p-card" style="grid-column:span 2;">'
            + '<div class="portal-empty-state">'
              + '<div class="empty-icon"><i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i></div>'
              + '<div class="empty-title">No classes assigned yet</div>'
              + '<div class="empty-sub">The administrator will assign you to classes and subjects. Check back soon.</div>'
            + '</div>'
          + '</div>')
      + '</div>';
    startLiveClock(area);
  }

  
  function listenForRealtimeContentUpdates(callback) {
    if (typeof db === 'undefined' || !db || typeof callback !== 'function') return () => {};
    const currentUser = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
    if (!currentUser) return () => {};

    const unsubs = [];
    try {
      const lessonsUnsub = db.collection('lessons')
        .orderBy('createdAt', 'desc')
        .limit(20)
        .onSnapshot(() => { callback(); }, function(err) { console.warn('[NZERU Lessons] Snapshot error:', err); });
      unsubs.push(lessonsUnsub);
    } catch (_) {}

    return () => { unsubs.forEach(fn => { try { fn(); } catch (_) {} }); };
  }

  
  function initCharts(data) {
    const d = data || {};

    function makeChart(canvasId, type, labels, datasets, options = {}) {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      if (typeof Chart === 'undefined') {
        canvas.parentElement.innerHTML = `<div style="padding:40px;text-align:center;color:var(--p-text-2);font-size:13px;"><i data-lucide="bar-chart-2" style="width:16px;height:16px;vertical-align:middle;"></i> Chart.js not loaded — analytics unavailable.</div>`;
        return;
      }
      
      const existing = Chart.getChart(canvas);
      if (existing) existing.destroy();
      new Chart(canvas, { type, data: { labels, datasets }, options: { responsive: true, maintainAspectRatio: true, ...options } });
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const recentMonths = months.slice(Math.max(0, currentMonth - 5), currentMonth + 1);

    
    makeChart('chartStudentGrowth', 'line', recentMonths, [{
      label: 'Students',
      data: recentMonths.map((_, i) => Math.max(0, (d.students || []).length - (recentMonths.length - 1 - i) * 3)),
      borderColor: '#8a2be2',
      backgroundColor: 'rgba(138,43,226,0.1)',
      tension: 0.4,
      fill: true
    }]);

    
    const apps = d.applications || [];
    makeChart('chartRevenue', 'bar', recentMonths, [{
      label: 'Revenue (MWK)',
      data: recentMonths.map(() => apps.reduce((sum, a) => sum + Number(a.fee || 0), 0) / Math.max(recentMonths.length, 1)),
      backgroundColor: 'rgba(138,43,226,0.7)',
      borderRadius: 6
    }]);

    
    const byProgramme = {};
    apps.forEach(a => {
      const p = a.programme || a.programmeType || 'Other';
      byProgramme[p] = (byProgramme[p] || 0) + 1;
    });
    const progLabels = Object.keys(byProgramme);
    const progData = Object.values(byProgramme);
    makeChart('chartEnrollment', 'doughnut', progLabels.length ? progLabels : ['No data'], [{
      data: progData.length ? progData : [1],
      backgroundColor: ['#8a2be2', '#3b82f6', '#10b981', '#f59e0b', '#ef4444']
    }], { plugins: { legend: { position: 'bottom' } } });
  }

  

  
  function _initNotifDropdown() {
    const notifBtn = document.getElementById('navNotifBtn');
    const notifDropdown = document.getElementById('notifDropdown');
    if (!notifBtn || !notifDropdown || notifBtn.__nzeruBound) return;
    notifBtn.__nzeruBound = true;

    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pw = document.getElementById('navProfileWrapper');
      if (pw) pw.classList.remove('open');
      if (!notifDropdown.classList.contains('open')) history.pushState(null, '');
      notifDropdown.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (!notifDropdown.contains(e.target) && e.target !== notifBtn && !notifBtn.contains(e.target)) {
        notifDropdown.classList.remove('open');
      }
    });

    const markRead = notifDropdown.querySelector('.notif-mark-read');
    if (markRead) {
      markRead.addEventListener('click', async () => {
        const uid = (typeof firebase !== 'undefined' && firebase.auth()?.currentUser)
          ? firebase.auth().currentUser.uid : '';
        notifDropdown.querySelectorAll('.notif-item.unread').forEach(el => {
          const id = el.dataset.id;
          if (id && uid) {
            db.collection('notifications').doc(id)
              .update({ readBy: firebase.firestore.FieldValue.arrayUnion(uid) })
              .catch(() => {});
          }
          el.classList.remove('unread');
        });
        const badge = notifBtn.querySelector('.navbar-badge');
        if (badge) badge.style.display = 'none';
      });
    }

    
    _listenForNotifications(notifBtn, notifDropdown);
  }

  let _notifUnsub = null;
  function _listenForNotifications(notifBtn, notifDropdown) {
    if (typeof db === 'undefined' || !db) return;
    const currentUser = (typeof firebase !== 'undefined' && firebase.auth()?.currentUser)
      ? firebase.auth().currentUser : null;
    if (!currentUser) return;
    const userId = currentUser.uid;

    if (_notifUnsub) { _notifUnsub(); _notifUnsub = null; }

    try {
      _notifUnsub = db.collection('notifications').onSnapshot(snapshot => {
        const listEl = notifDropdown.querySelector('.notif-list');
        if (!listEl) return;

        const userRole = (typeof NzeruAPI !== 'undefined' && NzeruAPI.getCurrentUser)
          ? (NzeruAPI.getCurrentUser()?.role || 'student') : 'student';
        const roleLower = String(userRole).toLowerCase();

        const visibleDocs = snapshot.docs.filter(doc => {
          const data = doc.data() || {};
          const audience = String(data.audience || data.recipientRole || 'user').toLowerCase();
          const targetRole = String(data.targetRole || data.role || '').toLowerCase();
          const recipientId = data.userId || data.recipientId || data.uid || '';
          if (roleLower === 'administrator' || roleLower === 'admin') {
            return audience === 'admin' || audience === 'all' || audience === 'administrator' || recipientId === userId || targetRole === 'administrator';
          }
          if (roleLower === 'teacher') {
            return ['teacher', 'all', 'user'].includes(audience) || targetRole === 'teacher' || recipientId === userId;
          }
          return ['student', 'all', 'user'].includes(audience) || targetRole === 'student' || recipientId === userId;
        });

        const items = visibleDocs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => {
            const aT = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
            const bT = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
            return bT - aT;
          })
          .slice(0, 15);

        const unread = items.filter(item => !(item.readBy || []).includes(userId));
        const badge = notifBtn.querySelector('.navbar-badge');
        if (badge) badge.style.display = unread.length > 0 ? 'block' : 'none';

        if (!items.length) {
          listEl.innerHTML = '<div style="padding:20px;text-align:center;font-size:13px;color:var(--p-text-2)">No notifications.</div>';
          return;
        }

        function _relTime(date) {
          const diff = Math.floor((Date.now() - date.getTime()) / 1000);
          if (diff < 60) return 'Just now';
          if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
          if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
          return Math.floor(diff / 86400) + 'd ago';
        }

        listEl.innerHTML = items.map(item => {
          const isUnread = !(item.readBy || []).includes(userId);
          const timeStr = item.createdAt?.toDate ? _relTime(item.createdAt.toDate()) : '';
          return `
            <div class="notif-item ${isUnread ? 'unread' : ''}" data-id="${escHtml(item.id || '')}">
              ${isUnread ? '<div class="notif-dot"></div>' : '<div style="width:8px;flex-shrink:0;"></div>'}
              <div>
                <div class="notif-text">${escHtml(item.message || item.title || '')}</div>
                <div class="notif-time">${timeStr}</div>
              </div>
            </div>`;
        }).join('');

        listEl.querySelectorAll('.notif-item').forEach(item => {
          item.addEventListener('click', () => {
            const id = item.dataset.id;
            if (id && userId) {
              db.collection('notifications').doc(id)
                .update({ readBy: firebase.firestore.FieldValue.arrayUnion(userId) })
                .catch(() => {});
            }
            item.classList.remove('unread');
          });
        });
      }, function(err) { console.warn('[NZERU Notifications] Snapshot error:', err); });
    } catch (_) {}
  }

  
  function _initNavbarSearch() {
    const input = document.getElementById('portalSearchInput');
    const searchContainer = document.querySelector('.navbar-search');
    if (!input || !searchContainer || input.__nzeruBound) return;
    input.__nzeruBound = true;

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
    const COLLECTION_ICONS = {
      students: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i>', teachers: '<i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i>', classes: '<i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i>', subjects: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>',
      lessons: '<i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i>', applications: '<i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i>', trainings: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i>', invoices: '<i data-lucide="dollar-sign" style="width:16px;height:16px;vertical-align:middle;"></i>', timetables: '<i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i>'
    };

    function renderResults(results) {
      let html = '';
      currentResults = [];
      activeIndex = -1;

      Object.keys(results).forEach(col => {
        const items = results[col];
        if (!items || items.length === 0) return;
        html += `<div class="search-dropdown-group-title">${COLLECTION_LABELS[col] || col}</div>`;
        items.forEach((item) => {
          const globalIdx = currentResults.length;
          currentResults.push(item);
          const title = item.name || item.title || item.studentName || item.fullName || item.invoiceId || 'Item';
          const sub = item.email || item.studentEmail || item.programme || item.programmeType || item.category || item.classId || '';
          const tab = item._tab || 'classes-admin';
          html += `
            <button type="button" class="search-dropdown-item" data-tab="${tab}" data-idx="${globalIdx}">
              <span class="search-dropdown-icon">${item._icon || COLLECTION_ICONS[col] || '<i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i>'}</span>
              <div class="search-dropdown-text">
                <div class="search-dropdown-item-title">${escHtml(String(title))}</div>
                ${sub ? `<div class="search-dropdown-item-sub">${escHtml(String(sub))}</div>` : ''}
              </div>
            </button>`;
        });
      });

      if (currentResults.length === 0) {
        html = '<div class="search-dropdown-no-results">No results found.</div>';
      } else {
        html = `<div class="search-dropdown-group-title" style="padding-bottom:4px;font-size:10px;opacity:0.7;">${currentResults.length} result${currentResults.length !== 1 ? 's' : ''}</div>` + html;
      }
      dropdown.innerHTML = html;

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
      } else if (typeof window.StudentPortal?.loadTab === 'function') {
        window.StudentPortal.loadTab(tab);
      } else if (typeof window.TeacherPortal?.loadTab === 'function') {
        window.TeacherPortal.loadTab(tab);
      } else if (typeof window.ProfessionalPortal?.loadTab === 'function') {
        window.ProfessionalPortal.loadTab(tab);
      } else if (typeof window.loadTab === 'function') {
        window.loadTab(tab);
      } else if (typeof window.NzeruPortalV2?.navigateToTab === 'function') {
        window.NzeruPortalV2.navigateToTab(tab);
      }

      navigateToTab(tab);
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
      dropdown.innerHTML = '<div class="search-dropdown-loading">Searching…</div>';

      debounceTimer = setTimeout(() => {
        try {
          if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.globalSearch === 'function') {
            const results = NzeruAPI.globalSearch(q, role);
            renderResults(results);
          } else {
            dropdown.innerHTML = '<div class="search-dropdown-no-results">Search unavailable.</div>';
          }
        } catch (err) {
          dropdown.innerHTML = '<div class="search-dropdown-no-results">Search error.</div>';
        }
      }, 250);
    });

    input.addEventListener('keydown', (e) => {
      const items = dropdown.querySelectorAll('.search-dropdown-item');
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

  
  function _initMobileSearch() {
    const mobileSearchBtn = document.getElementById('mobileSearchBtn');
    if (!mobileSearchBtn || mobileSearchBtn.__nzeruBound) return;
    mobileSearchBtn.__nzeruBound = true;

    function detectRole() {
      var path = window.location.pathname.toLowerCase();
      if (path.includes('/admin')) return 'administrator';
      if (path.includes('/teacher')) return 'teacher';
      if (path.includes('/professional')) return 'professional';
      return 'student';
    }
    const role = detectRole();

    const COLLECTION_LABELS = {
      students: 'Students', teachers: 'Teachers', classes: 'Classes',
      subjects: 'Subjects', lessons: 'Lessons', applications: 'Applications',
      trainings: 'Trainings', invoices: 'Invoices', timetables: 'Timetable'
    };
    const COLLECTION_ICONS = {
      students: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i>', teachers: '<i data-lucide="user-check" style="width:16px;height:16px;vertical-align:middle;"></i>', classes: '<i data-lucide="building" style="width:16px;height:16px;vertical-align:middle;"></i>', subjects: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>',
      lessons: '<i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i>', applications: '<i data-lucide="clipboard-list" style="width:16px;height:16px;vertical-align:middle;"></i>', trainings: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i>', invoices: '<i data-lucide="dollar-sign" style="width:16px;height:16px;vertical-align:middle;"></i>', timetables: '<i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i>'
    };

    mobileSearchBtn.addEventListener('click', () => {
      const overlay = document.getElementById('mobileSearchOverlay');
      if (overlay) {
        history.pushState(null, '');
        overlay.classList.add('open');
        const input = overlay.querySelector('#mobileSearchInput');
        if (input) setTimeout(() => input.focus(), 100);
      }
    });

    const overlay = document.getElementById('mobileSearchOverlay');
    if (!overlay) return;

    const closeBtn = overlay.querySelector('#mobileSearchClose');
    const input = overlay.querySelector('#mobileSearchInput');
    const resultsContainer = overlay.querySelector('#mobileSearchResults');
    if (!closeBtn || !input || !resultsContainer) return;

    closeBtn.addEventListener('click', () => {
      overlay.classList.remove('open');
      input.value = '';
      resultsContainer.innerHTML = '';
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('open');
        input.value = '';
        resultsContainer.innerHTML = '';
      }
    });

    let debounceTimer;
    let mobileCurrentResults = [];

    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(debounceTimer);

      if (q.length < 2) {
        resultsContainer.innerHTML = '';
        mobileCurrentResults = [];
        return;
      }

      resultsContainer.innerHTML = '<div class="search-dropdown-loading">Searching…</div>';

      debounceTimer = setTimeout(() => {
        try {
          if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.globalSearch === 'function') {
            const results = NzeruAPI.globalSearch(q, role);
            _renderMobileResults(results, resultsContainer);
          } else {
            resultsContainer.innerHTML = '<div class="search-dropdown-no-results">Search unavailable.</div>';
          }
        } catch (err) {
          resultsContainer.innerHTML = '<div class="search-dropdown-no-results">Search error.</div>';
        }
      }, 250);
    });

    function _renderMobileResults(results, container) {
      let html = '';
      mobileCurrentResults = [];

      Object.keys(results).forEach(col => {
        const items = results[col];
        if (!items || items.length === 0) return;
        html += `<div class="search-dropdown-group-title">${COLLECTION_LABELS[col] || col}</div>`;
        items.forEach((item) => {
          const idx = mobileCurrentResults.length;
          mobileCurrentResults.push(item);
          const title = item.name || item.title || item.studentName || item.fullName || item.invoiceId || 'Item';
          const sub = item.email || item.studentEmail || item.programme || item.programmeType || item.category || item.classId || '';
          const tab = item._tab || 'classes-admin';
          html += `
            <button type="button" class="search-dropdown-item mobile-search-item" data-tab="${tab}" data-idx="${idx}">
              <span class="search-dropdown-icon">${item._icon || COLLECTION_ICONS[col] || '<i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i>'}</span>
              <div class="search-dropdown-text">
                <div class="search-dropdown-item-title">${escHtml(String(title))}</div>
                ${sub ? `<div class="search-dropdown-item-sub">${escHtml(String(sub))}</div>` : ''}
              </div>
            </button>`;
        });
      });

      if (mobileCurrentResults.length === 0) {
        html = '<div class="search-dropdown-no-results">No results found.</div>';
      }
      container.innerHTML = html;

      container.querySelectorAll('.mobile-search-item').forEach(el => {
        el.addEventListener('click', () => {
          const idx = parseInt(el.dataset.idx);
          const item = mobileCurrentResults[idx];
          if (!item) return;
          const tab = item._tab || 'classes-admin';

          if (typeof window.AdminPortal?.loadTab === 'function') window.AdminPortal.loadTab(tab);
          else if (typeof window.StudentPortal?.loadTab === 'function') window.StudentPortal.loadTab(tab);
          else if (typeof window.TeacherPortal?.loadTab === 'function') window.TeacherPortal.loadTab(tab);
          else if (typeof window.ProfessionalPortal?.loadTab === 'function') window.ProfessionalPortal.loadTab(tab);
          else if (typeof window.loadTab === 'function') window.loadTab(tab);

          navigateToTab(tab);
          overlay.classList.remove('open');
          input.value = '';
          container.innerHTML = '';
        });
      });
    }
  }

  function initPortalShellUI() {
    
    const savedTheme = localStorage.getItem('nzeru_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const SVG_MOON = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    const SVG_SUN  = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
    function syncThemeIcons(theme) {
      document.querySelectorAll('#themeToggle .theme-toggle-icon, .theme-toggle-icon').forEach(icon => {
        icon.innerHTML = theme === 'dark' ? SVG_SUN : SVG_MOON;
      });
    }

    syncThemeIcons(savedTheme);

    
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn && !themeBtn.__nzeruBound) {
      themeBtn.__nzeruBound = true;
      themeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('nzeru_theme', next);
        syncThemeIcons(next);
      });
    }

    
    const profileBtn = document.getElementById('navProfileBtn');
    const profileDropdown = document.getElementById('navProfileDropdown');
    const profileWrapper = document.getElementById('navProfileWrapper');

    if (profileBtn && profileWrapper && !profileBtn.__nzeruBound) {
      profileBtn.__nzeruBound = true;
      profileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = profileWrapper.classList.contains('open');
        if (isOpen) {
          profileWrapper.classList.remove('open');
          if (profileDropdown) profileDropdown.style.display = 'none';
        } else {
          history.pushState(null, '');
          profileWrapper.classList.add('open');
          if (profileDropdown) profileDropdown.style.display = 'block';
        }
      });

      document.addEventListener('click', (e) => {
        if (profileWrapper && !profileWrapper.contains(e.target)) {
          profileWrapper.classList.remove('open');
          if (profileDropdown) profileDropdown.style.display = 'none';
        }
      });
    }

    
    var toggleBtn = document.getElementById('navbarToggle');
    var sidePanel = document.getElementById('portalSidebar');
    var sideOverlay = document.getElementById('sidebarOverlay');
    var portalRoot = document.getElementById('dashboardSection') || document.getElementById('portalRoot');

    function _isMobile() { return window.innerWidth <= 900; }

    function _setSidebarCollapsed(collapsed) {
      if (!portalRoot) return;
      if (_isMobile()) return;
      portalRoot.classList.toggle('sidebar-collapsed', collapsed);
      if (sidePanel) sidePanel.classList.toggle('sidebar-collapsed', collapsed);
      localStorage.setItem('nzeru_sidebar_collapsed', collapsed ? '1' : '0');
    }

    function _toggleSidebar() {
      if (_isMobile()) {
        var open = sidePanel && sidePanel.classList.contains('mobile-open');
        if (!open) history.pushState(null, '');
        if (sidePanel) sidePanel.classList.toggle('mobile-open', !open);
        if (sideOverlay) sideOverlay.classList.toggle('active', !open);
        document.body.style.overflow = open ? '' : 'hidden';
      } else {
        var collapsed = portalRoot && portalRoot.classList.contains('sidebar-collapsed');
        _setSidebarCollapsed(!collapsed);
      }
    }

    function _closeMobileSidebar() {
      if (sidePanel) sidePanel.classList.remove('mobile-open');
      if (sideOverlay) sideOverlay.classList.remove('active');
      document.body.style.overflow = '';
    }

    
    if (!_isMobile() && localStorage.getItem('nzeru_sidebar_collapsed') === '1') {
      _setSidebarCollapsed(true);
    }

    if (toggleBtn && !toggleBtn.__nzeruBound) {
      toggleBtn.__nzeruBound = true;
      toggleBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        _toggleSidebar();
      });

      if (sideOverlay) {
        sideOverlay.addEventListener('click', _closeMobileSidebar);
      }

      
      document.querySelectorAll('.sidebar-nav-item').forEach(function(item) {
        item.addEventListener('click', function() {
          if (_isMobile()) _closeMobileSidebar();
        });
      });

      
      var _resizeTimer;
      window.addEventListener('resize', function() {
        clearTimeout(_resizeTimer);
        _resizeTimer = setTimeout(function() {
          if (!_isMobile()) {
            _closeMobileSidebar();
            var saved = localStorage.getItem('nzeru_sidebar_collapsed') === '1';
            if (portalRoot) portalRoot.classList.toggle('sidebar-collapsed', saved);
          }
        }, 150);
      });
    }

    
    _initNavbarSearch();

    
    _initMobileSearch();

    
    _initNotifDropdown();

    
    var sidePanelOverlayEl = document.getElementById('sidePanelOverlay');
    if (sidePanelOverlayEl && !sidePanelOverlayEl.__nzeruBound) {
      sidePanelOverlayEl.__nzeruBound = true;
      sidePanelOverlayEl.addEventListener('click', function () {
        document.querySelectorAll('.side-panel.open').forEach(function (p) { p.classList.remove('open'); });
        sidePanelOverlayEl.classList.remove('open');
        document.body.style.overflow = '';
      });
    }

    
    const logoutBtns = Array.from(new Set([
      document.getElementById('portalLogoutBtn'),
      document.getElementById('dropdownLogoutBtn'),
      ...Array.from(document.querySelectorAll('.sidebar-logout-btn, #dropdownLogoutBtn, #portalLogoutBtn'))
    ])).filter(Boolean);

    logoutBtns.forEach(btn => {
      if (!btn.__nzeruBound) {
        btn.__nzeruBound = true;
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            if (typeof window.NzeruAuthModule !== 'undefined' && window.NzeruAuthModule.signOutUser) {
              await window.NzeruAuthModule.signOutUser();
            } else if (typeof firebase !== 'undefined' && firebase.auth) {
              await firebase.auth().signOut().catch(() => {});
            }
          } catch (err) {
          }
          const loginPath = (typeof window.NzeruRouter !== 'undefined' && window.NzeruRouter.getLoginPath)
            ? window.NzeruRouter.getLoginPath()
            : '../../../pages/login.html';
          window.location.href = loginPath;
        });
      }
    });
  }

  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortalShellUI);
  } else {
    initPortalShellUI();
  }
  setTimeout(initPortalShellUI, 500);

  
  function navigateToTab(tabId) {
    const btn = document.querySelector(`.sidebar-nav-item[data-tab="${tabId}"]`);
    if (btn) btn.click();
  }

  function populateUserInitials(userName, userEmail) {
    const userInit = initials(userName || userEmail || 'User');
    const navInitials = document.querySelector('.navbar-profile-initials');
    const sidebarInitials = document.querySelector('.sidebar-user-initials');
    if (navInitials) navInitials.textContent = userInit;
    if (sidebarInitials) sidebarInitials.textContent = userInit;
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

  function _nzCloseAllPanels() {
    var closed = false;
    var modal = document.getElementById('nzeruDynamicModalBackdrop');
    if (modal) { modal.remove(); closed = true; }
    var ms = document.getElementById('mobileSearchOverlay');
    if (ms && ms.classList.contains('open')) {
      ms.classList.remove('open');
      var inp = ms.querySelector('#mobileSearchInput');
      var res = ms.querySelector('#mobileSearchResults');
      if (inp) inp.value = '';
      if (res) res.innerHTML = '';
      closed = true;
    }
    var s = document.getElementById('portalSidebar');
    var so = document.getElementById('sidebarOverlay');
    if (s && s.classList.contains('mobile-open')) {
      s.classList.remove('mobile-open');
      if (so) so.classList.remove('active');
      document.body.style.overflow = '';
      closed = true;
    }
    var nd = document.getElementById('notifDropdown');
    if (nd && nd.classList.contains('open')) { nd.classList.remove('open'); closed = true; }
    var pw = document.getElementById('navProfileWrapper');
    if (pw && pw.classList.contains('open')) {
      pw.classList.remove('open');
      var pd = document.getElementById('navProfileDropdown');
      if (pd) pd.style.display = 'none';
      closed = true;
    }
    var spo = document.getElementById('sidePanelOverlay');
    if (spo && spo.classList.contains('open')) {
      spo.classList.remove('open');
      document.querySelectorAll('.side-panel.open').forEach(function (p) { p.classList.remove('open'); });
      document.body.style.overflow = '';
      closed = true;
    }
    return closed;
  }

  window.addEventListener('popstate', function () {
    if (_nzCloseAllPanels()) {
      history.pushState(null, '');
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !/^(input|textarea|select)$/i.test(e.target.tagName)) {
      if (!_nzCloseAllPanels()) {
        window.history.back();
      }
    }
  });

  window.NzeruPortalV2 = window.NzeruPortalV2 || {};
  
  Object.assign(window.NzeruPortalV2, {
    navigateToTab,
    populateUserInitials,
    readHashTab,
    setHashTab,
    buildAdminDashboardHome,
    buildStudentDashboardHome,
    buildTeacherDashboardHome,
    listenForRealtimeContentUpdates,
    initCharts,
    initPortalShellUI,
    startLiveClock: startLiveClock,
    buildGreetingBannerHTML: buildGreetingBannerHTML,
    getTimePeriod: getTimePeriod,
    getLanguageOfDay: getLanguageOfDay,
    getGreetingTranslation: getGreetingTranslation,
    getSupportingMessage: getSupportingMessage,
    getMainGreeting: getMainGreeting,
    getNextLanguage: getNextLanguage
  });

  
  window.loadTabOriginal = loadTabOriginal;
  window.resolveAssetPath = resolveAssetPath;
  window.NzeruUIHelpers = {
    escHtml,
    initials,
    readableStatus,
    resolveAssetPath,
    showModal,
    openApplicationDetails,
    downloadInvoicePDF,
    refreshActiveTab,
    setClassFilter,
    clearClassFilter,
    bindClassSetupForm,
    bindDynamicEvents,
    initPortalShellUI
  };

  window.NzeruPortalUI = {
    openStudentInvoiceDetail,
    printStudentInvoice,
    printInvoiceObj: printStudentInvoice,
    openAdminInvoiceDetail,
    openStudentProfileModal,
    showModal,
    escHtml
  };
})();

