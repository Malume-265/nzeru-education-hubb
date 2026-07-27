

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) {
    console.error('ERROR: .env file not found.');
    console.error('Copy .env.example to .env and fill in your Firebase config:');
    console.error('  cp .env.example .env');
    process.exit(1);
  }
  const env = {};
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    env[trimmed.slice(0, eqIndex).trim()] = trimmed.slice(eqIndex + 1).trim();
  }
  return env;
}

function interpolate(template, env) {
  return template.replace(/\{\{(.*?)\}\}/g, (match, key) => {
    const val = env[key.trim()];
    if (val === undefined) {
      console.error(`  WARNING: ${key.trim()} not set in .env`);
      return match;
    }
    return val;
  });
}

function main() {
  console.log('=== NZERU — Generating Firebase config from .env ===\n');
  const env = loadEnv();

  const configs = [
    { template: 'templates/firebase-config.js',        output: 'js/firebase-config.js' },
    { template: 'templates/shared-firebase-config.js', output: 'js/shared/firebase-config.js' },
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
    console.log(`  OK: ${outPath}`);
  }

  console.log('\nDone. Firebase config files generated.');
}

main();
