const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const scriptPath = path.join(__dirname, '..', 'js', 'shared', 'subject-utils.js');
const script = fs.readFileSync(scriptPath, 'utf8');
const context = { window: {}, console };
vm.createContext(context);
vm.runInContext(script, context);

const { normalizeSubjectSelectionValues, buildCommittedSubjectLookup } = context.window.NzeruSubjectUtils;

test('normalizeSubjectSelectionValues trims and dedupes values', () => {
  const result = normalizeSubjectSelectionValues([' English ', 'Mathematics', 'english', 'Science']);
  assert.deepEqual(Array.from(result), ['English', 'Mathematics', 'Science']);
});

test('buildCommittedSubjectLookup maps teachers to committed subject ids', () => {
  const lookup = buildCommittedSubjectLookup([
    { id: 'teacher-one', committedSubjects: ['maths', 'science'] },
    { email: 'teacher@example.com', committedSubjects: ['english'] },
    { id: 'teacher-two', committedSubjects: [] }
  ]);

  assert.deepEqual(Array.from(lookup.get('teacher-one')), ['maths', 'science']);
  assert.deepEqual(Array.from(lookup.get('teacher@example.com')), ['english']);
  assert.deepEqual(Array.from(lookup.get('teacher-two')), []);
});
