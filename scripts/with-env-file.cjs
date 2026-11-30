#!/usr/bin/env node
'use strict';

/**
 * Runs a command with the variables of one env file loaded first.
 *
 *   node scripts/with-env-file.cjs .env.staging node scripts/expo-go-qr.cjs
 *
 * Why (Phase 0, 2026-11-30): the phone app has to be pointable at the staging
 * Supabase project without editing `.env` / `.env.local`, which hold the
 * production values and are what `npm start` uses every day. Expo's own env
 * loader never overrides a variable that is already in the process
 * environment, so loading the file here, before Expo starts, wins over
 * `.env.local` and `.env` for this one run and leaves both files untouched.
 *
 * The file is parsed with Expo's own parser, so quoting and comments behave
 * exactly as they do in `.env`. Values are never printed.
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const { requireFromExpo } = require('./require-from-expo.cjs');

const [file, cmd, ...args] = process.argv.slice(2);
if (!file || !cmd) {
  console.error('Usage: node scripts/with-env-file.cjs <env-file> <command> [args...]');
  process.exit(2);
}

const envPath = path.resolve(process.cwd(), file);
if (!fs.existsSync(envPath)) {
  console.error(
    `[env] ${file} does not exist. Copy ${file}.example to ${file} and fill it in ` +
      '(the real file is git-ignored; see MANUAL_STEPS.md).',
  );
  process.exit(1);
}

const expoEnv = requireFromExpo('@expo/env', 'env');
const { env } = expoEnv.parseEnvFiles([envPath], { systemEnv: {} });
const names = Object.keys(env);
for (const name of names) process.env[name] = env[name];
console.log(`[env] Loaded ${names.length} variable(s) from ${file}: ${names.join(', ')}`);

// No shell: arguments reach the child exactly as given (a shell would re-split
// them). `node` is resolved to this very Node binary so it works on Windows too.
const bin = cmd === 'node' ? process.execPath : cmd;
const child = spawn(bin, args, { stdio: 'inherit', env: process.env });
child.on('error', (err) => {
  console.error(`[env] Could not start ${cmd}: ${err.message}`);
  process.exit(1);
});
child.on('exit', (code, signal) => process.exit(signal ? 1 : code ?? 0));
