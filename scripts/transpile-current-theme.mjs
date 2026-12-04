import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const currentThemeMdPath = path.join(rootDir, 'currentdesigntheme.md');
const currentThemeCssPath = path.join(rootDir, 'src', 'app', 'current-theme-tokens.css');
const oldThemeCssPath = path.join(rootDir, 'src', 'app', 'theme-tokens.css');

const configThemesDir = path.join(rootDir, 'config', 'themes');
const preInstalledOutputDir = path.join(rootDir, 'src', 'app', 'pre-installed-themes');

const DEFAULT_TOKENS = {
  primary_bg: '#F6F7F5',
  secondary_bg: '#ECEFF2',
  surface_card: '#FBFCFB',
  text_primary: '#111318',
  text_secondary: '#525866',
  text_muted: '#646A78',
  accent: '#2446C8',
  slate_steel: '#BCC2CC',
  border_subtle: 'rgba(17, 19, 24, 0.13)',
  border_accent: 'rgba(36, 70, 200, 0.35)',
};

const CSS_PROP_MAP = {
  '--color-primary': 'primary_bg',
  '--color-secondary-bg': 'secondary_bg',
  '--color-surface': 'surface_card',
  '--color-text-primary': 'text_primary',
  '--color-text-secondary': 'text_secondary',
  '--color-text-muted': 'text_muted',
  '--color-accent': 'accent',
  '--color-secondary': 'slate_steel',
  '--border-subtle': 'border_subtle',
  '--border-accent': 'border_accent',
};

const FONT_PAIRINGS = {
  signal: { display: 'bricolage', body: 'public-sans', mono: 'jetbrains', displayWeight: 700 },
  editorial: { display: 'fraunces', body: 'source-sans', mono: 'jetbrains', displayWeight: 600 },
  technical: { display: 'plex-sans', body: 'plex-sans', mono: 'plex-mono', displayWeight: 600 },
  humanist: { display: 'instrument-serif', body: 'figtree', mono: 'jetbrains', displayWeight: 400 },
};

const FALLBACK = {
  bricolage: 'ui-sans-serif, system-ui, sans-serif',
  'public-sans': 'ui-sans-serif, system-ui, sans-serif',
  fraunces: 'ui-serif, Georgia, serif',
  'source-sans': 'ui-sans-serif, system-ui, sans-serif',
  'plex-sans': 'ui-sans-serif, system-ui, sans-serif',
  'plex-mono': 'ui-monospace, SFMono-Regular, monospace',
  'instrument-serif': 'ui-serif, Georgia, serif',
  figtree: 'ui-sans-serif, system-ui, sans-serif',
  jetbrains: 'ui-monospace, SFMono-Regular, monospace',
};

const VALID_RATIOS = [1.2, 1.25, 1.333];
const DEFAULT_TYPOGRAPHY = { pairing: 'signal', ratio: 1.25, tracking: -0.025 };
const TYPO_MARKER = /<!--\s*bsz:typography\s+(\{[^]*?\})\s*-->/;
const STEPS = [-1, 0, 1, 2, 3, 4, 5];

const round = (n, d) => Number(n.toFixed(d));

function parseTypographyFromMarkdown(content) {
  const markerMatch = content.match(TYPO_MARKER);
  if (markerMatch) {
    try {
      const parsed = JSON.parse(markerMatch[1]);
      const pairing = typeof parsed.pairing === 'string' && FONT_PAIRINGS[parsed.pairing]
        ? parsed.pairing
        : DEFAULT_TYPOGRAPHY.pairing;
      const ratio = typeof parsed.ratio === 'number' && VALID_RATIOS.includes(parsed.ratio)
        ? parsed.ratio
        : DEFAULT_TYPOGRAPHY.ratio;
      const tracking = typeof parsed.tracking === 'number' && Number.isFinite(parsed.tracking) && parsed.tracking >= -0.05 && parsed.tracking <= 0.02
        ? parsed.tracking
        : DEFAULT_TYPOGRAPHY.tracking;
      return { pairing, ratio, tracking };
    } catch {
      // fall through to YAML/default
    }
  }

  const yamlMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
  if (yamlMatch) {
    const yaml = yamlMatch[1];
    if (/Fraunces/i.test(yaml)) return { ...DEFAULT_TYPOGRAPHY, pairing: 'editorial' };
    if (/IBM Plex/i.test(yaml)) return { ...DEFAULT_TYPOGRAPHY, pairing: 'technical' };
    if (/Instrument Serif/i.test(yaml)) return { ...DEFAULT_TYPOGRAPHY, pairing: 'humanist' };
  }

  return { ...DEFAULT_TYPOGRAPHY };
}

