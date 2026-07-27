

(function () {
  'use strict';

  function normalizeNzeruRole(role) {
    const value = String(role || 'student').trim().toLowerCase();
    if (['admin', 'super_admin', 'administrator', 'admissions_officer'].includes(value)) return 'administrator';
    if (['teacher', 'tutor'].includes(value)) return 'teacher';
    if (['professional'].includes(value)) return 'professional';
    if (['student'].includes(value)) return 'student';
    return 'student';
  }

  function normalizeAccountStatus(status) {
    const value = String(status || 'pending').toLowerCase();
    if (['approved', 'active', 'enrolled'].includes(value)) return 'approved';
    if (['suspended', 'paused'].includes(value)) return 'suspended';
    if (['rejected', 'declined'].includes(value)) return 'rejected';
    if (['deleted', 'removed'].includes(value)) return 'deleted';
    if (['disabled'].includes(value)) return 'disabled';
    if (['incomplete'].includes(value)) return 'pending';
    return 'pending';
  }

  function isApprovedProfile(profile) {
    return normalizeAccountStatus(profile && (profile.status || profile.accountStatus || profile.approvalStatus)) === 'approved';
  }

  async function getSignedInProfile() {
    if (typeof auth === 'undefined' || !auth.currentUser) return null;
    const user = auth.currentUser;

    try {
      let userDocData = null;
      if (typeof db !== 'undefined' && db) {
        const snap = await db.collection('users').doc(user.uid).get().catch(() => null);
        if (snap && snap.exists) {
          userDocData = snap.data();
        } else if (snap && !snap.exists) {
          const tombstone = await db.collection('deletedUsers').doc(user.uid).get().catch(() => null);
          if (tombstone && tombstone.exists) {
            if (typeof NzeruAuthModule !== 'undefined' && NzeruAuthModule.signOutUser) {
              await NzeruAuthModule.signOutUser().catch(() => {});
            }
            return null;
          }
          const created = await window.NzeruFirebase?.ensureUserProfileDocument?.(user, 'student', {});
          if (created) {
            userDocData = created;
          }
        }
        
        
      }

      const rawRole = userDocData ? userDocData.role : null;
      const normalizedRole = rawRole ? normalizeNzeruRole(rawRole) : null;

      
      if (normalizedRole === 'administrator') {
        const adminStatus = normalizeAccountStatus(userDocData?.status || 'approved');
        return {
          uid: user.uid,
          email: user.email,
          name: userDocData.name || user.displayName || user.email,
          ...userDocData,
          role: 'administrator',
          status: adminStatus,
          approved: adminStatus === 'approved'
        };
      }

      
      if (normalizedRole === 'teacher') {
        let teacherData = {};
        if (db) {
          
          const byUid = await db.collection('teachers').doc(user.uid).get().catch(() => null);
          if (byUid && byUid.exists) {
            teacherData = byUid.data();
          } else if (user.email) {
            
            const normEmail = NzeruUtils ? NzeruUtils.normalizeEmail(user.email) : user.email.toLowerCase();
            const teacherSnap = await db.collection('teachers').where('email', '==', normEmail).limit(1).get().catch(() => null);
            if (teacherSnap && !teacherSnap.empty) {
              teacherData = teacherSnap.docs[0].data();
            }
          }
        }

        const normalizedTeacherStatus = normalizeAccountStatus(userDocData?.status || teacherData?.status || 'pending');
        const isApproved = normalizedTeacherStatus === 'approved';

        return {
          uid: user.uid,
          email: user.email,
          name: teacherData.name || userDocData.name || user.displayName || user.email,
          ...teacherData,
          ...userDocData,
          role: 'teacher',
          status: normalizedTeacherStatus,
          approved: isApproved
        };
      }

      
      if (db) {
        let teacherData = null;
        
        const byUid = await db.collection('teachers').doc(user.uid).get().catch(() => null);
        if (byUid && byUid.exists) {
          teacherData = byUid.data();
        } else if (user.email) {
          const normEmail = NzeruUtils ? NzeruUtils.normalizeEmail(user.email) : user.email.toLowerCase();
          const teacherSnap = await db.collection('teachers').where('email', '==', normEmail).limit(1).get().catch(() => null);
          if (teacherSnap && !teacherSnap.empty) {
            teacherData = teacherSnap.docs[0].data();
          }
        }

        if (teacherData) {
          const normalizedTeacherStatus = normalizeAccountStatus(teacherData.status || userDocData?.status || 'pending');
          const isApproved = normalizedTeacherStatus === 'approved';

          db.collection('users').doc(user.uid).set({
            role: 'teacher',
            status: normalizedTeacherStatus,
            email: NzeruUtils ? NzeruUtils.normalizeEmail(user.email) : (user.email || '').toLowerCase(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true }).catch(() => {});

          return {
            uid: user.uid,
            email: user.email,
            name: teacherData.name || userDocData?.name || user.displayName || user.email,
            ...teacherData,
            ...(userDocData || {}),
            role: 'teacher',
            status: normalizedTeacherStatus,
            approved: isApproved
          };
        }
      }

      
      if (normalizedRole === 'student') {
        const normalizedStudentStatus = normalizeAccountStatus(userDocData?.status || 'pending');
        return {
          uid: user.uid,
          email: user.email,
          name: userDocData?.name || user.displayName || user.email,
          ...(userDocData || {}),
          role: 'student',
          status: normalizedStudentStatus,
          approved: normalizedStudentStatus === 'approved'
        };
      }

      
      if (normalizedRole === 'professional') {
        const normalizedProfessionalStatus = normalizeAccountStatus(userDocData?.status || 'pending');
        return {
          uid: user.uid,
          email: user.email,
          name: userDocData?.name || user.displayName || user.email,
          ...(userDocData || {}),
          role: 'professional',
          status: normalizedProfessionalStatus,
          approved: normalizedProfessionalStatus === 'approved'
        };
      }

      
      return {
        uid: user.uid,
        email: user.email,
        name: userDocData?.name || user.displayName || user.email,
        ...(userDocData || {}),
        role: normalizedRole || 'student',
        status: userDocData?.status || 'pending',
        approved: false
      };
    } catch (err) {
      return {
        uid: user.uid,
        email: user.email,
        role: 'student',
        status: 'pending',
        approved: false
      };
    }
  }

  
  window.NzeruRoleManager = {
    normalizeNzeruRole,
    normalizeAccountStatus,
    isApprovedProfile,
    getSignedInProfile
  };
})();
