

(function () {
  'use strict';

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    if (!name) return '?';
    const parts = String(name).trim().split(' ');
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function normalizeIdList(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value === 'string') {
      return value.split(',').map((item) => item.trim()).filter(Boolean);
    }
    return [];
  }

  function dedupeById(items, key = 'id') {
    const seen = new Set();
    return (items || []).filter((item) => {
      const id = item[key] || item.email || item.uid || item.id;
      if (!id || seen.has(String(id))) return false;
      seen.add(String(id));
      return true;
    });
  }

  function showToast(message, type = 'success') {
    let stack = document.getElementById('toastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toastStack';
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    stack.appendChild(toast);

    setTimeout(() => {
      toast.remove();
      if (!stack.children.length) stack.remove();
    }, 2800);
  }

  function renderLoadingState(container, rows = 4) {
    if (!container) return;
    container.innerHTML = `
      <div class="dashboard-loading-card">
        ${Array.from({ length: rows }, (_, i) => `
          <div class="skeleton skeleton-text ${i === 0 ? '' : 'short'}"></div>
        `).join('')}
        <div class="skeleton skeleton-card"></div>
      </div>`;
  }

  function renderEmptyState(container, title, subtitle) {
    if (!container) return;
    container.innerHTML = `
      <div class="portal-empty-state">
        <div class="empty-icon"><i data-lucide="mail-open" style="width:16px;height:16px;vertical-align:middle;"></i></div>
        <div class="empty-title">${escHtml(title)}</div>
        <div class="empty-sub">${escHtml(subtitle)}</div>
      </div>`;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function displayApplicationValue(value) {
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.filter(Boolean).join(', ');
    if (typeof value === 'object' && typeof value.toDate === 'function') return value.toDate().toLocaleString();
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  function formatApplication(app) {
    const studentName = app.studentName || app.applicantName || app.name || 'Applicant';
    const studentEmail = app.studentEmail || app.applicantEmail || '';
    const studentPhone = app.studentPhone || app.applicantPhone || '';
    const programme = app.programme || app.course || app.formType || 'Application';
    return {
      ...app,
      studentName,
      studentEmail,
      studentPhone,
      programme,
      status: app.status || 'Pending',
      date: app.date || (app.submittedAt ? String(app.submittedAt).slice(0, 10) : ''),
      fee: Number(app.fee || app.amount || 0)
    };
  }

  function formatPayment(payment) {
    return {
      ...payment,
      applicationNo: payment.applicationNo || payment.trackingNumber || payment.id,
      studentName: payment.studentName || payment.applicantName || '',
      amount: Number(payment.amount || 0),
      status: payment.status || 'Pending',
      date: payment.date || '',
      receiptUrl: payment.receiptUrl || null
    };
  }

  function buildDashboardChartData(data) {
    const apps = (data.applications || []).map(formatApplication);
    const invoices = (data.invoices || []).map(formatPayment);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const growthSeries = months.map((month) => {
      const monthIndex = months.indexOf(month);
      return apps.filter((app) => {
        if (!app.date) return false;
        const appDate = new Date(app.date);
        return !Number.isNaN(appDate.getTime()) && appDate.getMonth() === monthIndex;
      }).length;
    });

    const revenueSeries = months.map((month) => {
      const monthIndex = months.indexOf(month);
      return invoices.filter((invoice) => {
        if (!invoice.date) return false;
        const invDate = new Date(invoice.date);
        return !Number.isNaN(invDate.getTime()) && invDate.getMonth() === monthIndex && String(invoice.status).toLowerCase() === 'paid';
      }).reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
    });

    const enrollmentSeries = [0, 0, 0];
    apps.forEach((app) => {
      const prog = String(app.programme || '').toLowerCase();
      if (prog.includes('msce')) enrollmentSeries[0]++;
      else if (prog.includes('igcse')) enrollmentSeries[1]++;
      else enrollmentSeries[2]++;
    });

    return {
      studentGrowth: growthSeries,
      revenue: revenueSeries,
      enrollment: enrollmentSeries
    };
  }

  
  window.NzeruUtils = {
    escHtml,
    initials,
    normalizeEmail,
    normalizeIdList,
    dedupeById,
    showToast,
    renderLoadingState,
    renderEmptyState,
    displayApplicationValue,
    formatApplication,
    formatPayment,
    buildDashboardChartData
  };
})();
