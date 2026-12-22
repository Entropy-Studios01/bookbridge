import React from 'react';
import Link from 'next/link';
import { IS_APP_LIVE } from '@/lib/site-config';

interface AppLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
}

/** Renders a client-side Next Link when the target resolves internally, or a standard anchor when targeting the live external BookBridge app. */
export function AppLink({ href, children, ...props }: AppLinkProps) {
  if (!IS_APP_LIVE || href.startsWith('/')) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
}
