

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
    return null;
  }

  if (firebase.apps && firebase.apps.length) {
    window.__NZERU_FIREBASE_APP_INITIALIZED__ = true;
    return firebase.app();
  }

  if (!window.__NZERU_FIREBASE_APP_INITIALIZED__) {
    firebase.initializeApp(FIREBASE_CONFIG);
    window.__NZERU_FIREBASE_APP_INITIALIZED__ = true;
  }

  return firebase.app();
}

initializeFirebaseApp();


const db      = (typeof firebase !== 'undefined' && firebase.firestore) ? firebase.firestore() : null;
const auth    = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth() : null;
const storage = (typeof firebase !== 'undefined' && firebase.storage) ? firebase.storage() : null;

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
  if (['incomplete'].includes(value)) return 'pending';
  return 'pending';
}

async function ensureUserProfileDocument(user, fallbackRole = 'student', extraData = {}) {
  if (!user || !user.uid || !db || typeof db.collection !== 'function') {
    return null;
  }

  const profileRef = db.collection('users').doc(user.uid);
  const existingSnap = await profileRef.get().catch(() => null);

  if (!existingSnap || !existingSnap.exists) {
    const tombstone = await db.collection('deletedUsers').doc(user.uid).get().catch(() => null);
    if (tombstone && tombstone.exists) {
      return null;
    }
  }

  const existingData = existingSnap && existingSnap.exists ? existingSnap.data() || {} : {};
  const resolvedRole = normalizeNzeruRole(existingData.role || fallbackRole);
  const isAdmin = resolvedRole === 'administrator';
  const existingStatus = normalizeAccountStatus(existingData.status || existingData.accountStatus || existingData.approvalStatus || (existingData.approved === true ? 'approved' : 'pending'));
  const hasExistingApproval = existingData.approved === true || existingStatus === 'approved';
  const existingClassId = String(existingData.classId || (Array.isArray(existingData.classIds) && existingData.classIds[0] ? existingData.classIds[0] : '') || '').trim();
  const resolvedClassId = existingClassId || 'unassigned';
  const existingSelectedSubjects = Array.isArray(existingData.selectedSubjects)
    ? existingData.selectedSubjects
    : Array.isArray(existingData.subjects)
      ? existingData.subjects
      : [];
  const payload = {
    uid: user.uid,
    email: normalizeEmail(user.email || existingData.email || ''),
    name: existingData.name || user.displayName || user.email || 'User',
    role: resolvedRole,
    status: existingData.status || existingData.accountStatus || existingData.approvalStatus || (hasExistingApproval ? 'approved' : 'pending'),
    approved: existingData.approved ?? (isAdmin || hasExistingApproval),
    registrationComplete: existingData.registrationComplete === true || isAdmin || hasExistingApproval,
    programmeType: existingData.programmeType ?? null,
    classId: resolvedClassId,
    classIds: Array.isArray(existingData.classIds) && existingData.classIds.length
      ? existingData.classIds
      : (resolvedClassId && resolvedClassId !== 'unassigned' ? [resolvedClassId] : []),
    selectedSubjects: existingSelectedSubjects,
    createdAt: existingData.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    ...extraData
  };

  await profileRef.set(payload, { merge: true }).catch(() => {});

  return payload;
}

window.NzeruDb = db;
window.NzeruAuth = auth;
window.NzeruStorage = storage;
window.NzeruFirebase = {
  initializeFirebaseApp,
  normalizeNzeruRole,
  ensureUserProfileDocument
};
