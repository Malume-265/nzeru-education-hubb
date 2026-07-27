const $ = (selector, scope = document) => (scope || document).querySelector(selector);
const $$ = (selector, scope = document) => Array.from((scope || document).querySelectorAll(selector));

const secondarySearchTerms = [
  'math', 'mathematics', 'biology', 'bio', 'chemistry', 'physics', 'english',
  'history', 'geography', 'agriculture', 'msce', 'igcse', 'igsce'
];

const professionalSearchTerms = [
  'excel', 'research', 'spss', 'proposal', 'monitoring', 'm&e', 'financial',
  'data analysis', 'qualitative', 'evaluation', 'project management', 'training'
];

function normalizedSearch(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function searchPagePrefix() {
  return window.location.pathname.includes('/pages/') ? '' : 'pages/';
}

function detectSearchTarget(query) {
  const normalized = normalizedSearch(query);
  const isSecondary = secondarySearchTerms.some((term) => normalized.includes(term));
  const isProfessional = professionalSearchTerms.some((term) => normalized.includes(term));
  return isSecondary && !isProfessional ? 'secondary' : 'professional';
}

function buildLearningSearchUrl(query, prefix = searchPagePrefix()) {
  const page = detectSearchTarget(query) === 'secondary' ? 'msce-igsce.html' : 'professional-development.html';
  return `${prefix}${page}?search=${encodeURIComponent(query)}`;
}

function performSmartSearchFrom(inputEl) {
  const query = inputEl && inputEl.value.trim();
  if (!query) return;
  window.location.href = buildLearningSearchUrl(query);
}

const smartSearchInputs = new WeakSet();

function setupSmartSearch(inputEl, suggsEl, buttonEl, clickAwaySelector) {
  if (!inputEl || smartSearchInputs.has(inputEl)) return;
  smartSearchInputs.add(inputEl);
  let debounceTimer = null;

  const runSearch = () => performSmartSearchFrom(inputEl);

  inputEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runSearch();
    }
  });

  if (suggsEl) {
    inputEl.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const query = inputEl.value.trim();
        if (!query) {
          suggsEl.classList.remove('show');
          suggsEl.innerHTML = '';
          $$('.category-chip').forEach((chip) => chip.classList.remove('active'));
          return;
        }
        suggsEl.innerHTML = `<a href="${buildLearningSearchUrl(query)}">Search for "${query}"</a>`;
        suggsEl.classList.add('show');
      }, 180);
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest(clickAwaySelector || '.search-wrap')) {
        suggsEl.classList.remove('show');
      }
    });
  }

  if (buttonEl) {
    buttonEl.style.cursor = 'pointer';
    buttonEl.removeAttribute('aria-hidden');
    buttonEl.addEventListener('click', runSearch);
  }

  const formEl = inputEl.closest('form');
  if (formEl) {
    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      runSearch();
    });
  }
}

(function () {
  const siteInput = document.querySelector('#siteSearch');
  const siteSuggestions = document.querySelector('#suggestions');
  const siteIcon = siteInput && siteInput.parentElement ? siteInput.parentElement.querySelector('.search-icon') : null;
  setupSmartSearch(siteInput, siteSuggestions, siteIcon, '.nav-search-wrap');
})();

(function () {
  const input = document.getElementById('heroSearch');
  const suggsEl = document.getElementById('heroSuggestions');
  const searchBtn = document.getElementById('heroSearchBtn');

  if (input) {
    const terms = [
      'Microsoft Excel for accountants',
      'Qualitative data analysis',
      'Research methodology',
      'Proposal and report writing',
      'Monitoring & evaluation',
      'Financial modelling',
      'MSCE Mathematics classes',
      'IGCSE English lessons',
      'Data analysis with SPSS',
      'Excel for business owners',
    ];

    let termIdx = 0;
    let charIdx = 0;
    let isDeleting = false;
    let typingTimer;

    function typewriterTick() {
      const current = terms[termIdx];
      if (document.activeElement === input) {
        typingTimer = setTimeout(typewriterTick, 500);
        return;
      }

      if (!isDeleting) {
        charIdx++;
        input.placeholder = current.slice(0, charIdx);
        if (charIdx === current.length) {
          isDeleting = true;
          typingTimer = setTimeout(typewriterTick, 1800);
          return;
        }
      } else {
        charIdx--;
        input.placeholder = current.slice(0, charIdx);
        if (charIdx === 0) {
          isDeleting = false;
          termIdx = (termIdx + 1) % terms.length;
          typingTimer = setTimeout(typewriterTick, 350);
          return;
        }
      }
      typingTimer = setTimeout(typewriterTick, isDeleting ? 30 : 55);
    }

    typewriterTick();
    setupSmartSearch(input, suggsEl, searchBtn, '#heroSearchWrap');

    $$('.category-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const term = chip.dataset.term;
        if (!term) return;
        $$('.category-chip').forEach((item) => item.classList.remove('active'));
        chip.classList.add('active');
        input.value = term;
        clearTimeout(typingTimer);
        performSmartSearchFrom(input);
      });
    });
  }

  $$('.nz-chip').forEach((tag) => {
    tag.addEventListener('click', () => {
      const term = (tag.dataset.term || tag.textContent).trim();
      if (!term) return;
      window.location.href = buildLearningSearchUrl(term);
    });
  });
})();

