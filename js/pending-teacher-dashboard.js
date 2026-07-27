

(function() {
  'use strict';

  
  if (!document.getElementById('dashboardSection')) {
    return;
  }

  
  function initDashboardRouting() {
    const user = window.NzeruAPI ? window.NzeruAPI.getCurrentUser() : null;
    
    if (!user) {
      return; 
    }

    const role = user.role ? String(user.role).toLowerCase() : 'student';
    const isApproved = user.approved === true || user.status === 'approved';
    const isPendingTeacher = role === 'teacher' && !isApproved;

    
    if (isPendingTeacher) {
      showPendingTeacherDashboard(user);
      return;
    }

    
    routeToRoleDashboard(user, role);
  }

  
  function showPendingTeacherDashboard(user) {
    const mainContent = document.querySelector('.portal-main-content');
    if (!mainContent) return;

    mainContent.innerHTML = `
      <div class="pending-teacher-container">
        <div class="pending-teacher-card">
          <div class="pending-icon"><i data-lucide="hourglass" style="width:64px;height:64px;vertical-align:middle;"></i></div>
          <h1>Your Application is Under Review</h1>
          <p class="pending-message">
            Thank you for registering as a teacher at NZERU Education Hub. Your application has been submitted and is currently awaiting administrator approval.
          </p>
          
          <div class="pending-details">
            <div class="detail-section">
              <h3>What happens next?</h3>
              <ol class="step-list">
                <li><strong>Application Review:</strong> Our team will review your qualifications and experience.</li>
                <li><strong>Approval Decision:</strong> We will notify you via email with our decision.</li>
                <li><strong>Class Assignment:</strong> Once approved, we'll assign you to classes and subjects.</li>
                <li><strong>Start Teaching:</strong> You'll then have full access to our teaching platform.</li>
              </ol>
            </div>

            <div class="detail-section">
              <h3>Your Application</h3>
              <div class="app-info">
                <div class="info-row">
                  <span class="info-label">Name:</span>
                  <span class="info-value">${escapeHtml(user.name || user.email)}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Email:</span>
                  <span class="info-value">${escapeHtml(user.email || '')}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Status:</span>
                  <span class="info-value"><strong>Pending Review</strong></span>
                </div>
                <div class="info-row">
                  <span class="info-label">Applied:</span>
                  <span class="info-value">${new Date().toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div class="detail-section">
              <h3>Need Help?</h3>
              <p>If you have any questions, please contact our support team:</p>
              <div class="contact-info">
                <div><strong>Email:</strong> nzerueducationhub@gmail.com</div>
                <div><strong>Phone:</strong> +265 998 727 733</div>
                <div><strong>Secondary:</strong> +265 880 779 086</div>
              </div>
            </div>
          </div>

          <div class="pending-actions">
            <button class="btn btn-primary" onclick="window.location.href='../index.html'">
              ← Return to Home
            </button>
            <button class="btn btn-secondary" onclick="window.NzeruAPI.logout(); window.location.href='login.html'">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    `;

    
    const sidebar = document.querySelector('.portal-sidebar');
    if (sidebar) {
      sidebar.style.display = 'none';
    }
  }

  
  function routeToRoleDashboard(user, role) {
    
    
    
    const hiddenTabs = [];
    const visibleTabs = [];

    if (role === 'administrator') {
      
      visibleTabs.push('dashboard-home', 'students-admin', 'teachers-admin', 'classes-admin', 
                      'lessons-admin', 'assignments-admin', 'assessments-admin', 'grades-admin',
                      'applications', 'invoices');
    } else if (role === 'teacher' && user.approved) {
      
      visibleTabs.push('dashboard-home', 'my-classes', 'my-students', 'my-assignments',
                      'my-assessments', 'my-attendance', 'my-gradebook', 'notifications');
      hiddenTabs.push('students-admin', 'teachers-admin', 'applications', 'invoices');
    } else if (role === 'student') {
      
      visibleTabs.push('dashboard-home', 'my-classes', 'my-assignments', 'my-assessments',
                      'my-results', 'notifications');
      hiddenTabs.push('students-admin', 'teachers-admin', 'applications', 'invoices');
    } else if (role === 'professional') {
      
      visibleTabs.push('dashboard-home', 'my-courses', 'my-progress', 'notifications');
      hiddenTabs.push('students-admin', 'teachers-admin', 'applications', 'invoices');
    }

    
    hiddenTabs.forEach(tabId => {
      const tab = document.querySelector(`[data-tab="${tabId}"]`);
      if (tab) {
        tab.style.display = 'none';
      }
    });
  }

  
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  
  if (window.NzeruAPI && window.NzeruAPI.authReady) {
    window.NzeruAPI.authReady.then(() => {
      
      setTimeout(initDashboardRouting, 100);
    });
  } else {
    
    setTimeout(initDashboardRouting, 500);
  }

  
  window.addEventListener('hashchange', initDashboardRouting);
})();


