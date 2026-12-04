/**
 * True when running on Vercel (the platform sets VERCEL=1 at build and run time).
 * Used to load @vercel/analytics only where /_vercel/insights/script.js exists;
 * anywhere else (local, CI, the pixel gate) that script is a 404 console error.
 */
export function isVercel(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL === '1';
}
