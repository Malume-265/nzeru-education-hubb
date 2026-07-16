const $ = (selector, scope = document) => (scope || document).querySelector(selector);
const $$ = (selector, scope = document) => Array.from((scope || document).querySelectorAll(selector));

// Lightweight search suggestion helper (resilient fallback)
function setupSearch(inputSelector, suggSelector) {
  const inputEl = document.querySelector(inputSelector);
  const suggsEl = document.querySelector(suggSelector);
  if (!inputEl || !suggsEl) return;

  let debounceTimer = null;

  const performSearch = () => {
    const q = inputEl.value.trim();
    if (!q) return;
    // default action: navigate to professional development with query
    window.location.href = `pages/professional-development.html?search=${encodeURIComponent(q)}`;
  };

  inputEl.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const q = inputEl.value.trim();
      if (!q) {
        suggsEl.classList.remove('show');
        suggsEl.innerHTML = '';
        return;
      }
      // Simple suggestion UI (non-exhaustive). Replace with real suggestions if available.
      suggsEl.innerHTML = `
        <a href="pages/professional-development.html?search=${encodeURIComponent(q)}">Search for "${q}"</a>
      `;
      suggsEl.classList.add('show');
    }, 200);
  });

  inputEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      performSearch();
    }
  });

  const searchIconEl = inputEl.parentElement ? inputEl.parentElement.querySelector('.search-icon') : null;
  if (searchIconEl) {
    searchIconEl.style.cursor = 'pointer';
    searchIconEl.removeAttribute('aria-hidden');
    searchIconEl.addEventListener('click', performSearch);
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.search-wrap')) {
      suggsEl.classList.remove('show');
    }
  });
}

setupSearch('#siteSearch', '#suggestions');
setupSearch('#heroSearch', '#heroSuggestions');

const setupCategoryChips = () => {
  const chips = $$('.category-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const term = chip.dataset.term;
      const heroSearch = $('#heroSearch');
      if (heroSearch) {
        heroSearch.value = term;
        heroSearch.dispatchEvent(new Event('input'));
        heroSearch.focus();
      }
    });
  });
};
setupCategoryChips();

// Scroll reveal animations removed.

$$('.filter').forEach((button) => {
  button.addEventListener('click', () => {
    $$('.filter').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    const selected = button.dataset.filter;
    $$('.training-card').forEach((card) => {
      card.style.display = selected === 'all' || card.dataset.category === selected ? 'grid' : 'none';
    });
  });
});

const isInPagesFolder = window.location.pathname.includes('/pages/');
const rootPathPrefix = isInPagesFolder ? '../' : '';
const pagePathPrefix = isInPagesFolder ? '' : 'pages/';

const subjectIcons = {
  'Mathematics': 'assets/images/icons/open-book.png',
  'Additional Mathematics': 'assets/images/icons/open-book.png',
  'Biology': 'assets/images/icons/open-book.png',
  'Physics': 'assets/images/icons/targeting.png',
  'Chemistry': 'assets/images/icons/checked.png',
  'English': 'assets/images/icons/open-book.png',
  'Geography': 'assets/images/icons/pin.png',
  'Agriculture': 'assets/images/icons/mountain.png',
  'History': 'assets/images/icons/folder.png',
  'Computer Studies': 'assets/images/icons/laptop.png',
  'Chichewa': 'assets/images/icons/graduation-hat.png',
  'ICT': 'assets/images/icons/laptop.png',
  'Psychology': 'assets/images/icons/targeting.png',
  'Economics': 'assets/images/icons/money.png',
  'Social Studies': 'assets/images/icons/graduation-cap.png',
  'Bible Knowledge': 'assets/images/icons/open-book.png',
  'French': 'assets/images/icons/open-book.png'
};
const subjects = {
  msce: ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'English', 'Geography', 'Agriculture', 'History', 'Computer Studies', 'Chichewa'],
  igsce: ['Mathematics', 'Additional Mathematics', 'Physics', 'Chemistry', 'ICT', 'Psychology', 'Economics', 'English', 'Geography']
};
Object.entries(subjects).forEach(([key, list]) => {
  const panel = document.getElementById(key);
  if (!panel) return;
  panel.innerHTML = list.map((subject) => `
    <article class="subject-card">
      <div class="subject-icon"><img src="${rootPathPrefix}${subjectIcons[subject] || 'assets/images/icons/open-book.png'}" alt=""></div>
      <h3>${subject}</h3>
      <p>Interactive online ${subject} lessons with assignments, feedback, and exam-focused support.</p>
      <a class="btn solid" href="${pagePathPrefix}register-msce-igsce.html" style="margin-top:14px;">Enroll Now</a>
    </article>
  `).join('');
});
$$('.tab').forEach((button) => {
  button.addEventListener('click', () => {
    $$('.tab').forEach((tab) => tab.classList.remove('active'));
    $$('.tab-panel').forEach((panel) => panel.classList.remove('active'));
    button.classList.add('active');
    document.getElementById(button.dataset.tab)?.classList.add('active');
  });
});

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting || entry.target.dataset.done) return;
    entry.target.dataset.done = 'true';
    const target = Number(entry.target.dataset.count);
    let current = 0;
    const step = Math.max(1, Math.ceil(target / 60));
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      entry.target.textContent = current.toLocaleString();
    }, 24);
  });
}, { threshold: 0.4 });
$$('[data-count]').forEach((counter) => counterObserver.observe(counter));

const schoolForm = $('#schoolRegistrationForm');
const professionalForm = $('#professionalRegistrationForm');
const schoolSubjectOptions = [
  'Mathematics', 'English', 'Biology', 'Chemistry', 'Physics', 'Agriculture',
  'Geography', 'History', 'Computer Science', 'Business Studies', 'Additional Mathematics', 'Chichewa',
  'Bible Knowledge', 'Social Studies', 'French'
];
const msceSubjectOptions = [
  'Mathematics', 'English', 'Biology', 'Chemistry', 'Physics', 'Agriculture',
  'Geography', 'History', 'Computer Studies', 'Chichewa', 'Social Studies', 'Bible Knowledge'
];

const formatMoney = (amount) => `MWK ${Number(amount || 0).toLocaleString('en-US')}`;
const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;'
}[char]));

