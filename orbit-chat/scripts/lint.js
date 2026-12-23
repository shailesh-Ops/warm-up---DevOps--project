#!/usr/bin/env node
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const roots = ['apps/api/src', 'apps/api/scripts', 'apps/api/tests', 'apps/web/src', 'apps/web'];
const ignored = new Set(['node_modules', 'dist', 'coverage']);
const files = [];
async function walk(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    if (ignored.has(entry.name) || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (/\.(?:js|jsx|mjs|cjs)$/.test(entry.name)) files.push(full);
  }
}
for (const dir of roots) await walk(path.join(root, dir));
let failed = false;
for (const file of [...new Set(files)]) {
  // Node's parser checks plain JS. JSX is parsed by the production Vite build in CI.
  if (/\.jsx$/.test(file)) continue;
  const result = spawnSync(process.execPath, ['--check', file], { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(`\\nSyntax error: ${path.relative(root, file)}\\n${result.stderr}`);
  }
}
if (failed) process.exit(1);
console.log(`Lint passed: syntax-checked ${files.filter(f => !f.endsWith('.jsx')).length} JavaScript files; JSX is validated by the Vite build.`);
