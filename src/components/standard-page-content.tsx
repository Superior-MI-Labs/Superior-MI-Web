import Link from "next/link";
import type { SiteNodeDefinition } from "@/registry";
import { siteRegistry } from "@/registry";

export interface NodePageRendererProps {
  node: SiteNodeDefinition;
}

export function StandardPageContent({ node }: NodePageRendererProps) {
  const children = siteRegistry.getChildren(node.id).filter((child) => child.visibility === "public");

  if (children.length === 0) {
    return null;
  }

  return (
    <section className="node-page__section" aria-labelledby="explore-title">
      <h2 id="explore-title">Explore</h2>
      <div className="card-grid">
        {children.map((child) => (
          <Link className="node-card" href={siteRegistry.getRoute(child.id)} key={child.id}>
            <span className={"status status--" + child.status}>{child.status}</span>
            <h3>{child.title}</h3>
            <p>{child.summary}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