const styleSheet = document.createElement('style');
styleSheet.textContent = `
  .pending-teacher-container {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 20px;
    background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
  }

  .pending-teacher-card {
    background: white;
    border-radius: 24px;
    padding: 48px;
    max-width: 600px;
    width: 100%;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
    text-align: center;
  }

  .pending-icon {
    font-size: 64px;
    margin-bottom: 24px;
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.7; transform: scale(1.05); }
  }

  .pending-teacher-card h1 {
    font-size: 28px;
    font-weight: 800;
    color: #230340;
    margin: 0 0 16px 0;
  }

  .pending-message {
    font-size: 16px;
    color: #6b7280;
    line-height: 1.6;
    margin: 0 0 32px 0;
  }

  .pending-details {
    text-align: left;
    margin-bottom: 32px;
    border: 1px solid #e5e7eb;
    border-radius: 16px;
    overflow: hidden;
  }

  .detail-section {
    padding: 24px;
    border-bottom: 1px solid #e5e7eb;
  }

  .detail-section:last-child {
    border-bottom: none;
  }

  .detail-section h3 {
    font-size: 16px;
    font-weight: 700;
    color: #230340;
    margin: 0 0 12px 0;
  }

  .step-list {
    list-style: decimal;
    margin: 0;
    padding-left: 24px;
    color: #6b7280;
    line-height: 1.8;
  }

  .step-list li {
    margin-bottom: 8px;
  }

  .step-list strong {
    color: #230340;
  }

  .app-info {
    background: #f9fafb;
    padding: 16px;
    border-radius: 12px;
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid #e5e7eb;
    font-size: 14px;
  }

  .info-row:last-child {
    border-bottom: none;
  }

  .info-label {
    font-weight: 600;
    color: #230340;
  }

  .info-value {
    color: #6b7280;
    text-align: right;
  }

  .contact-info {
    background: #ede9fe;
    padding: 16px;
    border-radius: 12px;
    font-size: 14px;
    color: #4c0f8c;
    line-height: 1.8;
  }

  .contact-info div {
    margin-bottom: 8px;
  }

  .contact-info div:last-child {
    margin-bottom: 0;
  }

  .pending-actions {
    display: flex;
    gap: 12px;
    justify-content: center;
  }

  .btn {
    padding: 12px 24px;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-size: 15px;
    font-weight: 600;
    transition: all 0.3s ease;
  }

  .btn-primary {
    background: #6d28d9;
    color: white;
  }

  .btn-primary:hover {
    background: #4c0f8c;
  }

  .btn-secondary {
    background: #e5e7eb;
    color: #1f2937;
  }

  .btn-secondary:hover {
    background: #d1d5db;
  }

  @media (max-width: 640px) {
    .pending-teacher-card {
      padding: 24px;
    }

    .pending-teacher-card h1 {
      font-size: 22px;
    }

    .pending-icon {
      font-size: 48px;
    }

    .detail-section {
      padding: 16px;
    }

    .pending-actions {
      flex-direction: column;
    }

    .btn {
      width: 100%;
    }
  }
`;

if (document.head) {
  document.head.appendChild(styleSheet);
}
