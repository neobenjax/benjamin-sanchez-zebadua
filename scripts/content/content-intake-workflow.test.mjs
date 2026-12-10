// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const WORKFLOW_PATH = path.join(REPO_ROOT, '.github', 'workflows', 'content-intake.yml');

describe('content-intake workflow contract', () => {
  it('pins the required-check job id, exact name, and version2 PR trigger without path filters', () => {
    const yml = fs.readFileSync(WORKFLOW_PATH, 'utf8');

    expect(yml).toMatch(/^\s*pull_request:\s*$/m);
    expect(yml).toMatch(/^\s*branches:\s*\[version2\]\s*$/m);
    expect(yml).not.toMatch(/^\s*paths(?:-ignore)?\s*:/m);

    expect(yml).toMatch(/^jobs:\s*$/m);
    expect(yml).toMatch(/^\s{2}content-intake:\s*$/m);
    expect(yml).toMatch(/^\s{4}name:\s*Content intake \(schema \+ wording\)\s*$/m);
  });
});
