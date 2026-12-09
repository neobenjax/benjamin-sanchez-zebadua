import type { ExperienceFile } from './schema';

export interface RuleProblem {
  path: string;
  message: string;
}

const PRODUCT_MANAGER_RE = /product\s+manager/i;
const BBVA_RE = /bbva/i;
export const CANDATA_RE = /candata|canadian open data|canadian-open-data/i;
const UNPAID_RE = /\bun-?paid\b/i;
const DISALLOWED_AI_RE =
  /\b(ChatGPT|OpenAI|Claude|Anthropic|Cursor|Codex|Grok|Llama|Mistral|Antigravity|Windsurf)\b/i;
const BARE_AI_RE = /\b(Gemini|Copilot)\b/i;
const ALLOWED_AI_RE = /\b(Google\s+Gemini|GitHub\s+Copilot)\b/gi;
const NUMBER_CLAIM_RE = /%|\b\d+x\b/i;
const DASH_RE = /[\u2013\u2014]/;
const BANNED_WORDS_RE =
  /\b(delve|testament|tapestry|pivotal|crucial|furthermore|subsequently|seamless|seamlessly|foster|synergy|multifaceted|spearheaded|leveraged|orchestrated|passionate about|robust|game-changer|paramount|imperative|inundated|ubiquitous|esoteric|discourse|paradigm|interplay|vibrant|underscores|highlights|allow me to|it is worth noting that|elevate|reimagined)\b/i;

export function hasDisallowedAiTool(text: string): boolean {
  if (DISALLOWED_AI_RE.test(text)) {
    return true;
  }
  const withoutAllowed = text.replace(ALLOWED_AI_RE, '');
  return BARE_AI_RE.test(withoutAllowed);
}

function collectRoleTextEntries(
  role: ExperienceFile['roles'][number],
  i: number,
): { path: string; value: string; checkVoice: boolean }[] {
  const prefix = `roles[${i}]`;
  const entries: { path: string; value: string; checkVoice: boolean }[] = [
    { path: `${prefix}.id`, value: role.id, checkVoice: false },
    { path: `${prefix}.title`, value: role.title, checkVoice: true },
    { path: `${prefix}.company`, value: role.company, checkVoice: true },
  ];
  if (role.location !== undefined) {
    entries.push({ path: `${prefix}.location`, value: role.location, checkVoice: true });
  }
  if (role.summary !== undefined) {
    entries.push({ path: `${prefix}.summary`, value: role.summary, checkVoice: true });
  }
  (role.acting ?? []).forEach((act, j) => {
    entries.push({ path: `${prefix}.acting[${j}].title`, value: act.title, checkVoice: true });
  });
  role.achievements.forEach((ach, j) => {
    entries.push({ path: `${prefix}.achievements[${j}].text`, value: ach.text, checkVoice: true });
    if (ach.metric !== undefined) {
      entries.push({ path: `${prefix}.achievements[${j}].metric`, value: ach.metric, checkVoice: true });
    }
    if (ach.source !== undefined) {
      entries.push({ path: `${prefix}.achievements[${j}].source`, value: ach.source, checkVoice: true });
    }
  });
  role.skills.forEach((skill, j) => {
    entries.push({ path: `${prefix}.skills[${j}]`, value: skill, checkVoice: true });
  });
  role.links.forEach((link, j) => {
    entries.push({ path: `${prefix}.links[${j}].label`, value: link.label, checkVoice: true });
    entries.push({ path: `${prefix}.links[${j}].href`, value: link.href, checkVoice: false });
  });
  return entries;
}

function collectTextEntries(data: ExperienceFile): { path: string; value: string; checkVoice: boolean }[] {
  const entries: { path: string; value: string; checkVoice: boolean }[] = [];

  data.roles.forEach((role, i) => {
    entries.push(...collectRoleTextEntries(role, i));
  });

  (data.languages ?? []).forEach((lang, i) => {
    entries.push({ path: `languages[${i}].name`, value: lang.name, checkVoice: true });
    entries.push({ path: `languages[${i}].level`, value: lang.level, checkVoice: true });
  });

  return entries;
}

