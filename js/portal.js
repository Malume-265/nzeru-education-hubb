/* =========================================================
   NZERU Education Hub — Portal Auth & Data Engine
   ========================================================= */

(function () {
  // Detect WordPress Mode
  const isWP = window.nzeruWPActive === true;

  /* =========================================================
     REGISTRATION BACKEND (Google Apps Script) — dashboard read
     Paste the SAME Web App URL used in js/main.js, and the SAME
     DASHBOARD_TOKEN set in backend/Code.gs. Until both are set,
     the admin dashboard shows local demo data only.
     ========================================================= */
  const NZERU_BACKEND_URL = 'PASTE_YOUR_DEPLOYED_APPS_SCRIPT_URL_HERE';
  const NZERU_DASHBOARD_TOKEN = 'PASTE_A_LONG_RANDOM_SECRET_HERE';

  function backendConfigured() {
    return NZERU_BACKEND_URL && !NZERU_BACKEND_URL.includes('PASTE_YOUR_DEPLOYED')
      && NZERU_DASHBOARD_TOKEN && !NZERU_DASHBOARD_TOKEN.includes('PASTE_A_LONG');
  }

  function fetchRealApplications() {
    if (!backendConfigured()) return Promise.resolve(null);
    const url = `${NZERU_BACKEND_URL}?token=${encodeURIComponent(NZERU_DASHBOARD_TOKEN)}`;
    return fetch(url)
      .then((res) => res.json())
      .then((data) => (data.success ? data.applications : null))
      .catch(() => null); // fail silently to local demo data — dashboard should never hard-crash
  }

  function pushStatusToBackend(appId, newStatus) {
    if (!backendConfigured()) return Promise.resolve({ success: false });
    return fetch(NZERU_BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'updateStatus', id: appId, status: newStatus, token: NZERU_DASHBOARD_TOKEN })
    })
      .then((res) => res.json())
      .catch(() => ({ success: false }));
  }

  // Local Storage Mock DB keys
  const KEYS = {
    SESSION: 'nzeru_session',
    USERS: 'nzeru_users',
    APPLICATIONS: 'nzeru_applications',
    CLASSES: 'nzeru_classes',
    LESSONS: 'nzeru_lessons',
    INVOICES: 'nzeru_invoices',
    DRAFTS: 'nzeru_drafts'
  };

  // Default Mock Datasets for Local Mode
  const DEFAULT_USERS = [
    { email: 'admin@nzeru.com', password: 'password', name: 'Timothy Nzeru', role: 'administrator' },
    { email: 'officer@nzeru.com', password: 'password', name: 'Chikondi Phiri', role: 'admissions_officer' },
    { email: 'teacher@nzeru.com', password: 'password', name: 'Dr. Joseph Banda', role: 'teacher', assignedClasses: ['class-1', 'class-2'] },
    { email: 'student@nzeru.com', password: 'password', name: 'Grace Maseko', role: 'student', enrolledClasses: ['class-1'], applicationStatus: 'Enrolled' }
  ];

  const DEFAULT_CLASSES = [
    { id: 'class-1', name: 'MSCE Mathematics Support', type: 'MSCE', teacher: 'Dr. Joseph Banda', students: ['student@nzeru.com'] },
    { id: 'class-2', name: 'IGSCE Physics Advanced', type: 'IGSCE', teacher: 'Dr. Joseph Banda', students: [] },
    { id: 'class-3', name: 'Microsoft Excel for Business', type: 'Professional Development', teacher: 'Chikondi Phiri', students: [] }
  ];

  const DEFAULT_LESSONS = [
    { id: 'les-1', classId: 'class-1', title: 'Quadratic Equations Made Easy', videoUrl: 'https://www.youtube.com/watch?v=XepTYsD8gRE', resources: [{ title: 'Class Notes PDF', url: '#', type: 'pdf' }, { title: 'Practice Exercises', url: '#', type: 'assignment' }] },
    { id: 'les-2', classId: 'class-1', title: 'Trigonometry Ratios and Identities', videoUrl: 'https://www.youtube.com/watch?v=PUB0TaZ7BHU', resources: [{ title: 'Trig Formula Sheet', url: '#', type: 'notes' }] },
    { id: 'les-3', classId: 'class-2', title: 'Newtonian Mechanics & Force vectors', videoUrl: 'https://vimeo.com/76979871', resources: [{ title: 'Physics Lab Guide', url: '#', type: 'pdf' }] }
  ];

  const DEFAULT_APPLICATIONS = [
    { id: 'app-101', studentName: 'Grace Maseko', studentEmail: 'student@nzeru.com', studentPhone: '+265 991 12 34 56', studentGender: 'Female', studentDob: '2008-05-14', studentDistrict: 'Blantyre', guardianName: 'John Maseko', guardianRelationship: 'Father', guardianPhone: '+265 881 98 76 54', guardianEmail: 'john@maseko.com', programme: 'MSCE Programme', compulsorySubjects: ['Mathematics', 'English', 'Biology', 'Chemistry', 'Physics', 'Geography'], extraSubjects: [], fee: 30000, trackingNumber: 'NZR-2026-100234', status: 'Enrolled', date: '2026-07-01' },
    { id: 'app-102', studentName: 'Alex Chimwaza', studentEmail: 'alex@chimwaza.net', studentPhone: '+265 994 55 66 77', studentGender: 'Male', studentDob: '2007-11-20', studentDistrict: 'Lilongwe', guardianName: 'Mary Chimwaza', guardianRelationship: 'Mother', guardianPhone: '+265 884 22 33 44', guardianEmail: 'mary@chimwaza.net', programme: 'IGSCE Programme', compulsorySubjects: ['Mathematics', 'Additional Mathematics', 'Physics', 'Chemistry', 'English', 'Geography'], extraSubjects: ['ICT'], fee: 40000, trackingNumber: 'NZR-2026-100235', status: 'Pending', date: '2026-07-12' }
  ];

  const DEFAULT_INVOICES = [
    { id: 'inv-101', applicationNo: 'NZR-2026-100234', studentName: 'Grace Maseko', amount: 30000, status: 'Paid', date: '2026-07-01', receiptUrl: '#' },
    { id: 'inv-102', applicationNo: 'NZR-2026-100235', studentName: 'Alex Chimwaza', amount: 40000, status: 'Pending', date: '2026-07-12', receiptUrl: null }
  ];

  // Database helpers
  function initMockDB() {
    if (!localStorage.getItem(KEYS.USERS)) localStorage.setItem(KEYS.USERS, JSON.stringify(DEFAULT_USERS));
    if (!localStorage.getItem(KEYS.CLASSES)) localStorage.setItem(KEYS.CLASSES, JSON.stringify(DEFAULT_CLASSES));
    if (!localStorage.getItem(KEYS.LESSONS)) localStorage.setItem(KEYS.LESSONS, JSON.stringify(DEFAULT_LESSONS));
    if (!localStorage.getItem(KEYS.APPLICATIONS)) localStorage.setItem(KEYS.APPLICATIONS, JSON.stringify(DEFAULT_APPLICATIONS));
    if (!localStorage.getItem(KEYS.INVOICES)) localStorage.setItem(KEYS.INVOICES, JSON.stringify(DEFAULT_INVOICES));
  }

  if (!isWP) {
    initMockDB();
  }

  // Unified API Client
  const NzeruAPI = {
    // Auth functions
    getCurrentUser: function () {
      if (isWP) {
        return window.WP_USER || null;
      } else {
        const session = localStorage.getItem(KEYS.SESSION);
        return session ? JSON.parse(session) : null;
      }
    },

    login: function (email, password) {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_user_login');
          formData.append('email', email);
          formData.append('password', password);

          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          })
            .then(res => res.json())
            .then(data => {
              if (data.success) {
                resolve(data.user);
              } else {
                reject(data.message || 'Invalid credentials');
              }
            })
            .catch(err => reject('Network error. Please try again.'));
        } else {
          setTimeout(() => {
            const users = JSON.parse(localStorage.getItem(KEYS.USERS));
            const user = users.find(u => u.email === email && u.password === password);
            if (user) {
              const sessionUser = { ...user };
              delete sessionUser.password;
              localStorage.setItem(KEYS.SESSION, JSON.stringify(sessionUser));
              resolve(sessionUser);
            } else {
              reject('Invalid email address or password.');
            }
          }, 400);
        }
      });
    },

    logout: function () {
      return new Promise((resolve) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_logout');
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(() => {
            window.location.href = window.wpApiSettings.homeUrl;
            resolve();
          });
        } else {
          localStorage.removeItem(KEYS.SESSION);
          resolve();
        }
      });
    },

    // Applications Management
    submitApplication: function (payload) {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_submit_application');
          Object.entries(payload).forEach(([key, val]) => {
            if (Array.isArray(val)) {
              val.forEach(v => formData.append(key + '[]', v));
            } else {
              formData.append(key, val);
            }
          });

          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          })
            .then(res => res.json())
            .then(data => {
              if (data.success) {
                localStorage.setItem('nzeru_registered', 'true');
                resolve(data);
              } else {
                reject(data.message || 'Submission failed');
              }
            })
            .catch(() => reject('Error submitting application.'));
        } else {
          setTimeout(() => {
            const applications = JSON.parse(localStorage.getItem(KEYS.APPLICATIONS));
            const invoices = JSON.parse(localStorage.getItem(KEYS.INVOICES));

            const appId = 'app-' + (100 + applications.length + 1);
            const trackingNumber = payload.applicationNumber || 'NZR-2026-' + Math.floor(100000 + Math.random() * 900000);

            const newApp = {
              id: appId,
              studentName: payload.studentName || payload.fullName,
              studentEmail: payload.studentEmail || payload.email,
              studentPhone: payload.studentPhone || payload.phone,
              studentGender: payload.studentGender || 'N/A',
              studentDob: payload.studentDob || 'N/A',
              studentDistrict: payload.studentDistrict || payload.residence || 'Blantyre',
              guardianName: payload.guardianName || 'N/A',
              guardianRelationship: payload.guardianRelationship || 'N/A',
              guardianPhone: payload.guardianPhone || 'N/A',
              guardianEmail: payload.guardianEmail || 'N/A',
              programme: payload.programme || payload.course,
              compulsorySubjects: payload.compulsorySubjects || [],
              extraSubjects: payload.extraSubjects || [],
              fee: payload.fee,
              trackingNumber: trackingNumber,
              status: 'Pending',
              date: new Date().toISOString().slice(0, 10)
            };

            const newInv = {
              id: 'inv-' + (100 + invoices.length + 1),
              applicationNo: trackingNumber,
              studentName: newApp.studentName,
              amount: newApp.fee,
              status: payload.paymentStatus && payload.paymentStatus.includes('Uploaded') ? 'Paid' : 'Pending',
              date: newApp.date,
              receiptUrl: payload.paymentStatus && payload.paymentStatus.includes('Uploaded') ? '#' : null
            };

            applications.push(newApp);
            invoices.push(newInv);

            localStorage.setItem(KEYS.APPLICATIONS, JSON.stringify(applications));
            localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
            localStorage.setItem('nzeru_registered', 'true');

            resolve({ success: true, trackingNumber, fee: payload.fee });
          }, 600);
        }
      });
    },

    // Get Dashboard Portals details
    getDashboardData: function () {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_get_dashboard_data');
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          })
            .then(res => res.json())
            .then(data => {
              if (data.success) resolve(data.data);
              else reject(data.message || 'Failed to fetch portal data');
            })
            .catch(() => reject('Error retrieving portal data.'));
        } else {
          setTimeout(() => {
            const user = NzeruAPI.getCurrentUser();
            if (!user) {
              reject('No active session.');
              return;
            }

            const classes = JSON.parse(localStorage.getItem(KEYS.CLASSES));
            const lessons = JSON.parse(localStorage.getItem(KEYS.LESSONS));
            const applications = JSON.parse(localStorage.getItem(KEYS.APPLICATIONS));
            const invoices = JSON.parse(localStorage.getItem(KEYS.INVOICES));
            const users = JSON.parse(localStorage.getItem(KEYS.USERS));

            const response = {};

            if (user.role === 'student') {
              response.classes = classes.filter(c => c.students.includes(user.email));
              const classIds = response.classes.map(c => c.id);
              response.lessons = lessons.filter(l => classIds.includes(l.classId));
              response.invoices = invoices.filter(inv => {
                const app = applications.find(a => a.trackingNumber === inv.applicationNo);
                return app && app.studentEmail === user.email;
              });
              response.profile = user;
              resolve(response);
            } else if (user.role === 'teacher') {
              response.classes = classes.filter(c => c.teacher === user.name);
              const classIds = response.classes.map(c => c.id);
              response.lessons = lessons.filter(l => classIds.includes(l.classId));

              const enrolledEmails = [];
              response.classes.forEach(c => enrolledEmails.push(...c.students));
              response.students = users.filter(u => enrolledEmails.includes(u.email));
              response.profile = user;
              resolve(response);
            } else if (user.role === 'administrator' || user.role === 'admissions_officer') {
              response.students = users.filter(u => u.role === 'student');
              response.teachers = users.filter(u => u.role === 'teacher');
              response.classes = classes;
              response.lessons = lessons;
              response.profile = user;

              // Real applicants (from the Google Sheet backend) take priority
              // over the built-in demo records once the backend is wired up.
              fetchRealApplications().then((realApps) => {
                if (realApps) {
                  response.applications = realApps;
                  response.invoices = realApps.map((a) => ({
                    id: `inv-${a.id}`,
                    applicationNo: a.trackingNumber,
                    studentName: a.studentName,
                    amount: a.fee,
                    status: a.paymentStatus && String(a.paymentStatus).includes('Uploaded') ? 'Paid' : 'Pending',
                    date: a.date,
                    receiptUrl: a.receiptUrl || null
                  }));
                  response.usingLiveData = true;
                } else {
                  response.applications = applications;
                  response.invoices = invoices;
                  response.usingLiveData = false;
                }
                resolve(response);
              });
            } else {
              resolve(response);
            }
          }, 300);
        }
      });
    },

    // Administrative Actions
    adminUpdateStatus: function (appId, newStatus) {
      return new Promise((resolve) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'update_status');
          formData.append('app_id', appId);
          formData.append('status', newStatus);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else {
          const isLiveApplication = /^(school|professional)-\d+$/.test(appId);

          if (isLiveApplication) {
            pushStatusToBackend(appId, newStatus).then((result) => resolve(result || { success: true }));
            return;
          }

          const applications = JSON.parse(localStorage.getItem(KEYS.APPLICATIONS));
          const appIndex = applications.findIndex(a => a.id === appId);
          if (appIndex !== -1) {
            applications[appIndex].status = newStatus;
            localStorage.setItem(KEYS.APPLICATIONS, JSON.stringify(applications));

            if (newStatus === 'Enrolled') {
              const invoices = JSON.parse(localStorage.getItem(KEYS.INVOICES));
              const invIndex = invoices.findIndex(i => i.applicationNo === applications[appIndex].trackingNumber);
              if (invIndex !== -1) {
                invoices[invIndex].status = 'Paid';
                localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
              }
            }
          }
          resolve({ success: true });
        }
      });
    },

    adminCreateStudentAccount: function (appId) {
      return new Promise((resolve) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'create_student');
          formData.append('app_id', appId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else {
          if (/^(school|professional)-\d+$/.test(appId)) {
            resolve({ success: false, message: 'Account creation for live applicants isn\'t wired up yet — create their login manually for now.' });
            return;
          }
          const applications = JSON.parse(localStorage.getItem(KEYS.APPLICATIONS));
          const app = applications.find(a => a.id === appId);
          if (app) {
            const users = JSON.parse(localStorage.getItem(KEYS.USERS));
            if (!users.some(u => u.email === app.studentEmail)) {
              users.push({
                email: app.studentEmail,
                password: 'password',
                name: app.studentName,
                role: 'student',
                enrolledClasses: [],
                applicationStatus: 'Enrolled'
              });
              localStorage.setItem(KEYS.USERS, JSON.stringify(users));
            }
            app.status = 'Enrolled';
            localStorage.setItem(KEYS.APPLICATIONS, JSON.stringify(applications));
          }
          resolve({ success: true });
        }
      });
    },

    adminAssignClass: function (studentEmail, classId) {
      return new Promise((resolve) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'assign_class');
          formData.append('student_email', studentEmail);
          formData.append('class_id', classId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else {
          const classes = JSON.parse(localStorage.getItem(KEYS.CLASSES));
          const users = JSON.parse(localStorage.getItem(KEYS.USERS));
          const classIndex = classes.findIndex(c => c.id === classId);
          if (classIndex !== -1) {
            if (!classes[classIndex].students.includes(studentEmail)) {
              classes[classIndex].students.push(studentEmail);
              localStorage.setItem(KEYS.CLASSES, JSON.stringify(classes));
            }
          }

          const userIndex = users.findIndex(u => u.email === studentEmail);
          if (userIndex !== -1 && !users[userIndex].enrolledClasses.includes(classId)) {
            users[userIndex].enrolledClasses.push(classId);
            localStorage.setItem(KEYS.USERS, JSON.stringify(users));
          }
          resolve({ success: true });
        }
      });
    },

    adminGenerateInvoice: function (appId) {
      return new Promise((resolve) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'generate_invoice');
          formData.append('app_id', appId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else {
          if (/^(school|professional)-\d+$/.test(appId)) {
            resolve({ success: false, message: 'Live applicants already have an invoice — it\'s generated automatically from their submission.' });
            return;
          }
          const applications = JSON.parse(localStorage.getItem(KEYS.APPLICATIONS));
          const invoices = JSON.parse(localStorage.getItem(KEYS.INVOICES));
          const app = applications.find(a => a.id === appId);
          if (app) {
            const existing = invoices.find(inv => inv.applicationNo === app.trackingNumber);
            if (!existing) {
              invoices.push({
                id: 'inv-' + (100 + invoices.length + 1),
                applicationNo: app.trackingNumber,
                studentName: app.studentName,
                amount: app.fee || 0,
                status: 'Pending',
                date: new Date().toISOString().slice(0, 10),
                receiptUrl: null
              });
              localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
            }
          }
          resolve({ success: true });
        }
      });
    },

    adminCreateClass: function (payload) {
      return new Promise((resolve) => {
        const classes = JSON.parse(localStorage.getItem(KEYS.CLASSES));
        const newClass = {
          id: payload.id || `class-${classes.length + 1}`,
          name: payload.name,
          type: payload.type,
          teacher: payload.teacher,
          students: []
        };
        classes.push(newClass);
        localStorage.setItem(KEYS.CLASSES, JSON.stringify(classes));
        resolve({ success: true, class: newClass });
      });
    },

    adminCreateTeacher: function (payload) {
      return new Promise((resolve) => {
        const users = JSON.parse(localStorage.getItem(KEYS.USERS));
        const newTeacher = {
          email: payload.email,
          password: payload.password || 'password',
          name: payload.name,
          role: 'teacher',
          assignedClasses: payload.assignedClasses || []
        };
        if (!users.some(u => u.email === newTeacher.email)) {
          users.push(newTeacher);
          localStorage.setItem(KEYS.USERS, JSON.stringify(users));
        }
        resolve({ success: true, teacher: newTeacher });
      });
    },

    adminCreateLesson: function (payload) {
      return new Promise((resolve) => {
        const lessons = JSON.parse(localStorage.getItem(KEYS.LESSONS));
        const newLesson = {
          id: payload.id || `les-${lessons.length + 1}`,
          classId: payload.classId,
          title: payload.title,
          videoUrl: payload.videoUrl,
          resources: payload.resources || []
        };
        lessons.push(newLesson);
        localStorage.setItem(KEYS.LESSONS, JSON.stringify(lessons));
        resolve({ success: true, lesson: newLesson });
      });
    },

    // Teacher Upload Actions
    teacherAddLesson: function (classId, title, videoUrl, resources) {
      return new Promise((resolve) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_teacher_update_lessons');
          formData.append('class_id', classId);
          formData.append('title', title);
          formData.append('video_url', videoUrl);
          formData.append('resources', JSON.stringify(resources));

          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else {
          const lessons = JSON.parse(localStorage.getItem(KEYS.LESSONS));
          const newLesson = {
            id: 'les-' + (lessons.length + 1),
            classId,
            title,
            videoUrl,
            resources: resources || []
          };
          lessons.push(newLesson);
          localStorage.setItem(KEYS.LESSONS, JSON.stringify(lessons));
          resolve({ success: true });
        }
      });
    }
  };

  // Expose API globally
  window.NzeruAPI = NzeruAPI;

  // Dynamic Navigation state updates on page load
  document.addEventListener('DOMContentLoaded', function () {
    const user = NzeruAPI.getCurrentUser();
    const registered = localStorage.getItem('nzeru_registered') === 'true';

    const regDropdown = document.querySelector('.register-dropdown');
    if (!regDropdown) return;

    const inPages = window.location.pathname.includes('/pages/');
    const dashboardLink = inPages ? 'dashboard.html' : 'pages/dashboard.html';

    if (user) {
      regDropdown.outerHTML = `
        <div class="register-dropdown">
          <a class="register-pill active" href="${isWP ? window.wpApiSettings.dashboardUrl : dashboardLink}">Dashboard</a>
        </div>
      `;
    } else if (registered) {
      regDropdown.outerHTML = `
        <div class="register-dropdown">
          <a class="register-pill" href="${isWP ? window.wpApiSettings.dashboardUrl : dashboardLink}">Login</a>
        </div>
      `;
    }
  });

})();
