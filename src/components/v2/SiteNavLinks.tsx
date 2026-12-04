'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavLinkItem {
  label: string;
  href: string;
}

export default function SiteNavLinks({ links }: { links: readonly NavLinkItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="v2-nav-links">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} aria-current={pathname === l.href ? 'page' : undefined}>
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