function documentShell(title, body) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${escapeHtml(title)}</title>
      <style>
        body{font-family:Arial,sans-serif;color:#222;margin:0;padding:34px;background:#fff}
        .doc{max-width:850px;margin:auto}
        .top{display:flex;justify-content:space-between;gap:24px;border-bottom:4px solid #230340;padding-bottom:18px;margin-bottom:24px}
        .logo{width:64px;height:64px;border:4px solid #7541ff;border-radius:0 0 20px 20px;display:grid;place-items:center;color:#7541ff;font-weight:800;font-size:30px}
        h1{color:#230340;margin:0 0 6px;font-size:30px}
        h2{color:#230340;margin-top:26px}
        p{line-height:1.5}
        table{width:100%;border-collapse:collapse;margin:16px 0}
        th,td{border:1px solid #ddd;padding:10px;text-align:left;vertical-align:top}
        th{background:#f2e9ff;color:#4d2188}
        .meta{text-align:right}
        .total-row td{font-weight:700}
        .note{background:#f7f2ff;padding:14px;border-left:4px solid #230340}
        .actions{margin-top:22px}
        button{background:#230340;color:#fff;border:0;border-radius:999px;padding:12px 24px;font-weight:700}
        @media print{.actions{display:none}body{padding:0}.doc{max-width:none}}
      </style>
    </head>
    <body>
      <div class="doc">${body}<div class="actions"><button onclick="window.print()">Save / Print PDF</button></div></div>
    </body>
    </html>
  `;
}

function openPrintableDocument(title, body) {
  const docWindow = window.open('', '_blank');
  if (!docWindow) {
    alert('Please allow pop-ups so the document can open.');
    return;
  }
  docWindow.document.open();
  docWindow.document.write(documentShell(title, body));
  docWindow.document.close();
}

function showDocumentPreview(title, body) {
  const modal = document.getElementById('documentPreviewModal');
  const frame = document.getElementById('documentPreviewFrame');
  if (!modal || !frame) return;
  frame.srcdoc = documentShell(title, body);
  modal.classList.add('show');
}

function closeDocumentPreview() {
  document.getElementById('documentPreviewModal')?.classList.remove('show');
}

function generateTrackingNumber(prefix = 'NZR') {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${datePart}-${randomPart}`;
}

/* =========================================================
   REGISTRATION BACKEND (Google Apps Script)
   Deploy backend/Code.gs as a Web App (see the setup notes at
   the top of that file), then paste the deployed URL below.
   Until this is set, submissions fall back to the mailto: flow.
   ========================================================= */
const NZERU_BACKEND_URL = 'PASTE_YOUR_DEPLOYED_APPS_SCRIPT_URL_HERE';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result); // "data:<mime>;base64,<data>"
    reader.onerror = () => reject(new Error('Could not read the uploaded file.'));
    reader.readAsDataURL(file);
  });
}

function sendToNzeruBackend(payload) {
  if (!NZERU_BACKEND_URL || NZERU_BACKEND_URL.includes('PASTE_YOUR_DEPLOYED')) {
    return Promise.reject(new Error('Backend URL not configured yet.'));
  }
  // Content-Type: text/plain keeps this a "simple request" so the browser
  // skips a CORS preflight (Apps Script web apps don't handle OPTIONS well).
  return fetch(NZERU_BACKEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  })
    .then((res) => res.json())
    .then((data) => {
      if (!data.success) throw new Error(data.message || 'Submission failed.');
      return data;
    });
}

function collectFormValues(form) {
  if (!form) return {};
  const formData = new FormData(form);
  const values = Object.fromEntries(formData.entries());
  return values;
}

function updateProgress(form) {
  const steps = [...form.querySelectorAll('.form-step')];
  const currentStep = Number(form.dataset.currentStep || 0);
  const stepPills = form.closest('.registration-shell')?.querySelectorAll('.step-pill');
  stepPills?.forEach((pill, index) => {
    pill.classList.toggle('active', index === currentStep);
    pill.classList.toggle('completed', index < currentStep);
  });
  steps.forEach((step, index) => {
    step.classList.toggle('active', index === currentStep);
  });
}

function goToStep(form, stepIndex) {
  const totalSteps = form.querySelectorAll('.form-step').length;
  const safeIndex = Math.max(0, Math.min(totalSteps - 1, Number(stepIndex || 0)));
  form.dataset.currentStep = safeIndex;
  updateProgress(form);
  form.closest('.registration-shell')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  saveDraft(form, form.id === 'schoolRegistrationForm' ? 'nzeruSchoolDraft' : 'nzeruProfessionalDraft');
}

function validateStep(form, stepIndex) {
  const step = form.querySelector(`.form-step[data-step="${stepIndex}"]`);
  if (!step) return true;
  const requiredFields = step.querySelectorAll('[required]');
  let isValid = true;
  requiredFields.forEach((field) => {
    if (field.type === 'checkbox') {
      if (!field.checked) isValid = false;
    } else if (field.type === 'radio') {
      const group = step.querySelectorAll(`input[name="${field.name}"]`);
      const hasSelection = [...group].some((radio) => radio.checked);
      if (!hasSelection) isValid = false;
    } else if (!field.value.trim()) {
      isValid = false;
    }
  });
  if (stepIndex === 4 && form.id === 'schoolRegistrationForm') {
    const programme = form.querySelector('input[name="programme"]:checked')?.value || '';
    if (programme.includes('IGSCE')) {
      const level = form.querySelector('select[name="igsceLevel"]')?.value;
      if (!level) {
        alert('Please select the level you are applying for.');
        return false;
      }
    }
    const comp = getSelectedCompulsorySubjects(form);
    if (comp.length !== 6) {
      alert('Please select exactly 6 compulsory subjects.');
      return false;
    }
  }
  if (!isValid) {
    alert('Please complete the required fields before continuing.');
  }
  return isValid;
}

const calculateSchoolFee = (compulsoryCount, extraCount) => 30000 + (extraCount * 10000);
const calculateProfessionalFee = (course) => 50000;

function getSelectedCompulsorySubjects(form) {
  const picker = form.querySelector('#compulsorySubjectsPicker');
  if (!picker) return [];
  const selectedOptions = picker.querySelectorAll('.subject-option.selected');
  return Array.from(selectedOptions).map(opt => opt.dataset.subject);
}

function getSelectedExtraSubjects(form) {
  const picker = form.querySelector('#extraSubjectsPicker');
  if (!picker) return [];
  const selectedOptions = picker.querySelectorAll('.subject-option.selected');
  return Array.from(selectedOptions).map(opt => opt.dataset.subject);
}

function getSelectedSubjects(form) {
  return [...getSelectedCompulsorySubjects(form), ...getSelectedExtraSubjects(form)];
}

function saveDraft(form, key) {
  if (!form) return;
  try {
    const values = collectFormValues(form);
    if (values.professionalReceipt) delete values.professionalReceipt;
    if (values.schoolReceipt) delete values.schoolReceipt;
    localStorage.setItem(key, JSON.stringify({
      currentStep: form.dataset.currentStep || 0,
      values: values
    }));
  } catch (e) {
    console.warn('Failed to save draft:', e);
  }
}

const setupDragDrop = (zone, fileInput, previewContainer, onUploadSuccess) => {
  if (!zone || !fileInput) return;

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
    zone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
  });

  ['dragenter', 'dragover'].forEach((eventName) => {
    zone.addEventListener(eventName, () => {
      zone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    zone.addEventListener(eventName, () => {
      zone.classList.remove('dragover');
    }, false);
  });

  zone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    fileInput.files = files;
    handleFileUpload(files, previewContainer, fileInput, onUploadSuccess);
  }, false);

  fileInput.addEventListener('change', () => {
    handleFileUpload(fileInput.files, previewContainer, fileInput, onUploadSuccess);
  });

  zone.addEventListener('click', () => fileInput.click());
};

const handleFileUpload = (files, preview, input, onUploadSuccess) => {
  if (!files.length) return;
  const file = files[0];
  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
  
  if (!allowedTypes.includes(file.type)) {
    alert('Please upload a PNG, JPG, or PDF file.');
    input.value = '';
    return;
  }

  if (preview) {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.innerHTML = `<img src="${e.target.result}" alt="Receipt preview" style="max-width:200px;max-height:200px;border-radius:8px;">`;
      };
      reader.readAsDataURL(file);
    } else {
      preview.innerHTML = `<div style="padding:12px;background:#f2e9ff;border-radius:8px;text-align:center;">📄 PDF uploaded: ${file.name}</div>`;
    }
  }

  if (onUploadSuccess) {
    onUploadSuccess();
  }
};

function renderSchoolSummary(form) {
  const values = collectFormValues(form);
  const selectedSubjects = getSelectedSubjects(form);
  const compulsorySubjects = getSelectedCompulsorySubjects(form);
  const extraSubjects = getSelectedExtraSubjects(form);
  
  const programme = form.querySelector('input[name="programme"]:checked')?.value || 'Not selected';
  const fee = calculateSchoolFee(compulsorySubjects.length, extraSubjects.length);
  
  const compListText = compulsorySubjects.length > 0 ? compulsorySubjects.join(', ') : 'None';
  const extraListText = extraSubjects.length > 0 ? extraSubjects.join(', ') : 'None';
  
  const breakdownLines = [];
  breakdownLines.push(`6 Compulsory Subjects: ${compListText} (${formatMoney(30000)}/month)`);
  if (extraSubjects.length > 0) {
    breakdownLines.push(`${extraSubjects.length} Extra Subject(s): ${extraListText} (+${formatMoney(extraSubjects.length * 10000)}/month)`);
  }
  
  const feeBreakdownHtml = breakdownLines.map(line => `<div>${escapeHtml(line)}</div>`).join('');
  
  const summary = `
    <h3>Application Summary</h3>
    <div class="summary-row"><span>Applicant</span><span class="fee-value">${escapeHtml(values.studentName || 'Pending')}</span></div>
    <div class="summary-row"><span>Programme</span><span>${escapeHtml(programme)}</span></div>
    <div class="summary-row"><span>Guardian</span><span>${escapeHtml(values.guardianName || 'Pending')}</span></div>
    <div class="summary-row"><span>Compulsory Subjects</span><span>${compulsorySubjects.length} of 6 selected</span></div>
    <div class="summary-row"><span>Extra Subjects</span><span>${extraSubjects.length} selected</span></div>
    <div class="summary-row"><span>Fee Breakdown</span><span style="font-size:12px;opacity:.85;text-align:right;">${feeBreakdownHtml}</span></div>
    <div class="summary-row"><span>Monthly Fee</span><span class="fee-value">${formatMoney(fee)}</span></div>
  `;
  const schoolFeeSummaryEl = document.getElementById('schoolFeeSummary');
  if (schoolFeeSummaryEl) schoolFeeSummaryEl.innerHTML = summary;
  const schoolFinalSummaryEl = document.getElementById('schoolFinalSummary');
  if (schoolFinalSummaryEl) schoolFinalSummaryEl.innerHTML = summary;
  const schoolSuccessSummaryEl = document.getElementById('schoolSuccessSummary');
  if (schoolSuccessSummaryEl) schoolSuccessSummaryEl.innerHTML = `<h3>Application Submitted</h3><div class="summary-row"><span>Reference</span><span class="fee-value">Pending</span></div>`;
  return { values, selectedSubjects, compulsorySubjects, extraSubjects, fee, programme };
}

function renderProfessionalSummary(form) {
  const values = collectFormValues(form);
  const course = values.course || 'Not selected';
  const fee = calculateProfessionalFee(course);
  const summary = `
    <h3>Application Summary</h3>
    <div class="summary-row"><span>Applicant</span><span class="fee-value">${escapeHtml(values.fullName || 'Pending')}</span></div>
    <div class="summary-row"><span>Course</span><span>${escapeHtml(course)}</span></div>
    <div class="summary-row"><span>Residence</span><span>${escapeHtml(values.residence || 'Pending')}</span></div>
    <div class="summary-row"><span>Monthly Fee</span><span class="fee-value">${formatMoney(fee)}</span></div>
  `;
  const professionalFeeSummaryEl = document.getElementById('professionalFeeSummary');
  if (professionalFeeSummaryEl) professionalFeeSummaryEl.innerHTML = summary;
  const professionalFinalSummaryEl = document.getElementById('professionalFinalSummary');
  if (professionalFinalSummaryEl) professionalFinalSummaryEl.innerHTML = summary;
  const professionalSuccessSummaryEl = document.getElementById('professionalSuccessSummary');
  if (professionalSuccessSummaryEl) professionalSuccessSummaryEl.innerHTML = `<h3>Application Submitted</h3><div class="summary-row"><span>Reference</span><span class="fee-value">Pending</span></div>`;
  return { values, fee, course };
}

