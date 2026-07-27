
(function () {
  'use strict';

  
  var SCHEMA = {
    students:     { label: 'Students',     tab: 'students-admin',  fields: ['name','email','programme','programmeType'] },
    teachers:     { label: 'Teachers',     tab: 'teachers-admin',  fields: ['name','email','qualification','bio'] },
    classes:      { label: 'Classes',      tab: 'classes',         fields: ['name','id','programme','type'] },
    subjects:     { label: 'Subjects',     tab: 'subjects',        fields: ['name','id','classId'] },
    lessons:      { label: 'Lessons',      tab: 'lessons',         fields: ['title','classId','teacherName'] },
    applications: { label: 'Applications', tab: 'applications',    fields: ['studentName','studentEmail','programme','status'] },
    trainings:    { label: 'Trainings',    tab: 'trainings-admin', fields: ['title','category','description'] },
    timetables:   { label: 'Timetable',    tab: 'timetable',       fields: ['subject','title','day','slot','time'] }
  };

  
  var ROLE_COLLECTIONS = {
    administrator: ['students','teachers','classes','subjects','lessons','applications','trainings'],
    teacher:       ['classes','subjects','lessons','students'],
    student:       ['classes','subjects','lessons','timetables','teachers'],
    professional:  ['classes','lessons','trainings']
  };

  
  function esc(str) {
    return String(str || '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function normalize(str) {
    return String(str || '').toLowerCase().replace(/\s+/g,' ').trim();
  }

  
  function highlight(text, query) {
    var safe = esc(text);
    if (!query) return safe;
    var re = new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + ')', 'gi');
    return safe.replace(re, '<mark style="background:rgba(138,43,226,0.18);color:inherit;border-radius:2px;padding:0 1px;">$1</mark>');
  }

  
  function recordTitle(item, collection) {
    switch (collection) {
      case 'students':     return item.name || item.email || item.id || '';
      case 'teachers':     return item.name || item.email || item.id || '';
      case 'classes':      return item.name || item.id || '';
      case 'subjects':     return item.name || item.id || '';
      case 'lessons':      return item.title || item.id || '';
      case 'applications': return item.studentName || item.name || item.id || '';
      case 'trainings':    return item.title || item.name || item.id || '';
      case 'timetables':   return item.subject || item.title || item.day || '';
      default:             return item.name || item.title || item.id || '';
    }
  }

  
  function recordSub(item, collection) {
    switch (collection) {
      case 'students':     return item.programme || item.programmeType || item.email || '';
      case 'teachers':     return item.qualification || item.bio || item.email || '';
      case 'classes':      return item.programme || item.type || '';
      case 'subjects':     return item.classId ? 'Class: ' + item.classId : '';
      case 'lessons':      return item.classId ? 'Class: ' + item.classId : '';
      case 'applications': return item.programme + (item.status ? ' \u00b7 ' + item.status : '');
      case 'trainings':    return item.category || item.duration || '';
      case 'timetables':   return (item.day || '') + (item.slot || item.time ? ' \u00b7 ' + (item.slot || item.time) : '');
      default:             return '';
    }
  }

  
  function search(query, data, role) {
    var q = normalize(query);
    if (!q) return [];

    var collections = ROLE_COLLECTIONS[role] || ROLE_COLLECTIONS.student;
    var groups = [];

    collections.forEach(function (col) {
      var schema = SCHEMA[col];
      if (!schema) return;
      var items = data[col];
      if (!Array.isArray(items) || items.length === 0) return;

      var hits = [];
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var matched = false;
        for (var f = 0; f < schema.fields.length; f++) {
          if (normalize(item[schema.fields[f]]).indexOf(q) !== -1) {
            matched = true;
            break;
          }
        }
        if (matched) {
          hits.push(item);
          if (hits.length >= 8) break; 
        }
      }

      if (hits.length > 0) {
        groups.push({ collection: col, label: schema.label, tab: schema.tab, hits: hits });
      }
    });

    return groups;
  }

  
  function renderDropdown(groups, query, container, navigateFn) {
    container.innerHTML = '';

    if (groups.length === 0) {
      container.innerHTML =
        '<div style="padding:20px 16px;text-align:center;">' +
          '<div style="font-size:28px;margin-bottom:8px;">\uD83D\uDD0D</div>' +
          '<div style="font-size:14px;font-weight:600;color:var(--p-text,#1e293b);">No matching results found.</div>' +
          '<div style="font-size:12px;color:var(--p-text-2,#64748b);margin-top:4px;">Try another keyword.</div>' +
        '</div>';
      return;
    }

    groups.forEach(function (group) {
      
      var header = document.createElement('div');
      header.style.cssText = 'padding:8px 16px 4px;font-size:10.5px;font-weight:700;color:var(--p-text-3,#94a3b8);text-transform:uppercase;letter-spacing:1px;';
      header.textContent = group.label;
      container.appendChild(header);

      group.hits.forEach(function (item) {
        var title = recordTitle(item, group.collection);
        var sub   = recordSub(item, group.collection);

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText =
          'display:flex;align-items:center;gap:12px;width:100%;padding:10px 16px;' +
          'border:none;background:transparent;cursor:pointer;text-align:left;' +
          'transition:background 0.15s;';

        btn.innerHTML =
          '<div style="width:32px;height:32px;border-radius:8px;background:rgba(138,43,226,0.08);' +
            'display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">' +
            _collectionIcon(group.collection) +
          '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="font-size:13.5px;font-weight:600;color:var(--p-text,#1e293b);' +
              'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
              highlight(title, query) +
            '</div>' +
            (sub ? '<div style="font-size:11.5px;color:var(--p-text-2,#64748b);margin-top:1px;' +
              'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(sub) + '</div>' : '') +
          '</div>' +
          '<div style="font-size:10px;color:var(--p-text-3,#94a3b8);flex-shrink:0;padding-left:8px;">' +
            esc(group.label) +
          '</div>';

        btn.addEventListener('mouseenter', function () {
          btn.style.background = 'var(--p-surface-2,#f8fafc)';
        });
        btn.addEventListener('mouseleave', function () {
          btn.style.background = 'transparent';
        });

        
        btn.addEventListener('click', function () {
          navigateFn(group.tab, item, group.collection);
        });

        container.appendChild(btn);
      });

      
      var divider = document.createElement('div');
      divider.style.cssText = 'height:1px;background:var(--p-border,#e8eaf1);margin:4px 0;';
      container.appendChild(divider);
    });

    
    var last = container.lastChild;
    if (last && last.style && last.style.height === '1px') container.removeChild(last);
  }

  function _collectionIcon(col) {
    var icons = {
      students:'\uD83C\uDF93', teachers:'\uD83D\uDC68\u200D\uD83C\uDFEB',
      classes:'\uD83C\uDFEB', subjects:'\uD83D\uDCDA',
      lessons:'\uD83C\uDFA5', applications:'\uD83D\uDCCB',
      trainings:'\uD83D\uDCBC', timetables:'\uD83D\uDDD3\uFE0F'
    };
    return icons[col] || '\uD83D\uDCC4';
  }

  
  function getOrCreateDropdown(inputEl) {
    var wrap = inputEl.closest('.navbar-search');
    if (!wrap) return null;
    wrap.style.position = 'relative';

    var existing = wrap.querySelector('.nzeru-search-dropdown');
    if (existing) return existing;

    var dd = document.createElement('div');
    dd.className = 'nzeru-search-dropdown';
    dd.style.cssText =
      'position:absolute;top:calc(100% + 6px);left:0;width:100%;min-width:320px;' +
      'max-height:420px;overflow-y:auto;' +
      'background:var(--p-surface,#fff);border:1px solid var(--p-border,#e8eaf1);' +
      'border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,0.12);' +
      'z-index:2500;display:none;' +
      'scrollbar-width:thin;';
    wrap.appendChild(dd);
    return dd;
  }

  
  
  function init(role, getDataFn, navigateFn) {
    var inputEl = document.getElementById('portalSearchInput');
    if (!inputEl) return;

    
    if (inputEl.__nzeruSearchBound) return;
    inputEl.__nzeruSearchBound = true;

    var dropdown = getOrCreateDropdown(inputEl);
    if (!dropdown) return;

    var debounceTimer = null;

    function runSearch() {
      var raw = inputEl.value;
      var q   = normalize(raw);

      if (!q || q.length < 2) {
        dropdown.style.display = 'none';
        return;
      }

      var data   = getDataFn() || {};
      var groups = search(q, data, role);

      renderDropdown(groups, q, dropdown, function (tabId, item, collection) {
        dropdown.style.display = 'none';
        inputEl.value = '';
        navigateFn(tabId, item, collection);
      });

      dropdown.style.display = 'block';
    }

    inputEl.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runSearch, 250);
    });

    
    document.addEventListener('click', function (e) {
      if (!inputEl.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = 'none';
      }
    });

    
    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        dropdown.style.display = 'none';
        inputEl.value = '';
      }
    });
  }

  window.NzeruSearch = { init: init };
})();
