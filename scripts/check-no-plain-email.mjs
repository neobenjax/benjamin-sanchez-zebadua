import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

export const PROTECTED_EMAIL_HASHES = new Set([
  '67e7e781b28852cfc0b225d5cb96f9a7ccb2208a34ad423c52b1c6eb3a1a735a',
  'cb06678c5012a296fb428dd12758701d42b28be608be3e8218984117d7a36e3b',
]);

const EMAIL_TOKEN_RE = /[A-Za-z0-9._%+-]+(@|%40)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gi;
const SKIP_FILES = new Set([
  'content/articles/002-digital-identity-infrastructure.md',
]);

const SKIP_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.zip',
  '.gz',
]);

function isBinaryOrSkipped(filePath, buffer) {
  const ext = path.extname(filePath).toLowerCase();
  if (SKIP_EXTENSIONS.has(ext)) return true;
  return buffer.includes(0);
}

function hashToken(token) {
  const normalized = token.toLowerCase().replace(/%40/g, '@');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function scanFile(fullPath, relPath) {
  let buffer;
  try {
    buffer = fs.readFileSync(fullPath);
  } catch {
    return [];
  }
  if (isBinaryOrSkipped(fullPath, buffer)) return [];

  const text = buffer.toString('utf8');
  const lines = text.split(/\r?\n/);
  const hits = [];

  for (let i = 0; i < lines.length; i += 1) {
    EMAIL_TOKEN_RE.lastIndex = 0;
    let match;
    while ((match = EMAIL_TOKEN_RE.exec(lines[i])) !== null) {
      if (PROTECTED_EMAIL_HASHES.has(hashToken(match[0]))) {
        hits.push({ file: relPath, line: i + 1 });
        break;
      }
    }
  }
  return hits;
}

function walkDir(dirPath, rootDir, skipDirs) {
  const files = [];
  if (!fs.existsSync(dirPath)) return files;

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (skipDirs.has(relPath)) continue;
      files.push(...walkDir(fullPath, rootDir, skipDirs));
    } else if (entry.isFile()) {
      files.push({ fullPath, relPath });
    }
  }
  return files;
}

export function scanNoPlainEmail({ build = false, rootDir = DEFAULT_ROOT } = {}) {
  const rawTracked = execFileSync('git', ['ls-files', '-z'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });

  const violations = [];
  const trackedFiles = rawTracked.split('\0').filter(Boolean);
  for (const relPath of trackedFiles) {
    if (SKIP_FILES.has(relPath)) continue;
    const fullPath = path.join(rootDir, relPath);
    if (!fs.existsSync(fullPath)) continue;
    try {
      if (!fs.statSync(fullPath).isFile()) continue;
    } catch {
      continue;
    }
    violations.push(...scanFile(fullPath, relPath));
  }

  if (build) {
    const nextDir = path.join(rootDir, '.next');
    if (!fs.existsSync(nextDir)) {
      throw new Error('Missing .next directory for --build scan');
    }
    const buildFiles = walkDir(nextDir, rootDir, new Set(['.next/cache']));
    for (const { fullPath, relPath } of buildFiles) {
      if (relPath.startsWith('.next/server/app/articles/002-digital-identity-infrastructure')) {
        continue;
      }
      violations.push(...scanFile(fullPath, relPath));
    }
  }

  return violations;
}

function main() {
  const build = process.argv.includes('--build');
  const violations = scanNoPlainEmail({ build });

  if (violations.length > 0) {
    console.error('Protected contact email found in:');
    for (const v of violations) {
      console.error(`  ${v.file}:${v.line}`);
    }
    process.exit(1);
  }

  console.log(
    build
      ? 'OK: no protected contact email found in tracked files or .next build output.'
      : 'OK: no protected contact email found in tracked files.',
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
