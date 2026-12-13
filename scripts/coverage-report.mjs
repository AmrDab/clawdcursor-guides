#!/usr/bin/env node
/**
 * Coverage report: which guides are thin or stale, and which common apps have no guide yet.
 * Use it to pick the next guides to research (see docs/RESEARCH.md).
 *
 *   node scripts/coverage-report.mjs [--thin 30] [--stale-days 120]
 *
 * Read-only: it prints a table and changes no file.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 ? Number(process.argv[i + 1]) : dflt; };
const THIN = arg('--thin', 30);
const STALE_DAYS = arg('--stale-days', 120);

// Apps agents are often asked to drive. Edit this list as needs change; an id here
// that has no <id>.json is reported as missing.
const WANTED = [
  'chrome', 'edge', 'firefox', 'safari', 'gmail', 'outlook', 'olk', 'google-calendar', 'google-docs',
  'google-sheets', 'google-slides', 'google-drive', 'google-meet', 'google-maps', 'word', 'excel',
  'powerpoint', 'teams', 'zoom', 'slack', 'discord', 'whatsapp-web', 'notion', 'obsidian', 'todoist',
  'asana', 'trello', 'jira', 'confluence', 'linear', 'github', 'figma', 'canva', 'vscode', 'terminal',
  'windows-terminal', 'notepad', 'file-explorer', 'finder', 'apple-notes', 'spotify', 'youtube',
  'linkedin', 'x-com', 'reddit', 'mspaint', 'apple-mail', 'telegram', 'airtable', 'dropbox',
  'google-keep', 'clickup', 'monday', 'photoshop', 'onenote', 'whatsapp-desktop', 'instagram',
];

const files = readdirSync(root).filter(f => f.endsWith('.json') && f !== 'index.json' && !f.startsWith('package'));
const today = Date.now();
const rows = [];
for (const f of files) {
  let g;
  try { g = JSON.parse(readFileSync(join(root, f), 'utf8')); } catch (e) { rows.push({ app: f, note: `unreadable: ${e.message}` }); continue; }
  const shortcuts = Object.keys(g.shortcuts ?? {}).length;
  const workflows = g.workflows ? Object.keys(g.workflows).length : 0;
  const tips = Array.isArray(g.tips) ? g.tips.length : 0;
  const ageDays = g.lastVerified ? Math.floor((today - Date.parse(g.lastVerified + 'T00:00:00Z')) / 86_400_000) : Infinity;
  const notes = [];
  if (!g.kind) notes.push('v1 (no kind)');
  if (shortcuts < THIN) notes.push(`thin (<${THIN} shortcuts)`);
  if (workflows === 0) notes.push('no workflows');
  if (ageDays > STALE_DAYS) notes.push(`stale (${ageDays} days)`);
  if (!g.os && g.kind === 'desktop') notes.push('no os list');
  rows.push({ app: g.app ?? f, shortcuts, workflows, tips, verified: g.lastVerified ?? '-', note: notes.join(', ') });
}
rows.sort((a, b) => (a.shortcuts ?? 0) - (b.shortcuts ?? 0));

console.log('| App | Shortcuts | Workflows | Tips | Verified | Needs |');
console.log('|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.app} | ${r.shortcuts ?? '-'} | ${r.workflows ?? '-'} | ${r.tips ?? '-'} | ${r.verified ?? '-'} | ${r.note || '-'} |`);

const have = new Set(rows.map(r => r.app));
const missing = WANTED.filter(a => !have.has(a));
console.log(`\nNo guide yet (${missing.length}): ${missing.join(', ') || 'none'}`);
