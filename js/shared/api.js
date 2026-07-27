(function () {
  'use strict';

  function getActiveDb() {
    return typeof db !== 'undefined' ? db : null;
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  async function deleteAuthUser(uid) {
    try {
      const functions_ = (typeof firebase !== 'undefined' && firebase.functions) ? firebase.functions() : null;
      if (!functions_) {
        console.warn('[NZERU] Firebase Functions not available; cannot delete Auth account.');
        return;
      }
      const deleteUserFn = functions_.httpsCallable('deleteAuthUser');
      await deleteUserFn({ uid });
    } catch (e) {
      console.error('[NZERU] Failed to delete Auth user:', e);
      if (typeof window !== 'undefined' && window.NzeruNotifications && window.NzeruNotifications.showNotification) {
        window.NzeruNotifications.showNotification('Failed to delete Firebase Auth account: ' + (e.message || 'unknown'), 'error');
      }
    }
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

  function normalizeNzeruRole(role) {
    const r = String(role || '').toLowerCase().trim();
    if (r === 'admin' || r === 'administrator' || r === 'admissions_officer') return 'administrator';
    if (r === 'teacher' || r === 'tutor') return 'teacher';
    if (r === 'professional') return 'professional';
    return 'student';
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
        enrollmentStatus: 'approved',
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
        approved: true,
        enrollmentStatus: 'approved',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    }

    if (application?.id) {
      await dbRef.collection('applications').doc(application.id).set({
        status: 'Approved',
        applicationStatus: 'Approved',
        enrollmentStatus: 'approved',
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

  function normalizeSubjectRecord(item = {}) {
    const subjectId = String(item?.id || item?.subjectId || item?.subject_id || item?.code || item?.subject || '').trim();
    if (!subjectId) return null;

    const classId = String(item?.classId || item?.class || item?.classIds?.[0] || item?.class_id || '').trim();
    const programmeType = String(item?.programmeType || item?.programme || item?.type || '').trim();
    return {
      ...item,
      id: subjectId,
      classId,
      name: String(item?.name || item?.title || item?.subject || subjectId).trim(),
      teacherId: String(item?.teacherId || item?.teacherUid || item?.teacher || item?.teacherEmail || '').trim(),
      teacherEmail: String(item?.teacherEmail || item?.teacher || '').trim(),
      teacherName: String(item?.teacherName || '').trim(),
      programmeType,
      status: String(item?.status || 'active').trim() || 'active'
    };
  }

  function normalizeTeacherAssignmentRecord(item = {}) {
    const teacherId = String(item?.teacherId || item?.teacherUid || item?.teacher || item?.teacherEmail || '').trim();
    if (!teacherId && !item?.subjectId) return null;

    const classId = String(item?.classId || item?.class || item?.classIds?.[0] || '').trim();
    const subjectId = String(item?.subjectId || item?.subject || item?.subjectId || '').trim();
    return {
      ...item,
      teacherId,
      teacherUid: String(item?.teacherUid || item?.teacherId || item?.teacher || '').trim(),
      teacherEmail: String(item?.teacherEmail || item?.teacher || '').trim(),
      teacherName: String(item?.teacherName || item?.teacher || '').trim(),
      classId,
      className: String(item?.className || item?.class || '').trim(),
      subjectId,
      subjectName: String(item?.subjectName || item?.subject || '').trim(),
      programmeType: String(item?.programmeType || item?.programme || item?.type || '').trim(),
      status: String(item?.status || 'active').trim() || 'active'
    };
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
    DEFAULT_PROFESSIONAL_TRAININGS,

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

    getOrFetchTrainings: async function () {
      return this.getTrainings();
    },

    getTeacherProfile: async function(teacherId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firestore unavailable.');
      if (!teacherId) throw new Error('Teacher ID is required.');

      
      const snap = await dbRef.collection('teachers').doc(teacherId).get().catch(() => null);
      if (snap && snap.exists) return { id: snap.id, ...snap.data() };

      
      const byUid = await dbRef.collection('teachers').where('uid', '==', teacherId).limit(1).get().catch(() => null);
      if (byUid && !byUid.empty) return { id: byUid.docs[0].id, ...byUid.docs[0].data() };

      
      const byEmail = await dbRef.collection('teachers').where('email', '==', teacherId).limit(1).get().catch(() => null);
      if (byEmail && !byEmail.empty) return { id: byEmail.docs[0].id, ...byEmail.docs[0].data() };

      throw new Error('Teacher profile not found.');
    },

    saveTraining: async function (trainingData) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firestore unavailable.');
      
      const id = trainingData.id || trainingData.trainingId || ('training_' + Date.now());
      const isEdit = !!trainingData.id || !!trainingData.trainingId;

      const existingDoc = isEdit ? await dbRef.collection('trainings').doc(id).get().catch(() => null) : null;
      const existingData = existingDoc && existingDoc.exists ? existingDoc.data() : null;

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

      try {
        const changes = [];
        if (existingData) {
          if (existingData.title !== payload.title) changes.push('title');
          if (existingData.description !== payload.description) changes.push('description');
          if (existingData.duration !== payload.duration) changes.push('duration');
          if (Number(existingData.fees || 0) !== payload.fees) changes.push('price');
          if (existingData.category !== payload.category) changes.push('category');
          if (existingData.imageUrl !== payload.imageUrl) changes.push('image');
          if (existingData.status !== payload.status) changes.push('status');
        }

        let updateType = 'training-added';
        let message = `New training "${payload.title}" has been added.`;
        if (isEdit && changes.length > 0) {
          updateType = changes.includes('price') ? 'training-price-change' : 'training-updated';
          if (changes.includes('price')) {
            const oldFee = Number(existingData.fees || 0);
            message = `Price for "${payload.title}" changed from ${oldFee.toLocaleString()} to ${payload.fees.toLocaleString()} MWK.`;
          } else {
            message = `${payload.title} was updated: ${changes.join(', ')}.`;
          }
        }

        await dbRef.collection('trainingUpdates').add({
          type: updateType,
          trainingId: id,
          trainingTitle: payload.title,
          changes: changes,
          message: message,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch (_) {}

      return { success: true, id, ...payload };
    },

    deleteTraining: async function (trainingId, trainingTitle) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firestore unavailable.');
      await dbRef.collection('trainings').doc(trainingId).delete().catch(() => {});

      try {
        await dbRef.collection('trainingUpdates').add({
          type: 'training-removed',
          trainingId: trainingId,
          trainingTitle: trainingTitle || trainingId,
          changes: ['removed'],
          message: `Training "${trainingTitle || trainingId}" has been removed.`,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch (_) {}

      return { success: true };
    },

    adminUpdateStatus: function (appId, newStatus) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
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

            resolve({ success: true });
          }).catch((error) => reject(error.message || 'Could not update application status.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    adminUpdateUserStatus: function (userId, status) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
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
            let resolvedUid = userId;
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
            } else {
              
              const lookupDocs = await Promise.all([
                db.collection('students').doc(userId).get().catch(() => null),
                db.collection('professionals').doc(userId).get().catch(() => null),
                db.collection('teachers').doc(userId).get().catch(() => null)
              ]);
              for (const doc of lookupDocs) {
                if (doc && doc.exists) {
                  const docData = doc.data() || {};
                  resolvedUid = docData.uid || userId;
                  email = docData.email || email;
                  break;
                }
              }

              if (normalizedStatus === 'deleted') {
                updates.push(db.collection('deletedUsers').doc(resolvedUid).set({
                  email: email || null,
                  deletedAt: firebase.firestore.FieldValue.serverTimestamp()
                }));
                updates.push(db.collection('users').doc(resolvedUid).delete());
                deleteAuthUser(resolvedUid);
              } else {
                updates.push(db.collection('users').doc(resolvedUid).set(updateData, { merge: true }));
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
        if (typeof db !== 'undefined') {
          const userRef = db.collection('users').doc(userId);

          userRef.get().then(async (userDoc) => {
            const deletes = [];
            let email = null;
            let resolvedUid = userId;
            if (userDoc.exists) {
              const userData = userDoc.data() || {};
              email = userData.email;
            } else {
              
              const lookupDocs = await Promise.all([
                db.collection('students').doc(userId).get().catch(() => null),
                db.collection('professionals').doc(userId).get().catch(() => null),
                db.collection('teachers').doc(userId).get().catch(() => null)
              ]);
              for (const doc of lookupDocs) {
                if (doc && doc.exists) {
                  const docData = doc.data() || {};
                  resolvedUid = docData.uid || userId;
                  email = docData.email || email;
                  break;
                }
              }
            }

            
            
            try {
              await db.collection('deletedUsers').doc(resolvedUid).set({
                email: email || null,
                deletedAt: firebase.firestore.FieldValue.serverTimestamp()
              });
            } catch (e) {
              reject('Could not write tombstone: ' + (e.message || 'unknown'));
              return;
            }
            deleteAuthUser(resolvedUid);

            if (userDoc.exists) {
              deletes.push(userRef.delete());
            } else {
              deletes.push(db.collection('users').doc(resolvedUid).delete());
            }

            const studentId = email || userId;
            const studentRef = db.collection('students').doc(studentId);
            const studentDoc = await studentRef.get();
            if (studentDoc.exists) {
              deletes.push(studentRef.delete());
            }

            const teacherRef = db.collection('teachers').doc(userId);
            const teacherDoc = await teacherRef.get();
            if (teacherDoc.exists) {
              deletes.push(teacherRef.delete());
            }

            
            const appQueries = [];
            if (email) {
              appQueries.push(db.collection('applications').where('studentEmail', '==', normalizeEmail(email)).get().catch(() => null));
            }
            appQueries.push(db.collection('applications').where('userId', '==', userId).get().catch(() => null));
            appQueries.push(db.collection('applications').where('uid', '==', userId).get().catch(() => null));
            const appSnaps = await Promise.all(appQueries);
            const seenAppIds = new Set();
            appSnaps.forEach(snap => {
              if (!snap) return;
              snap.docs.forEach(doc => {
                if (!seenAppIds.has(doc.id)) {
                  seenAppIds.add(doc.id);
                  deletes.push(doc.ref.delete());
                }
              });
            });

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
              });
              if (payload.studentIds && payload.studentIds.length > 0) {
                payload.studentIds.forEach(studentId => {
                  promises.push(syncStudentClassMembership(studentId, classId, 'add'));
                });
              }

              
              if (window.NzeruChat && typeof window.NzeruChat.ensureClassChat === 'function') {
                window.NzeruChat.ensureClassChat(classId, payload.name || classId, payload.programme || payload.type || '').catch(() => {});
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
            programmeType: payload.programmeType || payload.programme || 'MSCE',
            classId: payload.classId || '',
            teacherId: payload.teacherId || '',
            status: payload.status || 'active',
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

    deleteSubject: async function (subjectId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!subjectId) throw new Error('Subject ID is required.');
      await dbRef.collection('subjects').doc(subjectId).delete();
      return { success: true, subjectId };
    },

    updateSubject: async function (subjectId, updates) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!subjectId) throw new Error('Subject ID is required.');
      const payload = { ...updates, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
      await dbRef.collection('subjects').doc(subjectId).set(payload, { merge: true });
      return { success: true, subjectId };
    },

    deleteClass: async function (classId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!classId) throw new Error('Class ID is required.');
      await dbRef.collection('classes').doc(classId).delete();
      return { success: true, classId };
    },

    archiveClass: async function (classId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!classId) throw new Error('Class ID is required.');
      await dbRef.collection('classes').doc(classId).set({ status: 'archived', updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      return { success: true, classId };
    },

    adminAssignTeachers: function (classId, assignments = []) {
      return new Promise(async (resolve, reject) => {
        if (typeof db === 'undefined') return reject('Firebase is not available.');
        if (!classId) return reject('Missing classId');
        try {
          const batchOps = [];
          const classDoc = await db.collection('classes').doc(classId).get().catch(() => null);
          const classData = classDoc && classDoc.exists ? classDoc.data() || {} : {};
          const className = String(classData.name || classData.title || classId).trim();
          const classProgrammeType = String(classData.programmeType || classData.programme || classData.type || '').trim();

          for (const entry of assignments) {
            const subjectId = String(entry?.subjectId || '').trim();
            const teacherIds = Array.isArray(entry?.teacherIds)
              ? entry.teacherIds.map((value) => String(value || '').trim()).filter(Boolean)
              : (String(entry?.teacherId || '').trim() ? [String(entry.teacherId || '').trim()] : []);
            if (!subjectId || teacherIds.length === 0) continue;

            const existingAssignments = await db.collection('teacherAssignments').where('classId', '==', classId).where('subjectId', '==', subjectId).get().catch(() => null);
            if (existingAssignments && !existingAssignments.empty) {
              existingAssignments.forEach((doc) => {
                batchOps.push({ op: 'delete', ref: db.collection('teacherAssignments').doc(doc.id) });
              });
            }

            const subjectDoc = await db.collection('subjects').doc(subjectId).get().catch(() => null);
            const subjectData = subjectDoc && subjectDoc.exists ? subjectDoc.data() || {} : {};
            const subjectName = String(subjectData.name || subjectData.title || subjectId).trim();
            const subjectProgrammeType = String(subjectData.programmeType || subjectData.programme || classProgrammeType || entry?.programmeType || '').trim();
            const resolvedClassId = String(subjectData.classId || classId).trim();

            for (const teacherId of teacherIds) {
              const teacherDoc = await db.collection('teachers').doc(teacherId).get().catch(() => null);
              const teacherData = teacherDoc && teacherDoc.exists ? teacherDoc.data() || {} : {};
              const teacherName = String(teacherData.name || teacherData.teacherName || teacherData.email || teacherId).trim();
              const teacherEmail = String(teacherData.email || teacherData.teacherEmail || '').trim();
              const assignmentData = {
                teacherId,
                teacherUid: teacherData.uid || teacherId,
                teacherName,
                teacherEmail,
                classId: resolvedClassId,
                className,
                subjectId,
                subjectName,
                programmeType: subjectProgrammeType,
                assignedBy: (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null,
                status: 'active',
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              };
              batchOps.push({ op: 'add', ref: db.collection('teacherAssignments'), data: assignmentData });

              await db.collection('subjects').doc(subjectId).set({
                teacherId,
                teacherUid: teacherData.uid || teacherId,
                teacherEmail,
                teacherName,
                classId: resolvedClassId,
                programmeType: subjectProgrammeType,
                status: 'active',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true });

              await db.collection('teachers').doc(teacherId).set({
                assignedSubjects: firebase.firestore.FieldValue.arrayUnion(subjectId),
                assignedClasses: firebase.firestore.FieldValue.arrayUnion(resolvedClassId),
                classIds: firebase.firestore.FieldValue.arrayUnion(resolvedClassId),
                subjectIds: firebase.firestore.FieldValue.arrayUnion(subjectId),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true });

              if (teacherData && teacherData.uid) {
                await db.collection('users').doc(teacherData.uid).set({
                  assignedSubjects: firebase.firestore.FieldValue.arrayUnion(subjectId),
                  assignedClasses: firebase.firestore.FieldValue.arrayUnion(resolvedClassId),
                  classIds: firebase.firestore.FieldValue.arrayUnion(resolvedClassId),
                  subjectIds: firebase.firestore.FieldValue.arrayUnion(subjectId),
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
              }
            }
          }

          for (const op of batchOps) {
            if (op.op === 'delete') {
              await op.ref.delete().catch(() => {});
            } else if (op.op === 'add') {
              await op.ref.add(op.data).catch(() => {});
            }
          }

          resolve({ success: true });
        } catch (err) {
          reject(err.message || err);
        }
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
            .then(async (ref) => {
              if (typeof window.NzeruNotifications?.createNotification === 'function') {
                const className = payload.classId || 'your class';
                await window.NzeruNotifications.createNotification({
                  audience: 'student',
                  type: 'lesson-created',
                  title: 'New lesson available',
                  message: `A new lesson "${payload.title || 'Untitled'}" has been added to ${className.toUpperCase()}.`
                }).catch(() => {});
              }
              resolve({ success: true, lesson: { id: ref.id, ...lessonData } });
            })
            .catch((error) => reject(error.message || 'Could not create lesson.'));
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    teacherAddLesson: function (classId, title, videoUrl, resources, teacherMeta) {
      const extra = teacherMeta || {};
      return this.adminCreateLesson({
        classId, title, videoUrl,
        resources: resources || [],
        teacherId: extra.teacherId || '',
        teacherName: extra.teacherName || ''
      });
    },

    updateLesson: async function (lessonId, updates) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!lessonId) throw new Error('Lesson ID is required.');
      const payload = { ...updates, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
      await dbRef.collection('lessons').doc(lessonId).set(payload, { merge: true });
      return { success: true, lessonId };
    },

    deleteLesson: async function (lessonId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!lessonId) throw new Error('Lesson ID is required.');
      await dbRef.collection('lessons').doc(lessonId).delete();
      return { success: true, lessonId };
    },

    addResourceToLesson: async function (lessonId, resource) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!lessonId) throw new Error('Lesson ID is required.');
      const docRef = dbRef.collection('lessons').doc(lessonId);
      const snap = await docRef.get();
      const existing = snap.exists ? (snap.data().resources || []) : [];
      const newResource = { title: resource.title || 'Untitled', url: resource.url || '#', type: resource.type || 'resource', addedAt: new Date().toISOString() };
      await docRef.set({ resources: [...existing, newResource], updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      return { success: true, lessonId, resource: newResource };
    },

    removeResourceFromLesson: async function (lessonId, resourceIndex) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!lessonId) throw new Error('Lesson ID is required.');
      const docRef = dbRef.collection('lessons').doc(lessonId);
      const snap = await docRef.get();
      if (!snap.exists) throw new Error('Lesson not found.');
      const existing = snap.data().resources || [];
      existing.splice(resourceIndex, 1);
      await docRef.set({ resources: existing, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      return { success: true, lessonId };
    },

    adminAssignClass: function (studentEmail, classId) {
      const normalizedEmail = normalizeEmail(studentEmail);
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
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

    adminMoveStudent: function (studentEmail, fromClassId, toClassId) {
      return new Promise((resolve, reject) => {
        this.adminRemoveStudentFromClass(fromClassId, studentEmail)
          .then(() => this.adminAssignClass(studentEmail, toClassId))
          .then(() => resolve({ success: true }))
          .catch(reject);
      });
    },

    
    approveTeacher: function (teacherId, assignedClasses = [], assignedSubjects = []) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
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

          const promises = [
            db.collection('users').doc(teacherId).set(updateData, { merge: true }),
            db.collection('teachers').doc(teacherId).set(updateData, { merge: true })
          ];

          Promise.all(promises)
            .then(async () => {
              if (typeof window.NzeruNotifications?.createNotification === 'function') {
                await window.NzeruNotifications.createNotification({
                  audience: 'user',
                  userId: teacherId,
                  type: 'teacher-approved',
                  title: 'Teacher Account Approved',
                  message: 'Your teacher account has been approved. You now have full access to your portal.'
                }).catch(() => {});
              }
              if (typeof window.NzeruChat?.addTeacherToProgrammeGroups === 'function') {
                window.NzeruChat.addTeacherToProgrammeGroups(teacherId).catch(() => {});
              }
              resolve({ success: true, message: 'Teacher approved successfully' });
            })
            .catch((error) => {
              reject(error);
            });
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    suspendTeacher: function (teacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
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
            .then(async () => {
              if (typeof window.NzeruNotifications?.createNotification === 'function') {
                await window.NzeruNotifications.createNotification({
                  audience: 'user',
                  userId: teacherId,
                  type: 'teacher-suspended',
                  title: 'Teacher Account Suspended',
                  message: 'Your teacher account has been suspended. Please contact administration for more information.'
                }).catch(() => {});
              }
              resolve({ success: true, message: 'Teacher suspended successfully' });
            })
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    reactivateTeacher: function (teacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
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
            .then(() => {
              if (typeof window.NzeruChat?.addTeacherToProgrammeGroups === 'function') {
                window.NzeruChat.addTeacherToProgrammeGroups(teacherId).catch(() => {});
              }
              resolve({ success: true, message: 'Teacher reactivated successfully' });
            })
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    rejectTeacher: function (teacherId) {
      return new Promise((resolve, reject) => {
        if (typeof db !== 'undefined') {
          db.collection('users').doc(teacherId).get().then(async (userDoc) => {
            const email = userDoc.exists ? (userDoc.data() || {}).email : null;
            const teacherName = userDoc.exists ? (userDoc.data() || {}).name : '';
            if (typeof window.NzeruNotifications?.createNotification === 'function') {
              await window.NzeruNotifications.createNotification({
                audience: 'user',
                userId: teacherId,
                type: 'teacher-rejected',
                title: 'Teacher Application Rejected',
                message: `Your teacher application${teacherName ? ' for ' + teacherName : ''} has not been approved. Please contact NZERU for more information.`
              }).catch(() => {});
            }
            const deletePromises = [
              db.collection('users').doc(teacherId).delete().catch(() => {}),
              db.collection('teachers').doc(teacherId).delete().catch(() => {}),
              db.collection('deletedUsers').doc(teacherId).set({
                email: email || null,
                deletedAt: firebase.firestore.FieldValue.serverTimestamp()
              })
            ];
            Promise.all(deletePromises)
              .then(() => resolve({ success: true, message: 'Teacher application rejected and account deleted' }))
              .catch(reject);
          }).catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    updateTeacherAssignments: function (teacherId, assignedClasses = [], assignedSubjects = [], assignedStudents = []) {
      return new Promise(async (resolve, reject) => {
        if (typeof db !== 'undefined') {
          const updateData = {
            assignedClasses: Array.isArray(assignedClasses) ? assignedClasses : [],
            classIds: Array.isArray(assignedClasses) ? assignedClasses : [],
            assignedSubjects: Array.isArray(assignedSubjects) ? assignedSubjects : [],
            assignedStudents: Array.isArray(assignedStudents) ? assignedStudents : [],
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          const promises = [
            db.collection('teachers').doc(teacherId).set(updateData, { merge: true }),
            db.collection('users').doc(teacherId).set(updateData, { merge: true })
          ];

          
          if (Array.isArray(assignedStudents) && assignedStudents.length > 0 && Array.isArray(assignedClasses)) {
            for (const cId of assignedClasses) {
              const classRef = db.collection('classes').doc(cId);
              const cSnap = await classRef.get().catch(() => null);
              if (cSnap && cSnap.exists) {
                const existing = cSnap.data().studentIds || [];
                const updated = Array.from(new Set([...existing, ...assignedStudents]));
                promises.push(classRef.set({ studentIds: updated, students: updated, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }));
              }
            }
          }

          Promise.all(promises)
            .then(() => resolve({ success: true, message: 'Teacher assignments updated successfully' }))
            .catch(reject);
        } else {
          reject('Firebase is not available.');
        }
      });
    },

    
    saveTeacherProgrammeAssignments: async function (teacherId, assignments, teacherMeta = {}) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firestore unavailable.');
      if (!teacherId) throw new Error('Teacher ID is required.');

      const msceEntries     = Array.isArray(assignments.msce)         ? assignments.msce         : [];
      const igcseEntries    = Array.isArray(assignments.igcse)        ? assignments.igcse        : [];
      const professionalIds = Array.isArray(assignments.professional) ? assignments.professional : [];

      
      const allClassIds   = [...new Set([...msceEntries.map(e => e.classId), ...igcseEntries.map(e => e.classId)].filter(Boolean))];
      const allSubjectIds = [...new Set([
        ...msceEntries.flatMap(e => e.subjects || []),
        ...igcseEntries.flatMap(e => e.subjects || [])
      ].filter(Boolean))];

      const teacherName  = String(teacherMeta.name  || '').trim();
      const teacherEmail = String(teacherMeta.email || '').trim();
      const teacherUid   = String(teacherMeta.uid   || teacherId).trim();

      const profileUpdate = {
        assignedProgrammes:           assignments,
        assignedClasses:              allClassIds,
        classIds:                     allClassIds,
        assignedSubjects:             allSubjectIds,
        subjectIds:                   allSubjectIds,
        assignedProfessionalTrainings: professionalIds,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await Promise.all([
        dbRef.collection('teachers').doc(teacherId).set(profileUpdate, { merge: true }),
        dbRef.collection('users').doc(teacherId).set(profileUpdate, { merge: true })
      ]);

      
      
      const existingSnap = await dbRef.collection('teacherAssignments')
        .where('teacherId', '==', teacherId).get().catch(() => ({ docs: [] }));
      await Promise.all(existingSnap.docs.map(d => d.ref.delete().catch(() => {})));

      
      const writes = [];
      const allEntries = [
        ...msceEntries.map(e => ({ ...e, programme: 'MSCE' })),
        ...igcseEntries.map(e => ({ ...e, programme: 'IGCSE' }))
      ];

      for (const entry of allEntries) {
        for (const subjectId of (entry.subjects || [])) {
          writes.push(dbRef.collection('teacherAssignments').add({
            teacherId,
            teacherUid,
            teacherName,
            teacherEmail,
            classId:     entry.classId,
            subjectId,
            programmeType: entry.programme,
            status: 'active',
            assignedBy: (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(() => {}));

          
          writes.push(dbRef.collection('subjects').doc(subjectId).set({
            teacherId,
            teacherUid,
            teacherEmail,
            teacherName,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true }).catch(() => {}));
        }
      }

      
      for (const pId of professionalIds) {
        writes.push(dbRef.collection('teacherAssignments').add({
          teacherId,
          teacherUid,
          teacherName,
          teacherEmail,
          classId: 'professional',
          subjectId: pId,
          trainingId: pId,
          programmeType: 'Professional Development',
          status: 'active',
          assignedBy: (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser.uid : null,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(() => {}));
      }

      await Promise.all(writes);
      if (typeof window.NzeruChat?.addTeacherToProgrammeGroups === 'function') {
        window.NzeruChat.addTeacherToProgrammeGroups(teacherId).catch(() => {});
      }
      return { success: true };
    },

    deleteTeacherPermanently: function (teacherId) {
      return new Promise(async (resolve, reject) => {
        if (typeof db === 'undefined') return reject('Firebase is not available.');
        try {
          
          const deletes = [
            db.collection('users').doc(teacherId).delete().catch(() => {}),
            db.collection('teachers').doc(teacherId).delete().catch(() => {})
          ];

          
          const classesSnap = await db.collection('classes').where('teacherId', '==', teacherId).get().catch(() => ({ docs: [] }));
          classesSnap.docs.forEach(doc => {
            deletes.push(doc.ref.set({ teacherId: '', teacherIds: firebase.firestore.FieldValue.arrayRemove(teacherId), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }));
          });

          
          const assignSnap = await db.collection('teacherAssignments').where('teacherId', '==', teacherId).get().catch(() => ({ docs: [] }));
          assignSnap.docs.forEach(doc => deletes.push(doc.ref.delete()));

          await Promise.all(deletes);
          resolve({ success: true, message: 'Teacher account and assignments permanently deleted.' });
        } catch (err) {
          reject(err.message || err);
        }
      });
    },

    saveTeacherCommittedSubjects: function (selectedSubjects = [], teacherId = '') {
      return new Promise(async (resolve, reject) => {
        if (typeof db === 'undefined' || !db) {
          reject('Firebase is not available.');
          return;
        }
        const currentUser = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
        const targetId = teacherId || (currentUser ? currentUser.uid : '');
        if (!targetId && !currentUser) {
          reject('Teacher ID is required.');
          return;
        }

        const normalizedSubjects = Array.isArray(selectedSubjects)
          ? Array.from(new Set(selectedSubjects.map((value) => String(value || '').trim()).filter(Boolean)))
          : [];

        const uid = currentUser ? currentUser.uid : targetId;
        const email = currentUser ? currentUser.email : '';

        let name = currentUser ? (currentUser.displayName || currentUser.email) : '';
        if (currentUser && !currentUser.displayName) {
          try {
            const userSnap = await db.collection('users').doc(uid).get();
            if (userSnap.exists) {
              const userData = userSnap.data();
              name = userData.name || userData.teacherName || userData.displayName || name;
            }
            if (!name || name === email) {
              const teacherSnap = await db.collection('teachers').doc(uid).get();
              if (teacherSnap.exists) {
                const teacherData = teacherSnap.data();
                name = teacherData.name || teacherData.teacherName || name;
              }
            }
          } catch (_) {}
        }

        const payload = {
          uid: uid,
          ...(email ? { email: normalizeEmail(email) } : {}),
          committedSubjects: normalizedSubjects,
          assignedSubjects: normalizedSubjects,
          subjectIds: normalizedSubjects,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
          const updates = [
            db.collection('users').doc(uid).set(payload, { merge: true })
          ];

          if (targetId && targetId !== uid) {
            updates.push(db.collection('users').doc(targetId).set(payload, { merge: true }).catch(() => {}));
          }

          updates.push(db.collection('teachers').doc(uid).set(payload, { merge: true }));

          if (email) {
            updates.push(db.collection('teachers').doc(normalizeEmail(email)).set(payload, { merge: true }).catch(() => {}));
          }

          await Promise.all(updates);

          
          if (normalizedSubjects.length > 0) {
            const subjectData = {
              teacherId: uid,
              teacherUid: uid,
              teacherEmail: email,
              teacherName: name,
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            for (const subId of normalizedSubjects) {
              const subRef = db.collection('subjects').doc(subId);
              const subSnap = await subRef.get().catch(() => null);
              if (subSnap && subSnap.exists) {
                await subRef.set(subjectData, { merge: true }).catch(() => {});
              } else {
                
                try {
                  const nameQuery = await db.collection('subjects').where('name', '==', subId).limit(1).get();
                  if (!nameQuery.empty) {
                    const docRef = nameQuery.docs[0].ref;
                    await docRef.set(subjectData, { merge: true }).catch(() => {});
                  }
                } catch (_) {}
              }
            }
          }

          resolve({ success: true, committedSubjects: normalizedSubjects });
        } catch (err) {
          reject(err.message || err);
        }
      });
    },

    saveStudentSubjectSelections: function (selectedSubjects = [], classId = '') {
      return new Promise((resolve, reject) => {
        if (typeof db === 'undefined') {
          reject('Firebase is not available.');
          return;
        }
        const currentUser = firebase.auth().currentUser;
        if (!currentUser) {
          reject('No active session.');
          return;
        }
        const normalizedSubjects = Array.isArray(selectedSubjects)
          ? Array.from(new Set(selectedSubjects.map((value) => String(value || '').trim()).filter(Boolean)))
          : [];
        const payload = {
          selectedSubjects: normalizedSubjects,
          subjects: normalizedSubjects,
          classId: String(classId || '').trim(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        const updates = [
          db.collection('users').doc(currentUser.uid).set(payload, { merge: true }),
          db.collection('students').doc(normalizeEmail(currentUser.email)).set(payload, { merge: true }).catch(() => {})
        ];
        Promise.all(updates).then(() => resolve({ success: true })).catch(reject);
      });
    },

    
    getDashboardData: async function (options = {}) {
      const dbRef = getActiveDb();
      const currentUser = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
      if (!dbRef || !currentUser) {
        throw new Error('Firebase or authentication unavailable.');
      }

      
      let profile = options.profile || null;
      if (!profile) {
        try {
          const profileSnap = await dbRef.collection('users').doc(currentUser.uid).get();
          profile = profileSnap.exists ? { uid: currentUser.uid, email: currentUser.email, ...profileSnap.data() } : { uid: currentUser.uid, email: currentUser.email };
        } catch (_) {
          profile = { uid: currentUser.uid, email: currentUser.email };
        }
      } else {
        profile = { ...profile };
      }

      const role = normalizeNzeruRole(profile.role);
      const data = { profile, applications: [], teachers: [], students: [], classes: [], lessons: [], users: [], trainings: [], subjects: [], notifications: [], studentEnrollments: [], professionals: [] };

      
      const safeFetch = async (collectionName, query) => {
        try {
          const snap = query ? await query.get() : await dbRef.collection(collectionName).get();
          return snap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (err) {
          return [];
        }
      };

      try {
        if (role === 'administrator') {
          
          const [apps, teachers, students, classes, lessons, users, trainings, subjects, invoices, professionals] = await Promise.all([
            safeFetch('applications'),
            safeFetch('teachers'),
            safeFetch('students'),
            safeFetch('classes'),
            safeFetch('lessons'),
            safeFetch('users'),
            this.getTrainings().catch(() => []),
            safeFetch('subjects'),
            safeFetch('invoices'),
            safeFetch('professionals')
          ]);
          data.applications = apps;
          data.teachers = teachers;
          data.students = students;
          data.classes = classes;
          data.lessons = lessons;
          data.users = users;
          data.trainings = trainings;
          data.subjects = subjects;
          data.invoices = invoices;
          data.professionals = professionals;
          
          data.teacherApplications = teachers.filter(t => String(t.status || '').toLowerCase() === 'pending');

        } else if (role === 'teacher') {
          
          const assignedClasses = Array.isArray(profile.assignedClasses) ? profile.assignedClasses
            : Array.isArray(profile.classIds) ? profile.classIds : [];
          const assignedSubjects = Array.isArray(profile.assignedSubjects) ? profile.assignedSubjects
            : Array.isArray(profile.subjectIds) ? profile.subjectIds : [];

          const [classes, lessons, allSubjects, allStudents, allTeachers] = await Promise.all([
            safeFetch('classes'),
            assignedClasses.length > 0
              ? safeFetch('lessons', dbRef.collection('lessons').where('classId', 'in', assignedClasses.slice(0, 10)))
              : Promise.resolve([]),
            safeFetch('subjects'),
            safeFetch('students'),
            safeFetch('teachers')
          ]);

          
          data.classes = assignedClasses.length > 0
            ? classes.filter(c => assignedClasses.includes(c.id))
            : classes;
          data.lessons = lessons;
          
          
          const teacherClassIds = new Set(data.classes.map(c => c.id));
          data.subjects = allSubjects.filter(s =>
            teacherClassIds.has(s.classId) ||
            assignedSubjects.includes(s.id) ||
            assignedSubjects.includes(s.name) ||
            s.teacherId === currentUser.uid
          );
          
          const teacherClassStudentIds = new Set();
          data.classes.forEach(c => {
            (c.studentIds || c.students || []).forEach(sid => teacherClassStudentIds.add(String(sid)));
          });
          data.students = allStudents.filter(s =>
            teacherClassStudentIds.has(String(s.email || '')) ||
            teacherClassStudentIds.has(String(s.uid || '')) ||
            teacherClassStudentIds.has(String(s.id || ''))
          );
          
          data.teachers = allTeachers;

        } else if (role === 'student') {
          
          const studentEmail = normalizeEmail(currentUser.email);
          const classIds = Array.isArray(profile.classIds) ? profile.classIds
            : (profile.classId && profile.classId !== 'unassigned' ? [profile.classId] : []);

          
          const [classes, lessons, subjects, enrollments, appSnap, appByEmail, assignmentSnap, invSnap, invByEmail] = await Promise.all([
            safeFetch('classes'),
            classIds.length > 0
              ? safeFetch('lessons', dbRef.collection('lessons').where('classId', 'in', classIds.slice(0, 10)))
              : Promise.resolve([]),
            safeFetch('subjects'),
            safeFetch('studentEnrollments', dbRef.collection('studentEnrollments').where('studentId', '==', currentUser.uid).limit(5)),
            dbRef.collection('applications').where('uid', '==', currentUser.uid).limit(10).get().catch(() => ({ docs: [] })),
            dbRef.collection('applications').where('studentEmail', '==', studentEmail).limit(10).get().catch(() => ({ docs: [] })),
            dbRef.collection('teacherAssignments').where('classId', 'in', classIds.length > 0 ? classIds.slice(0, 10) : ['__none__']).get().catch(() => ({ docs: [] })),
            dbRef.collection('invoices').where('studentUid', '==', currentUser.uid).limit(20).get().catch(() => ({ docs: [] })),
            dbRef.collection('invoices').where('studentEmail', '==', studentEmail).limit(20).get().catch(() => ({ docs: [] }))
          ]);

          data.classes = classIds.length > 0
            ? classes.filter(c => classIds.includes(c.id))
            : [];
          data.lessons = lessons;
          data.subjects = subjects.filter(s => classIds.includes(s.classId));
          data.studentEnrollments = enrollments;

          
          if (!Array.isArray(profile.selectedSubjects) || profile.selectedSubjects.length === 0) {
            const enrolledSubjects = enrollments.flatMap(e => Array.isArray(e.selectedSubjects) ? e.selectedSubjects : []);
            if (enrolledSubjects.length > 0) {
              profile.selectedSubjects = [...new Set(enrolledSubjects)];
              data.profile = profile;
            }
          }

          
          const appDocs = [...appSnap.docs, ...appByEmail.docs];
          const seen = new Set();
          data.applications = appDocs.filter(d => { const k = d.id; if (seen.has(k)) return false; seen.add(k); return true; }).map(d => ({ id: d.id, ...d.data() }));

          
          let resolvedAssignmentSnap = assignmentSnap;
          if (classIds.length === 0) {
            let fallbackClassId = '';
            if (data.applications.length > 0) {
              const latestApp = data.applications.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))[0];
              fallbackClassId = latestApp.classId || latestApp.selectedClassId || latestApp.classIds?.[0] || '';
            }
            if (!fallbackClassId && enrollments.length > 0) {
              const enrollment = enrollments[0];
              fallbackClassId = (enrollment.classIds || enrollment.enrolledClasses || [])[0] || enrollment.classId || '';
            }
            if (fallbackClassId && fallbackClassId !== 'unassigned') {
              classIds.push(fallbackClassId);
              data.classes = classes.filter(c => classIds.includes(c.id));
              data.subjects = subjects.filter(s => classIds.includes(s.classId));
              profile.classId = fallbackClassId;
              profile.classIds = [fallbackClassId];
              const [lessons2, aSnap2] = await Promise.all([
                safeFetch('lessons', dbRef.collection('lessons').where('classId', '==', fallbackClassId).limit(50)),
                dbRef.collection('teacherAssignments').where('classId', '==', fallbackClassId).get().catch(() => ({ docs: [] }))
              ]);
              data.lessons = lessons2;
              resolvedAssignmentSnap = aSnap2;
            }
          }

          
          const assignments = resolvedAssignmentSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          let teacherIds = [...new Set(assignments.map(a => a.teacherId).filter(Boolean))];
          if (teacherIds.length === 0) {
            teacherIds = [...new Set(data.subjects.map(s => s.teacherId || s.teacherUid).filter(Boolean))];
          }
          if (teacherIds.length > 0) {
            const teacherProfiles = await Promise.all(
              teacherIds.slice(0, 10).map(tid => dbRef.collection('teachers').doc(tid).get().then(s => s.exists ? { id: s.id, ...s.data() } : null).catch(() => null))
            );
            data.teachers = teacherProfiles.filter(Boolean);
          }

          
          const invDocs = [...invSnap.docs, ...invByEmail.docs];
          const seenInv = new Set();
          data.invoices = invDocs.filter(d => { if (seenInv.has(d.id)) return false; seenInv.add(d.id); return true; }).map(d => ({ id: d.id, ...d.data() }));

        } else if (role === 'professional') {
          
          const profEmail = normalizeEmail(currentUser.email);
          data.trainings = await this.getTrainings().catch(() => []);
          try {
            const profSnap = await dbRef.collection('professionals').doc(profEmail).get().catch(() => null);
            if (profSnap && profSnap.exists) {
              data.professionalProfile = { id: profSnap.id, ...profSnap.data() };
            }
          } catch (_) {}

          
          const classIds = Array.isArray(profile.classIds) ? profile.classIds
            : (profile.classId && profile.classId !== 'unassigned' ? [profile.classId] : []);

          const [classes, lessons, subjects] = await Promise.all([
            safeFetch('classes'),
            classIds.length > 0
              ? safeFetch('lessons', dbRef.collection('lessons').where('classId', 'in', classIds.slice(0, 10)))
              : safeFetch('lessons'),
            safeFetch('subjects')
          ]);

          data.classes = classIds.length > 0
            ? classes.filter(c => classIds.includes(c.id))
            : classes.filter(c => {
                const ids = c.studentIds || c.students || [];
                return ids.includes(currentUser.uid) || ids.includes(profEmail);
              });
          
          const enrolledClassIds = data.classes.map(c => c.id);
          data.lessons = enrolledClassIds.length > 0
            ? lessons.filter(l => enrolledClassIds.includes(l.classId))
            : lessons;
          data.subjects = enrolledClassIds.length > 0
            ? subjects.filter(s => enrolledClassIds.includes(s.classId))
            : subjects;

          
          try {
            const appSnap = await dbRef.collection('applications')
              .where('uid', '==', currentUser.uid).limit(10).get()
              .catch(() => ({ docs: [] }));
            const appByEmail = await dbRef.collection('applications')
              .where('studentEmail', '==', profEmail).limit(10).get()
              .catch(() => ({ docs: [] }));
            const appDocs = [...appSnap.docs, ...appByEmail.docs];
            const seen = new Set();
            data.applications = appDocs.filter(d => { const k = d.id; if (seen.has(k)) return false; seen.add(k); return true; }).map(d => ({ id: d.id, ...d.data() }));
          } catch (_) {}

          
          try {
            if (enrolledClassIds.length > 0) {
              const assignmentSnap = await dbRef.collection('teacherAssignments')
                .where('classId', 'in', enrolledClassIds.slice(0, 10)).get()
                .catch(() => ({ docs: [] }));
              const assignments = assignmentSnap.docs.map(d => ({ id: d.id, ...d.data() }));
              const teacherIds = [...new Set(assignments.map(a => a.teacherId).filter(Boolean))];
              if (teacherIds.length > 0) {
                const teacherProfiles = await Promise.all(
                  teacherIds.slice(0, 10).map(tid => dbRef.collection('teachers').doc(tid).get().then(s => s.exists ? { id: s.id, ...s.data() } : null).catch(() => null))
                );
                data.teachers = teacherProfiles.filter(Boolean);
              }
            }
          } catch (_) {}

          
          try {
            const invSnap = await dbRef.collection('invoices')
              .where('studentUid', '==', currentUser.uid).limit(20).get()
              .catch(() => ({ docs: [] }));
            const invByEmail = await dbRef.collection('invoices')
              .where('studentEmail', '==', profEmail).limit(20).get()
              .catch(() => ({ docs: [] }));
            const invDocs = [...invSnap.docs, ...invByEmail.docs];
            const seenInv = new Set();
            data.invoices = invDocs.filter(d => { if (seenInv.has(d.id)) return false; seenInv.add(d.id); return true; }).map(d => ({ id: d.id, ...d.data() }));
          } catch (_) {}
        }

      } catch (err) {
        throw err;
      }

      return data;
    },

    
    fetchAllData: async function () {
      return this.getDashboardData({});
    },

    
    updateUserStatus: function (userId, status) {
      return this.adminUpdateUserStatus(userId, status);
    },

    
    submitStudentEnrollment: async function (payload = {}) {
      const dbRef = getActiveDb();
      const currentUser = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
      if (!dbRef || !currentUser) {
        throw new Error('Firebase or authentication unavailable.');
      }

      const studentEmail = normalizeEmail(currentUser.email);
      const selectedSubjects = Array.isArray(payload.selectedSubjects) ? payload.selectedSubjects : [];
      const programme = String(payload.programme || 'MSCE').trim();
      const classId = String(payload.classId || 'form1').trim();
      const fee = Number(payload.fee || 0);
      const paymentMethod = String(payload.paymentMethod || 'Pay Now').trim();

      
      let studentName = currentUser.displayName || currentUser.email;
      try {
        const profSnap = await dbRef.collection('users').doc(currentUser.uid).get().catch(() => null);
        if (profSnap && profSnap.exists) {
          studentName = profSnap.data().name || studentName;
        }
      } catch (_) {}

      const applicationNumber = 'NZR-' + Date.now().toString(36).toUpperCase();
      const applicationData = {
        uid: currentUser.uid,
        studentEmail,
        studentName,
        programme,
        programmeType: programme,
        classId,
        selectedSubjects,
        fee,
        paymentMethod,
        paymentStatus: 'Pending',
        status: 'Pending',
        applicationStatus: 'Pending',
        applicationNumber,
        submittedAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      
      const appRef = await dbRef.collection('applications').add(applicationData);

      
      const userUpdates = {
        applicationComplete: true,
        applicationNumber,
        enrollmentStatus: 'pending_approval',
        status: 'pending',
        selectedSubjects,
        classId,
        programmeType: programme,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      await dbRef.collection('users').doc(currentUser.uid).set(userUpdates, { merge: true }).catch(() => {});
      await dbRef.collection('students').doc(studentEmail).set({ ...userUpdates, uid: currentUser.uid }, { merge: true }).catch(() => {});

      
      try {
        await NzeruAPI.generateStudentInvoice({
          uid: currentUser.uid,
          studentEmail: studentEmail,
          studentName: studentName,
          programme: programme,
          programmeType: programme,
          classId: classId,
          selectedSubjects: selectedSubjects,
          selectedTrainings: payload.selectedTrainings || [],
          fee: fee,
          applicationNumber: applicationNumber,
          submittedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { paymentStatus: 'Paid', paymentDate: firebase.firestore.FieldValue.serverTimestamp(), paymentDateStr: new Date().toISOString().slice(0, 10) });
      } catch (invErr) {
      }

      
      if (typeof window.NzeruNotifications?.createNotification === 'function') {
        await window.NzeruNotifications.createNotification({
          audience: 'admin',
          type: 'application-submitted',
          title: 'New student application submitted',
          message: `${studentName} (${studentEmail}) submitted an application for ${programme} — Class: ${classId.toUpperCase()}.`,
          userId: null
        }).catch(() => {});
      }

      return { success: true, applicationId: appRef.id, applicationNumber };
    },

    DEFAULT_PAYMENT_METHODS: [
      {
        id: 'airtel-money',
        name: 'Airtel Money',
        type: 'mobile_money',
        accountName: 'NZERU Education Hub',
        accountNumber: '+265 998 72 77 33',
        instructions: 'Send money to +265 998 72 77 33 and use your Application/Invoice Number as payment reference.',
        active: true
      },
      {
        id: 'tnm-mpamba',
        name: 'TNM Mpamba',
        type: 'mobile_money',
        accountName: 'NZERU Education Hub',
        accountNumber: '+265 888 72 77 33',
        instructions: 'Send money to +265 888 72 77 33 and use your Application/Invoice Number as payment reference.',
        active: true
      },
      {
        id: 'national-bank',
        name: 'National Bank of Malawi',
        type: 'bank_transfer',
        accountName: 'NZERU Education Hub',
        accountNumber: '100xxxxxxx',
        branch: 'Blantyre Main',
        instructions: 'Transfer to National Bank of Malawi Account 100xxxxxxx. Use Invoice Number as reference.',
        active: true
      },
      {
        id: 'standard-bank',
        name: 'Standard Bank',
        type: 'bank_transfer',
        accountName: 'NZERU Education Hub',
        accountNumber: '9100007669647',
        branch: 'Blantyre',
        instructions: 'Transfer to Standard Bank Account 9100007669647. Use Invoice Number as reference.',
        active: true
      }
    ],

    getPaymentMethods: async function () {
      const dbRef = getActiveDb();
      if (!dbRef) return this.DEFAULT_PAYMENT_METHODS;

      try {
        const snap = await dbRef.collection('payment_methods').get();
        if (snap.empty) {
          const seedPromises = this.DEFAULT_PAYMENT_METHODS.map(pm =>
            dbRef.collection('payment_methods').doc(pm.id).set({
              ...pm,
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            })
          );
          await Promise.all(seedPromises).catch(() => {});
          return this.DEFAULT_PAYMENT_METHODS;
        }
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      } catch (err) {
        return this.DEFAULT_PAYMENT_METHODS;
      }
    },

    savePaymentMethod: async function (methodData) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB unavailable.');
      const id = methodData.id || ('pm-' + Date.now());
      const payload = {
        ...methodData,
        id,
        active: methodData.active !== false,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      await dbRef.collection('payment_methods').doc(id).set(payload, { merge: true });
      return { success: true, method: payload };
    },

    deletePaymentMethod: async function (methodId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB unavailable.');
      await dbRef.collection('payment_methods').doc(methodId).delete();
      return { success: true };
    },

    
    renderPaymentDetailsHtml: function (paymentMethods) {
      const methods = Array.isArray(paymentMethods) && paymentMethods.length > 0
        ? paymentMethods
        : this.DEFAULT_PAYMENT_METHODS;
      const esc = (v) => String(v || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const rows = methods.map(p => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:rgba(255,255,255,0.6);border-radius:6px;gap:8px;flex-wrap:wrap;">
          <span style="font-weight:600;color:var(--p-text,#1e293b);font-size:13px;"><i data-lucide="credit-card" style="width:16px;height:16px;vertical-align:middle;"></i> ${esc(p.name)}</span>
          <span style="font-family:monospace;font-size:13px;color:#8a2be2;font-weight:700;">${esc(p.accountNumber || '')}</span>
        </div>`).join('');
      return `
        <div style="border:1px solid rgba(138,43,226,0.2);border-radius:8px;overflow:hidden;">
          <div style="background:rgba(138,43,226,0.1);padding:8px 12px;font-size:12px;font-weight:700;color:#6d22b8;text-transform:uppercase;letter-spacing:0.5px;"><i data-lucide="credit-card" style="width:16px;height:16px;vertical-align:middle;"></i> Payment Details — send fee to any of the below</div>
          <div style="display:flex;flex-direction:column;gap:4px;padding:8px;">${rows}</div>
          <div style="padding:8px 12px;font-size:11.5px;color:var(--p-text-2,#64748b);border-top:1px solid rgba(138,43,226,0.1);"><i data-lucide="pin" style="width:16px;height:16px;vertical-align:middle;"></i> Quote your Application Number as payment reference after submitting.</div>
        </div>`;
    },

    generateStudentInvoice: async function (applicationData, options = {}) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');

      const app = applicationData || {};
      const uid = app.uid || app.userId || options.uid || '';
      const email = normalizeEmail(app.studentEmail || app.email || options.email || '');
      const name = app.studentName || app.applicantName || app.name || options.name || 'Student';
      const programme = app.programme || app.programmeType || options.programme || 'MSCE';
      const classId = app.classId || app.selectedClassId || options.classId || '';
      const fee = Number(app.fee || app.amount || options.fee || 0);
      const selectedSubjects = Array.isArray(app.selectedSubjects) ? app.selectedSubjects
        : Array.isArray(app.compulsorySubjects) ? [...app.compulsorySubjects, ...(Array.isArray(app.extraSubjects) ? app.extraSubjects : [])]
        : Array.isArray(app.subjects) ? app.subjects : options.selectedSubjects || [];
      const selectedTrainings = Array.isArray(app.selectedTrainings) ? app.selectedTrainings : options.selectedTrainings || [];
      const applicationNumber = app.applicationNumber || app.applicationNo || options.applicationNumber || ('NZR-' + Date.now().toString(36).toUpperCase());
      const invoiceId = options.invoiceId || app.invoiceId || null;

      const now = firebase.firestore.FieldValue.serverTimestamp();
      const dateStr = new Date().toISOString().slice(0, 10);

      const invoicePayload = {
        invoiceId: invoiceId || applicationNumber,
        applicationNumber: applicationNumber,
        studentName: name,
        studentEmail: email,
        studentUid: uid,
        studentId: uid || email,
        programmeType: programme,
        programme: programme,
        classId: classId,
        classes: classId ? [classId] : [],
        selectedSubjects: selectedSubjects,
        subjects: selectedSubjects,
        selectedTrainings: selectedTrainings,
        trainings: selectedTrainings,
        totalAmount: fee,
        amount: fee,
        paymentStatus: options.paymentStatus || 'Paid',
        status: options.paymentStatus || 'Paid',
        applicationDate: app.submittedAt || now,
        applicationDateStr: app.submittedAt ? dateStr : dateStr,
        approvalDate: options.approvalDate || null,
        approvalDateStr: options.approvalDateStr || null,
        paymentDate: options.paymentDate || now,
        paymentDateStr: options.paymentDateStr || dateStr,
        updatedAt: now,
        createdAt: invoiceId ? now : now
      };

      const docId = invoiceId || applicationNumber;
      await dbRef.collection('invoices').doc(docId).set(invoicePayload, { merge: true });

      return { success: true, invoiceId: docId, invoice: invoicePayload };
    },

    approveApplication: async function (applicationId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');

      const appDocRef = dbRef.collection('applications').doc(applicationId);
      const appSnap = await appDocRef.get();
      if (!appSnap.exists) {
        throw new Error('Application record not found for ID: ' + applicationId);
      }
      const appData = appSnap.data() || {};
      const uid = appData.uid || '';
      const email = normalizeEmail(appData.studentEmail || appData.email || '');
      const classId = appData.classId || appData.selectedClassId || 'form1';
      
      const selectedSubjects = Array.isArray(appData.selectedSubjects) && appData.selectedSubjects.length > 0
        ? appData.selectedSubjects
        : Array.isArray(appData.compulsorySubjects)
          ? [...appData.compulsorySubjects, ...(Array.isArray(appData.extraSubjects) ? appData.extraSubjects : [])]
          : Array.isArray(appData.subjects) ? appData.subjects : [];
      const selectedTrainings = Array.isArray(appData.selectedTrainings) ? appData.selectedTrainings : [];
      const programme = appData.programme || appData.programmeType || 'MSCE';
      const role = appData.role || (selectedTrainings.length > 0 || programme === 'Professional Development' ? 'professional' : 'student');

      const updatePayload = {
        status: 'Approved',
        applicationStatus: 'Approved',
        approved: true,
        paymentStatus: 'Approved',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await appDocRef.set(updatePayload, { merge: true });

      const profileUpdates = {
        status: 'approved',
        applicationStatus: 'approved',
        approved: true,
        applicationComplete: true,
        paymentVerified: true,
        classId: classId,
        classIds: [classId],
        subjectIds: selectedSubjects,
        selectedSubjects: selectedSubjects,
        enrolledCourses: selectedTrainings,
        programmeType: programme,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (uid) {
        await dbRef.collection('users').doc(uid).set(profileUpdates, { merge: true }).catch(() => {});
      }
      if (email) {
        const userByEmailSnap = await dbRef.collection('users').where('email', '==', email).get().catch(() => null);
        if (userByEmailSnap && !userByEmailSnap.empty) {
          userByEmailSnap.docs.forEach(doc => {
            doc.ref.set(profileUpdates, { merge: true }).catch(() => {});
          });
        }
      }

      if (role === 'professional') {
        if (email) {
          await dbRef.collection('professionals').doc(email).set(profileUpdates, { merge: true }).catch(() => {});
        }
        if (uid) {
          await dbRef.collection('professionals').doc(uid).set(profileUpdates, { merge: true }).catch(() => {});
        }
      } else {
        if (email) {
          await dbRef.collection('students').doc(email).set(profileUpdates, { merge: true }).catch(() => {});
        }
        if (uid) {
          await dbRef.collection('students').doc(uid).set(profileUpdates, { merge: true }).catch(() => {});
        }

        if (classId) {
          const classRef = dbRef.collection('classes').doc(classId);
          const classSnap = await classRef.get().catch(() => null);
          if (classSnap && classSnap.exists) {
            const existingStudentIds = classSnap.data().studentIds || classSnap.data().students || [];
            const studentIdentifier = email || uid;
            if (studentIdentifier && !existingStudentIds.includes(studentIdentifier)) {
              const updatedList = [...existingStudentIds, studentIdentifier];
              await classRef.set({
                studentIds: updatedList,
                students: updatedList,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true }).catch(() => {});
            }
          }
        }
      }

      if (typeof window.NzeruNotifications?.createNotification === 'function') {
        await window.NzeruNotifications.createNotification({
          audience: 'user',
          userId: uid || email,
          type: 'approval',
          title: 'Application Approved!',
          message: `Your application for ${programme} has been approved. You now have full access to your portal.`
        }).catch(() => {});
      }

      
      try {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10);
        await NzeruAPI.generateStudentInvoice({
          uid: uid,
          studentEmail: email,
          studentName: appData.studentName || appData.applicantName || email,
          programme: programme,
          programmeType: programme,
          classId: classId,
          selectedSubjects: selectedSubjects,
          selectedTrainings: selectedTrainings,
          fee: Number(appData.fee || appData.amount || 0),
          applicationNumber: appData.applicationNumber || applicationId
        }, {
          paymentStatus: 'Paid',
          paymentDate: firebase.firestore.FieldValue.serverTimestamp(),
          paymentDateStr: dateStr,
          approvalDate: firebase.firestore.FieldValue.serverTimestamp(),
          approvalDateStr: dateStr
        });
      } catch (invErr) {
      }

      return { success: true, message: 'Application approved successfully.' };
    },

    rejectApplication: async function (applicationId) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');

      const appDocRef = dbRef.collection('applications').doc(applicationId);
      const appSnap = await appDocRef.get();
      if (!appSnap.exists) throw new Error('Application record not found for ID: ' + applicationId);

      const appData = appSnap.data() || {};
      const uid = appData.uid || '';
      const email = normalizeEmail(appData.studentEmail || appData.email || '');

      const rejectPayload = {
        status: 'Rejected',
        applicationStatus: 'Rejected',
        approved: false,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await appDocRef.set(rejectPayload, { merge: true });

      const profileUpdates = {
        status: 'rejected',
        applicationStatus: 'rejected',
        approved: false,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (uid) await dbRef.collection('users').doc(uid).set(profileUpdates, { merge: true }).catch(() => {});
      if (email) {
        await dbRef.collection('students').doc(email).set(profileUpdates, { merge: true }).catch(() => {});
        await dbRef.collection('professionals').doc(email).set(profileUpdates, { merge: true }).catch(() => {});
      }

      if (typeof window.NzeruNotifications?.createNotification === 'function') {
        const programme = appData.programme || appData.programmeType || 'your programme';
        await window.NzeruNotifications.createNotification({
          audience: 'user',
          userId: uid || email,
          type: 'rejection',
          title: 'Application Rejected',
          message: `Your application for ${programme} has not been approved. Please contact NZERU for more information.`
        }).catch(() => {});
      }

      return { success: true, message: 'Application rejected.' };
    },

    updateProfile: async function (uid, updates, role) {
      const dbRef = getActiveDb();
      if (!dbRef) throw new Error('Firebase DB is unavailable.');
      if (!uid) throw new Error('User ID is required.');

      const ts = typeof firebase !== 'undefined' ? firebase.firestore.FieldValue.serverTimestamp() : new Date();
      const payload = { ...updates, updatedAt: ts };

      
      await dbRef.collection('users').doc(uid).set(payload, { merge: true });

      
      if (role === 'teacher') {
        await dbRef.collection('teachers').doc(uid).set(payload, { merge: true });
      } else if (role === 'student') {
        const email = payload.email || '';
        if (email) await dbRef.collection('students').doc(email).set(payload, { merge: true }).catch(() => {});
      } else if (role === 'professional') {
        const email = payload.email || '';
        if (email) await dbRef.collection('professionals').doc(email).set(payload, { merge: true }).catch(() => {});
      }

      return { success: true, payload };
    },

    globalSearch: function (query, role) {
      if (!query || typeof query !== 'string') return {};
      var q = query.toLowerCase().replace(/\s+/g, ' ').trim();
      if (q.length < 2) return {};

      var dbRef = getActiveDb();
      var data = window.cachedData || window.AdminPortal?.cachedData || {};

      var SCHEMA = {
        students:     { fields: ['name','email','programme','programmeType'],           tab: 'students-admin',      icon: '<i data-lucide="graduation-cap" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        teachers:     { fields: ['name','email','qualification','bio'],                 tab: 'teachers-admin',      icon: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        classes:      { fields: ['name','id','programme','type'],                       tab: 'classes-admin',       icon: '<i data-lucide="school" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        subjects:     { fields: ['name','id','classId','programme'],                    tab: 'classes-admin',       icon: '<i data-lucide="book-open" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        lessons:      { fields: ['title','classId','teacherName','subject'],            tab: 'lessons-admin',       icon: '<i data-lucide="video" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        applications: { fields: ['studentName','studentEmail','applicationNumber','programme','status'], tab: 'applications', icon: '<i data-lucide="clipboard" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        trainings:    { fields: ['title','category','description'],                     tab: 'trainings-admin',     icon: '<i data-lucide="briefcase" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        invoices:     { fields: ['invoiceId','studentName','studentEmail','programmeType'],              tab: 'invoices-admin', icon: '<i data-lucide="dollar-sign" style="width:16px;height:16px;vertical-align:middle;"></i>' },
        timetables:   { fields: ['subject','title','day','slot','time'],                tab: 'classes-admin',       icon: '<i data-lucide="calendar" style="width:16px;height:16px;vertical-align:middle;"></i>' }
      };

      var ROLE_COLLECTIONS = {
        administrator: ['students','teachers','classes','subjects','lessons','applications','trainings','invoices'],
        teacher:       ['classes','subjects','lessons','students'],
        student:       ['classes','subjects','lessons','timetables','teachers'],
        professional:  ['classes','lessons','trainings']
      };

      var collections = ROLE_COLLECTIONS[role] || ROLE_COLLECTIONS.student;
      var results = {};

      collections.forEach(function (col) {
        var schema = SCHEMA[col];
        if (!schema) return;
        var items = data[col];
        if (!Array.isArray(items) || items.length === 0) return;

        var hits = [];
        for (var i = 0; i < items.length && hits.length < 8; i++) {
          var item = items[i];
          for (var f = 0; f < schema.fields.length; f++) {
            var val = String(item[schema.fields[f]] || '').toLowerCase();
            if (val.indexOf(q) !== -1) {
              hits.push({ ...item, _tab: schema.tab, _icon: schema.icon, _collection: col });
              break;
            }
          }
        }
        if (hits.length > 0) results[col] = hits;
      });

      return results;
    }
  };

  
  window.NzeruAPI = NzeruAPI;
})();
