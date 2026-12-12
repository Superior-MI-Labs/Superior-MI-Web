import Link from "next/link";
import type { SiteNodeDefinition } from "@/registry";
import { siteRegistry } from "@/registry";
import { getPublicApplicationGroups, PUBLIC_APPLICATIONS_ID } from "@/registry/public-projects";

export interface NodePageRendererProps {
  node: SiteNodeDefinition;
}

export function StandardPageContent({ node }: NodePageRendererProps) {
  const children = siteRegistry.getChildren(node.id).filter((child) => child.visibility === "public");

  if (children.length === 0) {
    return null;
  }

  const applicationGroups = node.id === PUBLIC_APPLICATIONS_ID ? getPublicApplicationGroups(siteRegistry) : null;
  const sections = applicationGroups ? [
    { id: "application-products", title: "Products in development", nodes: applicationGroups.products },
    { id: "application-research", title: "Research and experiments", nodes: applicationGroups.research },
    { id: "application-other", title: "Other resources", nodes: applicationGroups.other },
  ] : [{ id: "explore-title", title: "Explore", nodes: children }];

  return (
    <>
      {sections.filter(section => section.nodes.length > 0).map(section => (
        <section className="node-page__section" aria-labelledby={section.id} key={section.id}>
          <h2 id={section.id}>{section.title}</h2>
          <div className="card-grid">
            {section.nodes.map(child => (
              <Link className="node-card" href={siteRegistry.getRoute(child.id)} key={child.id}>
                <span className={"status status--" + child.status}>{child.status}</span>
                <h3>{child.title}</h3>
                <p>{child.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

