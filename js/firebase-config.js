

const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyAK0uDIAzeDv3gRqtmN4J9sIvi9ZmmgCDg",
  authDomain:        "nzeru-education-hub.firebaseapp.com",
  databaseURL:       "https://nzeru-education-hub-default-rtdb.firebaseio.com",
  projectId:         "nzeru-education-hub",
  storageBucket:     "nzeru-education-hub.firebasestorage.app",
  messagingSenderId: "1033886069159",
  appId:             "1:1033886069159:web:c009a15951cd4ff9ea4682",
  measurementId:     "G-H2430LGL0J",
};

window.__NZERU_FIREBASE_APP_INITIALIZED__ = window.__NZERU_FIREBASE_APP_INITIALIZED__ || false;

function initializeFirebaseApp() {
  if (typeof firebase === 'undefined') {
    console.error('[NZERU] Firebase SDK script tag must be loaded before firebase-config.js');
    return null;
  }

  if (!window.__NZERU_FIREBASE_APP_INITIALIZED__) {
    if (!firebase.apps || !firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    window.__NZERU_FIREBASE_APP_INITIALIZED__ = true;
  }

  return firebase.app();
}


initializeFirebaseApp();




const db   = firebase.firestore();

const auth = firebase.auth();

const storage = firebase.storage ? firebase.storage() : null;

function normalizeNzeruRole(role) {
  const value = String(role || 'student').trim().toLowerCase();
  if (['admin', 'super_admin', 'administrator', 'admissions_officer'].includes(value)) return 'administrator';
  if (['teacher', 'tutor'].includes(value)) return 'teacher';
  if (['professional'].includes(value)) return 'professional';
  if (['student'].includes(value)) return 'student';
  return 'student';
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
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

async function ensureUserProfileDocument(user, fallbackRole = 'student', extraData = {}) {
  if (!user || !user.uid || !db || typeof db.collection !== 'function') {
    return null;
  }

  
  const tombstone = await db.collection('deletedUsers').doc(user.uid).get().catch(() => null);
  if (tombstone && tombstone.exists) {
    console.warn('[NZERU] Blocked re-provisioning of deleted user:', user.uid);
    return null;
  }

  const profileRef = db.collection('users').doc(user.uid);
  const existingSnap = await profileRef.get().catch(() => null);
  const existingData = existingSnap && existingSnap.exists ? existingSnap.data() || {} : {};
  const resolvedRole = normalizeNzeruRole(existingData.role || fallbackRole);
  const isAdmin = resolvedRole === 'administrator';
  const statusValue = isAdmin ? 'approved' : normalizeAccountStatus(existingData.status || (existingData.approved ? 'approved' : 'pending'));
  const payload = {
    uid: user.uid,
    email: normalizeEmail(user.email || existingData.email || ''),
    name: existingData.name || user.displayName || user.email || 'User',
    role: resolvedRole,
    status: statusValue,
    approved: isAdmin || existingData.approved === true || statusValue === 'approved',
    registrationComplete: existingData.registrationComplete === true || isAdmin,
    createdAt: existingData.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    ...extraData
  };

  await profileRef.set(payload, { merge: true }).catch((error) => {
    console.warn('[NZERU] Could not create or update user profile:', error);
  });

  return payload;
}

window.NzeruFirebase = {
  initializeFirebaseApp,
  normalizeNzeruRole,
  ensureUserProfileDocument
};

function isApprovedProfile(profile) {
  return normalizeAccountStatus(profile && (profile.status || profile.accountStatus || profile.approvalStatus)) === 'approved';
}

function normalizeIdList(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function getTeacherClassIds(teacherData = {}, profileData = {}) {
  const ids = [
    ...normalizeIdList(teacherData.classIds),
    ...normalizeIdList(teacherData.assignedClasses),
    ...normalizeIdList(profileData.classIds),
    ...normalizeIdList(profileData.assignedClasses)
  ];
  return Array.from(new Set(ids));
}

function getTeacherSubjectIds(teacherData = {}, profileData = {}) {
  const ids = [
    ...normalizeIdList(teacherData.subjectIds),
    ...normalizeIdList(teacherData.assignedSubjects),
    ...normalizeIdList(profileData.subjectIds),
    ...normalizeIdList(profileData.assignedSubjects)
  ];
  return Array.from(new Set(ids));
}

function getRoleDashboardPath(role, status = 'approved') {
  if (typeof NzeruRouter !== 'undefined') {
    return NzeruRouter.getRoleDashboardPath(role, status);
  }
  if (status === 'pending') return getRelativeAuthPath('account-pending.html');
  if (status === 'suspended') return getRelativeAuthPath('account-suspended.html');
  if (status === 'rejected') return getRelativeAuthPath('account-rejected.html');

  return getRelativeAuthPath('dashboard.html') + '#role=' + normalizeNzeruRole(role);
}

async function getSignedInProfile() {
  const user = auth.currentUser;
  if (!user) return null;

  try {
    const profile = await getUserProfile(user.uid); 
    const profileRole = profile ? String(profile.role || '').toLowerCase() : '';

    
    if (['admin', 'super_admin', 'administrator', 'admissions_officer'].includes(profileRole)) {
      return { uid: user.uid, ...profile, role: 'administrator' };
    }

    
    if (user.email) {
      const normalizedEmail = normalizeEmail(user.email);
      let teacherSnap = await db.collection('teachers')
        .where('email', '==', user.email).limit(1).get().catch(() => ({ empty: true, docs: [] }));
      if (teacherSnap.empty && normalizedEmail !== user.email) {
        teacherSnap = await db.collection('teachers').where('email', '==', normalizedEmail).limit(1).get().catch(() => ({ empty: true, docs: [] }));
      }
      if (teacherSnap.empty) {
        teacherSnap = await db.collection('teachers').where('uid', '==', user.uid).limit(1).get().catch(() => ({ empty: true, docs: [] }));
      }
      if (teacherSnap.empty && normalizedEmail) {
        const teacherByEmailDoc = await db.collection('teachers').doc(normalizedEmail).get().catch(() => ({ exists: false }));
        if (teacherByEmailDoc.exists) {
          teacherSnap = { empty: false, docs: [teacherByEmailDoc] };
        }
      }
      if (teacherSnap.empty && user.uid) {
        const teacherByUidDoc = await db.collection('teachers').doc(user.uid).get().catch(() => ({ exists: false }));
        if (teacherByUidDoc.exists) {
          teacherSnap = { empty: false, docs: [teacherByUidDoc] };
        }
      }
      if (!teacherSnap.empty) {
        const teacherData = teacherSnap.docs[0].data();
        const normalizedClassIds = getTeacherClassIds(teacherData, profile || {});
        const normalizedSubjectIds = getTeacherSubjectIds(teacherData, profile || {});
        const merged = {
          ...(profile || {}),
          ...teacherData,
          uid: user.uid,
          email: normalizeEmail(user.email),
          name: teacherData.name || profile?.name || user.displayName || user.email,
          role: 'teacher',
          status: teacherData.status || profile?.status || 'approved',
          classIds: normalizedClassIds,
          subjectIds: normalizedSubjectIds
        };

        const updates = {
          role: 'teacher',
          email: normalizeEmail(user.email),
          name: merged.name,
          status: merged.status || 'approved',
          classIds: normalizedClassIds,
          subjectIds: normalizedSubjectIds,
          registrationComplete: true,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        
        db.collection('users').doc(user.uid).set(updates, { merge: true }).catch(err => {
          console.warn('Silent warning: Failed to set user doc role to teacher:', err);
        });

        db.collection('teachers').doc(teacherSnap.docs[0].id).set({
          uid: user.uid,
          email: normalizeEmail(user.email),
          role: 'teacher',
          classIds: normalizedClassIds,
          subjectIds: normalizedSubjectIds,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(err => {
          console.warn('Silent warning: Failed to set teacher doc uid:', err);
        });

        return { uid: user.uid, ...merged, role: 'teacher' };
      }
    }

    
    if (profileRole === 'student') {
      return { uid: user.uid, ...profile, role: 'student' };
    }

    
    if (profileRole === 'professional') {
      return { uid: user.uid, ...profile, role: 'professional' };
    }

    
    const finalRole = profile ? normalizeNzeruRole(profile.role) : 'student';
    return profile
      ? { uid: user.uid, ...profile, role: finalRole }
      : { uid: user.uid, email: user.email, role: 'student', status: 'pending' };
  } catch (error) {
    console.error('Error in getSignedInProfile:', error);
    return {
      uid: user.uid,
      email: user.email,
      name: user.displayName || user.email,
      role: 'student',
      status: 'pending'
    };
  }
}

async function redirectToRoleDashboard() {
  if (typeof NzeruRouter !== 'undefined') {
    return NzeruRouter.redirectToRoleDashboard();
  }
  try {
    const profile = await getSignedInProfile();
    const role = normalizeNzeruRole(profile && profile.role);
    if (!profile || !role) {
      window.location.href = getRelativeAuthPath('login.html');
      return;
    }
    window.location.href = getRoleDashboardPath(role, profile.status || (profile.approved ? 'approved' : 'pending'));
  } catch (error) {
    console.error('Error in redirectToRoleDashboard:', error);
    window.location.href = getRelativeAuthPath('login.html');
  }
}

async function createNotification(payload = {}) {
  if (typeof db === 'undefined' || !db || typeof db.collection !== 'function') {
    console.warn('[NZERU Notifications] Firestore unavailable; skipped notification.', payload);
    return null;
  }

  try {
    const safePayload = {
      userId: payload.userId || '',
      title: payload.title || payload.subject || 'Notification',
      message: payload.message || '',
      read: false,
      readBy: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      ...payload
    };

    const docRef = await db.collection('notifications').add({
      userId: safePayload.userId,
      title: safePayload.title,
      message: safePayload.message,
      read: safePayload.read === true,
      readBy: Array.isArray(safePayload.readBy) ? safePayload.readBy : [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      ...(safePayload.audience ? { audience: safePayload.audience } : {}),
      ...(safePayload.type ? { type: safePayload.type } : {}),
      ...(safePayload.metadata ? { metadata: safePayload.metadata } : {})
    });

    console.log('[NZERU Notifications] Created notification:', { id: docRef.id, title: safePayload.title });
    return docRef;
  } catch (error) {
    console.error('[NZERU Notifications] Failed to create notification:', error);
    return null;
  }
}

window.createNotification = createNotification;
window.createNotificationService = createNotification;

function requireRole(roles = ['student', 'teacher', 'administrator', 'professional'], redirectTo = 'login.html') {
  const allowed = roles.map(normalizeNzeruRole);
  auth.onAuthStateChanged(async function (user) {
    console.log('FIREBASE-CONFIG auth.onAuthStateChanged user=', user && { uid: user.uid, email: user.email });
    if (!user) {
      window.location.href = redirectTo;
      return;
    }
    try {
      const profile = await getSignedInProfile();
      console.log('FIREBASE-CONFIG auth state profile=', profile);
      const role = normalizeNzeruRole(profile && profile.role);
      console.log('FIREBASE-CONFIG auth state role=', role);
      if (!allowed.includes(role)) window.location.href = getRoleDashboardPath(role);
    } catch (e) {
      console.error('Error checking role in requireRole:', e);
    }
  });
}

function getCurrentUser() {
  return auth.currentUser;
}


async function getUserProfile(uid) {
  try {
    const snap = await db.collection('users').doc(uid).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  } catch (e) {
    console.error('[NZERU] getUserProfile error:', e);
    return null;
  }
}


async function updateUserProfile(uid, data) {
  return db.collection('users').doc(uid).update({
    ...data,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
}


async function enrollInCourse(uid, courseId) {
  return db.collection('users').doc(uid).update({
    enrolledCourses: firebase.firestore.FieldValue.arrayUnion(courseId),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
}


async function signOutUser() {
  return auth.signOut();
}


function onAuthChange(callback) {
  return auth.onAuthStateChanged(callback);
}


function requireAuth(redirectTo = '../pages/login.html') {
  auth.onAuthStateChanged(function (user) {
    if (!user) {
      window.location.href = redirectTo;
    }
  });
}


function getRelativeAuthPath(pageName) {
  const currentPath = window.location.pathname || '/';
  const isNestedPage = currentPath.includes('/pages/');
  return isNestedPage ? pageName : `pages/${pageName}`;
}


function syncNavAuthState() {
  auth.onAuthStateChanged(function (user) {
    const loginLinks = document.querySelectorAll('.nav-login-link');
    const loginHref = getRelativeAuthPath('login.html');
    const dashboardHref = getRelativeAuthPath('dashboard.html');

    loginLinks.forEach(link => {
      if (user) {
        const name = user.displayName ? user.displayName.split(' ')[0] : 'My Account';
        link.textContent = '👤 ' + name;
        link.href = dashboardHref;
        
        link.title = 'Signed in as ' + (user.displayName || user.email);
      } else {
        link.textContent = 'Login/Signup';
        link.href = loginHref;
        link.title = '';
      }
    });
  });
}


document.addEventListener('DOMContentLoaded', syncNavAuthState);
