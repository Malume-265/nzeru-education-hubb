
(function () {
  'use strict';

  function guardPortalPage(requiredRole, requireApproved, onAuthorized) {
    if (typeof auth === 'undefined' || !auth) return;

    auth.onAuthStateChanged(async function (user) {
      if (!user) {
        if (window.NzeruAccountGuard) NzeruAccountGuard.stopWatch();
        window.location.href = NzeruRouter.getLoginPath();
        return;
      }

      try {
        var profile = await NzeruRoleManager.getSignedInProfile();
        if (!profile) {
          window.location.href = NzeruRouter.getLoginPath();
          return;
        }

        var userRole = NzeruRoleManager.normalizeNzeruRole(profile.role);
        var expectedRole = NzeruRoleManager.normalizeNzeruRole(requiredRole);
        var status = (window.NzeruAccountGuard || {}).normalize
          ? NzeruAccountGuard.normalize(profile.status || (profile.approved ? 'approved' : 'pending'))
          : String(profile.status || 'pending').toLowerCase();

        
        
        if (status === 'suspended' || status === 'rejected' || status === 'deleted' || status === 'disabled') {
          if (window.NzeruAccountGuard) {
            NzeruAccountGuard.redirect(status);
          } else {
            window.location.href = NzeruRouter.getStatusPagePath(status);
          }
          return;
        }

        
        
        if (status !== 'approved') {
          if (requireApproved === true) {
            if (window.NzeruAccountGuard) {
              NzeruAccountGuard.redirect(status);
            } else {
              window.location.href = NzeruRouter.getStatusPagePath(status);
            }
            return;
          }
          
        }

        
        if (userRole !== expectedRole) {
          window.location.href = NzeruRouter.getRoleDashboardPath(userRole, profile.status);
          return;
        }

        if (window.NzeruAccountGuard) NzeruAccountGuard.startWatch(user.uid);
        document.body.classList.add('portal-ready');
        if (typeof onAuthorized === 'function') onAuthorized(profile);
      } catch (err) {
        window.location.href = NzeruRouter.getLoginPath();
      }
    });
  }

  window.NzeruPermissions = {
    guardPortalPage: guardPortalPage,
    _stopStatusWatch: function () {
      if (window.NzeruAccountGuard) NzeruAccountGuard.stopWatch();
    }
  };
})();