function buildSchoolApplicationDocument(data) {
  const issueDate = new Date().toLocaleDateString('en-GB');
  const compList = data.compulsorySubjects || [];
  const extraList = data.extraSubjects || [];
  const fee = calculateSchoolFee(compList.length, extraList.length);
  return `
    <div class="top">
      <div>
        <div class="logo">N</div>
        <h1>Application Form</h1>
        <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733<br>nzerueducationhub@gmail.com</p>
      </div>
      <div class="meta"><p><strong>Application No:</strong> ${escapeHtml(data.applicationNumber)}<br><strong>Date:</strong> ${escapeHtml(issueDate)}</p></div>
    </div>
    <h2>Student Details</h2>
    <p><strong>Name:</strong> ${escapeHtml(data.studentName || 'Pending')}<br><strong>Gender:</strong> ${escapeHtml(data.studentGender || 'Pending')}<br><strong>District:</strong> ${escapeHtml(data.studentDistrict || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(data.studentPhone || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(data.studentEmail || 'Pending')}</p>
    <h2>Guardian Details</h2>
    <p><strong>Name:</strong> ${escapeHtml(data.guardianName || 'Pending')}<br><strong>Relationship:</strong> ${escapeHtml(data.guardianRelationship || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(data.guardianPhone || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(data.guardianEmail || 'Pending')}</p>
    <h2>Programme & Subjects</h2>
  `;
}

/* =========================================================
   LIVE INVOICE RENDERING — SCHOOL
   ========================================================= */

function renderSchoolInvoice(form) {
  const values = collectFormValues(form);
  const compulsorySubjects = getSelectedCompulsorySubjects(form);
  const extraSubjects = getSelectedExtraSubjects(form);
  const programme = form.querySelector('input[name="programme"]:checked')?.value || 'Not selected';
  const fee = calculateSchoolFee(compulsorySubjects.length, extraSubjects.length);

  // Update live fee badge in subject step
  const liveFeeEl = document.getElementById('schoolLiveFee');
  if (liveFeeEl) liveFeeEl.textContent = formatMoney(fee);

  // Build invoice body
  const invoiceBody = document.getElementById('schoolInvoiceBody');
  const invoiceTotal = document.getElementById('schoolInvoiceTotal');

  if (invoiceBody) {
    const compText = compulsorySubjects.length > 0 ? compulsorySubjects.join(', ') : 'Not yet selected';
    let rows = `
      <div class="invoice-line">
        <span class="invoice-line-label">Applicant</span>
        <span class="invoice-line-value">${escapeHtml(values.studentName || '—')}</span>
      </div>
      <div class="invoice-line">
        <span class="invoice-line-label">Programme</span>
        <span class="invoice-line-value">${escapeHtml(programme)}</span>
      </div>
      <div class="invoice-line">
        <div class="invoice-line-label">6 Compulsory Subjects<br><small style="font-weight:400;color:#9580b5;">${escapeHtml(compText)}</small></div>
        <span class="invoice-line-value">${formatMoney(30000)}/mo</span>
      </div>
    `;
    if (extraSubjects.length > 0) {
      rows += `
        <div class="invoice-line">
          <div class="invoice-line-label">${extraSubjects.length} Extra Subject${extraSubjects.length > 1 ? 's' : ''}<br><small style="font-weight:400;color:#9580b5;">${escapeHtml(extraSubjects.join(', '))}</small></div>
          <span class="invoice-line-value">+${formatMoney(extraSubjects.length * 10000)}/mo</span>
        </div>
      `;
    }
    invoiceBody.innerHTML = rows;
  }

  if (invoiceTotal) invoiceTotal.textContent = `${formatMoney(fee)}/month`;

  // Also update the old summary boxes for backward compat
  const feeSummaryEl = document.getElementById('schoolFeeSummary');
  const finalSummaryEl = document.getElementById('schoolFinalSummary');

  const summaryHtml = `
    <h3>Application Summary</h3>
    <div class="summary-row"><span>Applicant</span><span class="fee-value">${escapeHtml(values.studentName || 'Pending')}</span></div>
    <div class="summary-row"><span>Programme</span><span>${escapeHtml(programme)}</span></div>
    <div class="summary-row"><span>Guardian</span><span>${escapeHtml(values.guardianName || 'Pending')}</span></div>
    <div class="summary-row"><span>Compulsory Subjects</span><span>${compulsorySubjects.length} of 6 selected</span></div>
    <div class="summary-row"><span>Extra Subjects</span><span>${extraSubjects.length} selected</span></div>
    <div class="summary-row"><span>Monthly Fee</span><span class="fee-value">${formatMoney(fee)}</span></div>
  `;

  if (feeSummaryEl) feeSummaryEl.innerHTML = summaryHtml;
  if (finalSummaryEl) finalSummaryEl.innerHTML = summaryHtml;

  return { values, compulsorySubjects, extraSubjects, fee, programme };
}

/* =========================================================
   LIVE INVOICE RENDERING — PROFESSIONAL
   ========================================================= */

const PROFESSIONAL_COURSES = [
  { name: 'Microsoft Excel Training', duration: '4 Weeks', mode: 'Online' },
  { name: 'Research Methodology',     duration: '6 Weeks', mode: 'Online' },
  { name: 'Monitoring & Evaluation',  duration: '5 Weeks', mode: 'Online' },
  { name: 'Data Analysis',            duration: '4 Weeks', mode: 'Online' },
  { name: 'Proposal Writing',         duration: '3 Weeks', mode: 'Online' },
  { name: 'Project Management',       duration: '6 Weeks', mode: 'Online' },
];

