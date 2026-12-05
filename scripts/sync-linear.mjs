#!/usr/bin/env node
/**
 * 1:1 Linear Sync CLI for benjamin-sanchez-zebadua (Team: SIDE, Project: benjamin-sanchez-zebadua).
 * Supports target states: In Review, Done.
 * Usage:
 *   node scripts/sync-linear.mjs --status
 *   node scripts/sync-linear.mjs --move SIDE-XX "In Review"
 *   node scripts/sync-linear.mjs --move SIDE-XX "Done"
 *   node scripts/sync-linear.mjs --attach SIDE-XX "https://github.com/owner/repo/pull/1" ["PR title"]
 *   node scripts/sync-linear.mjs --sync-spec
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEAM_KEY = 'SIDE';
const PROJECT_NAME = 'benjamin-sanchez-zebadua';
const GITHUB_PR_URL_RE = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+$/;

export function isValidGitHubPrUrl(url) {
  return typeof url === 'string' && GITHUB_PR_URL_RE.test(url);
}

function loadApiKey() {
  if (process.env.LINEAR_API_KEY) return process.env.LINEAR_API_KEY;
  if (process.env.CI) {
    throw new Error('Missing LINEAR_API_KEY in CI environment');
  }
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    throw new Error('Missing LINEAR_API_KEY in environment or .env');
  }
  const envText = fs.readFileSync(envPath, 'utf8');
  const match = envText.match(/^LINEAR_API_KEY=(.+)$/m);
  if (!match) throw new Error('LINEAR_API_KEY not found in .env');
  return match[1].trim().replace(/^['"]|['"]$/g, '');
}

export async function graphql(query, variables = {}, options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const key = options.apiKey ?? loadApiKey();
  const res = await fetchImpl('https://api.linear.app/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: key },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    const statusText = res.statusText ? ` ${res.statusText}` : '';
    throw new Error(`Linear API HTTP ${res.status}${statusText}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error(`Linear API error: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

export async function fetchProjectIssues(options = {}) {
  const data = await graphql(
    `query($teamKey: String!, $projectName: String!) {
      team(id: $teamKey) {
        id
        states { nodes { id name type } }
      }
      issues(filter: { team: { key: { eq: $teamKey } }, project: { name: { eq: $projectName } } }, first: 100) {
        nodes {
          id
          identifier
          title
          url
          state { id name type }
          projectMilestone { name }
        }
      }
    }`,
    { teamKey: TEAM_KEY, projectName: PROJECT_NAME },
    options
  );
  return {
    states: data.team.states.nodes,
    issues: data.issues.nodes.sort((a, b) => {
      const na = Number(a.identifier.split('-')[1]);
      const nb = Number(b.identifier.split('-')[1]);
      return na - nb;
    }),
  };
}

async function printStatus() {
  const { issues } = await fetchProjectIssues();
  const counts = {};
  for (const issue of issues) {
    counts[issue.state.name] = (counts[issue.state.name] || 0) + 1;
  }
  console.log(`\nLinear Progression (${PROJECT_NAME} · ${TEAM_KEY})`);
  console.log('   Stages:', Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(' | '));
  console.log('');
  for (const issue of issues) {
    const ms = issue.projectMilestone?.name?.split(':')[0] || '-';
    console.log(`  [${issue.state.name.padEnd(11)}] ${issue.identifier.padEnd(7)} (${ms}) ${issue.title}`);
  }
}

const CANCELED_STATE_TYPE = 'canceled';
const TERMINAL_STATE_TYPES = new Set(['completed']);

export async function moveIssue(identifier, targetStateName, options = {}) {
  const data = await graphql(
    `query($identifier: String!) {
      issue(id: $identifier) {
        id
        identifier
        state { id name type }
        team {
          states { nodes { id name type } }
        }
      }
    }`,
    { identifier },
    options
  );

  const issue = data?.issue;
  if (!issue) throw new Error(`Issue ${identifier} not found`);

  const states = issue.team?.states?.nodes ?? [];
  const state = states.find((s) => s.name.toLowerCase() === targetStateName.toLowerCase());
  if (!state) {
    throw new Error(`State "${targetStateName}" not found. Available: ${states.map((s) => s.name).join(', ')}`);
  }

  if (state.type === 'completed' && state.name.toLowerCase() !== 'done') {
    throw new Error(
      `Refusing to move ${issue.identifier} to completed state "${state.name}"; only "Done" may complete an issue`
    );
  }

  const currentState = issue.state;
  // Linear uses type "canceled" for both Canceled and Duplicate (there is no
  // separate "duplicate" type). Leave those issues alone for every move,
  // including a merge that would otherwise set Done.
  if (currentState && currentState.type === CANCELED_STATE_TYPE) {
    console.log(
      `Skipped ${issue.identifier}: already ${currentState.name} (canceled type); leaving it alone`
    );
    return;
  }

  if (currentState && TERMINAL_STATE_TYPES.has(currentState.type) && state.type !== 'completed') {
    console.log(`Skipped ${issue.identifier}: already ${currentState.name}`);
    return;
  }

  if (currentState && currentState.id === state.id) {
    console.log(`Skipped ${issue.identifier}: already ${currentState.name}`);
    return;
  }

  const updateData = await graphql(
    `mutation($id: String!, $stateId: String!) {
      issueUpdate(id: $id, input: { stateId: $stateId }) {
        success
        issue { identifier state { name } }
      }
    }`,
    { id: issue.id, stateId: state.id },
    options
  );

  if (updateData?.issueUpdate?.success !== true) {
    throw new Error(`Linear issueUpdate failed for ${issue.identifier} -> ${state.name}`);
  }
  console.log(`Moved ${issue.identifier} -> ${state.name}`);
}

/**
 * Attaches a GitHub pull request link to a Linear issue via attachmentCreate.
 * Linear's attachmentCreate mutation is idempotent per (issue, URL), so re-running
 * on the same issue and PR URL updates/returns the existing attachment without duplicates.
 */
