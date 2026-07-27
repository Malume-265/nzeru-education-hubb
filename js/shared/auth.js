

(function () {
  'use strict';

  async function signIn(email, password) {
    if (typeof auth === 'undefined' || !auth) {
      throw new Error('Firebase Auth module not initialized');
    }

    return auth.signInWithEmailAndPassword(email, password);
  }

  function markAuthLogoutGuard() {
    try {
      localStorage.setItem('nzeru_auth_logout_guard', '1');
      sessionStorage.setItem('nzeru_auth_logout_guard', '1');
    } catch (_) {}
  }

  async function signOutUser() {
    if (typeof auth === 'undefined' || !auth) return;
    markAuthLogoutGuard();
    return auth.signOut();
  }

  async function sendPasswordReset(email) {
    if (typeof auth === 'undefined' || !auth) {
      throw new Error('Firebase Auth module not initialized');
    }
    return auth.sendPasswordResetEmail(email);
  }

  function getCurrentUser() {
    return (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  }

  function onAuthChange(callback) {
    if (typeof auth === 'undefined' || !auth) return () => {};
    return auth.onAuthStateChanged((user) => {
      callback(user);
    });
  }

  window.NzeruAuthModule = {
    signIn,
    signOutUser,
    sendPasswordReset,
    getCurrentUser,
    onAuthChange
  };
})();
