

const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const ROOT = path.resolve(__dirname, '..');


function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) {
    console.error('  ERROR: .env file not found. Copy .env.example to .env and fill in your Firebase config.');
    process.exit(1);
  }
  const env = {};
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    env[key] = value;
  }
  return env;
}


function interpolate(template, env) {
  return template.replace(/\{\{(.*?)\}\}/g, (match, key) => {
    const val = env[key.trim()];
    if (val === undefined) {
      console.error(`  WARNING: Environment variable ${key.trim()} not found in .env`);
      return match;
    }
    return val;
  });
}


function generateConfigs() {
  console.log('--- Generating Firebase config from .env ---\n');
  const env = loadEnv();

  const configs = [
    { template: 'templates/firebase-config.js',          output: 'js/firebase-config.js' },
    { template: 'templates/shared-firebase-config.js',   output: 'js/shared/firebase-config.js' },
  ];

  for (const { template: tplPath, output: outPath } of configs) {
    const tplFull = path.join(ROOT, tplPath);
    const outFull = path.join(ROOT, outPath);
    if (!fs.existsSync(tplFull)) {
      console.log(`  SKIP (template not found): ${tplPath}`);
      continue;
    }
    const template = fs.readFileSync(tplFull, 'utf8');
    const result = interpolate(template, env);
    fs.writeFileSync(outFull, result, 'utf8');
    console.log(`  GENERATED: ${tplPath} -> ${outPath}`);
  }

  console.log('');
}


const JS_FILES = [
  'js/firebase-config.js',
  'js/main.js',
  'js/portal.js',
  'js/portal-v2.js',
  'js/teacher-applications.js',
  'js/pending-teacher-dashboard.js',
  'js/shared/firebase-config.js',
  'js/shared/auth.js',
  'js/shared/api.js',
  'js/shared/role-manager.js',
  'js/shared/utils.js',
  'js/shared/portal-ui.js',
  'js/shared/portal-search.js',
  'js/shared/permissions.js',
  'js/shared/notifications.js',
  'js/shared/subject-utils.js',
  'js/shared/dashboard-router.js',
  'js/shared/chat.js',
];


const CONSOLE_PATTERNS = [
  
  /^\s*console\.(log|warn|error|info|debug)\s*\(.*?\);\s*$/gm,
  
  /^\s*console\.(log|warn|error|info|debug)\s*\([\s\S]*?\);\s*$/gm,
];


function stripComments(code) {
  
  return code.replace(/\/\*[\s\S]*?\*\//g, (match) => {
    const lower = match.toLowerCase();
    if (lower.includes('license') || lower.includes('copyright') || lower.includes('mit')) {
      return match;
    }
    return '';
  });
}


function stripLineComments(code) {
  const lines = code.split('\n');
  return lines.map(line => {
    
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//')) {
      
      const lower = trimmed.toLowerCase();
      if (lower.includes('license') || lower.includes('copyright')) {
        return line;
      }
      return '';
    }
    return line;
  }).join('\n');
}


function stripConsole(code) {
  
  let result = code.replace(/^\s*console\.(log|warn|error|info|debug)\s*\(.*?\);\s*$/gm, '');
  
  result = result.replace(/^\s*console\.(log|warn|error|info|debug)\s*\([\s\S]*?\);\s*$/gm, '');
  
  result = result.replace(/\n{3,}/g, '\n\n');
  return result;
}


function stripDevComments(code) {
  
  return code.replace(/\/\*\s*[\s\S]*?\*\//g, (match) => {
    const lower = match.toLowerCase();
    
    if (lower.includes('license') || lower.includes('copyright')) {
      return match;
    }
    
    if (lower.includes('how to') || lower.includes('todo') || lower.includes('phase') ||
        lower.includes('paste the') || lower.includes('set up') || lower.includes('copy these') ||
        lower.includes('important') || lower.includes('before going live')) {
      return '';
    }
    return match;
  });
}

async function processFile(relPath) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    console.log(`  SKIP (not found): ${relPath}`);
    return;
  }

  let code = fs.readFileSync(fullPath, 'utf8');
  const originalSize = code.length;

  
  code = stripDevComments(code);
  code = stripComments(code);

  
  code = stripConsole(code);

  
  code = code.replace(/\n{3,}/g, '\n\n');

  
  try {
    const result = await minify(code, {
      compress: {
        dead_code: true,
        drop_console: true,
        drop_debugger: true,
        passes: 2,
        toplevel: false,
      },
      mangle: {
        toplevel: false,
        reserved: ['NzeruAPI', 'NzeruFirebase', 'NzeruPortalV2', 'NzeruRouter', 'NzeruRoleManager',
                    'NzeruUIHelpers', 'NzeruUtils', 'NzeruTeacherApps', 'NzeruNotifications',
                    'NzeruChat', 'AdminPortal', 'NzeruDb', 'NzeruAuth', 'NzeruStorage',
                    'initializeFirebaseApp', 'normalizeNzeruRole', 'ensureUserProfileDocument',
                    'createNotification', 'requireRole', 'requireAuth', 'onAuthChange',
                    'getCurrentUser', 'getUserProfile', 'updateUserProfile', 'enrollInCourse',
                    'signOutUser', 'getSignedInProfile', 'redirectToRoleDashboard',
                    'syncNavAuthState', 'normalizeEmail', 'normalizeAccountStatus'],
      },
      output: {
        comments: false,
        beautify: false,
      },
    });

    if (result.code) {
      const minPath = fullPath.replace('.js', '.min.js');
      fs.writeFileSync(minPath, result.code, 'utf8');
      const saved = ((1 - result.code.length / originalSize) * 100).toFixed(1);
      console.log(`  MINIFIED: ${relPath} -> ${path.relative(ROOT, minPath)} (${originalSize} -> ${result.code.length} bytes, ${saved}% smaller)`);
    }
  } catch (err) {
    console.error(`  ERROR minifying ${relPath}:`, err.message);
  }
}

async function main() {
  console.log('=== NZERU Education Hub — Production Build ===\n');

  
  generateConfigs();

  console.log(`Processing ${JS_FILES.length} JavaScript files...\n`);

  for (const file of JS_FILES) {
    await processFile(file);
  }

  console.log('\n=== Build complete ===');
}

main().catch(err => {
  console.error('Build failed:', err);
  process.exit(1);
});