(function () {
  $$('input[type="search"]').forEach((inputEl) => {
    const parent = inputEl.parentElement;
    const buttonEl = parent ? parent.querySelector('.search-icon, .nz-search-btn') : null;
    const suggsEl = parent ? parent.querySelector('.suggestions') : null;
    setupSmartSearch(inputEl, suggsEl, buttonEl, '.search-wrap');
  });
})();

function cardMatchesSearch(card, query) {
  const normalized = normalizedSearch(query);
  const text = normalizedSearch(card.textContent);
  const panel = card.closest('.tab-panel');
  const panelId = panel ? normalizedSearch(panel.id) : '';

  if (normalized.includes('bio') && text.includes('biology')) return true;
  if (normalized.includes('math') && text.includes('mathematics')) return true;
  if (normalized.includes('m&e') && text.includes('monitoring') && text.includes('evaluation')) return true;
  if ((normalized.includes('igcse') || normalized.includes('igsce')) && panelId === 'igsce') return true;
  if (normalized.includes('msce') && panelId === 'msce') return true;
  return text.includes(normalized);
}

function setupSearchResultsPage() {
  const query = new URLSearchParams(window.location.search).get('search');
  if (!query) return;

  const cards = $$('.training-card, .subject-card');
  if (!cards.length) return;

  const anchor = document.querySelector('.training-list') || document.querySelector('.tabs') || cards[0].parentElement;
  const resultBar = document.createElement('div');
  const resultText = document.createElement('span');
  const seeAllButton = document.createElement('button');
  resultBar.className = 'search-results-bar';
  resultBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 18px;font-weight:600;color:#230340;';
  resultText.textContent = `Showing results for: ${query}`;
  seeAllButton.type = 'button';
  seeAllButton.className = 'btn secondary-cta search-see-all';
  seeAllButton.style.cssText = 'height:36px;padding:0 16px;';
  seeAllButton.textContent = 'See All';
  resultBar.append(resultText, seeAllButton);
  anchor.parentElement.insertBefore(resultBar, anchor);

  const applyResults = () => {
    cards.forEach((card) => {
      card.style.display = cardMatchesSearch(card, query) ? '' : 'none';
    });

    const firstMatch = cards.find((card) => card.style.display !== 'none');
    const panel = firstMatch && firstMatch.closest('.tab-panel');
    if (panel) {
      $$('.tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.tab === panel.id));
      $$('.tab-panel').forEach((item) => item.classList.toggle('active', item === panel));
    }
  };

  applyResults();
  resultBar.querySelector('.search-see-all').addEventListener('click', () => {
    cards.forEach((card) => { card.style.display = ''; });
    resultBar.remove();
  });
}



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
  'French': 'assets/images/icons/open-book.png',
  'English Language': 'assets/images/icons/open-book.png',
  'English Literature': 'assets/images/icons/open-book.png',
  'Combined Science': 'assets/images/icons/checked.png',
  'Computer Science': 'assets/images/icons/laptop.png',
  'Business Studies': 'assets/images/icons/money.png',
  'Accounting': 'assets/images/icons/money.png',
  'Commerce': 'assets/images/icons/money.png',
  'Sociology': 'assets/images/icons/graduation-hat.png',
  'Religious Studies': 'assets/images/icons/open-book.png',
  'Art & Design': 'assets/images/icons/folder.png',
  'Physical Education': 'assets/images/icons/targeting.png',
  'Environmental Management': 'assets/images/icons/mountain.png'
};
const subjects = {
  msce: ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'English', 'Geography', 'Agriculture', 'History', 'Computer Studies', 'Chichewa'],
  igsce: [
    'English Language', 'English Literature', 'Mathematics', 'Additional Mathematics',
    'Biology', 'Physics', 'Chemistry', 'Combined Science',
    'ICT', 'Computer Science', 'Business Studies', 'Economics',
    'Accounting', 'Commerce', 'Geography', 'History',
    'Sociology', 'Psychology', 'Religious Studies', 'French',
    'Art & Design', 'Physical Education', 'Environmental Management'
  ]
};
Object.entries(subjects).forEach(([key, list]) => {
  const panel = document.getElementById(key);
  if (!panel) return;
  panel.innerHTML = list.map((subject) => `
    <article class="subject-card">
      <div class="subject-card__image"><img src="${rootPathPrefix}assets/images/about top banner bg.webp" alt="${subject}"></div>
      <h3>${subject}</h3>
      <p>Interactive online ${subject} lessons with assignments, feedback, and exam-focused support.</p>
      <a class="btn solid" href="${pagePathPrefix}login.html?tab=signup&programme=MSCE" style="margin-top:14px;">Enroll Now</a>
    </article>
  `).join('');
});

setupSearchResultsPage();
$$('.tab').forEach((button) => {
  button.addEventListener('click', () => {
    $$('.tab').forEach((tab) => tab.classList.remove('active'));
    $$('.tab-panel').forEach((panel) => panel.classList.remove('active'));
    button.classList.add('active');
    document.getElementById(button.dataset.tab)?.classList.add('active');
  });
});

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

const documentPreviewCloseBtn = document.getElementById('documentPreviewClose');
const documentPreviewModal = document.getElementById('documentPreviewModal');

documentPreviewCloseBtn?.addEventListener('click', closeDocumentPreview);
documentPreviewModal?.addEventListener('click', (event) => {
  if (event.target === documentPreviewModal) {
    closeDocumentPreview();
  }
});

