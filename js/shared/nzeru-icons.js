(function () {
  'use strict';

  var ICON_DIR = '../../../assets/dashboads icons';

  function img(file, alt) {
    return '<img src="' + ICON_DIR + '/' + file + '" alt="' + (alt || '') + '" width="24" height="24" loading="lazy">';
  }

  window.NzeruIcons = {
    
    dashboard:      img('analytics.png',              'Dashboard'),
    chat:           img('chat.png',                   'Chat'),
    community:      img('community.png',              'Community'),
    announcements:  img('announcements.png',          'Announcements'),

    
    analytics:      img('analytics.png',              'Analytics'),
    analyticsGrowth:img('analytics growth.png',       'Student Growth'),
    analyticsRevenue:img('analytics revenue.png',     'Revenue'),
    applications:   img('applications.png',           'Applications'),
    teacherApp:     img('manage teachers.png',        'Teacher Applications'),
    students:       img('students.png',               'Students'),
    teachers:       img('teachers.png',               'Teachers'),
    classes:        img('classes.png',                'Classes'),
    lessons:        img('lessons.png',                'Lessons'),
    trainings:      img('training.png',               'Training'),

    
    invoices:       img('invoices.png',               'Invoices'),

    
    profile:        img('user logo on next to user admin or student.png', 'My Profile'),
    notifications:  img('notification.png',           'Notifications'),
    approvals:      img('user approvals.png',         'User Approvals'),
    settings:       img('settings.png',               'Settings'),
    search:         img('search.png',                 'Search'),
    logout:         img('logout.png',                 'Log Out'),
    quickActions:   img('Quick actions icon.png',     'Quick Actions'),

    
    msce:           img('msce class.png',             'MSCE'),
    igsce:          img('igsce class.png',            'IGSCE'),
    professionalDev:img('training (2).png',           'Professional Development'),

    
    userManagement: img('user-management.png',        'User Management'),
    manageStudents: img('manage students.png',        'Manage Students'),
    manageTeachers: img('manage teachers.png',        'Manage Teachers'),
  };

  
  window.NzeruIconImg = img;
})();