export async function attachPullRequest(identifier, { url, title } = {}, options = {}) {
  if (!isValidGitHubPrUrl(url)) {
    throw new Error(`Invalid GitHub pull request URL: ${String(url)}`);
  }

  const resolvedTitle = typeof title === 'string' && title.trim() ? title : url;

  const data = await graphql(
    `mutation($input: AttachmentCreateInput!) {
      attachmentCreate(input: $input) {
        success
        attachment { id url title }
      }
    }`,
    {
      input: {
        issueId: identifier,
        url,
        title: resolvedTitle,
      },
    },
    options
  );

  if (data?.attachmentCreate?.success !== true) {
    throw new Error(`Linear attachmentCreate failed for ${identifier}`);
  }
  console.log(`Attached ${url} -> ${identifier}`);
}

async function syncSpec() {
  const { issues } = await fetchProjectIssues();
  let spec = fs.readFileSync('SPEC.md', 'utf8');
  let updated = 0;

  for (const issue of issues) {
    const isDone =
      issue.state.name === 'Approved' ||
      issue.state.name === 'Done' ||
      issue.state.type === 'completed';
    const box = isDone ? 'x' : ' ';
    const re = new RegExp(`^(- \\[)[ x](\\] \\*\\*${issue.identifier}\\*\\*.*)$`, 'm');
    if (re.test(spec)) {
      spec = spec.replace(re, `$1${box}$2`);
      updated++;
    }
  }

  fs.writeFileSync('SPEC.md', spec);
  console.log(`Synced ${updated} issues into SPEC.md`);
}

export function parseCommand(args = []) {
  const flag = args[0];
  if (flag === '--status') {
    return { cmd: 'status' };
  }
  if (flag === '--move') {
    const id = args[1];
    const state = args[2];
    if (!id || !state) {
      return {
        cmd: 'usage',
        error: true,
        message: 'Usage: node scripts/sync-linear.mjs --move SIDE-XX "In Review"',
      };
    }
    return { cmd: 'move', id, state };
  }
  if (flag === '--attach') {
    const id = args[1];
    const url = args[2];
    const title = args[3];
    if (!id || !url) {
      return {
        cmd: 'usage',
        error: true,
        message: 'Usage: node scripts/sync-linear.mjs --attach SIDE-XX "<PR_URL>" ["<TITLE>"]',
      };
    }
    return { cmd: 'attach', id, url, title };
  }
  if (flag === '--sync-spec') {
    return { cmd: 'sync-spec' };
  }
  return {
    cmd: 'usage',
    error: false,
    message:
      'Usage: node scripts/sync-linear.mjs [--status | --move SIDE-XX "<State>" | --attach SIDE-XX "<PR_URL>" ["<TITLE>"] | --sync-spec]',
  };
}

async function main() {
  const parsed = parseCommand(process.argv.slice(2));
  if (parsed.cmd === 'status') {
    await printStatus();
  } else if (parsed.cmd === 'move') {
    await moveIssue(parsed.id, parsed.state);
  } else if (parsed.cmd === 'attach') {
    await attachPullRequest(parsed.id, { url: parsed.url, title: parsed.title });
  } else if (parsed.cmd === 'sync-spec') {
    await syncSpec();
  } else if (parsed.error) {
    console.error(parsed.message);
    process.exit(1);
  } else {
    console.log(parsed.message);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  await main();
}
