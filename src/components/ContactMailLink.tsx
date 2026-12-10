"use client";

import React, { useSyncExternalStore } from 'react';
import {
  buildMailtoHref,
  decodeContactEmail,
  type ContactEmailKind,
} from '@/lib/contactEmail';

export interface ContactMailLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  kind?: ContactEmailKind;
  query?: string;
}

const emptySubscribe = () => () => {};
const getServerSnapshot = () => '';

/**
 * Renders a native mailto anchor whose address is only decoded in the browser
 * after hydration, keeping server HTML and JS bundles free of plain addresses.
 */
export default function ContactMailLink({
  kind = 'primary',
  query,
  children,
  ...rest
}: ContactMailLinkProps) {
  const address = useSyncExternalStore(
    emptySubscribe,
    () => decodeContactEmail(kind),
    getServerSnapshot,
  );

  const href = buildMailtoHref(address, query);

  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
