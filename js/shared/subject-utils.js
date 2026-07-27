(function () {
  'use strict';

  function normalizeSubjectSelectionValues(values) {
    const seen = new Set();
    const output = [];
    (Array.isArray(values) ? values : []).forEach((value) => {
      const cleaned = String(value || '').trim();
      if (!cleaned) return;
      const normalizedKey = cleaned.toLowerCase();
      if (seen.has(normalizedKey)) return;
      seen.add(normalizedKey);
      output.push(cleaned);
    });
    return output;
  }

  function buildCommittedSubjectLookup(items = []) {
    const lookup = new Map();
    (Array.isArray(items) ? items : []).forEach((item) => {
      const key = String(item?.id || item?.uid || item?.email || item?.teacherId || '').trim().toLowerCase();
      const subjects = normalizeSubjectSelectionValues(item?.committedSubjects || item?.assignedSubjects || item?.subjectIds || []);
      if (key) {
        lookup.set(key, subjects);
      }
    });
    return lookup;
  }

  function getTeacherSubjectMatches(subjects = [], teacherLookup = new Map(), teacherKey = '') {
    const key = String(teacherKey || '').trim().toLowerCase();
    const committed = key ? (teacherLookup.get(key) || []) : [];
    return (Array.isArray(subjects) ? subjects : []).filter((subject) => {
      const subjectId = String(subject?.id || subject?.subjectId || subject?.code || '').trim().toLowerCase();
      const subjectName = String(subject?.name || subject?.title || '').trim().toLowerCase();
      return committed.some((value) => {
        const normalizedValue = String(value || '').trim().toLowerCase();
        return normalizedValue === subjectId || normalizedValue === subjectName || normalizedValue.includes(subjectName) || subjectName.includes(normalizedValue);
      });
    });
  }

  function calculateMsceFee(subjectCount) {
    const count = Number(subjectCount || 0);
    if (count <= 0) {
      return { subjectCount: 0, baseFee: 0, additionalCount: 0, additionalFee: 0, totalFee: 0 };
    }
    const baseFee = 30000;
    const additionalCount = Math.max(0, count - 6);
    const additionalFee = additionalCount * 10000;
    const totalFee = count <= 6 ? baseFee : baseFee + additionalFee;
    return {
      subjectCount: count,
      baseFee,
      additionalCount,
      additionalFee,
      totalFee
    };
  }

  window.NzeruSubjectUtils = {
    normalizeSubjectSelectionValues,
    buildCommittedSubjectLookup,
    getTeacherSubjectMatches,
    calculateMsceFee
  };
})();
