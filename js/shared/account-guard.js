
(function () {
  'use strict';

  var POLL_INTERVAL = 30000;
  var _unsubUserDoc = null;
  var _unsubAuth = null;
  var _pollTimer = null;
  var _currentUid = null;
  var _active = false;

  function normalize(st) {
    var s = String(st || 'pending').toLowerCase().trim();
    if (s === 'active' || s === 'approved' || s === 'enrolled') return 'approved';
    if (s === 'suspended' || s === 'paused') return 'suspended';
    if (s === 'rejected' || s === 'declined') return 'rejected';
    if (s === 'deleted' || s === 'removed') return 'deleted';
    if (s === 'disabled') return 'disabled';
    if (s === 'incomplete') return 'pending';
    return 'pending';
  }

  function getStatusPage(status) {
    if (status === 'suspended' || status === 'disabled') return 'account-suspended.html';
    if (status === 'rejected') return 'account-rejected.html';
    if (status === 'deleted') return 'account-suspended.html';
    return 'account-pending.html';
  }

  function buildRedirectUrl(status) {
    var page = getStatusPage(status);
    var path = window.location.pathname || '';
    var root = 'pages/';
    if (path.indexOf('/portals/') !== -1) root = '../../';
    else if (path.indexOf('/pages/') === -1) root = 'pages/';
    return root + page + '?reason=' + status;
  }

  function forceLogout() {
    try {
      localStorage.removeItem('nzeru_cached_user');
      localStorage.removeItem('nzeru_auth_logout_guard');
      sessionStorage.clear();
      if (typeof NzeruAuthModule !== 'undefined' && NzeruAuthModule.signOutUser) {
        NzeruAuthModule.signOutUser().catch(function () {});
      } else if (typeof firebase !== 'undefined' && firebase.auth) {
        firebase.auth().signOut().catch(function () {});
      }
    } catch (_) {}
  }

  function redirect(status) {
    var url = buildRedirectUrl(status);
    if (window.location.href.indexOf(url) !== -1) return;
    window.location.href = url;
  }

  function isOnCorrectPage(status) {
    var page = getStatusPage(status);
    return window.location.pathname.indexOf(page) !== -1;
  }

  function evaluate(uid, userData, fromSnapshot) {
    if (!userData) {
      if (!isOnCorrectPage('deleted')) {
        redirect('deleted');
        if (fromSnapshot) setTimeout(forceLogout, 500);
      }
      return false;
    }
    var status = normalize(userData.status);
    if (status === 'approved') return true;
    
    if (status === 'suspended' || status === 'rejected' || status === 'deleted' || status === 'disabled') {
      if (!isOnCorrectPage(status)) {
        redirect(status);
        if (fromSnapshot) setTimeout(forceLogout, 500);
      }
      return false;
    }
    return true;
  }

  function startWatch(uid) {
    stopWatch();
    _currentUid = uid;
    _active = true;

    if (typeof db !== 'undefined' && db) {
      try {
        _unsubUserDoc = db.collection('users').doc(uid).onSnapshot(function (snap) {
          if (!_active) return;
          evaluate(uid, snap.exists ? snap.data() : null, true);
        }, function () {});
      } catch (_) {}

      try {
        db.collection('deletedUsers').doc(uid).get().then(function (snap) {
          if (snap.exists && _active) {
            forceLogout();
            redirect('deleted');
          }
        }).catch(function () {});
      } catch (_) {}
    }

    _pollTimer = setInterval(function () {
      if (!_active || !uid || typeof db === 'undefined' || !db) return;
      db.collection('users').doc(uid).get().then(function (snap) {
        if (!_active) return;
        evaluate(uid, snap.exists ? snap.data() : null, true);
      }).catch(function () {});
    }, POLL_INTERVAL);
  }

  function stopWatch() {
    _active = false;
    if (_unsubUserDoc) { try { _unsubUserDoc(); } catch (_) {} _unsubUserDoc = null; }
    if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
    if (_unsubAuth) { try { _unsubAuth(); } catch (_) {} _unsubAuth = null; }
    _currentUid = null;
  }

  function checkOnLoad(uid, userData) {
    return evaluate(uid, userData, false);
  }

  window.NzeruAccountGuard = {
    startWatch: startWatch,
    stopWatch: stopWatch,
    checkOnLoad: checkOnLoad,
    forceLogout: forceLogout,
    redirect: redirect,
    normalize: normalize,
    isBlocked: function (status) { return normalize(status) !== 'approved'; }
  };
})();