function buildTypeScaleVars(ratio) {
  const minVw = 360;
  const maxVw = 1280;
  const minBase = 16;
  const maxBase = 18;
  const minRatio = Math.max(1.125, ratio - 0.07);
  const out = {};
  for (const s of STEPS) {
    const min = minBase * minRatio ** s;
    const max = maxBase * ratio ** s;
    const slope = (max - min) / (maxVw - minVw);
    const intercept = min - slope * minVw;
    out[`--step-${s}`] = `clamp(${round(min / 16, 4)}rem, ${round(intercept / 16, 4)}rem + ${round(slope * 100, 4)}vw, ${round(max / 16, 4)}rem)`;
  }
  return out;
}

function buildTypographyVars(typography) {
  const p = FONT_PAIRINGS[typography.pairing] || FONT_PAIRINGS.signal;
  const fam = (k) => `var(--ff-${k}), ${FALLBACK[k]}`;
  return {
    '--font-display': fam(p.display),
    '--font-body': fam(p.body),
    '--font-mono': fam(p.mono),
    '--weight-display': String(p.displayWeight),
    '--tracking-display': `${typography.tracking}em`,
    '--leading-body': '1.55',
    '--measure': '68ch',
    ...buildTypeScaleVars(typography.ratio),
  };
}

function parseThemeFromMarkdownContent(content, fallbackName = 'Custom Theme') {
  const tokens = { ...DEFAULT_TOKENS };
  let themeName = fallbackName;

  const nameMatch =
    content.match(/design_system_name:\s*"([^"]+)"/i) ||
    content.match(/# Design System Specification:\s*(.+)/i) ||
    content.match(/^name:\s*"([^"]+)"/im);
  if (nameMatch && nameMatch[1]) {
    themeName = nameMatch[1].trim();
  }

  for (const [cssProp, tokenKey] of Object.entries(CSS_PROP_MAP)) {
    const regex = new RegExp(`${cssProp}:\\s*([^;\\n\\r]+);`, 'i');
    const match = content.match(regex);
    if (match && match[1]) {
      tokens[tokenKey] = match[1].trim();
    }
  }

  const tokenKeys = Object.values(CSS_PROP_MAP);
  for (const key of tokenKeys) {
    const tableRegex = new RegExp(`\\|\\s*\`?${key}\`?\\s*\\|[^|]*\\|\\s*\`?([^|\`\\n]+)\`?\\s*\\|`, 'i');
    const tableMatch = content.match(tableRegex);
    if (tableMatch && tableMatch[1]) {
      tokens[key] = tableMatch[1].trim();
    }
  }

  const typography = parseTypographyFromMarkdown(content);
  return { themeName, tokens, typography };
}

