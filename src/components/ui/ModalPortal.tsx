'use client';

import React, { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  children: React.ReactNode;
}

const subscribe = () => () => {};

export function ModalPortal({ children }: ModalPortalProps) {
  // true on the client, false during SSR: avoids a setState-in-effect mount flag
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(children, document.body);
}