function generateTrackingNumber(prefix = 'NZR') {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${datePart}-${randomPart}`;
}


function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result); 
    reader.onerror = () => reject(new Error('Could not read the uploaded file.'));
    reader.readAsDataURL(file);
  });
}

function sendToNzeruBackend(payload) {
  if (!window.NzeruAPI || !NzeruAPI.submitApplication) {
    return Promise.reject(new Error('Firebase application backend is not ready.'));
  }
  return NzeruAPI.submitApplication(payload);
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

  if (form.id === 'schoolRegistrationForm' && stepIndex === 1) {
    const programme = form.querySelector('input[name="programme"]:checked')?.value || '';
    const classValue = form.querySelector('select[name="classId"]')?.value || '';
    if (!programme) {
      alert('Please select your programme.');
      return false;
    }
    if (!classValue) {
      alert('Please select your class.');
      return false;
    }
    return true;
  }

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

let dynamicTrainingsList = [];

async function getOrFetchTrainings(forceRefresh = false) {
  if (!forceRefresh && dynamicTrainingsList.length > 0) return dynamicTrainingsList;
  if (typeof NzeruAPI !== 'undefined' && typeof NzeruAPI.getTrainings === 'function') {
    try {
      dynamicTrainingsList = await NzeruAPI.getTrainings();
    } catch (e) {
      console.warn('[NZERU] Could not fetch dynamic trainings via NzeruAPI:', e);
    }
  }
  if (!dynamicTrainingsList || dynamicTrainingsList.length === 0) {
    dynamicTrainingsList = [
      { trainingId: 'microsoft-excel', title: 'Microsoft Excel', description: 'Build spreadsheets, dashboards, formulas, and reporting confidence for business and research.', duration: '4 weeks', fees: 50000, category: 'business', status: 'published', isCustomTraining: false, imageUrl: '../assets/images/professional-dev-banner.webp' },
      { trainingId: 'research-methodology', title: 'Research Methodology', description: 'Learn proposals, ethics, sampling, data handling, analysis and report writing.', duration: '6 weeks', fees: 50000, category: 'research', status: 'published', isCustomTraining: false, imageUrl: '../assets/images/subjects-banner.webp' },
      { trainingId: 'monitoring-evaluation', title: 'Monitoring & Evaluation', description: 'Design indicators, track progress, and communicate project evidence effectively.', duration: '5 weeks', fees: 50000, category: 'management', status: 'published', isCustomTraining: false, imageUrl: '../assets/images/why-choose-us.webp' },
      { trainingId: 'data-analysis', title: 'Data Analysis', description: 'Turn raw data into clear, actionable insights using practical analysis workflows.', duration: '5 weeks', fees: 50000, category: 'research', status: 'published', isCustomTraining: false, imageUrl: '../assets/images/professional-dev-banner.webp' },
      { trainingId: 'proposal-writing', title: 'Proposal Writing', description: 'Create persuasive proposals, professional reports, and structured research documents.', duration: '3 weeks', fees: 50000, category: 'research', status: 'published', isCustomTraining: false, imageUrl: '../assets/images/subjects-banner.webp' },
      { trainingId: 'project-management', title: 'Project Management', description: 'Plan, coordinate, and deliver projects on time with practical tools and frameworks.', duration: '6 weeks', fees: 50000, category: 'management', status: 'published', isCustomTraining: false, imageUrl: '../assets/images/why-choose-us.webp' }
    ];
  }
  return dynamicTrainingsList;
}

function calculateProfessionalFee(courses) {
  if (!courses) return 0;
  let courseList = [];
  if (Array.isArray(courses)) {
    courseList = courses;
  } else if (typeof courses === 'string') {
    courseList = courses.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (courseList.length === 0) return 0;

  let total = 0;
  courseList.forEach(cName => {
    const normalized = String(cName).toLowerCase().trim();
    const found = dynamicTrainingsList.find(t => 
      (t.title && t.title.toLowerCase().trim() === normalized) ||
      (t.trainingId && t.trainingId.toLowerCase().trim() === normalized) ||
      (t.id && t.id.toLowerCase().trim() === normalized) ||
      normalized.includes((t.title || '').toLowerCase().trim())
    );
    if (found && found.fees !== undefined && !isNaN(Number(found.fees))) {
      total += Number(found.fees);
    } else {
      total += 50000;
    }
  });
  return total;
}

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
      preview.innerHTML = `<div style="padding:12px;background:#f2e9ff;border-radius:8px;text-align:center;"><i data-lucide="file-text" style="width:16px;height:16px;vertical-align:middle;"></i> PDF uploaded: ${file.name}</div>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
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



function renderSchoolInvoice(form) {
  const values = collectFormValues(form);
  const compulsorySubjects = getSelectedCompulsorySubjects(form);
  const extraSubjects = getSelectedExtraSubjects(form);
  const programme = form.querySelector('input[name="programme"]:checked')?.value || 'Not selected';
  const fee = calculateSchoolFee(compulsorySubjects.length, extraSubjects.length);

  
  const liveFeeEl = document.getElementById('schoolLiveFee');
  if (liveFeeEl) liveFeeEl.textContent = formatMoney(fee);

  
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



async function buildCourseCards(form, preselectedCourse) {
  const grid = document.getElementById('courseSelectGrid');
  if (!grid) return;

  const trainings = await getOrFetchTrainings();
  const published = trainings.filter(t => t.status === 'published' || t.status === 'Published' || !t.status || t.status !== 'draft');

  grid.innerHTML = published.map((course) => `
    <div class="course-select-card" 
         data-course="${escapeHtml(course.title)}" 
         data-fee="${course.fees || 50000}" 
         data-id="${escapeHtml(course.trainingId || course.id || '')}"
         data-custom="${course.isCustomTraining ? 'true' : 'false'}">
      <div class="csc-check">
        <svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      </div>
      <p class="csc-name">${escapeHtml(course.title)}</p>
      <div class="csc-meta">
        <span class="csc-badge"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> ${escapeHtml(course.duration || 'Flexible')}</span>
        <span class="csc-badge"><i data-lucide="monitor" style="width:16px;height:16px;vertical-align:middle;"></i> Online</span>
      </div>
      <p class="csc-price">${formatMoney(course.fees || 50000)}</p>
    </div>
  `).join('');

  const nextBtn = document.getElementById('pdCourseNext');
  const selectedInput = document.getElementById('selectedCourseInput');
  const liveFeeEl = document.getElementById('proLiveFee');

  grid.querySelectorAll('.course-select-card').forEach((card) => {
    card.addEventListener('click', () => {
      card.classList.toggle('selected');
      const selectedCards = Array.from(grid.querySelectorAll('.course-select-card.selected'));
      const selectedTitles = selectedCards.map((c) => c.dataset.course);
      const totalFee = selectedCards.reduce((sum, c) => sum + Number(c.dataset.fee || 50000), 0);
      if (selectedInput) selectedInput.value = selectedTitles.join(', ');
      if (liveFeeEl) liveFeeEl.textContent = formatMoney(totalFee);
      if (nextBtn) nextBtn.disabled = selectedCards.length === 0;
      selectedInput?.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  if (preselectedCourse) {
    selectProfessionalCourse(preselectedCourse);
  }
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function selectProfessionalCourse(courseName) {
  if (!courseName) return false;

  const grid = document.getElementById('courseSelectGrid');
  const selectedInput = document.getElementById('selectedCourseInput');
  const liveFeeEl = document.getElementById('proLiveFee');
  const nextBtn = document.getElementById('pdCourseNext');
  if (!grid || !selectedInput) return false;

  const targetCard = Array.from(grid.querySelectorAll('.course-select-card')).find((card) => {
    return card.dataset.course?.toLowerCase() === courseName.toLowerCase();
  });

  if (!targetCard) return false;

  grid.querySelectorAll('.course-select-card').forEach((card) => card.classList.remove('selected'));
  targetCard.classList.add('selected');
  selectedInput.value = targetCard.dataset.course;
  const feeVal = Number(targetCard.dataset.fee || calculateProfessionalFee(targetCard.dataset.course));
  if (liveFeeEl) liveFeeEl.textContent = formatMoney(feeVal);
  if (nextBtn) nextBtn.disabled = false;
  selectedInput.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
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



function showSuccessScreen(screenId, refNumber, paymentOption, appDoc, invoiceDoc, formEl) {
  
  if (formEl) formEl.style.display = 'none';

  const screen = document.getElementById(screenId);
  if (!screen) return;

  screen.classList.add('show');
  screen.scrollIntoView({ behavior: 'smooth', block: 'start' });

  
  const refEl = screen.querySelector('[id$="RefNumber"]');
  if (refEl) refEl.textContent = refNumber;

  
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

let schoolClassOptionsCache = [];

async function loadSchoolClassOptions() {
  if (!db || typeof db.collection !== 'function') return [];
  try {
    const classesRef = db.collection('classes');
    const snap = await classesRef.get();
    if (snap && !snap.empty) {
      schoolClassOptionsCache = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
      const seededDefaults = [
        { id: 'form1', name: 'Form 1', programme: 'MSCE', type: 'MSCE' },
        { id: 'form2', name: 'Form 2', programme: 'MSCE', type: 'MSCE' },
        { id: 'form3', name: 'Form 3', programme: 'MSCE', type: 'MSCE' },
        { id: 'form4', name: 'Form 4', programme: 'MSCE', type: 'MSCE' },
        { id: 'grade6', name: 'Grade 6', programme: 'IGSCE', type: 'IGSCE' },
        { id: 'grade7', name: 'Grade 7', programme: 'IGSCE', type: 'IGSCE' },
        { id: 'grade8', name: 'Grade 8', programme: 'IGSCE', type: 'IGSCE' },
        { id: 'grade9', name: 'Grade 9', programme: 'IGSCE', type: 'IGSCE' }
      ];
      await Promise.all(seededDefaults.map((item) => classesRef.doc(item.id).set({
        ...item,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {})));
      schoolClassOptionsCache = seededDefaults;
    }
  } catch (error) {
    console.warn('[NZERU] Unable to load classes for registration.', error);
    schoolClassOptionsCache = [];
  }
  return schoolClassOptionsCache;
}

function renderSchoolClassOptions(programmeType = 'MSCE') {
  const classSelect = schoolForm?.querySelector('select[name="classId"]');
  if (!classSelect) return;

  const programme = String(programmeType || 'MSCE').trim().toLowerCase();
  let matchingOptions = schoolClassOptionsCache.filter((item) => {
    const programmeText = String(item.programme || item.type || item.category || '').toLowerCase();
    const nameText = String(item.name || item.className || item.id || '').toLowerCase();
    const idText = String(item.id || '').toLowerCase();
    if (programme.includes('igsce')) {
      return programmeText.includes('igsce') || nameText.includes('grade') || idText.includes('grade') || programmeText.includes('cambridge');
    }
    return programmeText.includes('msce') || nameText.includes('form') || idText.includes('form') || programmeText.includes('secondary');
  });

  if (matchingOptions.length === 0 && schoolClassOptionsCache.length > 0) {
    matchingOptions = schoolClassOptionsCache;
  }

  const currentValue = classSelect.value;
  classSelect.innerHTML = '<option value="">Select Class</option>' + (matchingOptions.length > 0
    ? matchingOptions.map((item) => `<option value="${escapeHtml(String(item.id || '').trim())}">${escapeHtml(String(item.name || item.id || 'Class'))}</option>`).join('')
    : '<option value="">No classes available yet</option>');

  if (currentValue && classSelect.querySelector(`option[value="${currentValue}"]`)) {
    classSelect.value = currentValue;
  }
}



function setupSchoolForm() {
  if (!schoolForm) return;
  const storageKey = 'nzeruSchoolDraft';

  
  const prefillProfileData = async () => {
    try {
      if (typeof NzeruRoleManager !== 'undefined' && NzeruRoleManager.getSignedInProfile) {
        const profile = await NzeruRoleManager.getSignedInProfile();
        if (profile) {
          const pType = profile.programmeType || profile.programme || '';
          if (pType) {
            const progRadios = schoolForm.querySelectorAll('input[name="programme"]');
            progRadios.forEach(r => {
              if (r.value.toLowerCase() === pType.toLowerCase() || 
                 (pType.toLowerCase().includes('igcse') && r.value === 'IGSCE') || 
                 (pType.toLowerCase().includes('msce') && r.value === 'MSCE')) {
                r.checked = true;
              }
              r.disabled = true; 
              r.parentElement.style.opacity = '0.7'; 
            });
            
            const activeRadio = schoolForm.querySelector('input[name="programme"]:checked');
            if(activeRadio) activeRadio.dispatchEvent(new Event('change'));
          }

          const classId = profile.classId || profile.classIds?.[0] || '';
          if (classId) {
            const classSelect = schoolForm.querySelector('select[name="classId"]');
            if (classSelect) {
              
              setTimeout(() => {
                if(!classSelect.querySelector(`option[value="${classId}"]`)) {
                   const opt = document.createElement('option');
                   opt.value = classId;
                   opt.textContent = classId.toUpperCase();
                   classSelect.appendChild(opt);
                }
                classSelect.value = classId;
                classSelect.disabled = true;
              }, 500);
            }
          }
        }
      }
    } catch (e) {
      console.warn('Error prefilling form:', e);
    }
  };
  
  if (typeof firebase !== 'undefined' && firebase.auth) {
    firebase.auth().onAuthStateChanged(user => {
      if (user) prefillProfileData();
    });
  }


  const refreshSchoolClassOptions = async () => {
    const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || 'MSCE';
    await loadSchoolClassOptions();
    renderSchoolClassOptions(programme);
  };

  
  const renderSubjectPickers = () => {
    const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || '';
    const isIgsce = programme.includes('IGSCE');
    const list = isIgsce ? subjects.igsce : subjects.msce;

    
    const igsceBlock = document.getElementById('igsceLevelBlock');
    if (igsceBlock) {
      igsceBlock.style.display = isIgsce ? 'block' : 'none';
      const select = igsceBlock.querySelector('select');
      if (select) select.required = isIgsce;
    }

    const compPicker = document.getElementById('compulsorySubjectsPicker');
    const extraPicker = document.getElementById('extraSubjectsPicker');

    if (!compPicker || !extraPicker) return;

    
    compPicker.innerHTML = '';
    extraPicker.innerHTML = '';

    
    list.forEach(subject => {
      const opt = document.createElement('div');
      opt.className = 'subject-option';
      opt.dataset.subject = subject;
      opt.innerHTML = `
        <div class="check-pill"><i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i></div>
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

    
    const extraPicker = document.getElementById('extraSubjectsPicker');
    if (!extraPicker) return;

    const programme = schoolForm.querySelector('input[name="programme"]:checked')?.value || '';
    const isIgsce = programme.includes('IGSCE');
    const list = isIgsce ? subjects.igsce : subjects.msce;

    
    extraPicker.innerHTML = '';
    list.forEach(subject => {
      if (selectedCompulsory.includes(subject)) return;

      const opt = document.createElement('div');
      opt.className = 'subject-option';
      opt.dataset.subject = subject;
      opt.innerHTML = `
        <div class="check-pill"><i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i></div>
        <span>${subject}</span>
      `;
      opt.addEventListener('click', () => {
        opt.classList.toggle('selected');
        updateExtraSelection();
      });
      extraPicker.appendChild(opt);
    });

    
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
    radio.addEventListener('change', async () => {
      
      const compPicker = document.getElementById('compulsorySubjectsPicker');
      const extraPicker = document.getElementById('extraSubjectsPicker');
      if (compPicker) {
        compPicker.querySelectorAll('.subject-option').forEach(opt => opt.classList.remove('selected'));
      }
      if (extraPicker) {
        extraPicker.querySelectorAll('.subject-option').forEach(opt => opt.classList.remove('selected'));
      }
      renderSubjectPickers();
      await refreshSchoolClassOptions();
    });
  });

  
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

  
  const nextStepButtons = schoolForm.querySelectorAll('.next-step');
  const prevStepButtons = schoolForm.querySelectorAll('.prev-step');

  nextStepButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const currentStep = Number(schoolForm.dataset.currentStep || 0);

      
      if (!validateStep(schoolForm, currentStep)) {
        return;
      }

      
      if (currentStep === 0) {
        const consentCheckbox = schoolForm.querySelector('input[name="consent"]');
        if (!consentCheckbox?.checked) {
          alert('Please consent to proceed with registration.');
          return;
        }
      }

      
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

  
  const copyButtons = schoolForm.querySelectorAll('.copy-btn');
  copyButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const text = btn.dataset.copy;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = btn.textContent;
        btn.innerHTML = '<i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Copied!';
        setTimeout(() => {
          btn.textContent = originalText;
        }, 2000);
      });
    });
  });

  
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

  
  const submitBtn = document.getElementById('schoolSubmitBtn');

  submitBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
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
  const classId = schoolForm.querySelector('select[name="classId"]')?.value || '';
  const refNumber = generateTrackingNumber('NZR');

  delete values.schoolReceipt; 

  const payload = {
      formType: 'school',
      ...values,
      programme: programme,
      programmeType: programme,
      classId: classId,
      selectedClassId: classId,
      compulsorySubjects: compulsorySubjects,
      extraSubjects: extraSubjects,
      selectedSubjects: [...compulsorySubjects, ...extraSubjects],
      fee: fee,
      applicationNumber: refNumber,
      paymentStatus: selectedPayment === 'now' ? 'Uploaded' : 'Pending',
      applicationStatus: 'pending',
      status: 'Pending',
    };

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    const appDoc = `Application for ${values.studentName} - ${programme}`;
    const invoiceDoc = `Invoice - ${formatMoney(fee)}`;

    try {
      if (receiptFile) {
        payload.receiptBase64 = await fileToBase64(receiptFile);
        payload.receiptFileName = receiptFile.name;
      }

      await sendToNzeruBackend(payload);
      try {
        if (typeof db !== 'undefined' && payload.applicationNumber) {
          db.collection('invoices').doc(payload.applicationNumber).set({
            applicationNumber: payload.applicationNumber,
            studentName: values.studentName || values.fullName || '',
            studentEmail: values.studentEmail || values.email || '',
            programmeType: programme,
            classId: classId,
            selectedSubjects: payload.selectedSubjects || [],
            totalAmount: fee,
            amount: fee,
            paymentStatus: 'Paid',
            status: 'Paid',
            paymentDate: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function(){});
        }
      } catch (_) {}
      showSuccessScreen('schoolSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, schoolForm);
    } catch (err) {
      console.error('Submission failed:', err);
      alert('An error occurred during submission. Please try again.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });

  
  schoolForm.dataset.currentStep = 0;
  updateProgress(schoolForm);
  renderSubjectPickers();
  refreshSchoolClassOptions().catch(() => {});
  renderSchoolInvoice(schoolForm);
}



function setupProfessionalForm() {
  if (!professionalForm) return;
  const storageKey = 'nzeruProfessionalDraft';

  
  const prefillProfessionalProfileData = async () => {
    try {
      if (typeof NzeruRoleManager !== 'undefined' && NzeruRoleManager.getSignedInProfile) {
        const profile = await NzeruRoleManager.getSignedInProfile();
        if (profile) {
          const classId = profile.classId || profile.classIds?.[0] || '';
          if (classId) {
            const classSelect = professionalForm.querySelector('select[name="classId"]');
            if (classSelect) {
              setTimeout(() => {
                if(!classSelect.querySelector(`option[value="${classId}"]`)) {
                   const opt = document.createElement('option');
                   opt.value = classId;
                   opt.textContent = classId.toUpperCase();
                   classSelect.appendChild(opt);
                }
                classSelect.value = classId;
                classSelect.disabled = true;
              }, 500);
            }
          }
        }
      }
    } catch (e) {
      console.warn('Error prefilling professional form:', e);
    }
  };
  
  if (typeof firebase !== 'undefined' && firebase.auth) {
    firebase.auth().onAuthStateChanged(user => {
      if (user) prefillProfessionalProfileData();
    });
  }
  const urlCourse = getQueryParam('course')?.trim();
  const selectedInput = professionalForm.querySelector('#selectedCourseInput');

  
  buildCourseCards(professionalForm, urlCourse);

  
  const nextStepButtons = professionalForm.querySelectorAll('.next-step');
  const prevStepButtons = professionalForm.querySelectorAll('.prev-step');

  nextStepButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const currentStep = Number(professionalForm.dataset.currentStep || 0);
      
      
      if (!validateStep(professionalForm, currentStep)) {
        return;
      }

      
      if (currentStep === 0) {
        const consentCheckbox = professionalForm.querySelector('input[name="consent"]');
        if (!consentCheckbox?.checked) {
          alert('Please consent to proceed with registration.');
          return;
        }
      }

      
      if (currentStep === 1 && urlCourse && selectedInput?.value) {
        goToStep(professionalForm, 3);
      } else {
        goToStep(professionalForm, currentStep + 1);
      }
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

  
  setupDragDrop(
    document.getElementById('proDragDropZone'),
    professionalForm.querySelector('input[name="professionalReceipt"]'),
    document.getElementById('proReceiptPreview'),
    () => {
      if (paymentContinueBtn) paymentContinueBtn.disabled = false;
    }
  );

  
  const copyButtons = professionalForm.querySelectorAll('.copy-btn');
  copyButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const text = btn.dataset.copy;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = btn.textContent;
        btn.innerHTML = '<i data-lucide="check" style="width:16px;height:16px;vertical-align:middle;"></i> Copied!';
        setTimeout(() => {
          btn.textContent = originalText;
        }, 2000);
      });
    });
  });

  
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

    const getDynamicFee = () => calculateProfessionalFee(professionalForm.querySelector('#selectedCourseInput')?.value || data.course);

    viewAppBtn?.addEventListener('click', () => {
      const currentValues = collectFormValues(professionalForm);
      const currentFee = calculateProfessionalFee(currentValues.course || data.course);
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
        <p><strong>Full Name:</strong> ${escapeHtml(currentValues.fullName || data.fullName || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(currentValues.email || data.email || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(currentValues.phone || data.phone || 'Pending')}<br><strong>Residence:</strong> ${escapeHtml(currentValues.residence || data.residence || 'Pending')}<br><strong>Occupation:</strong> ${escapeHtml(currentValues.occupation || data.occupation || 'N/A')}</p>
        <h2>Course Information</h2>
        <p><strong>Course:</strong> ${escapeHtml(currentValues.course || data.course || 'Pending')}<br><strong>Learning Mode:</strong> ${escapeHtml(currentValues.learningMode || data.learningMode || 'Online (Self-Paced)')}<br><strong>Fee:</strong> ${formatMoney(currentFee)}</p>
      `;
      showDocumentPreview('Application Form', body);
    });

    viewInvBtn?.addEventListener('click', () => {
      const currentValues = collectFormValues(professionalForm);
      const currentFee = calculateProfessionalFee(currentValues.course || data.course);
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
        <p><strong>${escapeHtml(currentValues.fullName || data.fullName || 'Applicant')}</strong><br>${escapeHtml(currentValues.email || data.email || '')}<br>${escapeHtml(currentValues.phone || data.phone || '')}</p>
        <table>
          <thead><tr><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(currentValues.course || data.course || 'Professional Development Course')}</td><td>${formatMoney(currentFee)}</td></tr>
          </tbody>
          <tfoot class="total-row"><tr><td>Total Due</td><td>${formatMoney(currentFee)}</td></tr></tfoot>
        </table>
        <div class="note"><strong>Payment Instructions:</strong> Please make payment to one of the accounts provided in your application and upload the receipt to complete your registration.</div>
      `;
      showDocumentPreview('Invoice', body);
    });

    downloadAppBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      const currentValues = collectFormValues(professionalForm);
      const currentFee = calculateProfessionalFee(currentValues.course || data.course);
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
        <p><strong>Full Name:</strong> ${escapeHtml(currentValues.fullName || data.fullName || 'Pending')}<br><strong>Email:</strong> ${escapeHtml(currentValues.email || data.email || 'Pending')}<br><strong>Phone:</strong> ${escapeHtml(currentValues.phone || data.phone || 'Pending')}<br><strong>Residence:</strong> ${escapeHtml(currentValues.residence || data.residence || 'Pending')}<br><strong>Occupation:</strong> ${escapeHtml(currentValues.occupation || data.occupation || 'N/A')}</p>
        <h2>Course Information</h2>
        <p><strong>Course:</strong> ${escapeHtml(currentValues.course || data.course || 'Pending')}<br><strong>Learning Mode:</strong> ${escapeHtml(currentValues.learningMode || data.learningMode || 'Online (Self-Paced)')}<br><strong>Fee:</strong> ${formatMoney(currentFee)}</p>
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
      const currentValues = collectFormValues(professionalForm);
      const currentFee = calculateProfessionalFee(currentValues.course || data.course);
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
        <p><strong>${escapeHtml(currentValues.fullName || data.fullName || 'Applicant')}</strong><br>${escapeHtml(currentValues.email || data.email || '')}<br>${escapeHtml(currentValues.phone || data.phone || '')}</p>
        <table>
          <thead><tr><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(currentValues.course || data.course || 'Professional Development Course')}</td><td>${formatMoney(currentFee)}</td></tr>
          </tbody>
          <tfoot class="total-row"><tr><td>Total Due</td><td>${formatMoney(currentFee)}</td></tr></tfoot>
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

  
  const submitBtn = document.getElementById('proSubmitBtn');

  submitBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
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
    const selectedCard = document.querySelector('.course-select-card.selected');
    const trainingId = selectedCard?.dataset?.id || String(values.course || '').toLowerCase().replace(/\s+/g, '-');
    const isCustom = selectedCard?.dataset?.custom === 'true';

    delete values.professionalReceipt; 

    const payload = {
      formType: 'professional',
      ...values,
      trainingId: trainingId,
      trainingName: values.course,
      isCustomTraining: isCustom,
      fee: fee,
      applicationNumber: refNumber,
      paymentStatus: selectedPayment === 'now' ? 'Uploaded' : 'Pending',
      submittedAt: new Date().toISOString()
    };

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';

    const appDoc = `Application for ${values.fullName} - ${values.course}`;
    const invoiceDoc = `Invoice - ${formatMoney(fee)}`;

    try {
      if (receiptFile) {
        payload.receiptBase64 = await fileToBase64(receiptFile);
        payload.receiptFileName = receiptFile.name;
      }

      await sendToNzeruBackend(payload);

      try {
        if (typeof db !== 'undefined' && payload.applicationNumber) {
          db.collection('invoices').doc(payload.applicationNumber).set({
            applicationNumber: payload.applicationNumber,
            studentName: values.fullName || values.studentName || '',
            studentEmail: values.email || values.studentEmail || '',
            trainingId: trainingId,
            trainingName: values.course || '',
            totalAmount: fee,
            amount: fee,
            paymentStatus: 'Paid',
            status: 'Paid',
            paymentDate: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function(){});
        }
      } catch (_) {}

      
      
      showSuccessScreen('proSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, professionalForm);
    } catch (err) {
      console.error('Automatic submission failed, falling back to email draft:', err);

      showSuccessScreen('proSuccessScreen', refNumber, selectedPayment, appDoc, invoiceDoc, professionalForm);

      
      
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

  
  professionalForm.dataset.currentStep = 0;
  updateProgress(professionalForm);
  renderProfessionalSummary(professionalForm);
}

const initParallax = () => {
  
};

initParallax();


document.addEventListener('DOMContentLoaded', () => {
  setupProfessionalForm();
  setupSchoolForm();
});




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

      
      if (relativeBottom > 0 && relativeTop < windowHeight) {
        if (data.isMobile) {
          data.bg.style.transform = 'none';
        } else {
          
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

  
  window.addEventListener('load', () => {
    updateDimensions();
    handlePremiumParallax();
  });

  updateDimensions();
  handlePremiumParallax();
};

initPremiumHeroParallax();



const initScrollReveal = () => {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        
        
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

  
  $$('.reveal-on-scroll, .reveal-stagger').forEach((el) => revealObserver.observe(el));
};

initScrollReveal();



const initializeFaqAccordion = () => {
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  if (!faqItems.length) return;

  faqItems.forEach((item) => {
    const button = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (!button || !answer) return;

    button.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');

      faqItems.forEach((entry) => {
        entry.classList.remove('active');
        const entryButton = entry.querySelector('.faq-question');
        if (entryButton) {
          entryButton.setAttribute('aria-expanded', 'false');
        }
      });

      if (!isOpen) {
        item.classList.add('active');
        button.setAttribute('aria-expanded', 'true');
      }
    });
  });
};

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

initializeFaqAccordion();
initializeNavbar();

async function renderDynamicProfessionalPage() {
  const grid = document.getElementById('profTrainingsGrid');
  if (!grid) return;

  const trainings = await getOrFetchTrainings();
  if (!trainings || trainings.length === 0) return;

  
  const publishedTrainings = trainings.filter(t => 
    t.status === 'published' || t.status === 'Published' || !t.status || t.status !== 'draft'
  );

  grid.innerHTML = publishedTrainings.map(t => {
    const feeDisplay = formatMoney(t.fees || 50000);
    const category = (t.category || 'business').toLowerCase();
    const imageSrc = t.imageUrl || '../assets/images/professional-dev-banner.webp';
    return `
      <article class="training-card" data-category="${escapeHtml(category)}" data-training-id="${escapeHtml(t.trainingId || t.id || '')}">
        <div class="thumb ${escapeHtml(category)}">
          <img src="${escapeHtml(imageSrc)}" alt="${escapeHtml(t.title)} training" loading="lazy" decoding="async">
        </div>
        <h3>${escapeHtml(t.title)}</h3>
        <p>${escapeHtml(t.description || 'Advance your workplace & technical skills with expert online instruction.')}</p>
        <span><span class="icon-inline icon-inline--sm"><img src="../assets/images/icons/calendar.webp" alt=""></span> ${escapeHtml(t.duration || 'Flexible')}</span>
        <span><span class="icon-inline icon-inline--sm"><img src="../assets/images/icons/money.webp" alt=""></span> ${feeDisplay} / month</span>
        <a class="btn solid" href="login.html?tab=signup&programme=Professional&course=${encodeURIComponent(t.title)}">Enroll Now</a>
      </article>
    `;
  }).join('');
}

function setupTrainingsRealtimeSync() {
  if (typeof db !== 'undefined' && db && typeof db.collection === 'function') {
    try {
      db.collection('trainings').onSnapshot(() => {
        getOrFetchTrainings(true).then(() => {
          renderDynamicProfessionalPage();
          const proForm = document.getElementById('professionalRegistrationForm');
          if (proForm) {
            const urlCourse = getQueryParam('course')?.trim();
            buildCourseCards(proForm, urlCourse);
          }
        });
      }, (err) => {
        console.warn('[NZERU] Realtime trainings sync warning:', err);
      });
    } catch (e) {
      console.warn('[NZERU] Could not subscribe to trainings realtime updates:', e);
    }
  }
}

const initProfessionalPageSync = () => {
  renderDynamicProfessionalPage();
  setupTrainingsRealtimeSync();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initProfessionalPageSync);
} else {
  initProfessionalPageSync();
}



