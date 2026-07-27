
(function () {
  'use strict';

  function getPortalRootPath() {
    var pathname = window.location.pathname || '';
    if (pathname.indexOf('/pages/portals/') !== -1) return '../../';
    if (pathname.indexOf('/pages/') !== -1) return '';
    return 'pages/';
  }

  function getStatusPagePath(status, root) {
    if (!root) root = getPortalRootPath();
    var s = (window.NzeruAccountGuard || {}).normalize
      ? NzeruAccountGuard.normalize(status)
      : String(status || 'pending').toLowerCase();
    if (s === 'suspended' || s === 'disabled') return root + 'account-suspended.html';
    if (s === 'rejected') return root + 'account-rejected.html';
    if (s === 'deleted') return root + 'account-suspended.html';
    return root + 'account-pending.html';
  }

  function getRoleDashboardPath(role, status) {
    var root = getPortalRootPath();
    var r = (window.NzeruRoleManager || {}).normalizeNzeruRole
      ? NzeruRoleManager.normalizeNzeruRole(role)
      : String(role || '').toLowerCase();
    var s = (window.NzeruAccountGuard || {}).normalize
      ? NzeruAccountGuard.normalize(status || 'approved')
      : String(status || 'approved').toLowerCase();

    if (s !== 'approved') {
      var canProceedWhilePending = r === 'student' || r === 'professional' || r === 'teacher';
      if (!canProceedWhilePending || s === 'suspended' || s === 'rejected' || s === 'deleted' || s === 'disabled') {
        return getStatusPagePath(s, root);
      }
    }

    if (r === 'administrator') return root + 'portals/admin/dashboard.html';
    if (r === 'teacher') return root + 'portals/teacher/dashboard.html';
    if (r === 'student') return root + 'portals/student/dashboard.html';
    if (r === 'professional') return root + 'portals/professional/dashboard.html';
    return root + 'portals/student/dashboard.html';
  }

  function getLoginPath() {
    return getPortalRootPath() + 'login.html';
  }

  async function redirectToRoleDashboard() {
    try {
      if (typeof NzeruRoleManager === 'undefined') {
        window.location.href = getLoginPath();
        return;
      }
      var profile = await NzeruRoleManager.getSignedInProfile();
      if (!profile || !profile.role) {
        window.location.href = getLoginPath();
        return;
      }
      var targetPath = getRoleDashboardPath(profile.role, profile.status || (profile.approved ? 'approved' : 'pending'));
      window.location.href = targetPath;
    } catch (err) {
      window.location.href = getLoginPath();
    }
  }

  window.NzeruRouter = {
    getPortalRootPath: getPortalRootPath,
    getRoleDashboardPath: getRoleDashboardPath,
    getStatusPagePath: getStatusPagePath,
    getLoginPath: getLoginPath,
    redirectToRoleDashboard: redirectToRoleDashboard
  };
})();