function buildCourseCards(form) {
  const grid = document.getElementById('courseSelectGrid');
  if (!grid) return;

  grid.innerHTML = PROFESSIONAL_COURSES.map((course) => `
    <div class="course-select-card" data-course="${escapeHtml(course.name)}">
      <div class="csc-check">
        <svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      </div>
      <p class="csc-name">${escapeHtml(course.name)}</p>
      <div class="csc-meta">
        <span class="csc-badge">⏱ ${escapeHtml(course.duration)}</span>
        <span class="csc-badge">💻 ${escapeHtml(course.mode)}</span>
      </div>
      <p class="csc-price">MWK 50,000</p>
    </div>
  `).join('');

  const nextBtn = document.getElementById('pdCourseNext');
  const selectedInput = document.getElementById('selectedCourseInput');
  const liveFeeEl = document.getElementById('proLiveFee');

  grid.querySelectorAll('.course-select-card').forEach((card) => {
    card.addEventListener('click', () => {
      grid.querySelectorAll('.course-select-card').forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      const courseName = card.dataset.course;
      if (selectedInput) selectedInput.value = courseName;
      if (liveFeeEl) liveFeeEl.textContent = 'MWK 50,000';
      if (nextBtn) nextBtn.disabled = false;
      // Trigger change so summary updates
      selectedInput?.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}

function renderProfessionalInvoice(form) {
  const values = collectFormValues(form);
  const course = values.course || form.querySelector('#selectedCourseInput')?.value || 'Not selected';
  const mode = values.learningMode || 'Online (Self-Paced)';
  const fee = calculateProfessionalFee(course);

  const invoiceBody = document.getElementById('proInvoiceBody');
  const invoiceTotal = document.getElementById('proInvoiceTotal');

  if (invoiceBody && course && course !== 'Not selected') {
    invoiceBody.innerHTML = `
      <div class="invoice-line">
        <span class="invoice-line-label">Applicant</span>
        <span class="invoice-line-value">${escapeHtml(values.fullName || '—')}</span>
      </div>
      <div class="invoice-line">
        <span class="invoice-line-label">Course</span>
        <span class="invoice-line-value">${escapeHtml(course)}</span>
      </div>
      <div class="invoice-line">
        <span class="invoice-line-label">Learning Mode</span>
        <span class="invoice-line-value">${escapeHtml(mode)}</span>
      </div>
      <div class="invoice-line">
        <span class="invoice-line-label">Course Fee (Full)</span>
        <span class="invoice-line-value">${formatMoney(fee)}</span>
      </div>
    `;
  }
  if (invoiceTotal) invoiceTotal.textContent = formatMoney(fee);

  const summaryHtml = `
    <h3>Application Summary</h3>
    <div class="summary-row"><span>Applicant</span><span class="fee-value">${escapeHtml(values.fullName || 'Pending')}</span></div>
    <div class="summary-row"><span>Course</span><span>${escapeHtml(course)}</span></div>
    <div class="summary-row"><span>Residence</span><span>${escapeHtml(values.residence || 'Pending')}</span></div>
    <div class="summary-row"><span>Learning Mode</span><span>${escapeHtml(mode)}</span></div>
    <div class="summary-row"><span>Course Fee</span><span class="fee-value">${formatMoney(fee)}</span></div>
  `;

  const feeSummaryEl = document.getElementById('professionalFeeSummary');
  const finalSummaryEl = document.getElementById('professionalFinalSummary');
  if (feeSummaryEl) feeSummaryEl.innerHTML = summaryHtml;
  if (finalSummaryEl) finalSummaryEl.innerHTML = summaryHtml;

  return { values, fee, course, mode };
}

/* =========================================================
   SHOW SUCCESS SCREEN
   ========================================================= */

function showSuccessScreen(screenId, refNumber, paymentOption, appDoc, invoiceDoc, formEl) {
  // Hide form
  if (formEl) formEl.style.display = 'none';

  const screen = document.getElementById(screenId);
  if (!screen) return;

  screen.classList.add('show');
  screen.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Reference number
  const refEl = screen.querySelector('[id$="RefNumber"]');
  if (refEl) refEl.textContent = refNumber;

  // Payment status badge
  const badgeWrap = screen.querySelector('[id$="PaymentBadgeWrap"]');
  if (badgeWrap) {
    const isPaid = paymentOption === 'now';
    badgeWrap.innerHTML = `
      <span class="payment-status-badge ${isPaid ? 'status-paid' : 'status-pending'}">
        Payment Status: ${isPaid ? 'Receipt Uploaded' : 'Pending — Pay within 48 hours'}
      </span>
    `;
  }
}

/* =========================================================
   SETUP SCHOOL FORM
   ========================================================= */

function setupSchoolForm() {
  if (!schoolForm) return;
  const storageKey = 'nzeruSchoolDraft';

  // ────── SUBJECT PICKERS POPULATION & HANDLING ──────
  const renderSubjectPickers = () => {
    const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || '';
    const isIgsce = programme.includes('IGSCE');
    const list = isIgsce ? subjects.igsce : subjects.msce;

    // Show/hide IGSCE Level Block
    const igsceBlock = document.getElementById('igsceLevelBlock');
    if (igsceBlock) {
      igsceBlock.style.display = isIgsce ? 'block' : 'none';
      const select = igsceBlock.querySelector('select');
      if (select) select.required = isIgsce;
    }

    const compPicker = document.getElementById('compulsorySubjectsPicker');
    const extraPicker = document.getElementById('extraSubjectsPicker');

    if (!compPicker || !extraPicker) return;

    // Clear previous
    compPicker.innerHTML = '';
    extraPicker.innerHTML = '';

    // Render Compulsory Pickers
    list.forEach(subject => {
      const opt = document.createElement('div');
      opt.className = 'subject-option';
      opt.dataset.subject = subject;
      opt.innerHTML = `
        <div class="check-pill">✓</div>
        <span>${subject}</span>
      `;
      opt.addEventListener('click', () => {
        const selected = compPicker.querySelectorAll('.subject-option.selected');
        const isSelected = opt.classList.contains('selected');

        if (!isSelected && selected.length >= 6) {
          alert('You can only select exactly 6 compulsory subjects.');
          return;
        }

        opt.classList.toggle('selected');
        updateCompulsorySelection();
      });
      compPicker.appendChild(opt);
    });

    updateCompulsorySelection();
  };

  const updateCompulsorySelection = () => {
    const selectedCompulsory = getSelectedCompulsorySubjects(schoolForm);
    const countLabel = document.getElementById('compulsoryCountLabel');
    if (countLabel) {
      countLabel.textContent = `${selectedCompulsory.length} of 6 selected`;
    }

    const btnGoToExtra = document.getElementById('btnGoToExtra');
    if (btnGoToExtra) {
      btnGoToExtra.disabled = selectedCompulsory.length !== 6;
    }

    // Now update Extra Subjects Picker
    const extraPicker = document.getElementById('extraSubjectsPicker');
    if (!extraPicker) return;

    const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || '';
    const isIgsce = programme.includes('IGSCE');
    const list = isIgsce ? subjects.igsce : subjects.msce;

    // Clear and re-render only non-compulsory subjects
    extraPicker.innerHTML = '';
    list.forEach(subject => {
      if (selectedCompulsory.includes(subject)) return;

      const opt = document.createElement('div');
      opt.className = 'subject-option';
      opt.dataset.subject = subject;
      opt.innerHTML = `
        <div class="check-pill">✓</div>
        <span>${subject}</span>
      `;
      opt.addEventListener('click', () => {
        opt.classList.toggle('selected');
        updateExtraSelection();
      });
      extraPicker.appendChild(opt);
    });

    // Render locked compulsory badges
    const lockedContainer = document.getElementById('lockedCompulsoryBadges');
    if (lockedContainer) {
      lockedContainer.innerHTML = selectedCompulsory.map(subject => `
        <span class="locked-subject-badge">${subject}</span>
      `).join('');
    }

    updateExtraSelection();
  };

  const updateExtraSelection = () => {
    const selectedCompulsory = getSelectedCompulsorySubjects(schoolForm);
    const selectedExtra = getSelectedExtraSubjects(schoolForm);
    const countLabel = document.getElementById('extraCountLabel');
    if (countLabel) {
      countLabel.textContent = `${selectedExtra.length} extra subject(s) selected`;
    }

    const extraFeeLabel = document.getElementById('extraFeeLabel');
    if (extraFeeLabel) {
      extraFeeLabel.textContent = formatMoney(selectedExtra.length * 10000);
    }

    const schoolLiveFee = document.getElementById('schoolLiveFee');
    const fee = calculateSchoolFee(selectedCompulsory.length, selectedExtra.length);
    if (schoolLiveFee) {
      schoolLiveFee.textContent = formatMoney(fee);
    }

    renderSchoolInvoice(schoolForm);
  };

  const programmeRadios = schoolForm.querySelectorAll('input[name="programme"]');
  programmeRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      // Reset selections
      const compPicker = document.getElementById('compulsorySubjectsPicker');
      const extraPicker = document.getElementById('extraSubjectsPicker');
      if (compPicker) {
        compPicker.querySelectorAll('.subject-option').forEach(opt => opt.classList.remove('selected'));
      }
      if (extraPicker) {
        extraPicker.querySelectorAll('.subject-option').forEach(opt => opt.classList.remove('selected'));
      }
      renderSubjectPickers();
    });
  });

  // ────── SUBJECT PHASE NAVIGATION ──────
  const btnGoToExtra = document.getElementById('btnGoToExtra');
  const btnBackToCompulsory = document.getElementById('btnBackToCompulsory');
  const compulsoryPhaseContainer = document.getElementById('compulsoryPhaseContainer');
  const extraPhaseContainer = document.getElementById('extraPhaseContainer');

  btnGoToExtra?.addEventListener('click', (e) => {
    e.preventDefault();
    if (compulsoryPhaseContainer && extraPhaseContainer) {
      compulsoryPhaseContainer.style.display = 'none';
      extraPhaseContainer.style.display = 'block';
    }
  });

  btnBackToCompulsory?.addEventListener('click', (e) => {
    e.preventDefault();
    if (compulsoryPhaseContainer && extraPhaseContainer) {
      compulsoryPhaseContainer.style.display = 'block';
      extraPhaseContainer.style.display = 'none';
    }
  });

  // ────── FORM STEP NAVIGATION ──────
  const nextStepButtons = schoolForm.querySelectorAll('.next-step');
  const prevStepButtons = schoolForm.querySelectorAll('.prev-step');

  nextStepButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const currentStep = Number(schoolForm.dataset.currentStep || 0);

      // Validate current step before advancing
      if (!validateStep(schoolForm, currentStep)) {
        return;
      }

      // Special handling for step 0 (consent)
      if (currentStep === 0) {
        const consentCheckbox = schoolForm.querySelector('input[name="consent"]');
        if (!consentCheckbox?.checked) {
          alert('Please consent to proceed with registration.');
          return;
        }
      }

      // Move to next step
      goToStep(schoolForm, currentStep + 1);
      renderSchoolInvoice(schoolForm);
    });
  });

  prevStepButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const currentStep = Number(schoolForm.dataset.currentStep || 0);
      goToStep(schoolForm, currentStep - 1);
    });
  });

  // ────── PAYMENT OPTION SELECTION ──────
  const paymentCards = schoolForm.querySelectorAll('.payment-option-card');
  const payNowDetails = document.getElementById('schoolPayNowDetails');
  const payLaterNotice = document.getElementById('schoolPayLaterCard');
  const uploadZone = document.getElementById('schoolDragDropZone');
  const paymentContinueBtn = document.getElementById('schoolPaymentContinue');

  paymentCards.forEach((card) => {
    card.addEventListener('click', () => {
      paymentCards.forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      const option = card.dataset.option;

      if (option === 'now') {
        payNowDetails?.classList.add('show');
        payLaterNotice?.classList.remove('show');
        uploadZone?.classList.add('show');
        const receipt = schoolForm.querySelector('input[name="schoolReceipt"]');
        if (paymentContinueBtn) {
          paymentContinueBtn.disabled = !receipt?.value;
        }
      } else {
        payNowDetails?.classList.remove('show');
        payLaterNotice?.classList.add('show');
        uploadZone?.classList.remove('show');
        if (paymentContinueBtn) {
          paymentContinueBtn.disabled = false;
        }
      }
    });
  });

  // ────── COPY PAYMENT DETAILS ──────
  const copyButtons = schoolForm.querySelectorAll('.copy-btn');
  copyButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const text = btn.dataset.copy;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = btn.textContent;
        btn.textContent = '✓ Copied!';
        setTimeout(() => {
          btn.textContent = originalText;
        }, 2000);
      });
    });
  });

  // ────── DRAG & DROP FILE UPLOAD ──────
  setupDragDrop(
    document.getElementById('schoolDragDropZone'),
    schoolForm.querySelector('input[name="schoolReceipt"]'),
    document.getElementById('schoolReceiptPreview'),
    () => {
      if (paymentContinueBtn) {
        paymentContinueBtn.disabled = false;
      }
    }
  );

  // ────── DOCUMENT DOWNLOAD & PREVIEW ──────
  const setupDocumentHandlers = () => {
    const viewAppBtn = document.getElementById('schoolViewAppForm');
    const viewInvBtn = document.getElementById('schoolViewInvoice');
    const downloadAppBtn = document.getElementById('schoolDownloadApp');
    const downloadInvBtn = document.getElementById('schoolDownloadInvoice');
    const successDownloadAppBtn = document.getElementById('schoolSuccessDownloadApp');
    const successDownloadInvBtn = document.getElementById('schoolSuccessDownloadInvoice');

    const getData = () => {
      const compList = getSelectedCompulsorySubjects(schoolForm);
      const extraList = getSelectedExtraSubjects(schoolForm);
      return {
        ...collectFormValues(schoolForm),
        compulsorySubjects: compList,
        extraSubjects: extraList,
        applicationNumber: generateTrackingNumber('NZR')
      };
    };

    const buildSchoolAppBody = (data) => {
      const issueDate = new Date().toLocaleDateString('en-GB');
      const compList = data.compulsorySubjects || [];
      const extraList = data.extraSubjects || [];
      const fee = calculateSchoolFee(compList.length, extraList.length);
      const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || 'Not selected';

      return `
        <div class="top">
          <div>
            <div class="logo">N</div>
            <h1>Application Form</h1>
            <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733<br>nzerueducationhub@gmail.com</p>
          </div>
          <div class="meta"><p><strong>Application No:</strong> ${escapeHtml(data.applicationNumber)}<br><strong>Date:</strong> ${escapeHtml(issueDate)}</p></div>
        </div>
        <h2>Student Details</h2>
        <p><strong>Name:</strong> ${escapeHtml(data.studentName || 'Pending')}<br><strong>Gender:</strong> ${escapeHtml(data.studentGender || 'Pending')}<br><strong>DOB:</strong> ${escapeHtml(data.studentDob || 'Pending')}<br><strong>District:</strong> ${escapeHtml(data.studentDistrict || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(data.studentPhone || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(data.studentEmail || 'Pending')}</p>
        <h2>Guardian Details</h2>
        <p><strong>Name:</strong> ${escapeHtml(data.guardianName || 'Pending')}<br><strong>Relationship:</strong> ${escapeHtml(data.guardianRelationship || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(data.guardianPhone || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(data.guardianEmail || 'Pending')}</p>
        <h2>Programme & Subjects</h2>
        <p><strong>Programme:</strong> ${escapeHtml(programme)}</p>
        <p><strong>Compulsory Subjects (6):</strong> ${escapeHtml(compList.join(', ') || 'None')}</p>
        <p><strong>Extra Subjects:</strong> ${escapeHtml(extraList.join(', ') || 'None')}</p>
        <h2>Fee Summary</h2>
        <p><strong>Monthly Fee:</strong> ${formatMoney(fee)}</p>
      `;
    };

    const buildSchoolInvBody = (data) => {
      const issueDate = new Date().toLocaleDateString('en-GB');
      const compList = data.compulsorySubjects || [];
      const extraList = data.extraSubjects || [];
      const fee = calculateSchoolFee(compList.length, extraList.length);
      const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || 'Not selected';

      let rows = `
        <tr><td>6 Compulsory Subjects (${escapeHtml(compList.join(', '))})</td><td>${formatMoney(30000)}</td></tr>
      `;
      if (extraList.length > 0) {
        rows += `
          <tr><td>${extraList.length} Extra Subject(s) (${escapeHtml(extraList.join(', '))})</td><td>${formatMoney(extraList.length * 10000)}</td></tr>
        `;
      }

      return `
        <div class="top">
          <div>
            <div class="logo">N</div>
            <h1>Invoice</h1>
            <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733</p>
          </div>
          <div class="meta"><p><strong>Invoice Date:</strong> ${escapeHtml(issueDate)}</p></div>
        </div>
        <h2>Bill To</h2>
        <p><strong>${escapeHtml(data.studentName || 'Applicant')}</strong><br>Guardian: ${escapeHtml(data.guardianName || '')}<br>${escapeHtml(data.studentPhone || '')}</p>
        <table>
          <thead><tr><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot class="total-row"><tr><td>Total Due</td><td>${formatMoney(fee)}/month</td></tr></tfoot>
        </table>
        <div class="note"><strong>Payment Instructions:</strong> Please make payment to one of the accounts provided in your application and upload the receipt to complete registration.</div>
      `;
    };

    viewAppBtn?.addEventListener('click', () => {
      const data = getData();
      showDocumentPreview('Application Form', buildSchoolAppBody(data));
    });

    viewInvBtn?.addEventListener('click', () => {
      const data = getData();
      showDocumentPreview('Invoice', buildSchoolInvBody(data));
    });

    downloadAppBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      const data = getData();
      const body = buildSchoolAppBody(data);
      const html = documentShell('School Registration Application', body);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NZERU-School-Application-${data.applicationNumber}.html`;
      a.click();
      URL.revokeObjectURL(url);
    });

    downloadInvBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      const data = getData();
      const body = buildSchoolInvBody(data);
      const html = documentShell('Invoice', body);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NZERU-Invoice-${data.applicationNumber}.html`;
      a.click();
      URL.revokeObjectURL(url);
    });

    successDownloadAppBtn?.addEventListener('click', () => downloadAppBtn?.click());
    successDownloadInvBtn?.addEventListener('click', () => downloadInvBtn?.click());
  };

  setupDocumentHandlers();

  // ────── FINAL SUBMIT ──────
  const submitBtn = document.getElementById('schoolSubmitBtn');
  const emailFallbackBtn = document.getElementById('schoolEmailFallbackBtn');

  submitBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    const values = collectFormValues(schoolForm);
    const selectedPayment = schoolForm.querySelector('.payment-option-card.selected')?.dataset.option || 'now';
    const receiptInput = schoolForm.querySelector('input[name="schoolReceipt"]');
    const receiptFile = receiptInput?.files?.[0] || null;

    if (selectedPayment === 'now' && !receiptFile) {
      alert('Please upload a payment receipt to continue.');
      return;
    }

    const compulsorySubjects = getSelectedCompulsorySubjects(schoolForm);
    const extraSubjects = getSelectedExtraSubjects(schoolForm);
    const fee = calculateSchoolFee(compulsorySubjects.length, extraSubjects.length);
    const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || '';
    const refNumber = generateTrackingNumber('NZR');

    delete values.schoolReceipt; // strip the raw File object — not JSON-safe, sent separately as base64

    const payload = {
      formType: 'school',
      ...values,
      programme: programme,
      compulsorySubjects: compulsorySubjects,
      extraSubjects: extraSubjects,
      fee: fee,
      applicationNumber: refNumber,
      paymentStatus: selectedPayment === 'now' ? 'Uploaded' : 'Pending',
      submittedAt: new Date().toISOString()
    };

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    const appDoc = `Application for ${values.studentName} - ${programme}`;
    const invoiceDoc = `Invoice - ${formatMoney(fee)}`;

    // Keep a local copy too, so the demo dashboard still has something to show
    NzeruAPI.submitApplication(payload).catch(() => {});

    try {
      if (receiptFile) {
        payload.receiptBase64 = await fileToBase64(receiptFile);
        payload.receiptFileName = receiptFile.name;
      }

      await sendToNzeruBackend(payload);

      // Automatic path succeeded — application, invoice, and receipt are
      // already emailed to NZERU and to the applicant. No manual step needed.
      showSuccessScreen('schoolSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, schoolForm);
    } catch (err) {
      console.error('Automatic submission failed, falling back to email draft:', err);

      showSuccessScreen('schoolSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, schoolForm);

      // Fallback: prefill an email draft. The applicant must still attach
      // the downloaded application/invoice and press send themselves.
      const emailSubject = `NZERU School Application - ${refNumber}`;
      const emailBody = `Dear Admissions Team,\n\nPlease find attached my school application for ${programme}.\n\nApplication Reference: ${refNumber}\nStudent Name: ${values.studentName}\nEmail: ${values.studentEmail}\nPhone: ${values.studentPhone}\n\nThank you.\n\nBest regards,\n${values.studentName}`;
      const mailtoLink = `mailto:nzerueducationhub@gmail.com?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
      window.location.href = mailtoLink;
      if (emailFallbackBtn) {
        emailFallbackBtn.href = mailtoLink;
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });

  // ────── INIT FORM STATE ──────
  schoolForm.dataset.currentStep = 0;
  updateProgress(schoolForm);
  renderSubjectPickers();
  renderSchoolInvoice(schoolForm);
}

/* =========================================================
   SETUP PROFESSIONAL FORM
   ========================================================= */

function setupProfessionalForm() {
  if (!professionalForm) return;
  const storageKey = 'nzeruProfessionalDraft';

  // Initialize course cards on page load
  buildCourseCards(professionalForm);

  // ────── FORM STEP NAVIGATION ──────
  const nextStepButtons = professionalForm.querySelectorAll('.next-step');
  const prevStepButtons = professionalForm.querySelectorAll('.prev-step');

  nextStepButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const currentStep = Number(professionalForm.dataset.currentStep || 0);
      
      // Validate current step before advancing
      if (!validateStep(professionalForm, currentStep)) {
        return;
      }

      // Special handling for step 0 (consent)
      if (currentStep === 0) {
        const consentCheckbox = professionalForm.querySelector('input[name="consent"]');
        if (!consentCheckbox?.checked) {
          alert('Please consent to proceed with registration.');
          return;
        }
      }

      // Move to next step
      goToStep(professionalForm, currentStep + 1);
      renderProfessionalSummary(professionalForm);
      renderProfessionalInvoice(professionalForm);
    });
  });

  prevStepButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const currentStep = Number(professionalForm.dataset.currentStep || 0);
      goToStep(professionalForm, currentStep - 1);
    });
  });

  // ────── LEARNING MODE SELECTION ──────
  const learningModeCards = professionalForm.querySelectorAll('.learning-mode-card');
  const modeInput = professionalForm.querySelector('input[name="learningMode"]');

  learningModeCards.forEach((card) => {
    card.addEventListener('click', () => {
      learningModeCards.forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      if (modeInput) {
        modeInput.value = card.dataset.mode;
        renderProfessionalInvoice(professionalForm);
      }
    });
  });

  // ────── PAYMENT OPTION SELECTION ──────
  const paymentCards = professionalForm.querySelectorAll('.payment-option-card');
  const payNowDetails = document.getElementById('proPayNowDetails');
  const payLaterNotice = document.getElementById('proPayLaterNotice');
  const uploadZone = document.getElementById('proDragDropZone');
  const paymentContinueBtn = document.getElementById('proPaymentContinue');

  paymentCards.forEach((card) => {
    card.addEventListener('click', () => {
      paymentCards.forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      const option = card.dataset.option;

      if (option === 'now') {
        payNowDetails?.classList.add('show');
        payLaterNotice?.classList.remove('show');
        uploadZone?.classList.add('show');
        // Enable continue button only if receipt is uploaded
        const receipt = professionalForm.querySelector('input[name="professionalReceipt"]');
        paymentContinueBtn.disabled = !receipt?.value;
      } else {
        payNowDetails?.classList.remove('show');
        payLaterNotice?.classList.add('show');
        uploadZone?.classList.remove('show');
        paymentContinueBtn.disabled = false;
      }
    });
  });

  // ────── DRAG & DROP FILE UPLOAD ──────
  setupDragDrop(
    document.getElementById('proDragDropZone'),
    professionalForm.querySelector('input[name="professionalReceipt"]'),
    document.getElementById('proReceiptPreview'),
    () => {
      if (paymentContinueBtn) paymentContinueBtn.disabled = false;
    }
  );

  // ────── COPY PAYMENT DETAILS ──────
  const copyButtons = professionalForm.querySelectorAll('.copy-btn');
  copyButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const text = btn.dataset.copy;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = btn.textContent;
        btn.textContent = '✓ Copied!';
        setTimeout(() => {
          btn.textContent = originalText;
        }, 2000);
      });
    });
  });

  // ────── DOCUMENT DOWNLOAD & PREVIEW ──────
  const setupDocumentHandlers = () => {
    const viewAppBtn = document.getElementById('proViewAppForm');
    const viewInvBtn = document.getElementById('proViewInvoice');
    const downloadAppBtn = document.getElementById('proDownloadApp');
    const downloadInvBtn = document.getElementById('proDownloadInvoice');
    const successDownloadAppBtn = document.getElementById('proSuccessDownloadApp');
    const successDownloadInvBtn = document.getElementById('proSuccessDownloadInvoice');

    const data = {
      ...collectFormValues(professionalForm),
      applicationNumber: generateTrackingNumber('NZR')
    };

    const openDoc = (docBuilder) => {
      const body = docBuilder(data);
      showDocumentPreview('Application Document', body);
    };

    const downloadDoc = (docBuilder, filename) => {
      const body = docBuilder(data);
      const html = documentShell('Application Document', body);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };

    viewAppBtn?.addEventListener('click', () => {
      const body = `
        <div class="top">
          <div>
            <div class="logo">N</div>
            <h1>Application Form</h1>
            <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733<br>nzerueducationhub@gmail.com</p>
          </div>
          <div class="meta"><p><strong>Application No:</strong> ${data.applicationNumber}<br><strong>Date:</strong> ${new Date().toLocaleDateString('en-GB')}</p></div>
        </div>
        <h2>Applicant Details</h2>
        <p><strong>Full Name:</strong> ${escapeHtml(data.fullName || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(data.email || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(data.phone || 'Pending')}<br><strong>Residence:</strong> ${escapeHtml(data.residence || 'Pending')}<br><strong>Occupation:</strong> ${escapeHtml(data.occupation || 'N/A')}</p>
        <h2>Course Information</h2>
        <p><strong>Course:</strong> ${escapeHtml(data.course || 'Pending')}<br><strong>Learning Mode:</strong> ${escapeHtml(data.learningMode || 'Online (Self-Paced)')}<br><strong>Fee:</strong> MWK 50,000</p>
      `;
      showDocumentPreview('Application Form', body);
    });

    viewInvBtn?.addEventListener('click', () => {
      const body = `
        <div class="top">
          <div>
            <div class="logo">N</div>
            <h1>Invoice</h1>
            <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733</p>
          </div>
          <div class="meta"><p><strong>Invoice Date:</strong> ${new Date().toLocaleDateString('en-GB')}</p></div>
        </div>
        <h2>Bill To</h2>
        <p><strong>${escapeHtml(data.fullName || 'Applicant')}</strong><br>${escapeHtml(data.email || '')}<br>${escapeHtml(data.phone || '')}</p>
        <table>
          <thead><tr><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(data.course || 'Professional Development Course')}</td><td>MWK 50,000</td></tr>
          </tbody>
          <tfoot class="total-row"><tr><td>Total Due</td><td>MWK 50,000</td></tr></tfoot>
        </table>
        <div class="note"><strong>Payment Instructions:</strong> Please make payment to one of the accounts provided in your application and upload the receipt to complete your registration.</div>
      `;
      showDocumentPreview('Invoice', body);
    });

    downloadAppBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      const body = `
        <div class="top">
          <div>
            <div class="logo">N</div>
            <h1>Application Form</h1>
            <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733<br>nzerueducationhub@gmail.com</p>
          </div>
          <div class="meta"><p><strong>Application No:</strong> ${data.applicationNumber}<br><strong>Date:</strong> ${new Date().toLocaleDateString('en-GB')}</p></div>
        </div>
        <h2>Applicant Details</h2>
        <p><strong>Full Name:</strong> ${escapeHtml(data.fullName || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(data.email || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(data.phone || 'Pending')}<br><strong>Residence:</strong> ${escapeHtml(data.residence || 'Pending')}<br><strong>Occupation:</strong> ${escapeHtml(data.occupation || 'N/A')}</p>
        <h2>Course Information</h2>
        <p><strong>Course:</strong> ${escapeHtml(data.course || 'Pending')}<br><strong>Learning Mode:</strong> ${escapeHtml(data.learningMode || 'Online (Self-Paced)')}<br><strong>Fee:</strong> MWK 50,000</p>
      `;
      const html = documentShell('Professional Development Application', body);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NZERU-Professional-Application-${data.applicationNumber}.html`;
      a.click();
      URL.revokeObjectURL(url);
    });

    downloadInvBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      const body = `
        <div class="top">
          <div>
            <div class="logo">N</div>
            <h1>Invoice</h1>
            <p><strong>NZERU Education Hub</strong><br>Blantyre, Malawi<br>+265 998 727 733</p>
          </div>
          <div class="meta"><p><strong>Invoice Date:</strong> ${new Date().toLocaleDateString('en-GB')}</p></div>
        </div>
        <h2>Bill To</h2>
        <p><strong>${escapeHtml(data.fullName || 'Applicant')}</strong><br>${escapeHtml(data.email || '')}<br>${escapeHtml(data.phone || '')}</p>
        <table>
          <thead><tr><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(data.course || 'Professional Development Course')}</td><td>MWK 50,000</td></tr>
          </tbody>
          <tfoot class="total-row"><tr><td>Total Due</td><td>MWK 50,000</td></tr></tfoot>
        </table>
        <div class="note"><strong>Payment Instructions:</strong> Please make payment to one of the accounts provided and upload the receipt to complete registration.</div>
      `;
      const html = documentShell('Invoice', body);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NZERU-Invoice-${data.applicationNumber}.html`;
      a.click();
      URL.revokeObjectURL(url);
    });

    successDownloadAppBtn?.addEventListener('click', () => downloadAppBtn?.click());
    successDownloadInvBtn?.addEventListener('click', () => downloadInvBtn?.click());
  };

  setupDocumentHandlers();

  // ────── FINAL SUBMIT ──────
  const submitBtn = document.getElementById('proSubmitBtn');
  const emailFallbackBtn = document.getElementById('proEmailFallbackBtn');

  submitBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    const values = collectFormValues(professionalForm);
    const selectedPayment = document.querySelector('.payment-option-card.selected')?.dataset.option || 'now';
    const receiptInput = professionalForm.querySelector('input[name="professionalReceipt"]');
    const receiptFile = receiptInput?.files?.[0] || null;

    if (selectedPayment === 'now' && !receiptFile) {
      alert('Please upload a payment receipt to continue.');
      return;
    }

    const fee = calculateProfessionalFee(values.course);
    const refNumber = generateTrackingNumber('NZR');

    delete values.professionalReceipt; // strip the raw File object — not JSON-safe, sent separately as base64

    const payload = {
      formType: 'professional',
      ...values,
      fee: fee,
      applicationNumber: refNumber,
      paymentStatus: selectedPayment === 'now' ? 'Uploaded' : 'Pending',
      submittedAt: new Date().toISOString()
    };

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    const appDoc = `Application for ${values.fullName} - ${values.course}`;
    const invoiceDoc = `Invoice - MWK 50,000`;

    // Keep a local copy too, so the demo dashboard still has something to show
    NzeruAPI.submitApplication(payload).catch(() => {});

    try {
      if (receiptFile) {
        payload.receiptBase64 = await fileToBase64(receiptFile);
        payload.receiptFileName = receiptFile.name;
      }

      await sendToNzeruBackend(payload);

      // Automatic path succeeded — application, invoice, and receipt are
      // already emailed to NZERU and to the applicant. No manual step needed.
      showSuccessScreen('proSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, professionalForm);
    } catch (err) {
      console.error('Automatic submission failed, falling back to email draft:', err);

      showSuccessScreen('proSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, professionalForm);

      // Fallback: prefill an email draft. The applicant must still attach
      // the downloaded application/invoice and press send themselves.
      const emailSubject = `NZERU Professional Development Application - ${refNumber}`;
      const emailBody = `Dear Admissions Team,\n\nPlease find attached my professional development application for ${values.course}.\n\nApplication Reference: ${refNumber}\nApplicant Name: ${values.fullName}\nEmail: ${values.email}\nPhone: ${values.phone}\n\nThank you.\n\nBest regards,\n${values.fullName}`;
      const mailtoLink = `mailto:nzerueducationhub@gmail.com?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
      window.location.href = mailtoLink;
      if (emailFallbackBtn) {
        emailFallbackBtn.href = mailtoLink;
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });

  // ────── INIT FORM STATE ──────
  professionalForm.dataset.currentStep = 0;
  updateProgress(professionalForm);
  renderProfessionalSummary(professionalForm);
}

const initParallax = () => {
  // Parallax initialization is not required on this page.
};

initParallax();

// Initialize forms when page loads
document.addEventListener('DOMContentLoaded', () => {
  setupProfessionalForm();
  setupSchoolForm();
});


/* =========================================================
   PREMIUM HERO PARALLAX SYSTEM
   ========================================================= */

const initPremiumHeroParallax = () => {
  const heroes = document.querySelectorAll('.premium-hero');
  if (heroes.length === 0) return;

  const heroData = [];

  const updateDimensions = () => {
    heroData.length = 0;
    const windowHeight = window.innerHeight;
    const isMobile = window.innerWidth <= 900 || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

    heroes.forEach((hero) => {
      const bg = hero.querySelector('.hero-parallax-bg');
      if (!bg) return;
      const rect = hero.getBoundingClientRect();
      heroData.push({
        hero,
        bg,
        offsetTop: rect.top + window.pageYOffset,
        height: hero.offsetHeight,
        isMobile
      });
    });
  };

  const handlePremiumParallax = () => {
    const scrollY = window.scrollY || window.pageYOffset;
    const windowHeight = window.innerHeight;

    heroData.forEach((data) => {
      const relativeTop = data.offsetTop - scrollY;
      const relativeBottom = relativeTop + data.height;

      // Check if this specific hero is in viewport
      if (relativeBottom > 0 && relativeTop < windowHeight) {
        if (data.isMobile) {
          data.bg.style.transform = 'none';
        } else {
          // Smooth scroll-driven parallax transform (0.35 parallax speed coefficient)
          const translateY = (scrollY - data.offsetTop) * 0.35;
          data.bg.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(1.05)`;
        }
      }
    });
  };

  window.addEventListener('scroll', () => {
    window.requestAnimationFrame(handlePremiumParallax);
  }, { passive: true });

  window.addEventListener('resize', () => {
    updateDimensions();
    handlePremiumParallax();
  }, { passive: true });

  // Recalculate on window load to ensure accurate dimensions after images load
  window.addEventListener('load', () => {
    updateDimensions();
    handlePremiumParallax();
  });

  updateDimensions();
  handlePremiumParallax();
};

initPremiumHeroParallax();

/* =========================================================
   SCROLL REVEAL SYSTEM
   ========================================================= */

const initScrollReveal = () => {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        
        // If this is a stagger container, activate children with delays
        if (entry.target.classList.contains('reveal-stagger')) {
          const items = $$('.reveal-stagger-item', entry.target);
          items.forEach((item, index) => {
            setTimeout(() => {
              item.classList.add('active');
            }, index * 120);
          });
        }
        
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  // Observe scroll-reveal elements
  $$('.reveal-on-scroll, .reveal-stagger').forEach((el) => revealObserver.observe(el));
};

initScrollReveal();



/* =========================================================
   NZERU ASSISTANT CHATBOT
   ========================================================= */

const initializeNzeruAssistant = () => {
  const assistantLauncher = document.getElementById('assistantLauncher');
  const assistantMobileLauncher = document.getElementById('assistantMobileLauncher');
  const assistantPanel = document.getElementById('assistantChatPanel');
  const assistantOverlay = document.getElementById('assistantChatOverlay');
  const assistantCloseBtn = document.getElementById('assistantCloseBtn');
  const assistantSendBtn = document.getElementById('assistantSendBtn');
  const assistantInput = document.getElementById('assistantInput');
  const assistantMessages = document.getElementById('assistantChatMessages');
  const assistantFollowups = document.getElementById('assistantFollowups');
  const quickQuestionButtons = Array.from(document.querySelectorAll('.assistant-open-btn[data-question]'));
  const floatingWidget = document.querySelector('.floating-questions-widget');
  const floatingCloseBtn = document.querySelector('.floating-questions-widget__close');

  if (!assistantPanel || !assistantLauncher || !assistantSendBtn || !assistantInput || !assistantMessages) {
    return;
  }

  const normalized = (text) => text.toLowerCase().replace(/[^a-z0-9 ]+/gi, '').trim();
  const createBubble = (text, role) => {
    const bubble = document.createElement('div');
    bubble.className = `assistant-message ${role}`;
    bubble.textContent = text;
    return bubble;
  };

  const getKnowledgeBase = () => {
    if (Array.isArray(window.NzeruKnowledgeBase)) {
      return window.NzeruKnowledgeBase;
    }
    return [
      {
        id: 'courses',
        keywords: ['courses', 'offer', 'offerings', 'programs', 'training'],
        response: 'NZERU offers online MSCE/IGSCE support and professional development trainings, including Excel, research methods, project management, and exam preparation. You can enroll through the registration page and start learning from expert tutors.',
        followUps: ['How do I register?', 'What is the fee for professional courses?', 'Do you support exam preparation?']
      },
      {
        id: 'registration',
        keywords: ['register', 'registration', 'enroll', 'sign up', 'join'],
        response: 'To register, choose the right program for you and complete the online application on our registration page. For school learners, select MSCE / IGSCE registration. For working professionals, use the professional development registration form.',
        followUps: ['What documents do I need?', 'How long does registration take?', 'Can I register from outside Blantyre?']
      },
      {
        id: 'exam-support',
        keywords: ['exam', 'support', 'revision', 'preparation', 'past papers', 'mock'],
        response: 'Yes — NZERU provides exam-focused support for MSCE and IGSCE learners, including revision lessons, study guides, and tutor feedback to help you prepare confidently for final exams.',
        followUps: ['What subjects have exam support?', 'How are lessons delivered?', 'Can I get past paper practice?']
      },
      {
        id: 'fees',
        keywords: ['fee', 'fees', 'cost', 'price', 'amount', 'charge'],
        response: 'Professional development programs are offered at MWK 50,000 per course. MSCE / IGSCE learners pay MWK 30,000 per month for the first six compulsory subjects, with MWK 10,000 for each additional subject.',
        followUps: ['How do I pay?', 'Do you offer discounts?', 'Can I pay in instalments?']
      },
      {
        id: 'subjects',
        keywords: ['math', 'physics', 'chemistry', 'biology', 'english', 'geography', 'agriculture', 'history', 'computer', 'ICT', 'psychology', 'economics', 'additional mathematics', 'chichewa'],
        response: 'We cover MSCE and IGSCE subjects like Mathematics, Physics, Chemistry, Biology, English, Geography, Agriculture, History, Computer Studies, ICT, Psychology, Economics, Additional Mathematics, and Chichewa, plus professional training topics like Microsoft Excel and research methods.',
        followUps: ['What is included in Math support?', 'Can I study ICT online?', 'How do I choose subjects?']
      },
      {
        id: 'location',
        keywords: ['outside', 'outside blantyre', 'remote', 'online', 'mwanza', 'lilongwe', 'zomba', 'malawi'],
        response: 'NZERU is an online learning hub, so students can join from anywhere in Malawi and beyond. Our classes are designed for remote learners with flexible schedules.',
        followUps: ['How do online lessons work?', 'Do I need a strong internet connection?', 'Can I study from outside Malawi?']
      },
      {
        id: 'whatsapp',
        keywords: ['whatsapp', 'contact', 'call', 'support', 'live help', 'human'],
        response: 'If you need a quick personal reply, you can message us directly on WhatsApp at +265 998 72 77 33. We are happy to help with admissions, course advice, and enrollment.',
        followUps: ['Send me the WhatsApp link', 'What hours do you operate?', 'Can I ask about payment?']
      }
    ];
  };

  const knowledgeBase = getKnowledgeBase();

  const getMatchScore = (text, keywords) => {
    const queryWords = text.toLowerCase().split(/\s+/);
    let score = 0;

    keywords.forEach(keyword => {
      const normalizedKeyword = normalized(keyword);
      const keyWords = normalizedKeyword.split(/\s+/);

      keyWords.forEach(kw => {
        if (!kw) return;
        if (queryWords.includes(kw)) {
          score += 10;
        } else if (kw.length >= 3 && queryWords.some(qw => qw.includes(kw) || (qw.length >= 3 && kw.includes(qw)))) {
          score += 2;
        }
      });
    });
    return score;
  };

  const reorderCandidates = (text) => {
    return knowledgeBase
      .map((item) => {
        const score = getMatchScore(text, item.keywords);
        return { item, score };
      })
      .sort((a, b) => b.score - a.score);
  };

  const findBestAnswer = (text) => {
    const cleaned = normalized(text);
    if (!cleaned) return null;

    const candidates = reorderCandidates(cleaned);
    const best = candidates[0];
    if (best && best.score >= 2) {
      return best.item;
    }

    return null;
  };

  const updateFollowups = (choices = []) => {
    assistantFollowups.innerHTML = '';
    if (!choices.length) {
      return;
    }
    choices.slice(0, 1).forEach((label) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        assistantInput.value = label;
        handleSendMessage(label);
      });
      assistantFollowups.appendChild(button);
    });
  };

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      assistantMessages.scrollTop = assistantMessages.scrollHeight;
    });
  };

  const sendBotResponse = (text, followUps = []) => {
    assistantMessages.appendChild(createBubble(text, 'bot'));
    updateFollowups(followUps);
    scrollToBottom();
  };

  const sendUserMessage = (text) => {
    assistantMessages.appendChild(createBubble(text, 'user'));
    scrollToBottom();
  };

  const openPanel = () => {
    assistantPanel.classList.add('open');
    assistantOverlay.classList.add('open');
    document.body.classList.add('chat-open');
    assistantPanel.setAttribute('aria-hidden', 'false');
    assistantInput.focus();
  };

  const closePanel = () => {
    assistantPanel.classList.remove('open');
    assistantOverlay.classList.remove('open');
    document.body.classList.remove('chat-open');
    assistantPanel.setAttribute('aria-hidden', 'true');
  };

  const handleSendMessage = (text) => {
    const question = text || assistantInput.value.trim();
    if (!question) return;
    assistantInput.value = '';
    sendUserMessage(question);

    const knowledge = findBestAnswer(question);
    if (knowledge) {
      sendBotResponse(knowledge.response, knowledge.followUps);
    } else {
      sendBotResponse('I’m here to help! Please try rephrasing your question or choose the quick prompt below. If you need immediate support, our WhatsApp link is below.', ['What courses do you offer?']);
    }
  };

  const startAssistant = () => {
    if (!assistantPanel.classList.contains('open')) {
      openPanel();
      if (!assistantMessages.children.length) {
        sendBotResponse('Hello! I’m NZERU Assistant. Ask me about courses, registration, exam support, and fees. If you prefer, choose the quick prompt below.', ['What courses do you offer?']);
      }
    }
  };

  assistantLauncher.addEventListener('click', startAssistant);
  if (assistantMobileLauncher) {
    assistantMobileLauncher.addEventListener('click', startAssistant);
  }
  assistantCloseBtn.addEventListener('click', closePanel);
  assistantOverlay.addEventListener('click', closePanel);
  assistantSendBtn.addEventListener('click', () => handleSendMessage());
  assistantInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSendMessage();
    }
  });

  if (floatingCloseBtn && floatingWidget) {
    floatingCloseBtn.addEventListener('click', () => {
      floatingWidget.classList.add('minimized');
    });
  }

  quickQuestionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      startAssistant();
      const question = button.dataset.question;
      setTimeout(() => handleSendMessage(question), 150);
    });
  });
};

// AI files removed; initialize assistant directly (with internal fallback data)
initializeNzeruAssistant();

const initializeNavbar = () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const navOverlay = document.querySelector('.nav-overlay');
  const navMenuWrapper = document.querySelector('.nav-menu-wrapper');
  const closeBtn = document.querySelector('.close-btn');
  const dropdownToggles = Array.from(document.querySelectorAll('.dropdown-toggle'));
  const registerDropdowns = Array.from(document.querySelectorAll('.register-dropdown'));
  const mobileMediaQuery = window.matchMedia('(max-width: 900px)');

  const isMobileViewport = () => mobileMediaQuery.matches;

  const closeAllDropdowns = () => {
    document.querySelectorAll('.dropdown.open, .register-dropdown.open').forEach((dropdown) => {
      dropdown.classList.remove('open');
      const toggle = dropdown.querySelector('.dropdown-toggle, .register-pill');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  };

  const closeMobileMenu = () => {
    navMenuWrapper?.classList.remove('open');
    menuToggle?.classList.remove('open');
    navOverlay?.classList.remove('open');
    document.body.classList.remove('menu-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    closeAllDropdowns();
  };

  const openMobileMenu = () => {
    navMenuWrapper?.classList.add('open');
    menuToggle?.classList.add('open');
    navOverlay?.classList.add('open');
    document.body.classList.add('menu-open');
    menuToggle?.setAttribute('aria-expanded', 'true');
  };

  const closeOtherDropdowns = (activeDropdown) => {
    document.querySelectorAll('.dropdown.open, .register-dropdown.open').forEach((dropdown) => {
      if (dropdown !== activeDropdown) {
        dropdown.classList.remove('open');
        dropdown.querySelector('.dropdown-toggle, .register-pill')?.setAttribute('aria-expanded', 'false');
      }
    });
  };

  const setDropdownOpen = (dropdown, isOpen) => {
    dropdown.classList.toggle('open', isOpen);
    dropdown.querySelector('.dropdown-toggle, .register-pill')?.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  };

  const toggleDropdown = (dropdown) => {
    const willOpen = !dropdown.classList.contains('open');
    closeOtherDropdowns(dropdown);
    setDropdownOpen(dropdown, willOpen);
  };

  const attachMobileDropdownToggle = (trigger, dropdown) => {
    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', 'false');

    const handleToggle = (event) => {
      if (!isMobileViewport()) return;
      event.preventDefault();
      event.stopPropagation();
      toggleDropdown(dropdown);
    };

    trigger.addEventListener('pointerdown', (event) => {
      if (!isMobileViewport()) return;
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      trigger.dataset.navTouchToggle = 'true';
      handleToggle(event);
    });

    trigger.addEventListener('click', (event) => {
      if (!isMobileViewport()) return;
      if (trigger.dataset.navTouchToggle === 'true') {
        trigger.dataset.navTouchToggle = 'false';
        return;
      }
      handleToggle(event);
    });
  };

  const attachDesktopDropdownToggle = (trigger, dropdown) => {
    trigger.addEventListener('click', (event) => {
      if (isMobileViewport()) return;
      event.preventDefault();
      event.stopPropagation();
      toggleDropdown(dropdown);
    });
  };

  menuToggle?.addEventListener('click', () => {
    if (navMenuWrapper?.classList.contains('open')) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  });

  closeBtn?.addEventListener('click', closeMobileMenu);
  navOverlay?.addEventListener('click', closeMobileMenu);

  dropdownToggles.forEach((toggle) => {
    const dropdown = toggle.closest('.dropdown');
    if (!dropdown) return;
    attachMobileDropdownToggle(toggle, dropdown);
    attachDesktopDropdownToggle(toggle, dropdown);
  });

  registerDropdowns.forEach((dropdown) => {
    const trigger = dropdown.querySelector('.register-pill');
    if (!trigger) return;
    attachMobileDropdownToggle(trigger, dropdown);
    attachDesktopDropdownToggle(trigger, dropdown);
  });

  document.querySelectorAll('.dropdown-menu a, .register-menu a').forEach((link) => {
    link.addEventListener('click', () => {
      closeAllDropdowns();
      if (isMobileViewport()) {
        window.setTimeout(closeMobileMenu, 80);
      }
    });
  });

  document.querySelectorAll('.nav-links > a').forEach((link) => {
    link.addEventListener('click', () => {
      closeAllDropdowns();
      if (isMobileViewport()) {
        window.setTimeout(closeMobileMenu, 80);
      }
    });
  });

  document.addEventListener('click', (event) => {
    if (event.target.closest('.dropdown, .register-dropdown')) {
      return;
    }
    closeAllDropdowns();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllDropdowns();
      closeMobileMenu();
    }
  });

  const handleViewportChange = () => {
    if (!isMobileViewport()) {
      closeMobileMenu();
      closeAllDropdowns();
    }
  };

  window.addEventListener('resize', handleViewportChange);
  if (typeof mobileMediaQuery.addEventListener === 'function') {
    mobileMediaQuery.addEventListener('change', handleViewportChange);
  } else if (typeof mobileMediaQuery.addListener === 'function') {
    mobileMediaQuery.addListener(handleViewportChange);
  }
};

initializeNavbar();

// AI files removed; initialize assistant directly (with internal fallback data)
initializeNzeruAssistant();

