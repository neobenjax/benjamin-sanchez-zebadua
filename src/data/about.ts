import { SITE } from '@/data/site';

/**
 * About page data and draft slots (SIDE 56, spec 012-about).
 * Confirmed facts and the six approved hobby illustrations are public; unconfirmed copy stays in ABOUT_DRAFTS.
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
  {
    id: 'snowboarding',
    label: 'Snowboarding',
    src: '/art/about-snowboarding.webp',
    srcSet: '/art/about-snowboarding-640.webp 640w, /art/about-snowboarding.webp 1264w',
    width: 1264,
    height: 848,
    alt: 'Line drawing of a snowy slope in contour lines, with a blue path carving down the hill through four marked turns.',
  },
  {
    id: 'cycling',
    label: 'Cycling',
    src: '/art/about-cycling.webp',
    srcSet: '/art/about-cycling-640.webp 640w, /art/about-cycling.webp 1264w',
    width: 1264,
    height: 848,
    alt: 'Line drawing of a bicycle drivetrain: a large chainring and a rear cassette joined by a blue chain, with two small guide wheels.',
  },
  {
    id: 'kayaking',
    label: 'Kayaking',
    src: '/art/about-kayaking.webp',
    srcSet: '/art/about-kayaking-640.webp 640w, /art/about-kayaking.webp 1264w',
    width: 1264,
    height: 848,
    alt: 'Line drawing of a winding river with small eddies and blue arrows showing the current, with three glowing blue waypoints along it.',
  },
  {
    id: 'fpv',
    label: 'FPV drones',
    src: '/art/about-fpv.webp',
    srcSet: '/art/about-fpv-640.webp 640w, /art/about-fpv.webp 1264w',
    width: 1264,
    height: 848,
    alt: 'Line drawing in perspective of four square gates in a row, with a blue flight path weaving through each one toward a distant vanishing point.',
  },
  {
    id: 'pets',
    label: 'Pets',
    src: '/art/about-pets.webp',
    srcSet: '/art/about-pets-640.webp 640w, /art/about-pets.webp 1264w',
    width: 1264,
    height: 848,
    alt: 'Line drawing of six paw prints beside a park map of city blocks, with a blue looping walking route linking five marked stops.',
  },
  {
    id: 'games',
    label: 'Games',
    src: '/art/about-games.webp',
    srcSet: '/art/about-games-640.webp 640w, /art/about-games.webp 1264w',
    width: 1264,
    height: 848,
    alt: 'Line drawing of an isometric game level, a walled maze with stairs and a blue route through four checkpoints, with a dial and two curved pieces drawn beside it.',
  },
] as const;

export const ABOUT_COPY = {
  lead: 'I am a business analyst and developer in Ottawa, Ontario.',
  pathLead: 'I moved from Mexico to Canada, and I now live in Ottawa.',
  pathArticlePrefix: 'The move meant a new culture and a second language. I wrote about it in ',
  work: `${SITE.headline} ${SITE.support}`,
} as const;

export type AboutDraftSection = 'path' | 'hobbies';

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
    id: 'hobby-lines',
    section: 'hobbies',
    text: 'One short line for each hobby: snowboarding, cycling, kayaking, FPV, pets and games.',
    question: 'Do you want a short line for each hobby, and what should each say?',
  },
];

/**
 * Draft blocks are hidden in production builds and shown in preview and local dev.
 */
export function showAboutDrafts(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV !== 'production';
}
