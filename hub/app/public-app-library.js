import { siteRegistry } from "../../src/registry/site-registry";
import { getPublicProjects } from "../../src/registry/public-projects";

export function PublicAppLibrary(){
 const projects=getPublicProjects(siteRegistry);
 return <section aria-labelledby="public-apps-title">
  <h2 id="public-apps-title">Public projects ({projects.length})</h2>
  <p>Explore flagship products in development and research prototypes. Research projects are experimental, not production-ready services. Opening a project does not share your account, connect a device, or grant access to private data.</p>
  <ul className="app-library">{projects.map(project=><li className="panel" key={project.id}>
   <h3>{project.title} <small>{project.status}</small></h3>
   <p>{project.summary}</p>
   <div className="actions"><a href={project.website} rel="noreferrer" aria-label={"Open "+project.title}>Project website</a><a href={project.source} rel="noreferrer" aria-label={project.title+" source repository"}>Source</a></div>
  </li>)}</ul>
 </section>;
}