export function validateExperienceRules(data: ExperienceFile): RuleProblem[] {
  const problems: RuleProblem[] = [];

  // R1, R4, R7 across all strings
  for (const entry of collectTextEntries(data)) {
    if (PRODUCT_MANAGER_RE.test(entry.value)) {
      problems.push({
        path: entry.path,
        message: '"Product Manager" is not allowed. Use "Product Owner".',
      });
    }
    if (entry.checkVoice && hasDisallowedAiTool(entry.value)) {
      problems.push({
        path: entry.path,
        message: 'only "Google Gemini" and "GitHub Copilot" may be named as AI tools.',
      });
    }
    if (entry.checkVoice && DASH_RE.test(entry.value)) {
      problems.push({
        path: entry.path,
        message: 'em dashes and en dashes are not allowed. Use "to" or commas.',
      });
    }
    if (entry.checkVoice) {
      const bannedMatch = BANNED_WORDS_RE.exec(entry.value);
      if (bannedMatch) {
        problems.push({
          path: entry.path,
          message: `banned word "${bannedMatch[1]}" is not allowed in site copy.`,
        });
      }
    }
  }

  // R2, R3, R6, R8 per role
  const seenIds = new Set<string>();
  data.roles.forEach((role, i) => {
    const prefix = `roles[${i}]`;

    // R8: unique ids
    if (seenIds.has(role.id)) {
      problems.push({
        path: `${prefix}.id`,
        message: `duplicate role id "${role.id}".`,
      });
    } else {
      seenIds.add(role.id);
    }

    // R8: start <= end on role
    if (role.start && role.end !== 'present' && role.start > role.end) {
      problems.push({
        path: `${prefix}.start`,
        message: `start date "${role.start}" must be on or before end date "${role.end}".`,
      });
    }

    // R8: start <= end on acting entries
    (role.acting ?? []).forEach((act, j) => {
      if (act.start > act.end) {
        problems.push({
          path: `${prefix}.acting[${j}].start`,
          message: `acting start date "${act.start}" must be on or before end date "${act.end}".`,
        });
      }
    });

    // R2: BBVA exact title and acting titles
    if (BBVA_RE.test(role.company) || BBVA_RE.test(role.id)) {
      if (role.title !== 'Senior Software Developer') {
        problems.push({
          path: `${prefix}.title`,
          message: 'BBVA title must be exactly "Senior Software Developer".',
        });
      }
      (role.acting ?? []).forEach((act, j) => {
        if (act.title !== 'Jr Tech Lead' && act.title !== 'Tech Lead') {
          problems.push({
            path: `${prefix}.acting[${j}].title`,
            message: 'BBVA acting titles may only be "Jr Tech Lead" or "Tech Lead".',
          });
        }
      });
    }

    // R3: CanData exact title, nature, and end
    if (CANDATA_RE.test(role.company) || CANDATA_RE.test(role.id)) {
      if (role.title !== 'Project Lead & Solutions Architect') {
        problems.push({
          path: `${prefix}.title`,
          message: 'CanData title must be exactly "Project Lead & Solutions Architect".',
        });
      }
      if (role.nature !== 'open-source') {
        problems.push({
          path: `${prefix}.nature`,
          message: 'CanData nature must be "open-source".',
        });
      }
      if (role.end !== 'present') {
        problems.push({
          path: `${prefix}.end`,
          message: 'CanData end must be "present".',
        });
      }

      // R9: CanData-MCP must never be labelled unpaid
      for (const entry of collectRoleTextEntries(role, i)) {
        if (entry.checkVoice && UNPAID_RE.test(entry.value)) {
          problems.push({
            path: entry.path,
            message: 'CanData-MCP must not be labelled "unpaid".',
          });
        }
      }
    }

    // R6: Honest numbers on confirmed achievements
    role.achievements.forEach((ach, j) => {
      if (ach.confirm) {
        const hasNumber = Boolean(ach.metric) || NUMBER_CLAIM_RE.test(ach.text);
        if (hasNumber && !ach.source?.trim()) {
          problems.push({
            path: `${prefix}.achievements[${j}].source`,
            message: 'a confirmed result with a number needs a source.',
          });
        }
      }
    });
  });

  // R5: French language level
  (data.languages ?? []).forEach((lang, i) => {
    if (/^french$/i.test(lang.name.trim()) && lang.level !== 'Introductory') {
      problems.push({
        path: `languages[${i}].level`,
        message: 'French language level must be exactly "Introductory".',
      });
    }
  });

  return problems;
}
