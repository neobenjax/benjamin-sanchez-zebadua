// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { shouldRunBiweekly, runBiweeklyGate } from './biweekly-gate.mjs';

describe('biweekly-gate', () => {
  it('alternates on two consecutive Mondays', () => {
    const monday1 = new Date('2026-12-07T09:17:00Z');
    const monday2 = new Date('2026-12-14T09:17:00Z');
    expect(shouldRunBiweekly(monday1)).toBe(!shouldRunBiweekly(monday2));
  });

  it('has the same parity two weeks apart', () => {
    const monday1 = new Date('2026-12-07T09:17:00Z');
    const monday3 = new Date('2026-12-21T09:17:00Z');
    expect(shouldRunBiweekly(monday1)).toBe(shouldRunBiweekly(monday3));
  });

  it('still alternates across the year boundary (Dec 28 2026 vs Jan 4 2027)', () => {
    const dec28 = new Date('2026-12-28T09:17:00Z');
    const jan4 = new Date('2027-01-04T09:17:00Z');
    expect(shouldRunBiweekly(dec28)).toBe(!shouldRunBiweekly(jan4));
  });

  it('CLI writes run=true to GITHUB_OUTPUT and stdout when GITHUB_EVENT_NAME is workflow_dispatch', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'biweekly-gate-'));
    try {
      const outputPath = path.join(tmpDir, 'github_output');
      fs.writeFileSync(outputPath, 'existing=1\n', 'utf8');
      let out = '';
      const result = runBiweeklyGate({
        env: { GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_OUTPUT: outputPath },
        now: () => new Date('2026-12-14T09:17:00Z'), // odd epoch week, but dispatch overrides
        stdout: (s) => { out += s; },
      });
      expect(result).toBe(true);
      expect(fs.readFileSync(outputPath, 'utf8')).toBe('existing=1\nrun=true\n');
      expect(out).toContain('run=true');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
