import Link from "next/link";
import { FragmentLink } from "./fragment-link";
import type { ReactNode } from "react";
import type { SiteNodeDefinition } from "@/registry";
import { siteRegistry } from "@/registry";
import { publicProjectDestinations } from "@/registry/public-projects";

interface NodePageShellProps {
  node: SiteNodeDefinition;
  children?: ReactNode;
  showNetworkLink?: boolean;
}

export function NodePageShell({ node, children, showNetworkLink = false }: NodePageShellProps) {
  const breadcrumbs = siteRegistry.getBreadcrumbs(node.id);
  const connections = siteRegistry.getPublicConnections(node.id);
  const destinations = publicProjectDestinations(node);

  return (
    <main className="node-page" id="main-content" tabIndex={-1}>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        {breadcrumbs.map((crumb, index) => (
          <span className="breadcrumbs__item" key={crumb.id}>
            {index > 0 ? <span className="breadcrumbs__separator" aria-hidden="true">/</span> : null}
            {crumb.id === node.id ? <span aria-current="page">{crumb.title}</span> : <Link href={crumb.route}>{crumb.title}</Link>}
          </span>
        ))}
      </nav>

      <section className="node-page__hero">
        <span className={"status status--" + node.status}>{node.status}</span>
        <p className="eyebrow">{node.type}</p>
        <h1>{node.title}</h1>
        <p className="node-page__summary">{node.summary}</p>
        {destinations ? (
          <div className="project-links" aria-label="Project resources">
            <a className="primary-link" href={destinations.website} rel="noreferrer">Project website</a>
            <a className="primary-link" href={destinations.source} rel="noreferrer">Source repository</a>
          </div>
        ) : null}
      </section>

      {showNetworkLink ? (
        <FragmentLink className="node-network-link" targetId="network-explorer">Explore network <span aria-hidden="true">↗</span></FragmentLink>
      ) : null}

      {children}

      {connections.length > 0 ? (
        <section className="node-page__section" aria-labelledby="related-title">
          <h2 id="related-title">Connected areas</h2>
          {(["outgoing", "incoming"] as const).map((direction) => {
            const group = connections.filter((connection) => connection.direction === direction);
            if (!group.length) return null;
            return (
              <div key={direction} className="relationship-group">
                <h3>{direction === "outgoing" ? "Connections from this area" : "Connections to this area"}</h3>
                <div className="relationship-list">
                  {group.map((connection) => (
                    <Link href={siteRegistry.getRoute(connection.node.id)} key={connection.type + ":" + connection.node.id}>
                      <span>{connection.type}</span>
                      <strong>{connection.node.shortTitle}</strong>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      {node.status !== "active" ? (
        <section className="placeholder-note">
          <strong>This area is {node.status}.</strong>
          <p>It is present so the site can communicate the larger Superior MI direction without presenting unfinished work as a finished service.</p>
        </section>
      ) : null}
    </main>
  );
}
