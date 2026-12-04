import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');

export function readPixelGatePin() {
  const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
  const sha = /^\s*PIXEL_GATE_SHA:\s*'?([^\s'#]+)'?/m.exec(ci)?.[1] ?? '';
  return { sha, short: sha.slice(0, 7) };
}
