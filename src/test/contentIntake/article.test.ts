// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ArticleFrontMatterSchema,
  validateArticleFile,
  formatArticleProblems,
} from '@/lib/contentIntake/article';

const tempDirs: string[] = [];

function makePublicDir(files: string[] = []): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-intake-public-'));
  tempDirs.push(dir);
  for (const rel of files) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, 'stub-image-bytes');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function makeMarkdown(frontMatterLines: string[], body = 'Plain engineering notes.'): string {
  return `---\n${frontMatterLines.join('\n')}\n---\n\n${body}\n`;
}

describe('ArticleFrontMatterSchema', () => {
  it('accepts minimal valid front matter with quoted string date', () => {
    const withString = ArticleFrontMatterSchema.safeParse({
      title: 'Testing Content Intake',
      date: '2026-12-01',
      description: 'Short description for metadata.',
      summary: 'One-sentence summary of the post.',
    });
    expect(withString.success).toBe(true);
  });

  it('rejects Date objects (unquoted YAML dates) with a quote reminder', () => {
    const withDateObj = ArticleFrontMatterSchema.safeParse({
      title: 'Testing Content Intake',
      date: new Date('2026-12-01T00:00:00.000Z'),
      description: 'Short description for metadata.',
      summary: 'One-sentence summary of the post.',
    });
    expect(withDateObj.success).toBe(false);
    if (!withDateObj.success) {
      expect(withDateObj.error.issues[0]?.message).toBe('date must be quoted text like "2026-04-29".');
    }
  });

  it('accepts all supported optional fields and valid coverImage extensions', () => {
    for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'avif']) {
      const parsed = ArticleFrontMatterSchema.safeParse({
        title: 'Full Front Matter',
        date: '2026-11-15',
        description: 'Description text.',
        summary: 'Summary text.',
        source: 'linkedin',
        category: 'Engineering',
        author: 'Benjamin',
        type: 'article',
        tags: ['nextjs', 'testing'],
        coverImage: `/images/posts/sample/cover.${ext}`,
        coverAlt: 'Diagram of the intake pipeline',
        linkedinUrl: 'https://www.linkedin.com/posts/example-post',
        status: 'draft',
        authorship: 'needs-verification',
      });
      expect(parsed.success, `extension .${ext} should pass`).toBe(true);
    }
  });

  it('rejects unknown keys such as typos in front matter', () => {
    const parsed = ArticleFrontMatterSchema.safeParse({
      title: 'Typo Check',
      date: '2026-12-01',
      description: 'Description.',
      summary: 'Summary.',
      coverimage: '/images/posts/sample/cover.png',
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects invalid or non-existent calendar dates', () => {
    for (const badDate of ['2026-02-30', '2026-13-01', '2026/12/01', 'not-a-date', new Date('invalid')]) {
      const parsed = ArticleFrontMatterSchema.safeParse({
        title: 'Date Check',
        date: badDate,
        description: 'Description.',
        summary: 'Summary.',
      });
      expect(parsed.success, `date ${String(badDate)} should fail`).toBe(false);
    }
  });

  it('rejects unsafe coverImage paths, svg files, and missing coverAlt when coverImage is set', () => {
    const base = {
      title: 'Cover Check',
      date: '2026-12-01',
      description: 'Description.',
      summary: 'Summary.',
    };

    const badCoverImages = [
      '/images/posts/sample/diagram.svg',
      'images/posts/sample/cover.png',
      'https://example.com/cover.png',
      '/images/../secret.png',
      '/images/posts/sample/cover\\win.png',
      '/images/posts/sample/cover.gif',
      '/images/posts/sample/licdn-preview.png',
    ];
    for (const coverImage of badCoverImages) {
      const parsed = ArticleFrontMatterSchema.safeParse({
        ...base,
        coverImage,
        coverAlt: 'Valid alt text',
      });
      expect(parsed.success, `coverImage ${coverImage} should fail`).toBe(false);
    }

    const missingAlt = ArticleFrontMatterSchema.safeParse({
      ...base,
      coverImage: '/images/posts/sample/cover.png',
    });
    expect(missingAlt.success).toBe(false);

    const emptyAlt = ArticleFrontMatterSchema.safeParse({
      ...base,
      coverImage: '/images/posts/sample/cover.png',
      coverAlt: '   ',
    });
    expect(emptyAlt.success).toBe(false);
  });

  it('rejects non-https or non-linkedin linkedinUrl values', () => {
    const base = {
      title: 'LinkedIn Check',
      date: '2026-12-01',
      description: 'Description.',
      summary: 'Summary.',
    };
    for (const linkedinUrl of [
      'http://www.linkedin.com/posts/123',
      'https://evil-linkedin.com/posts/123',
      'not-a-url',
    ]) {
      const parsed = ArticleFrontMatterSchema.safeParse({ ...base, linkedinUrl });
      expect(parsed.success, `linkedinUrl ${linkedinUrl} should fail`).toBe(false);
    }
  });
});

