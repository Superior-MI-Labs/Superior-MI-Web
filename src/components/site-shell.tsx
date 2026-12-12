import { SiteHeader } from "./site-header";
import { FragmentLink } from "./fragment-link";
import type { ReactNode } from "react";
import { siteRegistry } from "@/registry";

interface SiteShellProps {
  children: ReactNode;
}

export function SiteShell({ children }: SiteShellProps) {
  const publicRootChildren = siteRegistry
    .getChildren(siteRegistry.rootId)
    .filter((node) => node.visibility === "public");

  return (
    <div className="site-shell">
      <FragmentLink className="site-skip-link" targetId="main-content">Skip to content</FragmentLink>
      <SiteHeader
        homeRoute={siteRegistry.getRoute(siteRegistry.rootId)}
        links={publicRootChildren.map((node) => ({
          href: siteRegistry.getRoute(node.id),
          label: node.shortTitle,
        }))}
      />

      {children}

      <footer className="site-footer">
        <span>Superior MI</span>
        <span>People • Planet • Progress</span>
      </footer>
    </div>
  );
}
