const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const IGNORE_DIRS = new Set(['node_modules', '.git', '.github']);
const IGNORE_FILES = new Set(['package-lock.json']);

function isMinified(filePath) {
  const name = path.basename(filePath);
  return name.endsWith('.min.js') || name.endsWith('.min.css');
}

function stripJSComments(code) {
  let out = '';
  let i = 0;
  while (i < code.length) {
    if (code[i] === '/' && code[i+1] === '/') {
      let end = code.indexOf('\n', i);
      if (end === -1) end = code.length;
      i = end;
      continue;
    }
    if (code[i] === '/' && code[i+1] === '*') {
      let end = code.indexOf('*/', i+2);
      if (end === -1) end = code.length - 2;
      i = end + 2;
      continue;
    }
    if (code[i] === '"' || code[i] === "'" || code[i] === '`') {
      let q = code[i];
      let j = i + 1;
      while (j < code.length) {
        if (code[j] === '\\') { j += 2; continue; }
        if (code[j] === q) { j++; break; }
        j++;
      }
      out += code.slice(i, j);
      i = j;
      continue;
    }
    if (code[i] === '/' && i > 0) {
      let c = code[i-1];
      if ('=([{,:;!&|^?~ \t\n\r'.includes(c)) {
        let j = i + 1;
        let depth = 0;
        while (j < code.length) {
          if (code[j] === '\\') { j += 2; continue; }
          if (code[j] === '/') { j++; break; }
          if (code[j] === '[') depth++;
          if (code[j] === ']' && depth > 0) depth--;
          if (code[j] === '\n' || code[j] === '\r') break;
          j++;
        }
        out += code.slice(i, j);
        i = j;
        continue;
      }
    }
    out += code[i];
    i++;
  }
  return out;
}

function stripCSSComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripHTMLComments(code) {
  return code.replace(/<!--[\s\S]*?-->/g, '');
}

function stripYMLComments(code) {
  return code.replace(/^\s*#.*$/gm, '');
}

const EXT_HANDLERS = {
  '.js': stripJSComments,
  '.mjs': stripJSComments,
  '.cjs': stripJSComments,
  '.css': stripCSSComments,
  '.html': stripHTMLComments,
  '.htm': stripHTMLComments,
  '.yml': stripYMLComments,
  '.yaml': stripYMLComments,
};

function processFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const base = path.basename(filePath);
  if (IGNORE_FILES.has(base)) return false;
  if (isMinified(filePath)) return false;

  const handler = EXT_HANDLERS[ext];
  if (!handler) return false;

  const original = fs.readFileSync(filePath, 'utf-8');
  if (!original.trim()) return false;

  const cleaned = handler(original);
  if (original !== cleaned) {
    fs.writeFileSync(filePath, cleaned, 'utf-8');
    return true;
  }
  return false;
}

function walk(dir) {
  let changed = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      changed += walk(fullPath);
    } else {
      if (processFile(fullPath)) {
        const rel = path.relative(ROOT, fullPath);
        console.log('  cleaned: ' + rel);
        changed++;
      }
    }
  }
  return changed;
}

console.log('Stripping comments from project files...\n');
const total = walk(ROOT);
console.log('\nDone. ' + total + ' file(s) modified.');