describe('validateArticleFile', () => {
  it('passes a valid article with existing coverImage, body images, and allowed AI tool names', () => {
    const publicDir = makePublicDir([
      'images/posts/good-slug/cover.png',
      'images/posts/good-slug/diagram.webp',
    ]);
    const raw = makeMarkdown(
      [
        'title: "Reliable Content Intake"',
        'date: "2026-12-01"',
        'description: "How automated checks validate content PRs."',
        'summary: "We validate schemas and wording before merge."',
        'source: site',
        'category: Engineering',
        'author: Benjamin',
        'type: article',
        'tags:',
        '  - nextjs',
        '  - validation',
        'coverImage: /images/posts/good-slug/cover.png',
        'coverAlt: "Pipeline diagram showing schema checks"',
      ],
      'We used Google Gemini and GitHub Copilot to draft test cases.\n\n![Pipeline diagram](/images/posts/good-slug/diagram.webp)\n',
    );

    const problems = validateArticleFile({
      slug: 'good-slug',
      raw,
      publicDir,
      checkBody: true,
    });
    expect(problems).toEqual([]);
  });

  it('rejects invalid slugs and malformed YAML front matter', () => {
    const publicDir = makePublicDir();
    const validRaw = makeMarkdown([
      'title: "Valid"',
      'date: "2026-12-01"',
      'description: "Valid description."',
      'summary: "Valid summary."',
    ]);

    const badSlugProblems = validateArticleFile({
      slug: '../bad slug',
      raw: validRaw,
      publicDir,
      checkBody: false,
    });
    expect(badSlugProblems.length).toBeGreaterThan(0);

    const badYaml = '---\ntitle: "Unclosed quote\ndate: 2026-12-01\n---\n\nBody.\n';
    const badYamlProblems = validateArticleFile({
      slug: 'valid-slug',
      raw: badYaml,
      publicDir,
      checkBody: false,
    });
    expect(badYamlProblems.length).toBeGreaterThan(0);
  });

  it('rejects missing coverImage files, missing body images, and empty image alt text', () => {
    const publicDir = makePublicDir(['images/posts/media-test/existing.png']);
    const raw = makeMarkdown(
      [
        'title: "Media Checks"',
        'date: "2026-12-01"',
        'description: "Checking image existence and alt text."',
        'summary: "Summary text."',
        'coverImage: /images/posts/media-test/missing-cover.png',
        'coverAlt: "Missing cover"',
      ],
      [
        '![](/images/posts/media-test/existing.png)',
        '![Missing diagram](/images/posts/media-test/missing-body.jpg)',
      ].join('\n\n'),
    );

    const problems = validateArticleFile({
      slug: 'media-test',
      raw,
      publicDir,
      checkBody: false,
    });
    const messages = problems.map((p) => p.message).join('\n');
    expect(problems.length).toBeGreaterThanOrEqual(3);
    expect(messages).toContain('missing-cover.png');
    expect(messages).toContain('missing-body.jpg');
    expect(messages.toLowerCase()).toContain('alt');
  });

  it('rejects raw script, iframe, and javascript: payloads in the body', () => {
    const publicDir = makePublicDir();
    const raw = makeMarkdown(
      [
        'title: "Safety Checks"',
        'date: "2026-12-01"',
        'description: "Checking unsafe HTML in body."',
        'summary: "Summary text."',
      ],
      [
        '<script>alert(1)</script>',
        '<iframe src="https://example.com"></iframe>',
        '[click](javascript:alert(1))',
      ].join('\n\n'),
    );

    const problems = validateArticleFile({
      slug: 'safety-test',
      raw,
      publicDir,
      checkBody: false,
    });
    expect(problems.length).toBeGreaterThanOrEqual(3);
  });

  it('always enforces wording rules on front matter fields', () => {
    const publicDir = makePublicDir();
    const emDash = String.fromCharCode(0x2014);
    const enDash = String.fromCharCode(0x2013);
    const raw = makeMarkdown([
      `title: "Delve into Product Manager workflows ${emDash} part 1"`,
      'date: "2026-12-01"',
      `description: "Using ChatGPT for robust releases ${enDash} 2026."`,
      'summary: "Bare Gemini notes for a Product Manager."',
      'category: "Spearheaded Engineering"',
      'author: "Copilot User"',
      'tags:',
      '  - "seamless"',
    ]);

    const problems = validateArticleFile({
      slug: 'frontmatter-wording',
      raw,
      publicDir,
      checkBody: false,
    });
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('title');
    expect(paths).toContain('description');
    expect(paths).toContain('summary');
    expect(paths).toContain('category');
    expect(paths).toContain('author');
    expect(paths.some((p) => p.startsWith('tags'))).toBe(true);
  });

  it('checks body wording rules only when checkBody is true', () => {
    const publicDir = makePublicDir();
    const emDash = String.fromCharCode(0x2014);
    const raw = makeMarkdown(
      [
        'title: "Clean Title"',
        'date: "2026-12-01"',
        'description: "Clean description."',
        'summary: "Clean summary."',
      ],
      `We delve into robust patterns ${emDash} with a Product Manager and ChatGPT.`,
    );

    const skippedBody = validateArticleFile({
      slug: 'legacy-body',
      raw,
      publicDir,
      checkBody: false,
    });
    expect(skippedBody).toEqual([]);

    const checkedBody = validateArticleFile({
      slug: 'new-body',
      raw,
      publicDir,
      checkBody: true,
    });
    expect(checkedBody.length).toBeGreaterThanOrEqual(4);
    expect(checkedBody.every((p) => p.path === 'body')).toBe(true);
  });

  it('rejects sentences pairing CanData or Canadian Open Data with unpaid', () => {
    const publicDir = makePublicDir();
    const failingRaw = makeMarkdown(
      [
        'title: "Open Data Notes"',
        'date: "2026-12-01"',
        'description: "Notes on open data work."',
        'summary: "Summary of open data work."',
      ],
      'CanData-MCP started as an unpaid side project.',
    );
    const failingProblems = validateArticleFile({
      slug: 'candata-unpaid',
      raw: failingRaw,
      publicDir,
      checkBody: false,
    });
    expect(failingProblems.length).toBeGreaterThan(0);

    const passingRaw = makeMarkdown(
      [
        'title: "Open Data Notes"',
        'date: "2026-12-01"',
        'description: "Notes on open data work."',
        'summary: "Summary of open data work."',
      ],
      'CanData-MCP is an open-source MCP server. Another unrelated note mentions unpaid invoices.',
    );
    const passingProblems = validateArticleFile({
      slug: 'candata-clean',
      raw: passingRaw,
      publicDir,
      checkBody: false,
    });
    expect(passingProblems).toEqual([]);
  });

  it('rejects unquoted YAML dates (including impossible dates like 2026-13-45 and 2026-02-30) and accepts quoted valid dates', () => {
    const publicDir = makePublicDir();
    for (const unquotedDate of ['2026-13-45', '2026-02-30', '2026-12-01']) {
      const raw = makeMarkdown([
        'title: "Date Quoting Test"',
        `date: ${unquotedDate}`,
        'description: "Checking unquoted YAML dates."',
        'summary: "Summary text."',
      ]);
      const problems = validateArticleFile({
        slug: 'date-quote-test',
        raw,
        publicDir,
        checkBody: false,
      });
      expect(problems.some((p) => p.path === 'date' && p.message === 'date must be quoted text like "2026-04-29".')).toBe(
        true,
      );
    }

    const quotedRaw = makeMarkdown([
      'title: "Date Quoting Test"',
      'date: "2026-12-01"',
      'description: "Checking quoted YAML dates."',
      'summary: "Summary text."',
    ]);
    expect(
      validateArticleFile({
        slug: 'date-quote-test',
        raw: quotedRaw,
        publicDir,
        checkBody: false,
      }),
    ).toEqual([]);
  });

  it('refuses symlinked cover or body images pointing outside publicDir', () => {
    const publicDir = makePublicDir();
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-intake-outside-'));
    tempDirs.push(outsideDir);
    const secretTarget = path.join(outsideDir, 'secret.png');
    fs.writeFileSync(secretTarget, 'secret-bytes');

    const postImgDir = path.join(publicDir, 'images/posts/symlink-test');
    fs.mkdirSync(postImgDir, { recursive: true });
    fs.symlinkSync(secretTarget, path.join(postImgDir, 'cover.png'));
    fs.symlinkSync(secretTarget, path.join(postImgDir, 'diagram.png'));

    const raw = makeMarkdown(
      [
        'title: "Symlink Test"',
        'date: "2026-12-01"',
        'description: "Checking symlink traversal."',
        'summary: "Summary text."',
        'coverImage: /images/posts/symlink-test/cover.png',
        'coverAlt: "Cover alt"',
      ],
      '![Diagram](/images/posts/symlink-test/diagram.png)\n',
    );

    const problems = validateArticleFile({
      slug: 'symlink-test',
      raw,
      publicDir,
      checkBody: false,
    });
    expect(problems.some((p) => p.path === 'coverImage')).toBe(true);
    expect(problems.some((p) => p.path === 'body' && p.message.includes('diagram.png'))).toBe(true);
  });
});

describe('formatArticleProblems', () => {
  it('formats singular and plural problem lists matching load.ts style', () => {
    const one = formatArticleProblems('content/articles/demo.md', [
      { path: 'title', message: '"Product Manager" is not allowed. Use "Product Owner".' },
    ]);
    expect(one).toBe(
      'content/articles/demo.md is not valid (1 problem):\n  - title: "Product Manager" is not allowed. Use "Product Owner".\nFix the file and push again.',
    );

    const two = formatArticleProblems('content/articles/demo.md', [
      { path: 'title', message: 'Problem one.' },
      { path: 'body', message: 'Problem two.' },
    ]);
    expect(two).toBe(
      'content/articles/demo.md is not valid (2 problems):\n  - title: Problem one.\n  - body: Problem two.\nFix the file and push again.',
    );
  });
});
