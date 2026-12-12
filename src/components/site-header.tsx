"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface SiteHeaderProps {
  readonly homeRoute: string;
  readonly links: readonly { readonly href: string; readonly label: string }[];
}

export function SiteHeader({ homeRoute, links }: SiteHeaderProps) {
  // Only server-projected public destinations enter this presentation component.
  // Next owns the current pathname, including updates from browser history.
  const pathname = usePathname();
  const path = pathname === null ? null : pathname.replace(/\/+$/, "") || "/";
  return (
    <header className="site-header">
      <Link className="brand" href={homeRoute} aria-current={path === homeRoute ? "page" : undefined}>
        <span className="brand__mark" aria-hidden="true">SMI</span>
        <span>Superior MI</span>
      </Link>
      <nav className="site-nav" aria-label="Primary navigation">
        {links.map(({ href, label }) => (
          <Link key={href} href={href}
            aria-current={path === href ? "page" : path?.startsWith(href + "/") ? "location" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
