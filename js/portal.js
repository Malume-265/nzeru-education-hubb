

(function () {
  const isWP = window.nzeruWPActive === true;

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
      .catch(() => null); 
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

  function logDashboardIssue(message, detail) {
  }

  function getActiveDb() {
    return typeof db !== 'undefined' ? db : null;
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function normalizeAccountStatus(status) {
    if (typeof window !== 'undefined' && window.NzeruRoleManager && window.NzeruRoleManager.normalizeAccountStatus) {
      return window.NzeruRoleManager.normalizeAccountStatus(status);
    }
    const value = String(status || 'pending').toLowerCase();
    if (['approved', 'active', 'enrolled'].includes(value)) return 'approved';
    if (['suspended', 'paused'].includes(value)) return 'suspended';
    if (['rejected', 'declined'].includes(value)) return 'rejected';
    if (['deleted', 'removed'].includes(value)) return 'deleted';
    if (['disabled'].includes(value)) return 'disabled';
    if (['incomplete'].includes(value)) return 'pending';
    return 'pending';
  }

  async function deleteAuthUser(uid) {
    try {
      const currentUser = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
      if (!currentUser) return;
      const idToken = await currentUser.getIdToken();
      await fetch('/.netlify/functions/deleteAuthUser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + idToken },
        body: JSON.stringify({ uid })
      });
    } catch (e) {}
  }

  const LMS_CLASS_OPTIONS = {
    msce: ['form1', 'form2', 'form3', 'form4'],
    igsce: ['grade7', 'grade8', 'grade9'],
    professional: ['professional']
  };

  function normalizeLmsProgrammeType(value) {
    const smooth = String(value || '').trim().toLowerCase();
    if (smooth.includes('igsce')) return 'IGSCE';
    if (smooth.includes('professional') || smooth.includes('course') || smooth.includes('training')) return 'Professional Training';
    return 'MSCE';
  }

  function normalizeLmsClassId(value, programmeType) {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized) {
      return 'unassigned';
    }
    return normalized;
  }

  function getLmsEnrollmentData(application, userUid) {
    const programmeType = normalizeLmsProgrammeType(application?.programmeType || application?.programme || application?.course || 'MSCE');
    const classId = normalizeLmsClassId(application?.classId || application?.selectedClassId || application?.classIds?.[0] || application?.class_id || application?.selectedClass || '', programmeType);
    const academicYear = String(application?.academicYear || new Date().getFullYear());
    const selectedSubjects = Array.isArray(application?.selectedSubjects)
      ? application.selectedSubjects
      : Array.isArray(application?.compulsorySubjects)
        ? [...application.compulsorySubjects, ...(Array.isArray(application?.extraSubjects) ? application.extraSubjects : [])]
        : [];

    return {
      studentId: userUid || application?.studentEmail || application?.userId || application?.uid || '',
      programmeId: programmeType.toLowerCase().replace(/\s+/g, '-'),
      programmeType,
      classId,
      academicYear,
      status: 'active',
      selectedSubjects,
      subjects: selectedSubjects,
      applicationId: application?.id || application?.applicationNumber || '',
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  async function ensureLmsClassRecord(dbRef, classId, programmeType) {
    if (!dbRef || !classId) return null;
    const classRef = dbRef.collection('classes').doc(classId);
    const classSnap = await classRef.get().catch(() => null);
    if (classSnap && classSnap.exists) {
      return classSnap.data();
    }

    const fallbackName = programmeType === 'IGSCE'
      ? String(classId).toUpperCase()
      : programmeType === 'Professional Training'
        ? 'Professional Programme'
        : String(classId).toUpperCase();

    await classRef.set({
      id: classId,
      name: fallbackName,
      programme: programmeType,
      type: programmeType,
      year: String(new Date().getFullYear()),
      teacherId: '',
      teacherIds: [],
      studentIds: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).catch(() => {});

    return { id: classId, name: fallbackName, programme: programmeType };
  }

  async function syncClassStudentRoster(classId, studentEmail, action = 'add') {
    const dbRef = getActiveDb();
    if (!dbRef || !classId || !studentEmail) return;

    const normalizedClassId = String(classId || '').trim().toLowerCase();
    if (!normalizedClassId) return;

    const classRef = dbRef.collection('classes').doc(normalizedClassId);
    const classSnap = await classRef.get().catch(() => null);
    if (classSnap && classSnap.exists) {
      const existingStudents = Array.isArray(classSnap.data()?.studentIds)
        ? classSnap.data().studentIds
        : Array.isArray(classSnap.data()?.students)
          ? classSnap.data().students
          : [];

      const normalizedStudentEmail = normalizeEmail(studentEmail);
      const nextStudents = action === 'remove'
        ? existingStudents.filter(item => normalizeEmail(item) !== normalizedStudentEmail)
        : Array.from(new Set([...existingStudents, normalizedStudentEmail]));

      await classRef.set({
        studentIds: nextStudents,
        students: nextStudents,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    }
  }

  async function provisionStudentEnrollmentFromApplication(application, userUid) {
    const dbRef = getActiveDb();
    if (!dbRef) return null;

    const enrollmentData = getLmsEnrollmentData(application, userUid);
    const programmeType = enrollmentData.programmeType;
    const classId = enrollmentData.classId;

    const safeClassId = String(classId || 'unassigned').trim().toLowerCase() || 'unassigned';
    const selectedSubjects = Array.isArray(enrollmentData.selectedSubjects) ? enrollmentData.selectedSubjects : [];
    const applicantEmail = normalizeEmail(application?.studentEmail || application?.email || '');

    await ensureLmsClassRecord(dbRef, safeClassId, programmeType);

    
    if (window.NzeruChat && typeof window.NzeruChat.ensureClassChat === 'function') {
      const fallbackName = programmeType === 'IGSCE'
        ? String(safeClassId).toUpperCase()
        : programmeType === 'Professional Training'
          ? 'Professional Programme'
          : String(safeClassId).toUpperCase();
      window.NzeruChat.ensureClassChat(safeClassId, fallbackName, programmeType).catch(() => {});
    }

    const studentEnrollmentRef = dbRef.collection('studentEnrollments').doc(String(userUid || enrollmentData.studentId || application?.id || 'unassigned'));
    await studentEnrollmentRef.set({
      ...enrollmentData,
      classIds: [safeClassId],
      selectedSubjects,
      enrolledClasses: [safeClassId]
    }, { merge: true }).catch(() => {});

    const userId = userUid || application?.uid || application?.userId || application?.studentId || null;
    if (userId) {
      await dbRef.collection('users').doc(userId).set({
        programmeType,
        classId: safeClassId,
        classIds: [safeClassId],
        enrolledClasses: [safeClassId],
        selectedSubjects,
        academicYear: enrollmentData.academicYear,
        status: 'approved',
        approved: true,
        registrationComplete: true,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    }

    if (applicantEmail) {
      await dbRef.collection('students').doc(applicantEmail).set({
        programmeType,
        classId: safeClassId,
        classIds: [safeClassId],
        enrolledClasses: [safeClassId],
        selectedSubjects,
        academicYear: enrollmentData.academicYear,
        status: 'approved',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    }

    await syncStudentClassMembership(applicantEmail, safeClassId, 'add').catch(() => {});
    await syncClassStudentRoster(safeClassId, applicantEmail, 'add').catch(() => {});
    return enrollmentData;
  }

  async function syncStudentClassMembership(studentEmail, classId, action) {
    const dbRef = getActiveDb();
    if (!dbRef || !studentEmail || !classId) return;

    const membershipUpdate = action === 'remove'
      ? { classIds: firebase.firestore.FieldValue.arrayRemove(classId), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }
      : { classIds: firebase.firestore.FieldValue.arrayUnion(classId), updatedAt: firebase.firestore.FieldValue.serverTimestamp() };

    const normalizedStudentEmail = normalizeEmail(studentEmail);
    await dbRef.collection('students').doc(normalizedStudentEmail).set(membershipUpdate, { merge: true }).catch(() => {});

    const userQuery = await dbRef.collection('users').where('email', '==', normalizedStudentEmail).limit(1).get().catch(() => ({ empty: true, docs: [] }));
    if (!userQuery.empty) {
      await dbRef.collection('users').doc(userQuery.docs[0].id).set(membershipUpdate, { merge: true }).catch(() => {});
    }
  }

  function normalizeDashboardUser(item) {
    const normalized = { ...item };
    normalized.role = normalizeNzeruRole(normalized.role || item.userType);
    normalized.name = normalized.name || [normalized.firstName, normalized.lastName].filter(Boolean).join(' ') || normalized.email || 'NZERU User';
    
    let statusVal = String(normalized.status || normalized.accountStatus || normalized.approvalStatus || 'pending').toLowerCase();
    if (normalized.approved === true || normalized.isApproved === true || String(normalized.paymentStatus).toLowerCase() === 'approved') {
      statusVal = 'approved';
    }
    if (statusVal === 'enrolled') statusVal = 'approved';
    
    normalized.status = statusVal;
    return normalized;
  }

  function dedupeById(items, key = 'id') {
    const seen = new Set();
    return (items || []).filter((item) => {
      const id = item[key] || item.email || item.uid || item.id;
      if (!id || seen.has(String(id))) return false;
      seen.add(String(id));
      return true;
    });
  }

  async function migrateLegacyStudentData(dbRef, user, response) {
    if (!dbRef || !user || String(user.role || '').toLowerCase() !== 'student') return;

    const currentUserEmail = normalizeEmail(user.email);
    const currentUid = String(user.uid || '').trim();
    const fallbackEnrollment = (response.studentEnrollments || []).find((enrollment) => {
      const studentId = String(enrollment.studentId || enrollment.studentEmail || '').trim();
      return studentId && (studentId === currentUserEmail || studentId === currentUid || studentId === String(user.email || '').trim());
    }) || null;

    const fallbackClassId = String(
      user.classId || user.classIds?.[0] || response.profile?.classId || fallbackEnrollment?.classId || (response.classes && response.classes[0] && response.classes[0].id) || ''
    ).trim().toLowerCase();

    const fallbackProgrammeType = String(
      user.programmeType || response.profile?.programmeType || fallbackEnrollment?.programmeType || (response.classes && response.classes[0] && response.classes[0].programme) || ''
    ).trim();

    const fallbackSubjects = Array.isArray(user.selectedSubjects) && user.selectedSubjects.length > 0
      ? user.selectedSubjects
      : Array.isArray(fallbackEnrollment?.selectedSubjects) && fallbackEnrollment.selectedSubjects.length > 0
        ? fallbackEnrollment.selectedSubjects
        : Array.isArray(response.profile?.selectedSubjects) && response.profile.selectedSubjects.length > 0
          ? response.profile.selectedSubjects
          : [];

    const payload = {};
    if (!user.programmeType && fallbackProgrammeType) payload.programmeType = fallbackProgrammeType;
    if (!user.classId && fallbackClassId) payload.classId = fallbackClassId;
    if (fallbackSubjects.length > 0 && !Array.isArray(user.selectedSubjects)) payload.selectedSubjects = fallbackSubjects;

    if (Object.keys(payload).length === 0) return;

    try {
      const updates = [];
      if (currentUserEmail) updates.push(dbRef.collection('students').doc(currentUserEmail).set(payload, { merge: true }).catch(() => {}));
      if (currentUid) updates.push(dbRef.collection('users').doc(currentUid).set(payload, { merge: true }).catch(() => {}));
      await Promise.all(updates);
      if (response.profile) Object.assign(response.profile, payload);
    } catch (error) {
      ;
    }
  }

  function formatApplication(app) {
    const studentName = app.studentName || app.applicantName || app.name || 'Applicant';
    const studentEmail = app.studentEmail || app.applicantEmail || '';
    const studentPhone = app.studentPhone || app.applicantPhone || '';
    const programme = app.programme || app.course || app.formType || 'Application';
    return {
      ...app,
      studentName,
      studentEmail,
      studentPhone,
      programme,
      status: app.status || 'Pending',
      date: app.date || (app.submittedAt ? String(app.submittedAt).slice(0, 10) : ''),
      fee: Number(app.fee || app.amount || 0)
    };
  }

  function formatPayment(payment) {
    return {
      ...payment,
      applicationNo: payment.applicationNo || payment.trackingNumber || payment.id,
      studentName: payment.studentName || payment.applicantName || '',
      amount: Number(payment.amount || 0),
      status: payment.status || 'Pending',
      date: payment.date || '',
      receiptUrl: payment.receiptUrl || null
    };
  }

  function buildDashboardChartData(data) {
    const apps = (data.applications || []).map(formatApplication);
    const invoices = (data.invoices || []).map(formatPayment);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const growthSeries = months.map((month) => {
      const monthIndex = months.indexOf(month);
      return apps.filter((app) => {
        if (!app.date) return false;
        const appDate = new Date(app.date);
        return !Number.isNaN(appDate.getTime()) && appDate.getMonth() === monthIndex;
      }).length;
    });

    const revenueSeries = months.map((month) => {
      const monthIndex = months.indexOf(month);
      return invoices.filter((invoice) => {
        if (!invoice.date) return false;
        const invDate = new Date(invoice.date);
        return !Number.isNaN(invDate.getTime()) && invDate.getMonth() === monthIndex && String(invoice.status).toLowerCase() === 'paid';
      }).reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
    });

    const enrollmentSeries = [0, 0, 0];
    apps.forEach((app) => {
      const programme = String(app.programme || '').toLowerCase();
      if (programme.includes('msce')) enrollmentSeries[0] += 1;
      else if (programme.includes('igcse')) enrollmentSeries[1] += 1;
      else if (programme.includes('professional')) enrollmentSeries[2] += 1;
    });

    return {
      studentGrowth: growthSeries,
      revenue: revenueSeries,
      enrollment: enrollmentSeries
    };
  }

  async function fetchFireStoreCollection(collectionName, queryBuilder) {
    const dbRef = getActiveDb();
    if (!dbRef) {
      return [];
    }

    try {
      let ref = dbRef.collection(collectionName);
      if (typeof queryBuilder === 'function') ref = queryBuilder(ref);
      const snapshot = await ref.get();
      const docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      return docs;
    } catch (error) {
      return [];
    }
  }

  let cachedUser = null;
  let authReadyResolve = null;
  const authReady = new Promise((resolve) => {
    authReadyResolve = resolve;
  });

  function resolveAuthReady(userData) {
    cachedUser = userData;
    if (authReadyResolve) {
      authReadyResolve(userData);
      authReadyResolve = null;
    }
  }

  async function syncCachedUser(user) {
    if (!user) {
      resolveAuthReady(null);
      return null;
    }

    try {
      const dbRef = getActiveDb();
      const profileDoc = await dbRef.collection('users').doc(user.uid).get().catch((error) => {
        return { exists: false };
      });
      let profileDocData = profileDoc.exists ? profileDoc.data() : null;
      if (!profileDocData) {
        const createdProfile = await window.NzeruFirebase?.ensureUserProfileDocument?.(user, 'student', {});
        if (createdProfile) {
          profileDocData = createdProfile;
        }
      }

      
      if (profileDocData && typeof NzeruAccountGuard !== 'undefined') {
        var _gStatus = NzeruAccountGuard.normalize(profileDocData.status);
        if (_gStatus !== 'approved') {
          var _currentPath = window.location.pathname || '';
          var _expectedPage = _gStatus === 'rejected' ? 'account-rejected.html' : 'account-suspended.html';
          if (_gStatus === 'pending') _expectedPage = 'account-pending.html';
          if (_currentPath.indexOf(_expectedPage) === -1) {
            NzeruAccountGuard.forceLogout();
            NzeruAccountGuard.redirect(_gStatus);
            return null;
          }
        }
      }

      let studentDocData = null;
      let teacherDocData = null;

      if (user.email) {
        const normalizedEmail = normalizeEmail(user.email);
        const studentDoc = await dbRef.collection('students').doc(normalizedEmail).get();
        if (studentDoc.exists) {
          studentDocData = studentDoc.data();
        }

        let teacherQuery = await dbRef.collection('teachers').where('email', '==', user.email).limit(1).get();
        if (teacherQuery.empty && normalizedEmail !== user.email) {
          teacherQuery = await dbRef.collection('teachers').where('email', '==', normalizedEmail).limit(1).get();
        }
        if (teacherQuery.empty) {
          teacherQuery = await dbRef.collection('teachers').where('uid', '==', user.uid).limit(1).get();
        }
        if (teacherQuery.empty && normalizedEmail) {
          const teacherByEmailDoc = await dbRef.collection('teachers').doc(normalizedEmail).get().catch(() => ({ exists: false }));
          if (teacherByEmailDoc.exists) {
            teacherQuery = { empty: false, docs: [teacherByEmailDoc] };
          }
        }
        if (teacherQuery.empty && user.uid) {
          const teacherByUidDoc = await dbRef.collection('teachers').doc(user.uid).get().catch(() => ({ exists: false }));
          if (teacherByUidDoc.exists) {
            teacherQuery = { empty: false, docs: [teacherByUidDoc] };
          }
        }
        if (!teacherQuery.empty) {
          teacherDocData = teacherQuery.docs[0].data();
        }
      }

      let profileData = null;
      if (profileDocData || studentDocData || teacherDocData) {
        profileData = {
          ...(studentDocData || {}),
          ...(profileDocData || {}),
          ...(teacherDocData || {})
        };

        if (studentDocData && studentDocData.status) {
          const studentStatus = String(studentDocData.status).toLowerCase();
          if (studentStatus === 'enrolled' || studentStatus === 'approved' || studentStatus === 'active') {
            profileData.status = 'approved';
            profileData.isApproved = true;
          }
        }
      }

      let resolvedRole = 'student';
      const userDocRole = profileDocData ? normalizeNzeruRole(profileDocData.role) : null;
      if (userDocRole === 'administrator') {
        resolvedRole = 'administrator';
      } else if (userDocRole === 'teacher' || teacherDocData) {
        resolvedRole = 'teacher';
      } else if (userDocRole === 'student' || studentDocData) {
        resolvedRole = 'student';
      } else if (userDocRole === 'professional') {
        resolvedRole = 'professional';
      }

      if (resolvedRole === 'teacher') {
        const teacherClassIds = Array.from(new Set([
          ...(Array.isArray(teacherDocData?.classIds) ? teacherDocData.classIds : []),
          ...(Array.isArray(profileDocData?.classIds) ? profileDocData.classIds : []),
          ...(Array.isArray(teacherDocData?.assignedClasses) ? teacherDocData.assignedClasses : []),
          ...(Array.isArray(profileDocData?.assignedClasses) ? profileDocData.assignedClasses : [])
        ]));
        const teacherSubjectIds = Array.from(new Set([
          ...(Array.isArray(teacherDocData?.subjectIds) ? teacherDocData.subjectIds : []),
          ...(Array.isArray(profileDocData?.subjectIds) ? profileDocData.subjectIds : []),
          ...(Array.isArray(teacherDocData?.assignedSubjects) ? teacherDocData.assignedSubjects : []),
          ...(Array.isArray(profileDocData?.assignedSubjects) ? profileDocData.assignedSubjects : [])
        ]));
        const isTeacherApproved = (teacherDocData && (teacherDocData.approved === true || teacherDocData.status === 'approved')) ||
          (profileDocData && (profileDocData.approved === true || profileDocData.status === 'approved'));

        profileData = {
          ...(profileDocData || {}),
          ...(teacherDocData || {}),
          role: 'teacher',
          email: normalizeEmail(user.email),
          name: teacherDocData?.name || profileDocData?.name || user.displayName || user.email,
          status: isTeacherApproved ? 'approved' : 'pending',
          approved: isTeacherApproved,
          classIds: teacherClassIds,
          subjectIds: teacherSubjectIds,
          assignedClasses: teacherClassIds,
          assignedSubjects: teacherSubjectIds
        };

        const teacherUpdates = {
          role: 'teacher',
          email: normalizeEmail(user.email),
          name: profileData.name,
          status: isTeacherApproved ? 'approved' : 'pending',
          approved: isTeacherApproved,
          registrationComplete: true,
          classIds: teacherClassIds,
          subjectIds: teacherSubjectIds,
          assignedClasses: teacherClassIds,
          assignedSubjects: teacherSubjectIds,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        if (teacherQuery && !teacherQuery.empty) {
          await dbRef.collection('teachers').doc(teacherQuery.docs[0].id).set(teacherUpdates, { merge: true });
        } else {
          await dbRef.collection('teachers').doc(user.uid).set({
            uid: user.uid,
            ...teacherUpdates
          }, { merge: true });
        }

        await dbRef.collection('users').doc(user.uid).set(teacherUpdates, { merge: true });
      }

      const profile = profileData ? normalizeDashboardUser({
        id: profileDoc.exists ? profileDoc.id : user.uid,
        uid: user.uid,
        ...profileData,
        role: resolvedRole
      }) : normalizeDashboardUser({
        id: user.uid,
        uid: user.uid,
        name: user.displayName || user.email,
        email: user.email,
        role: resolvedRole,
        status: 'pending',
        registrationComplete: false
      });

      profile.role = resolvedRole;

      if (profile.role === 'teacher') {
        const teacherApproved = profile.approved === true || profile.status === 'approved';
        profile.isApproved = teacherApproved;
        profile.approved = teacherApproved;
        profile.status = teacherApproved ? 'approved' : 'pending';
        profile.registrationComplete = true;
      }

      if (profile.role !== 'student' && profile.role !== 'administrator' && profile.role !== 'teacher') {
        profile.status = 'approved';
        profile.registrationComplete = true;
      }

      const merged = { uid: user.uid, email: user.email, ...profile };
      resolveAuthReady(merged);
      
      if (typeof window.NzeruPortalV2 !== 'undefined' && window.NzeruPortalV2.populateUserInitials) {
        window.NzeruPortalV2.populateUserInitials(merged.name, merged.email);
      }
      return merged;
    } catch (error) {
      logDashboardIssue('Unable to load the signed-in profile from Firestore.', error);
      resolveAuthReady({ uid: user.uid, email: user.email, name: user.displayName || user.email, role: 'student', status: 'pending', registrationComplete: false });
      
      if (typeof window.NzeruPortalV2 !== 'undefined' && window.NzeruPortalV2.populateUserInitials) {
        window.NzeruPortalV2.populateUserInitials(user.displayName || user.email, user.email);
      }
      return cachedUser;
    }
  }

  if (!isWP && typeof auth !== 'undefined') {
    auth.onAuthStateChanged(syncCachedUser);
  }

  const DEFAULT_PROFESSIONAL_TRAININGS = [
    {
      trainingId: 'microsoft-excel',
      title: 'Microsoft Excel',
      description: 'Build spreadsheets, dashboards, formulas, and reporting confidence for business and research.',
      duration: '4 weeks',
      fees: 50000,
      category: 'business',
      status: 'published',
      isCustomTraining: false,
      imageUrl: '../assets/images/professional-dev-banner.webp'
    },
    {
      trainingId: 'research-methodology',
      title: 'Research Methodology',
      description: 'Learn proposals, ethics, sampling, data handling, analysis and report writing.',
      duration: '6 weeks',
      fees: 50000,
      category: 'research',
      status: 'published',
      isCustomTraining: false,
      imageUrl: '../assets/images/subjects-banner.webp'
    },
    {
      trainingId: 'monitoring-evaluation',
      title: 'Monitoring & Evaluation',
      description: 'Design indicators, track progress, and communicate project evidence effectively.',
      duration: '5 weeks',
      fees: 50000,
      category: 'management',
      status: 'published',
      isCustomTraining: false,
      imageUrl: '../assets/images/why-choose-us.webp'
    },
    {
      trainingId: 'data-analysis',
      title: 'Data Analysis',
      description: 'Turn raw data into clear, actionable insights using practical analysis workflows.',
      duration: '5 weeks',
      fees: 50000,
      category: 'research',
      status: 'published',
      isCustomTraining: false,
      imageUrl: '../assets/images/professional-dev-banner.webp'
    },
    {
      trainingId: 'proposal-writing',
      title: 'Proposal Writing',
      description: 'Create persuasive proposals, professional reports, and structured research documents.',
      duration: '3 weeks',
      fees: 50000,
      category: 'research',
      status: 'published',
      isCustomTraining: false,
      imageUrl: '../assets/images/subjects-banner.webp'
    },
    {
      trainingId: 'project-management',
      title: 'Project Management',
      description: 'Plan, coordinate, and deliver projects on time with practical tools and frameworks.',
      duration: '6 weeks',
      fees: 50000,
      category: 'management',
      status: 'published',
      isCustomTraining: false,
      imageUrl: '../assets/images/why-choose-us.webp'
    }
  ];

  
  const NzeruAPI = {
    authReady,
    DEFAULT_PROFESSIONAL_TRAININGS,

    
    getCurrentUser: function () {
      if (isWP) {
        return window.WP_USER || null;
      }
      return cachedUser || null;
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
        } else if (typeof auth !== 'undefined') {
          auth.signInWithEmailAndPassword(email, password)
            .then((cred) => syncCachedUser(cred.user).then(() => resolve(cachedUser)))
            .catch((error) => reject(error.message || 'Invalid email address or password.'));
        } else {
          reject('Firebase auth is not available.');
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
        } else if (typeof auth !== 'undefined') {
          auth.signOut().then(() => {
            resolveAuthReady(null);
            resolve();
          }).catch(() => {
            resolveAuthReady(null);
            resolve();
          });
        } else {
          resolve();
        }
      });
    },

    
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
          if (typeof db !== 'undefined') {
            const currentUser = firebase.auth().currentUser;
            const appData = {
              ...payload,
              status: 'Pending',
              paymentStatus: payload.paymentStatus || 'Pending',
              date: new Date().toISOString().slice(0, 10),
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            if (currentUser) {
              appData.userId = currentUser.uid;
              appData.uid = currentUser.uid;
              appData.studentEmail = appData.studentEmail || currentUser.email;
              appData.email = appData.email || currentUser.email;
            }
            db.collection('applications').add(appData)
              .then((ref) => resolve({ success: true, id: ref.id, trackingNumber: appData.applicationNumber || ref.id }))
              .catch((error) => reject(error.message || 'Error submitting application.'));
            return;
          }
          reject('Firebase is not available.');
        }
      });
    },

    
    getTrainings: async function () {
      const dbRef = getActiveDb();
      let firebaseTrainings = [];
      if (dbRef) {
        try {
          const snap = await dbRef.collection('trainings').get();
          if (snap && !snap.empty) {
            firebaseTrainings = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          }
        } catch (err) {
          ;
        }
      }

      const result = DEFAULT_PROFESSIONAL_TRAININGS.map(def => {
        const found = firebaseTrainings.find(t => 
          (t.id && t.id === def.trainingId) || 
          (t.trainingId && t.trainingId === def.trainingId) ||
          (t.title && t.title.toLowerCase().trim() === def.title.toLowerCase().trim())
        );
        if (found) {
          return {
            ...def,
            ...found,
            fees: Number(found.fees ?? def.fees)
          };
        }
        return { ...def };
      });

      firebaseTrainings.forEach(ft => {
        const exists = result.some(r => 
          (r.id && r.id === ft.id) || 
          (r.trainingId && r.trainingId === ft.trainingId) ||
          (r.title && r.title.toLowerCase().trim() === ft.title.toLowerCase().trim())
        );
        if (!exists) {
          result.push({
            id: ft.id || ft.trainingId,
            trainingId: ft.id || ft.trainingId || ('custom-' + Date.now()),
            title: ft.title || 'Untitled Training',
            description: ft.description || '',
            duration: ft.duration || 'Flexible',
            fees: Number(ft.fees || 50000),
            category: ft.category || 'Professional Development',
            status: ft.status || 'published',
            isCustomTraining: ft.isCustomTraining !== false,
            imageUrl: ft.imageUrl || '../assets/images/professional-dev-banner.webp',
            ...ft
          });
        }
      });

      return result;
    },

    saveTraining: async function (trainingData) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firestore unavailable.');
      
      const id = trainingData.id || trainingData.trainingId || ('training_' + Date.now());
      const payload = {
        trainingId: id,
        title: trainingData.title || '',
        description: trainingData.description || '',
        duration: trainingData.duration || '',
        fees: Number(trainingData.fees || 0),
        category: trainingData.category || 'Professional Development',
        status: trainingData.status || 'published',
        isCustomTraining: trainingData.isCustomTraining !== false,
        imageUrl: trainingData.imageUrl || '',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      if (!trainingData.id && !trainingData.createdAt) {
        payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      }

      await dbRef.collection('trainings').doc(id).set(payload, { merge: true });
      return { success: true, id, ...payload };
    },

    deleteTraining: async function (trainingId, trainingTitle) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firestore unavailable.');

      
      await dbRef.collection('trainings').doc(trainingId).delete().catch(() => {});

      
      try {
        const updatePayload = { trainingId: null, classId: null };
        const studentsSnap = await dbRef.collection('students').where('trainingId', '==', trainingId).get().catch(() => ({ empty: true, docs: [] }));
        if (studentsSnap && !studentsSnap.empty) {
          studentsSnap.docs.forEach(doc => doc.ref.update(updatePayload).catch(() => {}));
        }

        const usersSnap = await dbRef.collection('users').where('trainingId', '==', trainingId).get().catch(() => ({ empty: true, docs: [] }));
        if (usersSnap && !usersSnap.empty) {
          usersSnap.docs.forEach(doc => doc.ref.update(updatePayload).catch(() => {}));
        }

        if (trainingTitle) {
          const studentsTitleSnap = await dbRef.collection('students').where('programme', '==', trainingTitle).get().catch(() => ({ empty: true, docs: [] }));
          if (studentsTitleSnap && !studentsTitleSnap.empty) {
            studentsTitleSnap.docs.forEach(doc => doc.ref.update(updatePayload).catch(() => {}));
          }
        }
      } catch (err) {
        ;
      }

      return { success: true };
    },

    
    getDashboardData: async function () {
      if (isWP) {
        const formData = new FormData();
        formData.append('action', 'nzeru_get_dashboard_data');
        const res = await fetch(window.wpApiSettings.adminAjaxUrl, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.success) return data.data;
        throw new Error(data.message || 'Failed to fetch portal data');
      }

      const dbRef = getActiveDb();
      if (!dbRef) {
        throw new Error('Firebase Firestore is unavailable.');
      }

      const user = cachedUser || await authReady;
      if (!user) {
        throw new Error('No active session.');
      }

      const role = normalizeNzeruRole(user.role);
      const response = { profile: user };

      try {
        const isAdmin = ['administrator', 'admin', 'admissions_officer'].includes(role);

        let usersDocs = [];
        let studentsDocs = [];
        let teachersDocs = [];
        let classesDocs = [];

        
        const otherCollectionsPromise = Promise.all([
          fetchFireStoreCollection('subjects'),
          fetchFireStoreCollection('applications'),
          fetchFireStoreCollection('payments'),
          fetchFireStoreCollection('lessons'),
          fetchFireStoreCollection('assessments'),
          fetchFireStoreCollection('notifications'),
          fetchFireStoreCollection('assignments'),
          fetchFireStoreCollection('announcements'),
          fetchFireStoreCollection('programmes'),
          fetchFireStoreCollection('academicYears'),
          fetchFireStoreCollection('timetables'),
          fetchFireStoreCollection('teacherAssignments'),
          fetchFireStoreCollection('studentEnrollments')
        ]);

        if (isAdmin) {
          const adminCollections = await Promise.all([
            fetchFireStoreCollection('users'),
            fetchFireStoreCollection('students'),
            fetchFireStoreCollection('teachers'),
            fetchFireStoreCollection('classes')
          ]);
          usersDocs = adminCollections[0];
          studentsDocs = adminCollections[1];
          teachersDocs = adminCollections[2];
          classesDocs = adminCollections[3];
        } else {
          
          teachersDocs = await fetchFireStoreCollection('teachers');

          
          let freshTeacherProfile = null;
          let freshUserProfile = null;
          let freshStudentProfile = null;
          try {
            const userEmail = user.email ? normalizeEmail(user.email) : '';
            const [teacherSnap, userSnap, studentSnap] = await Promise.all([
              dbRef.collection('teachers').doc(user.uid).get().catch(() => null),
              dbRef.collection('users').doc(user.uid).get().catch(() => null),
              userEmail ? dbRef.collection('students').doc(userEmail).get().catch(() => null) : null
            ]);
            if (teacherSnap && teacherSnap.exists) freshTeacherProfile = teacherSnap.data();
            if (userSnap && userSnap.exists) freshUserProfile = userSnap.data();
            if (studentSnap && studentSnap.exists) freshStudentProfile = studentSnap.data();
          } catch (e) {
            console.warn('[NZERU] Could not re-fetch fresh profiles:', e);
          }

          
          const classIdSet = new Set([
            ...(user.classIds || []),
            ...(user.assignedClasses || []),
            ...(user.enrolledClasses || []),
            ...(user.classId ? [user.classId] : []),
            ...(freshUserProfile?.classIds || []),
            ...(freshUserProfile?.assignedClasses || []),
            ...(freshUserProfile?.enrolledClasses || []),
            ...(freshTeacherProfile?.classIds || []),
            ...(freshTeacherProfile?.assignedClasses || []),
            ...(freshStudentProfile?.classIds || []),
            ...(freshStudentProfile?.assignedClasses || []),
            ...(freshStudentProfile?.enrolledClasses || [])
          ].filter(Boolean));

          if (freshUserProfile) {
            Object.assign(user, freshUserProfile);
            response.profile = { ...response.profile, ...freshUserProfile };
          }
          if (freshTeacherProfile) {
            const tf = freshTeacherProfile;
            if (tf.classIds) (tf.classIds).forEach(id => classIdSet.add(id));
            if (tf.assignedClasses) (tf.assignedClasses).forEach(id => classIdSet.add(id));
          }
          if (freshStudentProfile) {
            const sf = freshStudentProfile;
            if (sf.classIds) (sf.classIds).forEach(id => classIdSet.add(id));
            if (sf.assignedClasses) (sf.assignedClasses).forEach(id => classIdSet.add(id));
            if (sf.enrolledClasses) (sf.enrolledClasses).forEach(id => classIdSet.add(id));
          }

          
          try {
            const uEmail = user.email ? normalizeEmail(user.email) : '';
            const uUid = String(user.uid || '');

            const reverseQueries = [];
            if (uEmail) {
              reverseQueries.push(dbRef.collection('classes').where('studentIds', 'array-contains', uEmail).get().catch(() => null));
              reverseQueries.push(dbRef.collection('classes').where('studentIds', 'array-contains', user.email).get().catch(() => null));
              reverseQueries.push(dbRef.collection('classes').where('teacherId', '==', uEmail).get().catch(() => null));
            }
            if (uUid) {
              reverseQueries.push(dbRef.collection('classes').where('studentIds', 'array-contains', uUid).get().catch(() => null));
              reverseQueries.push(dbRef.collection('classes').where('teacherId', '==', uUid).get().catch(() => null));
              reverseQueries.push(dbRef.collection('classes').where('teacherIds', 'array-contains', uUid).get().catch(() => null));
            }

            const reverseSnaps = await Promise.all(reverseQueries);
            reverseSnaps.forEach(snap => {
              if (snap && !snap.empty) {
                snap.docs.forEach(doc => classIdSet.add(doc.id));
              }
            });
          } catch (e) {
            console.warn('[NZERU] Class reverse lookup warning:', e);
          }

          
          const classIds = Array.from(classIdSet);
          if (classIds.length > 0) {
            const snaps = await Promise.all(
              classIds.map(cid => dbRef.collection('classes').doc(cid).get().catch(err => {
                console.warn('[NZERU] Failed to fetch class doc by ID:', cid, err);
                return null;
              }))
            );
            classesDocs = snaps
              .filter(snap => snap && snap.exists)
              .map(snap => ({ id: snap.id, ...snap.data() }));
          }

          
          if (classesDocs.length === 0) {
            const allClassDocs = await fetchFireStoreCollection('classes');
            const uEmail = user.email ? normalizeEmail(user.email) : '';
            const uUid = String(user.uid || '');
            classesDocs = allClassDocs.filter(c => {
              const sIds = (c.studentIds || c.students || []).map(id => String(id).toLowerCase().trim());
              const tIds = [c.teacherId, c.teacher, ...(c.teacherIds || [])].map(id => String(id || '').toLowerCase().trim());
              return sIds.includes(uEmail) || sIds.includes(uUid) || tIds.includes(uEmail) || tIds.includes(uUid);
            });
          }
        }

        let [subjectsDocs, applicationsDocs, paymentsDocs, lessonsDocs, assessmentsDocs, notificationsDocs, assignmentsDocs, announcementsDocs, programmesDocs, academicYearsDocs, timetablesDocs, teacherAssignmentsDocs, studentEnrollmentsDocs] = await otherCollectionsPromise;

        if (isAdmin && (
          classesDocs.length === 0 ||
          subjectsDocs.length === 0 ||
          programmesDocs.length === 0 ||
          academicYearsDocs.length === 0 ||
          timetablesDocs.length === 0
        )) {
          try {
            await this.seedDefaultLmsContent().catch(() => {});
            const bootstrapCollections = await Promise.all([
              fetchFireStoreCollection('subjects'),
              fetchFireStoreCollection('classes'),
              fetchFireStoreCollection('programmes'),
              fetchFireStoreCollection('academicYears'),
              fetchFireStoreCollection('timetables')
            ]);
            subjectsDocs = bootstrapCollections[0];
            classesDocs = bootstrapCollections[1];
            programmesDocs = bootstrapCollections[2];
            academicYearsDocs = bootstrapCollections[3];
            timetablesDocs = bootstrapCollections[4];
          } catch (bootError) {
            console.warn('[NZERU] LMS bootstrap warning:', bootError);
          }
        }

        const normalizedUsers = usersDocs.map(normalizeDashboardUser);
        const normalizedStudents = dedupeById([
          ...studentsDocs.map(normalizeDashboardUser),
          ...normalizedUsers.filter((item) => normalizeNzeruRole(item.role) === 'student')
        ], 'id');
        const normalizedTeachers = dedupeById([
          ...teachersDocs.map(normalizeDashboardUser),
          ...normalizedUsers.filter((item) => ['teacher', 'tutor'].includes(String(item.role).toLowerCase()))
        ], 'id');

        const pendingFromUsers = normalizedUsers.filter((item) => {
          const normalizedRole = normalizeNzeruRole(item.role);
          const status = String(item.status || '').toLowerCase();
          return normalizedRole === 'teacher' && (status === 'pending' || status === 'under review' || (!item.approved && !status));
        });
        
        
        const pendingFromTeachers = teachersDocs
          .map(normalizeDashboardUser)
          .filter((item) => {
            const status = String(item.status || '').toLowerCase();
            return status === 'pending' || status === 'under review' || (!item.approved && !status);
          });
        
        
        const pendingTeacherMap = new Map();
        [...pendingFromTeachers, ...pendingFromUsers].forEach(t => {
          if (t && t.id) pendingTeacherMap.set(t.id, t);
        });
        const pendingTeacherApplications = Array.from(pendingTeacherMap.values());

        response.students = normalizedStudents;
        response.teachers = normalizedTeachers;
        response.teacherApplications = pendingTeacherApplications;
        response.classes = classesDocs.map((item) => ({
          ...item,
          teacher: item.teacher || item.teacherName || '',
          type: item.programme || item.type || '',
          students: item.studentIds || item.students || []
        }));
        response.subjects = subjectsDocs.map((item) => ({
          id: item.id,
          classId: item.classId || item.class || item.classIds?.[0] || '',
          name: item.name || item.title || item.subject || item.id,
          teacherId: item.teacherId || item.teacherUid || ''
        }));
        response.programmes = programmesDocs;
        response.academicYears = academicYearsDocs;
        response.timetables = timetablesDocs;
        response.teacherAssignments = teacherAssignmentsDocs;
        response.studentEnrollments = studentEnrollmentsDocs;
        response.applications = applicationsDocs.map(formatApplication);
        response.invoices = paymentsDocs.map(formatPayment);
        response.lessons = lessonsDocs;
        response.assessments = assessmentsDocs;
        response.notifications = notificationsDocs;
        response.assignments = assignmentsDocs;
        response.announcements = announcementsDocs;
        response.trainings = await NzeruAPI.getTrainings();
        response.courses = response.trainings;
        response.chartData = buildDashboardChartData(response);
        response.analytics = {
          students: response.students.length,
          teachers: response.teachers.length,
          classes: response.classes.length,
          applications: response.applications.length,
          approvedApplications: response.applications.filter((app) => ['Approved', 'Enrolled'].includes(app.status)).length,
          pendingPayments: response.invoices.filter((invoice) => String(invoice.status).toLowerCase() !== 'paid').length,
          pendingTeachers: (response.teacherApplications || []).filter(t => !t.approved).length
        };

        if (role === 'student') {
          const classIds = Array.from(new Set([
            ...(user.classIds || []),
            ...(user.assignedClasses || []),
            ...(user.enrolledClasses || []),
            ...(user.classId ? [user.classId] : [])
          ]));
          const matchedClasses = response.classes.filter((classItem) => {
            const studentIds = (classItem.studentIds || classItem.students || []).map(id => String(id).toLowerCase());
            return classIds.includes(classItem.id) || studentIds.includes(String(user.uid).toLowerCase()) || studentIds.includes(String(user.email).toLowerCase());
          });
          response.classes = matchedClasses;
          const studentClassIds = matchedClasses.map((classItem) => classItem.id);

          response.subjects = (response.subjects || []).filter((subject) => {
            const subjectClassId = String(subject.classId || '').trim().toLowerCase();
            return !subjectClassId || studentClassIds.includes(subjectClassId);
          });
          response.lessons = (response.lessons || []).filter((lesson) => studentClassIds.includes(lesson.classId));
          response.assignments = (response.assignments || []).filter((assignment) => studentClassIds.includes(assignment.classId));
          response.assessments = (response.assessments || []).filter((assessment) => studentClassIds.includes(assessment.classId) && assessment.published !== false);
          response.announcements = (response.announcements || []).filter((a) => studentClassIds.includes(a.classId) || ['all', 'student'].includes(String(a.audience || '').toLowerCase()));
          response.timetables = (response.timetables || []).filter((timetable) => studentClassIds.includes(timetable.classId));
          response.invoices = response.invoices.filter((invoice) => {
            const invoiceEmail = String(invoice.studentEmail || '').toLowerCase();
            const userEmail = String(user.email || '').toLowerCase();
            return invoiceEmail === userEmail || invoice.studentName === user.name;
          });

          await migrateLegacyStudentData(dbRef, user, response);

          
          const hasClasses =
            (user.assignedClasses && user.assignedClasses.length > 0) ||
            (response.classes && response.classes.length > 0) ||
            (user.enrolledSubjects && user.enrolledSubjects.length > 0) ||
            (user.enrollments && user.enrollments.length > 0) ||
            (response.lessons && response.lessons.length > 0);

          if (hasClasses && user.registrationComplete !== true) {
            user.registrationComplete = true;
            response.profile.registrationComplete = true;
            dbRef.collection('users').doc(user.uid).update({ registrationComplete: true }).catch(err => {
              console.warn('Failed to update registrationComplete in getDashboardData:', err);
            });
          }
        } else if (role === 'teacher') {
          const teacherClassIds = Array.from(new Set([
            ...(Array.isArray(user.classIds) ? user.classIds : []),
            ...(Array.isArray(user.assignedClasses) ? user.assignedClasses : []),
            ...(Array.isArray(user.teacherClassIds) ? user.teacherClassIds : []),
            ...(Array.isArray(response.profile?.classIds) ? response.profile.classIds : []),
            ...(Array.isArray(response.profile?.assignedClasses) ? response.profile.assignedClasses : [])
          ]));
          const matchedClasses = response.classes.filter((classItem) => {
            const classIdsLower = [classItem.id, classItem.teacherId, classItem.teacher].map(id => String(id).toLowerCase());
            return teacherClassIds.includes(classItem.id) || classIdsLower.includes(String(user.uid).toLowerCase()) || classIdsLower.includes(String(user.email).toLowerCase()) || String(classItem.teacher || '').toLowerCase() === String(user.name || '').toLowerCase();
          });
          response.classes = matchedClasses;
          const activeTeacherClassIds = matchedClasses.map((classItem) => classItem.id);
          response.subjects = (response.subjects || []).filter((subject) => {
            const subjectClassId = String(subject.classId || '').trim().toLowerCase();
            return !subjectClassId || activeTeacherClassIds.includes(subjectClassId);
          });
          response.lessons = (response.lessons || []).filter((lesson) => activeTeacherClassIds.includes(lesson.classId));
          response.assignments = (response.assignments || []).filter((assignment) => activeTeacherClassIds.includes(assignment.classId) || assignment.teacherId === user.uid);
          response.assessments = (response.assessments || []).filter((assessment) => activeTeacherClassIds.includes(assessment.classId) || assessment.teacherId === user.uid);
          response.announcements = (response.announcements || []).filter((a) => activeTeacherClassIds.includes(a.classId) || a.author === user.name || a.author === user.email);
          response.timetables = (response.timetables || []).filter((timetable) => activeTeacherClassIds.includes(timetable.classId));
          
          const allStudentIds = matchedClasses.flatMap((classItem) => classItem.studentIds || classItem.students || []);
          const uniqueStudentIds = [...new Set(allStudentIds)].filter(Boolean);
          
          if (uniqueStudentIds.length > 0) {
            const studentSnaps = await Promise.all(
              uniqueStudentIds.map(sid => dbRef.collection('students').doc(sid).get().catch(err => {
                console.warn('[NZERU] Failed to fetch student doc by ID:', sid, err);
                return null;
              }))
            );
            const studentProfiles = studentSnaps
              .filter(snap => snap && snap.exists)
              .map(snap => normalizeDashboardUser({ id: snap.id, ...snap.data() }));
            response.students = studentProfiles.length > 0 ? studentProfiles : uniqueStudentIds.map(id => ({ id, name: id, email: id }));
          } else {
            response.students = [];
          }
        }

        response.accountStatus = user.status || 'approved';
        return response;
      } catch (error) {
        console.error('Unable to build dashboard data from Firestore.', error);
        throw error;
      }
    },

    
    adminUpdateStatus: function (appId, newStatus) {
      return new Promise((resolve, reject) => {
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
        } else if (typeof db !== 'undefined') {
          const safeStatus = String(newStatus || '').trim();
          const normalizedStatus = normalizeAccountStatus(safeStatus);
          const applicationStatusValue = safeStatus.toLowerCase() === 'approved' ? 'Approved' : safeStatus.toLowerCase() === 'rejected' ? 'Rejected' : safeStatus;

          db.collection('applications').doc(appId).get().then(async (appDoc) => {
            const app = appDoc.exists ? (appDoc.data() || {}) : {};
            const updatePayload = {
              status: applicationStatusValue,
              accountStatus: normalizedStatus,
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            await db.collection('applications').doc(appId).set(updatePayload, { merge: true });

            const emailLookup = app.studentEmail || app.applicantEmail || app.email || null;
            const userIdLookup = app.userId || app.uid || null;
            const profileUpdates = {
              status: normalizedStatus,
              approved: normalizedStatus === 'approved',
              isApproved: normalizedStatus === 'approved',
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            const userPromises = [];
            if (userIdLookup) {
              userPromises.push(db.collection('users').doc(userIdLookup).set(profileUpdates, { merge: true }));
            }
            if (emailLookup) {
              const emailQuery = await db.collection('users').where('email', '==', normalizeEmail(emailLookup)).limit(1).get();
              if (!emailQuery.empty) {
                userPromises.push(emailQuery.docs[0].ref.set(profileUpdates, { merge: true }));
              }
            }

            if (userPromises.length) {
              await Promise.all(userPromises);
            }

            if (safeStatus.toLowerCase() === 'approved' || safeStatus.toLowerCase() === 'enrolled') {
              try {
                await NzeruAPI.adminCreateStudentAccount(appId);
              } catch (err) {
                console.warn('[NZERU] Auto student creation on approval warning:', err);
              }
            }

            resolve({ success: true });
          }).catch((error) => reject(error.message || 'Could not update application status.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminUpdateUserStatus: function (userId, status) {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'update_user_status');
          formData.append('user_id', userId);
          formData.append('status', status);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve).catch((error) => reject(error.message || 'Unable to update user status.'));
        } else if (typeof db !== 'undefined') {
          const normalizedStatus = normalizeAccountStatus(status);
          const updateData = {
            status: normalizedStatus,
            approved: normalizedStatus === 'approved',
            isApproved: normalizedStatus === 'approved',
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          const userRef = db.collection('users').doc(userId);

          userRef.get().then(async (userDoc) => {
            const updates = [];
            let email = null;
            if (userDoc.exists) {
              const userData = userDoc.data() || {};
              email = userData.email;

              if (normalizedStatus === 'deleted') {
                
                updates.push(db.collection('deletedUsers').doc(userId).set({
                  email: email || null,
                  deletedAt: firebase.firestore.FieldValue.serverTimestamp()
                }));
                updates.push(userRef.delete());
                deleteAuthUser(userId);
              } else {
                updates.push(userRef.set(updateData, { merge: true }));
              }
            }

            const studentId = email || userId;
            const studentRef = db.collection('students').doc(studentId);
            const studentDoc = await studentRef.get();
            if (studentDoc.exists) {
              updates.push(normalizedStatus === 'deleted' ? studentRef.delete() : studentRef.set(updateData, { merge: true }));
            } else {
              const studentQuery = await db.collection('students').where('uid', '==', userId).limit(1).get();
              if (!studentQuery.empty) {
                updates.push(normalizedStatus === 'deleted' ? studentQuery.docs[0].ref.delete() : studentQuery.docs[0].ref.set(updateData, { merge: true }));
              }
            }

            const teacherRef = db.collection('teachers').doc(userId);
            const teacherDoc = await teacherRef.get();
            if (teacherDoc.exists) {
              updates.push(normalizedStatus === 'deleted' ? teacherRef.delete() : teacherRef.set(updateData, { merge: true }));
            } else if (email) {
              const teacherEmailRef = db.collection('teachers').doc(email);
              const teacherEmailDoc = await teacherEmailRef.get();
              if (teacherEmailDoc.exists) {
                updates.push(normalizedStatus === 'deleted' ? teacherEmailRef.delete() : teacherEmailRef.set(updateData, { merge: true }));
              }
            }

            if (updates.length === 0) {
              reject('User record not found.');
              return;
            }

            Promise.all(updates)
              .then(() => resolve({ success: true }))
              .catch((error) => reject(error.message || 'Could not update user status.'));
          }).catch((error) => reject(error.message || 'Could not locate user records.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminRemoveUser: function (userId) {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'remove_user');
          formData.append('user_id', userId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve).catch((error) => reject(error.message || 'Unable to remove user.'));
        } else if (typeof db !== 'undefined') {
          const userRef = db.collection('users').doc(userId);

          userRef.get().then(async (userDoc) => {
            const deletes = [];
            const updates = [];
            let email = null;
            if (userDoc.exists) {
              const userData = userDoc.data() || {};
              email = userData.email;
              deletes.push(userRef.delete());
            }

            try {
              await db.collection('deletedUsers').doc(userId).set({
                email: email || null,
                deletedAt: firebase.firestore.FieldValue.serverTimestamp()
              });
            } catch (e) {
              reject('Could not write tombstone: ' + (e.message || 'unknown'));
              return;
            }

            const studentId = email || userId;
            const studentRef = db.collection('students').doc(studentId);
            const studentDoc = await studentRef.get();
            if (studentDoc.exists) {
              deletes.push(studentRef.delete());
            } else {
              const studentQuery = await db.collection('students').where('uid', '==', userId).limit(1).get();
              if (!studentQuery.empty) {
                deletes.push(studentQuery.docs[0].ref.delete());
              }
            }

            const teacherRef = db.collection('teachers').doc(userId);
            const teacherDoc = await teacherRef.get();
            if (teacherDoc.exists) {
              deletes.push(teacherRef.delete());
            } else if (email) {
              const teacherEmailRef = db.collection('teachers').doc(email);
              const teacherEmailDoc = await teacherEmailRef.get();
              if (teacherEmailDoc.exists) {
                deletes.push(teacherEmailRef.delete());
              }
            }

            if (email) {
              const applicationQuery = await db.collection('applications').where('studentEmail', '==', email).get();
              applicationQuery.forEach(doc => deletes.push(doc.ref.delete()));
              const enrollmentQuery = await db.collection('studentEnrollments').where('studentId', '==', email).get();
              enrollmentQuery.forEach(doc => deletes.push(doc.ref.delete()));
              const assignmentQuery = await db.collection('teacherAssignments').where('teacherEmail', '==', email).get();
              assignmentQuery.forEach(doc => deletes.push(doc.ref.delete()));
              const notificationQuery = await db.collection('notifications').where('userId', '==', userId).get();
              notificationQuery.forEach(doc => deletes.push(doc.ref.delete()));
            }

            deleteAuthUser(userId);

            if (deletes.length === 0) {
              resolve({ success: true, note: 'Tombstone written; no documents to delete.' });
              return;
            }

            Promise.all(deletes)
              .then(() => resolve({ success: true }))
              .catch((error) => reject(error.message || 'Could not remove user.'));
          }).catch((error) => reject(error.message || 'Could not locate user records.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminCreateStudentAccount: function (appId) {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'create_student');
          formData.append('app_id', appId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else if (typeof db !== 'undefined') {
            db.collection('applications').doc(appId).get().then((appDoc) => {
              if (!appDoc.exists) {
                resolve({ success: false, message: 'Application not found.' });
                return;
              }
              const app = appDoc.data() || {};
              const rawEmail = app.studentEmail || app.applicantEmail || app.email || appDoc.id;
              const studentId = normalizeEmail(rawEmail);

              
              db.collection('users').where('email', '==', studentId).limit(1).get().then((userQuery) => {
                let userUid = null;
                if (!userQuery.empty) {
                  userUid = userQuery.docs[0].id;
                } else if (app.userId || app.uid) {
                  userUid = app.userId || app.uid;
                }

                const studentData = {
                  id: studentId,
                  name: app.studentName || app.applicantName || app.fullName || 'Student',
                  email: studentId,
                  phone: app.studentPhone || app.applicantPhone || app.phone || '',
                  programme: app.programme || app.course || app.trainingName || '',
                  programmeType: normalizeLmsProgrammeType(app.programmeType || app.programme || app.course || 'MSCE'),
                  classId: normalizeLmsClassId(app.classId || app.selectedClassId || app.classIds?.[0] || app.class_id || '', normalizeLmsProgrammeType(app.programmeType || app.programme || app.course || 'MSCE')),
                  classIds: Array.isArray(app.classIds) ? app.classIds : [normalizeLmsClassId(app.classId || app.selectedClassId || app.classIds?.[0] || app.class_id || '', normalizeLmsProgrammeType(app.programmeType || app.programme || app.course || 'MSCE'))],
                  trainingId: app.trainingId || '',
                  isCustomTraining: app.isCustomTraining === true,
                  role: 'student',
                  status: 'approved',
                  approved: true,
                  createdAt: app.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                };
                if (userUid) {
                  studentData.uid = userUid;
                }

                const promises = [];
                promises.push(db.collection('students').doc(studentId).set(studentData, { merge: true }));

                if (userUid) {
                  promises.push(db.collection('users').doc(userUid).set({
                    role: 'student',
                    status: 'approved',
                    approved: true,
                    isApproved: true,
                    registrationComplete: true,
                    programme: app.programme || app.course || app.trainingName || '',
                    trainingId: app.trainingId || '',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                  }, { merge: true }));
                } else {
                  const newUserRef = db.collection('users').doc();
                  promises.push(newUserRef.set({
                    uid: newUserRef.id,
                    name: studentData.name,
                    email: studentId,
                    role: 'student',
                    status: 'approved',
                    approved: true,
                    isApproved: true,
                    registrationComplete: true,
                    programme: studentData.programme,
                    trainingId: app.trainingId || '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                  }, { merge: true }));
                }

                Promise.all(promises).then(async () => {
                  await provisionStudentEnrollmentFromApplication(app, userUid || app.userId || app.uid || studentId);
                  db.collection('applications').doc(appId).set({ status: 'Approved', updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).then(() => resolve({ success: true }));
                });
              });
            }).catch((error) => reject(error.message || 'Could not create student account.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminAssignClass: function (studentEmail, classId) {
      const normalizedEmail = normalizeEmail(studentEmail);
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'assign_class');
          formData.append('student_email', normalizedEmail);
          formData.append('class_id', classId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else if (typeof db !== 'undefined') {
          db.collection('classes').doc(classId).get().then((classDoc) => {
            if (!classDoc.exists) {
              resolve({ success: false, message: 'Class not found.' });
              return;
            }
            const currentStudents = classDoc.data().studentIds || classDoc.data().students || [];
            const nextStudents = currentStudents.includes(normalizedEmail) ? currentStudents : [...currentStudents, normalizedEmail];
            db.collection('classes').doc(classId).set({ studentIds: nextStudents, students: nextStudents, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
              .then(async () => {
                await syncStudentClassMembership(normalizedEmail, classId, 'add');
                await syncClassStudentRoster(classId, normalizedEmail, 'add');
                resolve({ success: true });
              })
              .catch((error) => reject(error.message || 'Could not assign class.'));
          });
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminGenerateInvoice: function (appId) {
      return new Promise((resolve, reject) => {
        if (isWP) {
          const formData = new FormData();
          formData.append('action', 'nzeru_admin_action');
          formData.append('sub_action', 'generate_invoice');
          formData.append('app_id', appId);
          fetch(window.wpApiSettings.adminAjaxUrl, {
            method: 'POST',
            body: formData
          }).then(res => res.json()).then(resolve);
        } else if (typeof db !== 'undefined') {
          db.collection('applications').doc(appId).get().then((appDoc) => {
            if (!appDoc.exists) {
              resolve({ success: false, message: 'Application not found.' });
              return;
            }
            const app = appDoc.data() || {};
            db.collection('payments').add({
              applicationId: appDoc.id,
              applicationNo: app.trackingNumber || app.applicationNumber || appDoc.id,
              studentName: app.studentName || app.applicantName || '',
              studentEmail: app.studentEmail || app.applicantEmail || '',
              amount: Number(app.fee || app.amount || 0),
              status: app.paymentStatus === 'Uploaded' ? 'Paid' : 'Pending',
              receiptUrl: app.receiptUrl || null,
              date: new Date().toISOString().slice(0, 10),
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => resolve({ success: true })).catch((error) => reject(error.message || 'Could not create invoice.'));
          });
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminCreateClass: function (payload) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const classId = payload.id || db.collection('classes').doc().id;
          const classData = {
            id: classId,
            name: payload.name,
            programme: payload.programme || payload.type,
            year: payload.year || String(new Date().getFullYear()),
            teacherId: payload.teacherId || '',
            studentIds: payload.studentIds || [],
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          db.collection('classes').doc(classId).set(classData, { merge: true })
            .then(async () => {
              const promises = [];
              const teacherIds = Array.from(new Set([...(payload.teacherIds || []), ...(payload.teacherId ? [payload.teacherId] : [])]));
              if (teacherIds.length > 0) {
                promises.push(db.collection('classes').doc(classId).set({
                  teacherIds,
                  teacherId: teacherIds[0],
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }).catch(() => {}));
              }
              teacherIds.forEach((teacherId) => {
                promises.push(db.collection('teachers').doc(teacherId).set(
                  { classIds: firebase.firestore.FieldValue.arrayUnion(classId), updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
                  { merge: true }
                ).catch(() => {}));
                
                db.collection('teachers').doc(teacherId).get().then((teacherDoc) => {
                  if (teacherDoc && teacherDoc.exists && teacherDoc.data().uid) {
                    promises.push(db.collection('users').doc(teacherDoc.data().uid).set(
                      { classIds: firebase.firestore.FieldValue.arrayUnion(classId), updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
                      { merge: true }
                    ).catch(() => {}));
                  }
                }).catch(() => {});
              });
              if (payload.studentIds && payload.studentIds.length > 0) {
                payload.studentIds.forEach(studentId => {
                  promises.push(syncStudentClassMembership(studentId, classId, 'add'));
                });
              }
              Promise.all(promises)
                .then(() => resolve({ success: true, class: classData }))
                .catch(() => resolve({ success: true, class: classData }));
            })
            .catch((error) => reject(error.message || 'Could not create class.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminCreateSubject: function (payload = {}) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const subjectId = String(payload.id || payload.subjectId || db.collection('subjects').doc().id).trim();
          const subjectData = {
            id: subjectId,
            name: payload.name || payload.title || subjectId,
            code: payload.code || subjectId,
            programme: payload.programme || payload.programmeType || 'MSCE',
            classId: payload.classId || '',
            teacherId: payload.teacherId || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          db.collection('subjects').doc(subjectId).set(subjectData, { merge: true })
            .then(() => resolve({ success: true, subject: subjectData }))
            .catch((error) => reject(error.message || 'Could not create subject.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminCreateTimetable: function (payload = {}) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const timetableId = String(payload.id || payload.timetableId || db.collection('timetables').doc().id).trim();
          const timetableData = {
            id: timetableId,
            classId: payload.classId || '',
            programme: payload.programme || payload.programmeType || 'MSCE',
            day: payload.day || 'Monday',
            slot: payload.slot || '08:00',
            subject: payload.subject || '',
            teacherId: payload.teacherId || '',
            teacherName: payload.teacherName || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          db.collection('timetables').doc(timetableId).set(timetableData, { merge: true })
            .then(() => resolve({ success: true, timetable: timetableData }))
            .catch((error) => reject(error.message || 'Could not create timetable.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    seedDefaultLmsContent: function () {
      return new Promise((resolve, reject) => {
        if (typeof db === 'undefined') {
          reject('Firebase is not available.');
          return;
        }

        const year = String(new Date().getFullYear());
        const defaultClasses = [
          { id: 'form1', name: 'MSCE Form 1', programme: 'MSCE', year },
          { id: 'form2', name: 'MSCE Form 2', programme: 'MSCE', year },
          { id: 'form3', name: 'MSCE Form 3', programme: 'MSCE', year },
          { id: 'form4', name: 'MSCE Form 4', programme: 'MSCE', year },
          { id: 'grade7', name: 'IGSCE Grade 7', programme: 'IGSCE', year },
          { id: 'grade8', name: 'IGSCE Grade 8', programme: 'IGSCE', year },
          { id: 'grade9', name: 'IGSCE Grade 9', programme: 'IGSCE', year },
          { id: 'professional', name: 'Professional Training', programme: 'Professional Training', year }
        ];

        const defaultSubjects = [
          { id: 'english', name: 'English', programme: 'MSCE' },
          { id: 'mathematics', name: 'Mathematics', programme: 'MSCE' },
          { id: 'science', name: 'Science', programme: 'MSCE' },
          { id: 'social-studies', name: 'Social Studies', programme: 'MSCE' },
          { id: 'ict', name: 'ICT', programme: 'IGSCE' },
          { id: 'business', name: 'Business Studies', programme: 'Professional Training' }
        ];

        const seedPromises = [];
        defaultClasses.forEach((item) => {
          seedPromises.push(this.adminCreateClass(item).catch(() => {}));
        });
        defaultSubjects.forEach((item) => {
          seedPromises.push(this.adminCreateSubject(item).catch(() => {}));
        });

        const programmeDocs = [
          { id: 'msce', name: 'MSCE', type: 'MSCE' },
          { id: 'igsce', name: 'IGSCE', type: 'IGSCE' },
          { id: 'professional-training', name: 'Professional Training', type: 'Professional Training' }
        ];
        const academicYearDocs = [
          { id: year, name: year, year }
        ];

        programmeDocs.forEach((item) => {
          seedPromises.push(db.collection('programmes').doc(item.id).set({ ...item, createdAt: firebase.firestore.FieldValue.serverTimestamp(), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).catch(() => {}));
        });
        academicYearDocs.forEach((item) => {
          seedPromises.push(db.collection('academicYears').doc(item.id).set({ ...item, createdAt: firebase.firestore.FieldValue.serverTimestamp(), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).catch(() => {}));
        });

        Promise.all(seedPromises)
          .then(() => resolve({ success: true, message: 'Default LMS catalog seeded.' }))
          .catch((error) => reject(error.message || 'Unable to seed LMS catalog.'));
      });
    },

    adminCreateLesson: function (payload) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const lessonData = {
            ...payload,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          db.collection('lessons').add(lessonData)
            .then((ref) => resolve({ success: true, lesson: { id: ref.id, ...lessonData } }))
            .catch((error) => reject(error.message || 'Could not create lesson.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    
    teacherAddLesson: function (classId, title, videoUrl, resources) {
      return this.adminCreateLesson({ classId, title, videoUrl, resources: resources || [] });
    },

    addResourceToLesson: function (lessonId, resource) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('lessons').doc(lessonId).set({ resources: firebase.firestore.FieldValue.arrayUnion(resource), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
            .then(() => resolve({ success: true }))
            .catch((error) => reject(error.message || 'Could not attach resource.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    teacherAddStudentToClass: function (classId, studentEmail) {
      const normalizedEmail = normalizeEmail(studentEmail);
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const teacher = cachedUser;
          if (!teacher) return reject('No active session.');
          const teacherClassIds = Array.from(new Set([...(teacher.classIds || []), ...(teacher.assignedClasses || [])]));
          if (!teacherClassIds.includes(classId)) {
            return reject('Permission denied. You do not teach this class.');
          }

          db.collection('classes').doc(classId).get().then((classDoc) => {
            if (!classDoc.exists) return reject('Class not found.');
            const currentStudents = classDoc.data().studentIds || classDoc.data().students || [];
            if (currentStudents.includes(normalizedEmail)) return resolve({ success: true, message: 'Already enrolled.' });
            
            const nextStudents = [...currentStudents, normalizedEmail];
            
            db.collection('classes').doc(classId).set({ studentIds: nextStudents, students: nextStudents, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).then(async () => {
              await syncStudentClassMembership(normalizedEmail, classId, 'add');
              await syncClassStudentRoster(classId, normalizedEmail, 'add');
              resolve({ success: true });
            }).catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    teacherRemoveStudentFromClass: function (classId, studentEmail) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const teacher = cachedUser;
          if (!teacher) return reject('No active session.');
          const teacherClassIds = Array.from(new Set([...(teacher.classIds || []), ...(teacher.assignedClasses || [])]));
          if (!teacherClassIds.includes(classId)) {
            return reject('Permission denied. You do not teach this class.');
          }

          db.collection('classes').doc(classId).get().then((classDoc) => {
            if (!classDoc.exists) return reject('Class not found.');
            const currentStudents = classDoc.data().studentIds || classDoc.data().students || [];
            const nextStudents = currentStudents.filter(id => id !== studentEmail);
            
            db.collection('classes').doc(classId).set({ studentIds: nextStudents, students: nextStudents, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).then(async () => {
              await syncStudentClassMembership(studentEmail, classId, 'remove');
              await syncClassStudentRoster(classId, studentEmail, 'remove');
              resolve({ success: true });
            }).catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    teacherMoveStudent: function (fromClassId, toClassId, studentEmail) {
      return new Promise((resolve, reject) => {
        const teacher = cachedUser;
        if (!teacher) return reject('No active session.');
        const teacherClassIds = Array.from(new Set([...(teacher.classIds || []), ...(teacher.assignedClasses || [])]));
        if (!teacherClassIds.includes(fromClassId) || !teacherClassIds.includes(toClassId)) {
          return reject('Permission denied. You must teach both classes.');
        }

        this.teacherRemoveStudentFromClass(fromClassId, studentEmail)
          .then(() => this.teacherAddStudentToClass(toClassId, studentEmail))
          .then(() => resolve({ success: true }))
          .catch(reject);
      });
    },

    adminMoveStudent: function (studentEmail, fromClassId, toClassId) {
      return new Promise((resolve, reject) => {
        this.adminRemoveStudentFromClass(fromClassId, studentEmail)
          .then(() => this.adminAssignClass(studentEmail, toClassId))
          .then(() => resolve({ success: true }))
          .catch(reject);
      });
    },

    adminRemoveStudentFromClass: function (classId, studentEmail) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('classes').doc(classId).get().then((classDoc) => {
            if (!classDoc.exists) return reject('Class not found.');
            const currentStudents = classDoc.data().studentIds || classDoc.data().students || [];
            const nextStudents = currentStudents.filter(id => id !== studentEmail);
            
            db.collection('classes').doc(classId).set({ studentIds: nextStudents, students: nextStudents, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).then(async () => {
              await syncStudentClassMembership(studentEmail, classId, 'remove');
              await syncClassStudentRoster(classId, studentEmail, 'remove');
              resolve({ success: true });
            }).catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminReassignTeacher: function (classId, newTeacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('classes').doc(classId).get().then(async (classDoc) => {
            if (!classDoc.exists) return reject('Class not found.');
            const oldTeacherId = classDoc.data().teacherId;
            
            const promises = [];
            promises.push(db.collection('classes').doc(classId).set({
              teacherId: newTeacherId || '',
              teacherIds: newTeacherId ? [newTeacherId] : [],
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }));
            
            if (oldTeacherId) {
              promises.push(db.collection('teachers').doc(oldTeacherId).update({
                classIds: firebase.firestore.FieldValue.arrayRemove(classId),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }).catch(() => {}));
              
              const oldTeacherSnap = await db.collection('teachers').doc(oldTeacherId).get().catch(() => null);
              if (oldTeacherSnap && oldTeacherSnap.exists && oldTeacherSnap.data().uid) {
                promises.push(db.collection('users').doc(oldTeacherSnap.data().uid).update({
                  classIds: firebase.firestore.FieldValue.arrayRemove(classId),
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(() => {}));
              }
            }

            if (newTeacherId) {
              promises.push(db.collection('teachers').doc(newTeacherId).set({
                classIds: firebase.firestore.FieldValue.arrayUnion(classId),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true }));
              
              const newTeacherSnap = await db.collection('teachers').doc(newTeacherId).get().catch(() => null);
              if (newTeacherSnap && newTeacherSnap.exists && newTeacherSnap.data().uid) {
                promises.push(db.collection('users').doc(newTeacherSnap.data().uid).set({
                  classIds: firebase.firestore.FieldValue.arrayUnion(classId),
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }));
              }
            }

            Promise.all(promises).then(() => resolve({ success: true })).catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminAssignTeacherClasses: function (teacherId, nextClassIds) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('teachers').doc(teacherId).get().then(async (teacherDoc) => {
            if (!teacherDoc.exists) return reject('Teacher not found.');
            const currentClassIds = teacherDoc.data().classIds || [];
            
            const removedClassIds = currentClassIds.filter(id => !nextClassIds.includes(id));
            const addedClassIds = nextClassIds.filter(id => !currentClassIds.includes(id));
            
            const promises = [];
            removedClassIds.forEach(classId => {
              promises.push(db.collection('classes').doc(classId).set({
                teacherId: '',
                teacherIds: firebase.firestore.FieldValue.arrayRemove(teacherId),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true }));
            });
            addedClassIds.forEach(classId => {
              promises.push(db.collection('classes').doc(classId).set({
                teacherId: teacherId,
                teacherIds: firebase.firestore.FieldValue.arrayUnion(teacherId),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true }));
            });
            promises.push(db.collection('teachers').doc(teacherId).set({ classIds: nextClassIds, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }));
            
            const uid = teacherDoc.data().uid;
            if (uid) {
              promises.push(db.collection('users').doc(uid).set({ classIds: nextClassIds, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }));
            }
            
            Promise.all(promises).then(() => resolve({ success: true })).catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    teacherCreateAssessment: function (payload) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user) return reject('No active session.');
          const teacherClassIds = Array.from(new Set([...(user.classIds || []), ...(user.assignedClasses || [])]));
          if (payload.classId && !teacherClassIds.includes(payload.classId)) {
            return reject('Permission denied. You do not teach this class.');
          }
          const id = payload.id || db.collection('assessments').doc().id;
          const assessmentData = {
            id,
            title: payload.title,
            type: payload.type || 'mcq',
            classId: payload.classId,
            teacherId: user.uid,
            teacherEmail: user.email,
            timeLimit: Number(payload.timeLimit || 0),
            totalMarks: Number(payload.totalMarks || 0),
            published: payload.published || false,
            questions: payload.questions || [],
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          db.collection('assessments').doc(id).set(assessmentData, { merge: true })
            .then(() => resolve({ success: true, assessment: assessmentData }))
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    teacherPublishAssessment: function (assessmentId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('assessments').doc(assessmentId).update({
            published: true,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }).then(() => resolve({ success: true })).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    getMyAssessments: function () {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user) return reject('No active session.');
          db.collection('assessments')
            .where('teacherEmail', '==', user.email)
            .get()
            .then(snap => {
              const assessments = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
              resolve(assessments);
            })
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    getClassAssessments: function (classId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('assessments')
            .where('classId', '==', classId)
            .where('published', '==', true)
            .get()
            .then(snap => {
              const assessments = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
              resolve(assessments);
            })
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    submitAssessment: function (assessmentId, answers) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user) return reject('No active session.');
          db.collection('assessments').doc(assessmentId).get().then(doc => {
            if (!doc.exists) return reject('Assessment not found.');
            const assessment = doc.data();
            
            let score = 0;
            assessment.questions.forEach((q, i) => {
              if (answers[i] === q.correctAnswer) {
                score += Number(q.marks || 1);
              }
            });
            const percentage = Math.round((score / assessment.totalMarks) * 100);
            const grade = percentage >= 90 ? 'A' : percentage >= 75 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';

            const submissionId = db.collection('submissions').doc().id;
            const submissionData = {
              id: submissionId,
              assessmentId: assessmentId,
              assessmentTitle: assessment.title,
              studentEmail: user.email,
              studentUid: user.uid,
              classId: assessment.classId,
              answers: answers,
              score: score,
              totalMarks: assessment.totalMarks,
              percentage: percentage,
              grade: grade,
              submittedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            db.collection('submissions').doc(submissionId).set(submissionData)
              .then(() => resolve({ success: true, submission: submissionData }))
              .catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    getAssessmentResults: function (assessmentId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('submissions')
            .where('assessmentId', '==', assessmentId)
            .get()
            .then(snap => {
              const submissions = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
              resolve(submissions);
            })
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    getMyResults: function () {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user) return reject('No active session.');
          db.collection('submissions')
            .where('studentEmail', '==', user.email)
            .get()
            .then(snap => {
              const submissions = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
              resolve(submissions);
            })
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    
    getTeacherApplications: function () {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user || normalizeNzeruRole(user.role) !== 'administrator') {
            return reject('Permission denied. Admin access required.');
          }

          db.collection('users')
            .where('role', '==', 'teacher')
            .where('status', '==', 'pending')
            .orderBy('createdAt', 'desc')
            .get()
            .then(snap => {
              const applications = snap.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAtFormatted: doc.data().createdAt && typeof doc.data().createdAt.toDate === 'function' 
                  ? new Date(doc.data().createdAt.toDate()).toLocaleDateString()
                  : ''
              }));
              resolve(applications);
            })
            .catch((error) => {
              console.error('[NZERU Teacher Applications] Query failed:', error);
              reject(error);
            });
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    approveTeacher: function (teacherId, assignedClasses = [], assignedSubjects = []) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user || normalizeNzeruRole(user.role) !== 'administrator') {
            return reject('Permission denied. Admin access required.');
          }

          const updateData = {
            status: 'approved',
            approved: true,
            role: 'teacher',
            assignedClasses: Array.isArray(assignedClasses) ? assignedClasses : [],
            classIds: Array.isArray(assignedClasses) ? assignedClasses : [],
            assignedSubjects: Array.isArray(assignedSubjects) ? assignedSubjects : [],
            registrationComplete: true,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          console.log('[NZERU Teacher Approval] Approving teacher:', { teacherId, updateData });

          const promises = [
            db.collection('users').doc(teacherId).set(updateData, { merge: true }),
            db.collection('teachers').doc(teacherId).set(updateData, { merge: true })
          ];

          Promise.all(promises)
            .then(() => resolve({ success: true, message: 'Teacher approved successfully' }))
            .catch((error) => {
              console.error('[NZERU Teacher Approval] Approval failed:', error);
              reject(error);
            });
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    rejectTeacher: function (teacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user || normalizeNzeruRole(user.role) !== 'administrator') {
            return reject('Permission denied. Admin access required.');
          }

          console.log('[NZERU Teacher Approval] Rejecting teacher:', teacherId);

          const deletePromises = [
            db.collection('users').doc(teacherId).delete().catch(() => {}),
            db.collection('teachers').doc(teacherId).delete().catch(() => {})
          ];

          console.log('[NZERU Teacher Approval] Rejection completed for:', teacherId);

          
          deletePromises.push(
            deleteAuthUser(teacherId)
          );

          Promise.all(deletePromises)
            .then(() => resolve({ success: true, message: 'Teacher application rejected and account deleted' }))
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    updateTeacherAssignments: function (teacherId, assignedClasses = [], assignedSubjects = []) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user || normalizeNzeruRole(user.role) !== 'administrator') {
            return reject('Permission denied. Admin access required.');
          }

          const updateData = {
            assignedClasses: Array.isArray(assignedClasses) ? assignedClasses : [],
            classIds: Array.isArray(assignedClasses) ? assignedClasses : [],
            assignedSubjects: Array.isArray(assignedSubjects) ? assignedSubjects : [],
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          const promises = [
            db.collection('teachers').doc(teacherId).set(updateData, { merge: true }),
            db.collection('users').doc(teacherId).set(updateData, { merge: true })
          ];

          Promise.all(promises)
            .then(() => resolve({ success: true, message: 'Teacher assignments updated successfully' }))
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    suspendTeacher: function (teacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user || normalizeNzeruRole(user.role) !== 'administrator') {
            return reject('Permission denied. Admin access required.');
          }

          const updateData = {
            status: 'suspended',
            approved: false,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          const promises = [
            db.collection('users').doc(teacherId).set(updateData, { merge: true }),
            db.collection('teachers').doc(teacherId).set(updateData, { merge: true })
          ];

          Promise.all(promises)
            .then(() => resolve({ success: true, message: 'Teacher suspended successfully' }))
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    reactivateTeacher: function (teacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          const user = cachedUser;
          if (!user || normalizeNzeruRole(user.role) !== 'administrator') {
            return reject('Permission denied. Admin access required.');
          }

          const updateData = {
            status: 'approved',
            approved: true,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          const promises = [
            db.collection('users').doc(teacherId).set(updateData, { merge: true }),
            db.collection('teachers').doc(teacherId).set(updateData, { merge: true })
          ];

          Promise.all(promises)
            .then(() => resolve({ success: true, message: 'Teacher reactivated successfully' }))
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    globalSearch: async function (queryText) {
      if (!queryText || queryText.length < 2) return [];
      const dbRef = getActiveDb();
      if (!dbRef) return [];

      const user = cachedUser;
      if (!user) return [];

      const role = normalizeNzeruRole(user.role);
      const q = queryText.toLowerCase();
      let results = { students: [], classes: [], lessons: [], teachers: [], applications: [] };

      try {
        if (role === 'administrator' || role === 'admissions_officer') {
          const [students, classes, lessons, teachers, apps] = await Promise.all([
            dbRef.collection('students').get(),
            dbRef.collection('classes').get(),
            dbRef.collection('lessons').get(),
            dbRef.collection('teachers').get(),
            dbRef.collection('applications').get()
          ]);

          results.students = students.docs.map(d => ({ id: d.id, ...d.data() }));
          results.classes = classes.docs.map(d => ({ id: d.id, ...d.data() }));
          results.lessons = lessons.docs.map(d => ({ id: d.id, ...d.data() }));
          results.teachers = teachers.docs.map(d => ({ id: d.id, ...d.data() }));
          results.applications = apps.docs.map(d => ({ id: d.id, ...d.data() }));

        } else if (role === 'teacher') {
          const classes = await dbRef.collection('classes').where('teacherId', '==', user.uid).get();
          results.classes = classes.docs.map(d => ({ id: d.id, ...d.data() }));

          const classIds = results.classes.map(c => c.id);
          if (classIds.length > 0) {
            const lessons = await dbRef.collection('lessons').where('classId', 'in', classIds.slice(0, 10)).get();
            results.lessons = lessons.docs.map(d => ({ id: d.id, ...d.data() }));
          }

        } else if (role === 'student') {
          const studentClassIds = Array.from(new Set([
            ...(user.classIds || []),
            ...(user.assignedClasses || []),
            ...(user.enrolledClasses || [])
          ]));
          if (studentClassIds.length > 0) {
            const classes = await dbRef.collection('classes').where(firebase.firestore.FieldPath.documentId(), 'in', studentClassIds.slice(0, 10)).get();
            results.classes = classes.docs.map(d => ({ id: d.id, ...d.data() }));

            const lessons = await dbRef.collection('lessons').where('classId', 'in', studentClassIds.slice(0, 10)).get();
            results.lessons = lessons.docs.map(d => ({ id: d.id, ...d.data() }));
          }
        }

        const filterMatches = (arr, fields) => arr.filter(item => {
          return fields.some(f => String(item[f] || '').toLowerCase().includes(q));
        });

        return {
          students: filterMatches(results.students, ['name', 'email']),
          classes: filterMatches(results.classes, ['name', 'title', 'programme']),
          lessons: filterMatches(results.lessons, ['title', 'description']),
          teachers: filterMatches(results.teachers, ['name', 'email']),
          applications: filterMatches(results.applications, ['studentName', 'fullName', 'applicationNumber', 'programme'])
        };

      } catch (error) {
        console.error('[NZERU] Search error:', error);
        return { students: [], classes: [], lessons: [], teachers: [], applications: [] };
      }
    }
  };

  
  window.NzeruAPI = NzeruAPI;

  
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
