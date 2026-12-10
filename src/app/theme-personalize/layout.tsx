import type { Metadata } from 'next';
import { NOINDEX_NOFOLLOW_ROBOTS } from '@/lib/seo';

export const metadata: Metadata = {
  robots: NOINDEX_NOFOLLOW_ROBOTS,
};

export default function ThemePersonalizeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
