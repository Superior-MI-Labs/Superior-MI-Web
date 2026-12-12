import { siteRegistry } from "../../src/registry/site-registry";
import { getPublicProjects } from "../../src/registry/public-projects";

export function PublicAppLibrary(){
 const projects=getPublicProjects(siteRegistry);
 // Maturity is already owned by SiteRegistry. Do not create a second catalog.
 const groups=[
  {id:"product-projects",title:"Products and development projects",items:projects.filter(project=>project.status!=="research")},
  {id:"research-projects",title:"Research prototypes",items:projects.filter(project=>project.status==="research")}
 ];
 return <section aria-labelledby="public-apps-title">
  <h2 id="public-apps-title">Public projects ({projects.length})</h2>
  <p>Explore flagship products in development and research prototypes. Research projects are experimental, not production-ready services. Opening a project does not share your account, connect a device, or grant access to private data.</p>
  {groups.filter(group=>group.items.length>0).map(group=><section className="library-group" key={group.id} aria-labelledby={group.id}>
   <h3 id={group.id}>{group.title} ({group.items.length})</h3>
   <ul className="app-library">{group.items.map(project=><li className="panel" key={project.id}>
    <h4>{project.title} <small>{project.status}</small></h4>
    <p>{project.summary}</p>
    <div className="actions"><a href={project.website} rel="noreferrer" aria-label={"Open "+project.title}>Project website</a><a href={project.source} rel="noreferrer" aria-label={project.title+" source repository"}>Source</a></div>
   </li>)}</ul>
  </section>)}
 </section>;
}