function generateCssString(themeName, tokens, typography, sourceFilename = 'currentdesigntheme.md') {
  const typoVars = buildTypographyVars(typography || DEFAULT_TYPOGRAPHY);
  const typoLines = Object.entries(typoVars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');

  return `/* AUTO-GENERATED FROM ${sourceFilename} - DO NOT EDIT DIRECTLY */
/* Theme: ${themeName} */
:root {
  --color-primary: ${tokens.primary_bg};
  --color-secondary-bg: ${tokens.secondary_bg};
  --color-surface: ${tokens.surface_card};
  --color-text-primary: ${tokens.text_primary};
  --color-text-secondary: ${tokens.text_secondary};
  --color-text-muted: ${tokens.text_muted};
  --color-accent: ${tokens.accent};
  --color-secondary: ${tokens.slate_steel};
  --border-subtle: ${tokens.border_subtle};
  --border-accent: ${tokens.border_accent};
${typoLines}
}
`;
}

/**
 * Pure transpiler: converts a design.md markdown string into CSS custom properties
 * for both legacy colour tokens and v2 typography variables (FR-005).
 */
export function transpile(markdown, options = {}) {
  const fallbackName = options.fallbackName || 'Custom Theme';
  const sourceFilename = options.sourceFilename || 'design.md';
  const { themeName, tokens, typography } = parseThemeFromMarkdownContent(markdown, fallbackName);
  return generateCssString(themeName, tokens, typography, sourceFilename);
}

export function transpileCurrentTheme() {
  let cssOutput = generateCssString('Signal Paper', DEFAULT_TOKENS, DEFAULT_TYPOGRAPHY, 'currentdesigntheme.md');
  let themeName = 'Signal Paper';

  if (fs.existsSync(currentThemeMdPath)) {
    try {
      const content = fs.readFileSync(currentThemeMdPath, 'utf-8');
      const parsed = parseThemeFromMarkdownContent(content, 'Signal Paper');
      themeName = parsed.themeName;
      cssOutput = generateCssString(parsed.themeName, parsed.tokens, parsed.typography, 'currentdesigntheme.md');
    } catch (err) {
      console.warn('Warning reading currentdesigntheme.md during build transpilation:', err.message);
    }
  }

  fs.writeFileSync(currentThemeCssPath, cssOutput, 'utf-8');
  console.log(`✅ Transpiled currentdesigntheme.md into src/app/current-theme-tokens.css (${themeName})`);

  // Remove old theme-tokens.css if it exists to maintain clean repo state
  if (fs.existsSync(oldThemeCssPath)) {
    try {
      fs.unlinkSync(oldThemeCssPath);
    } catch {
      // ignore
    }
  }
}

export function transpilePreInstalledThemes() {
  if (!fs.existsSync(preInstalledOutputDir)) {
    fs.mkdirSync(preInstalledOutputDir, { recursive: true });
  }

  const manifestEntries = [];

  if (fs.existsSync(configThemesDir)) {
    const files = fs.readdirSync(configThemesDir);
    for (const file of files) {
      if (file.endsWith('.md')) {
        const filePath = path.join(configThemesDir, file);
        const stem = file.replace(/\.md$/i, '');
        try {
          const content = fs.readFileSync(filePath, 'utf-8');
          const { themeName, tokens, typography } = parseThemeFromMarkdownContent(content, stem);
          const cssFilename = `${stem}.css`;
          const cssPath = path.join(preInstalledOutputDir, cssFilename);
          const cssContent = generateCssString(themeName, tokens, typography, `config/themes/${file}`);
          fs.writeFileSync(cssPath, cssContent, 'utf-8');

          manifestEntries.push({
            id: stem,
            name: themeName,
            file: cssFilename,
            tokens,
            primarySeed: tokens.accent,
          });
        } catch (err) {
          console.warn(`[Build] Warning transpiling theme ${file}:`, err.message);
        }
      }
    }
  }

  const manifestPath = path.join(preInstalledOutputDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifestEntries, null, 2), 'utf-8');
  console.log(`✅ Transpiled ${manifestEntries.length} pre-installed themes into src/app/pre-installed-themes/`);
}

export function transpileFragments() {
  const fragmentsDir = path.join(rootDir, 'content', 'fragments');
  const cachePath = path.join(rootDir, 'src', 'lib', 'generated-fragments-cache.json');
  const cache = {
    headerMd: '',
    footerMd: '',
    comingSoonMd: '',
  };

  const headerPath = path.join(fragmentsDir, 'header.md');
  const footerPath = path.join(fragmentsDir, 'footer.md');
  const comingSoonPath = path.join(fragmentsDir, 'coming_soon.md');

  if (fs.existsSync(headerPath)) {
    cache.headerMd = fs.readFileSync(headerPath, 'utf-8');
  }
  if (fs.existsSync(footerPath)) {
    cache.footerMd = fs.readFileSync(footerPath, 'utf-8');
  }
  if (fs.existsSync(comingSoonPath)) {
    cache.comingSoonMd = fs.readFileSync(comingSoonPath, 'utf-8');
  }

  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), 'utf-8');
  console.log(`✅ Transpiled fragment markdown specs into src/lib/generated-fragments-cache.json`);
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectExecution) {
  transpileCurrentTheme();
  transpilePreInstalledThemes();
  transpileFragments();
}
