#!/usr/bin/env node
// Fails when a relative markdown link in docs/, specs/, agents/ or README.md points to a missing file.
import fs from 'node:fs';
import path from 'node:path';

const roots = ['docs', 'specs', 'agents', 'README.md', 'AGENTS.md'];
const files = [];
const walk = (p) => {
  if (!fs.existsSync(p)) return;
  const st = fs.statSync(p);
  if (st.isDirectory()) for (const f of fs.readdirSync(p)) walk(path.join(p, f));
  else if (p.endsWith('.md')) files.push(p);
};
roots.forEach(walk);

const broken = [];
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^(https?:|mailto:|#)/.test(m[1])) continue;
    const resolved = path.resolve(path.dirname(file), decodeURIComponent(target));
    if (!fs.existsSync(resolved)) broken.push(`${file}: ${m[1]}`);
  }
}
if (broken.length) {
  console.error(`Broken relative links (${broken.length}):\n` + broken.join('\n'));
  process.exit(1);
}
console.log(`Doc links OK (${files.length} files).`);
