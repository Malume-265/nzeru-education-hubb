const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

const db = admin.firestore();

exports.deleteAuthUser = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be signed in.');
  }

  const callerUid = context.auth.uid;
  const callerDoc = await db.collection('users').doc(callerUid).get();
  if (!callerDoc.exists) {
    throw new functions.https.HttpsError('permission-denied', 'Caller user record not found.');
  }

  const callerRole = String(callerDoc.data().role || '').toLowerCase();
  if (!['admin', 'administrator', 'admissions_officer'].includes(callerRole)) {
    throw new functions.https.HttpsError('permission-denied', 'Only administrators can delete users.');
  }

  const { uid } = data;
  if (!uid) {
    throw new functions.https.HttpsError('invalid-argument', 'uid is required.');
  }

  try {
    await admin.auth().deleteUser(uid);
    return { success: true };
  } catch (error) {
    if (error.code === 'auth/user-not-found') {
      return { success: true, note: 'Auth user already deleted' };
    }
    throw new functions.https.HttpsError('internal', error.message);
  }
});