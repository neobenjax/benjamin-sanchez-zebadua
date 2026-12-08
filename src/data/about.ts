import { SITE } from '@/data/site';

/**
 * Confirmed About page data and draft slots (SIDE 56, spec 012-about).
 * Production renders only confirmed facts; unconfirmed copy and art live in ABOUT_DRAFTS.
 */

export const ABOUT_ARTICLE_SLUG = '003-intentionality-and-milestones';

export const ABOUT_PHOTO = {
  src: '/images/posts/003-intentionality-and-milestones/final-day-cover.jpg',
  webp: '/images/posts/003-intentionality-and-milestones/final-day-cover.webp',
  alt: 'Benjamin seated in a classroom, resting an arm on the back of a chair.',
  width: 771,
  height: 693,
} as const;

export const ABOUT_HOBBIES = [
  { id: 'snowboarding', label: 'Snowboarding' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'kayaking', label: 'Kayaking' },
  { id: 'fpv', label: 'FPV drones' },
] as const;

export const ABOUT_COPY = {
  lead: 'I am a business analyst and developer in Ottawa, Ontario.',
  pathLead: 'I moved from Mexico to Canada, and I now live in Ottawa.',
  pathArticlePrefix: 'The move meant a new culture and a second language. I wrote about it in ',
  work: `${SITE.headline} ${SITE.support}`,
} as const;

export type AboutDraftSection = 'path' | 'work' | 'hobbies' | 'illustrations';

export interface AboutDraft {
  id: string;
  section: AboutDraftSection;
  text: string;
  question: string;
}

export const ABOUT_DRAFTS: AboutDraft[] = [
  {
    id: 'path-story',
    section: 'path',
    text: 'Two or three sentences in my own words about the move from Mexico to Canada.',
    question: 'What do you want to say about the move from Mexico to Canada?',
  },
  {
    id: 'work-detail',
    section: 'work',
    text: 'One or two sentences on how I work day to day.',
    question: 'Which parts of how you work should go here, in your words?',
  },
  {
    id: 'hobby-lines',
    section: 'hobbies',
    text: 'One short line for each hobby: snowboarding, cycling, kayaking and FPV.',
    question: 'Do you want a short line for each hobby, and what should each say?',
  },
  {
    id: 'illustrations',
    section: 'illustrations',
    text: 'Illustrations for the four hobbies in one art direction, made with Antigravity. No art is shown until the approach is chosen.',
    question:
      'Should the About page reuse the abstract plates from the front page, or get a new set made with Antigravity in the same art direction?',
  },
];

/**
 * Draft blocks are hidden in production builds and shown in preview and local dev.
 */
export function showAboutDrafts(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV !== 'production';
}
