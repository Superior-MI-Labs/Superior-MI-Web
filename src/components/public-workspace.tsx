import Link from "next/link";
import { siteRegistry } from "@/registry";
import { getPublicApplicationGroups, PUBLIC_APPLICATIONS_ID } from "@/registry/public-projects";
import { projectRegistryToGraph } from "@/graph/project-registry";
import { projectPublicSearchEntries } from "@/discovery/public-search";
import { PublicNodeSearch } from "./public-node-search";
import { FragmentLink } from "./fragment-link";

function publicNode(id: string) {
  const node = siteRegistry.requireNode(id);
  if (node.visibility !== "public") throw new Error("Nonpublic workspace destination");
  return node;
}

export function PublicWorkspace() {
  const root = publicNode(siteRegistry.rootId);
  const products = publicNode(PUBLIC_APPLICATIONS_ID);
  const labs = publicNode("ecosystem.labs");
  const hub = publicNode("hub");
  const ecosystem = publicNode("ecosystem");
  const developers = publicNode("developers");
  const { products: development, research } = getPublicApplicationGroups(siteRegistry);
  const areas = siteRegistry.getChildren(root.id).filter(node => node.visibility === "public");
  const searchEntries = projectPublicSearchEntries(projectRegistryToGraph(siteRegistry).nodes);
  return (
    <main className="public-workspace" id="main-content" tabIndex={-1}>
      <div className="workspace-layout">
        <aside className="workspace-rail" aria-label="Public workspace">
          <div className="workspace-context">
            <span className="workspace-context__mark" aria-hidden="true">SM</span>
            <div><strong>Public environment</strong><small>No account required</small></div>
          </div>
          <nav aria-label="Workspace sections">
            <FragmentLink targetId="workspace-overview">Overview</FragmentLink>
            <FragmentLink targetId="workspace-products">Products</FragmentLink>
            <FragmentLink targetId="workspace-research">Research</FragmentLink>
            <FragmentLink targetId="workspace-directory">Directory</FragmentLink>
          </nav>
          <div className="workspace-rail__note">
            <span className="eyebrow">Access boundary</span>
            <p>Public resources only. Account and device permissions are managed separately.</p>
            <Link href={siteRegistry.getRoute(hub.id)}>Account Hub information <span aria-hidden="true">↗</span></Link>
          </div>
        </aside>
        <div className="workspace-content">
          <section id="workspace-overview" tabIndex={-1} className="workspace-intro" aria-labelledby="workspace-title">
            <p className="workspace-path">Superior MI <span aria-hidden="true">/</span> Public workspace</p>
            <h1 id="workspace-title">{root.title}</h1>
            <p className="workspace-lead">Explore our technology, research and developer resources in one place.</p>
            <p className="workspace-detail">Built in Upper Michigan. Our website, browser extension and ChatGPT integration are the current product focus.</p>
            <PublicNodeSearch entries={searchEntries} activeNodeId={root.id} surface="workspace" />
            <div className="workspace-actions">
              <Link className="workspace-action workspace-action--primary" href={siteRegistry.getRoute(products.id)}>Explore products</Link>
              <Link className="workspace-action" href={siteRegistry.getRoute(ecosystem.id)}>Explore ecosystem <span aria-hidden="true">↗</span></Link>
            </div>
          </section>
          <section id="workspace-products" tabIndex={-1} className="workspace-section" aria-labelledby="workspace-products-title">
            <div className="workspace-heading"><div><p className="eyebrow">Technology</p><h2 id="workspace-products-title">Products in development</h2></div><Link href={siteRegistry.getRoute(products.id)}>Product directory</Link></div>
            <div className="workspace-grid">
              {development.map(project => (
                <Link className="workspace-tile" key={project.id} href={siteRegistry.getRoute(project.id)}>
                  <span className={"status status--" + project.status}>{project.status}</span>
                  <h3>{project.title}</h3><p>{project.summary}</p><span className="workspace-tile__action">View product <span aria-hidden="true">→</span></span>
                </Link>
              ))}
              <Link className="workspace-tile" href={siteRegistry.getRoute(hub.id)}>
                <span className={"status status--" + hub.status}>{hub.status}</span>
                <h3>{hub.title}</h3><p>{hub.summary} Public account onboarding is not yet released.</p><span className="workspace-tile__action">View account information <span aria-hidden="true">→</span></span>
              </Link>
            </div>
          </section>
          <section id="workspace-research" tabIndex={-1} className="workspace-section" aria-labelledby="workspace-research-title">
            <div className="workspace-heading"><div><p className="eyebrow">Superior MI Labs</p><h2 id="workspace-research-title">Research and experiments</h2></div><Link href={siteRegistry.getRoute(labs.id)}>Explore Labs</Link></div>
            <div className="workspace-panel">
              <p>Independent prototypes for exploration and engineering research. These are not production-ready services.</p>
              <ul className="workspace-project-list">
                {research.map(project => <li key={project.id}><Link href={siteRegistry.getRoute(project.id)}>{project.title}<span className={"status status--" + project.status}>{project.status}</span></Link></li>)}
              </ul>
            </div>
          </section>
          <section id="workspace-directory" tabIndex={-1} className="workspace-section" aria-labelledby="workspace-directory-title">
            <div className="workspace-heading"><div><p className="eyebrow">Resources</p><h2 id="workspace-directory-title">Explore the environment</h2></div><Link href={siteRegistry.getRoute(developers.id)}>Developer resources</Link></div>
            <div className="workspace-directory">
              {areas.map(node => <Link key={node.id} href={siteRegistry.getRoute(node.id)}><strong>{node.shortTitle}</strong><span>{node.summary}</span><span className={"status status--" + node.status}>{node.status}</span></Link>)}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
