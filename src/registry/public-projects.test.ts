import { describe, expect, it } from "vitest";
import { createSiteRegistry } from "./registry";
import { siteRegistry, SITE_NODES } from "./site-registry";
import { getPublicApplicationGroups, getPublicProjects, PUBLIC_APPLICATIONS_ID, publicProjectDestinations } from "./public-projects";
import type { SiteNodeDefinition } from "./types";

describe("shared public application library", () => {
  it("projects all and only public project destinations in stable order", () => {
    const projects = getPublicProjects(siteRegistry);
    const eligible = siteRegistry.nodes.filter(node => node.visibility === "public" && node.projectRepository);
    expect(projects.map(project => project.id).sort()).toEqual(eligible.map(node => node.id).sort());
    expect(projects).toHaveLength(7);
    expect(projects.map(project => project.title)).toEqual(projects.map(project => project.title).sort((a,b) => a.localeCompare(b)));
    for (const project of projects) {
      const node = siteRegistry.requireNode(project.id);
      expect(project.website).toBe(`https://superior-mi-labs.github.io/${node.projectRepository}/`);
      expect(project.source).toBe(`https://github.com/Superior-MI-Labs/${node.projectRepository}`);
      expect(Object.keys(project).sort()).toEqual(["id","source","status","summary","title","website"]);
    }
  });
  it("distinguishes flagship products from research prototypes without changing public destinations", () => {
    const projects = getPublicProjects(siteRegistry);
    expect(projects.filter(project => project.status === "building").map(project => project.id).sort()).toEqual([
      "ecosystem.technologies.applications.browser-extension",
      "ecosystem.technologies.applications.chatgpt-integration",
    ]);
    expect(projects.filter(project => project.status === "research").map(project => project.id).sort()).toEqual([
      "ecosystem.technologies.applications.atlas",
      "ecosystem.technologies.applications.nexus",
      "ecosystem.technologies.applications.studio",
      "ecosystem.technologies.applications.tabletop",
      "ecosystem.technologies.applications.worlds",
    ]);
    expect(siteRegistry.requireNode("ecosystem.technologies.air").status).toBe("research");
    expect(siteRegistry.requireNode("hub").status).toBe("building");
  });
  it("groups the canonical public Applications children once, including ordinary pages", () => {
    const fixture = (slug: string, type: SiteNodeDefinition["type"], status: SiteNodeDefinition["status"], visibility: SiteNodeDefinition["visibility"] = "public"): SiteNodeDefinition => ({
      id: PUBLIC_APPLICATIONS_ID + "." + slug, parent: PUBLIC_APPLICATIONS_ID, slug,
      title: slug, shortTitle: slug, summary: "Fixture", type, status, visibility,
    });
    const product = fixture("fixture-product", "product", "planned");
    const research = fixture("fixture-research", "research", "active");
    const prototype = fixture("fixture-prototype", "product", "research");
    const other = fixture("fixture-guide", "developer", "building");
    const hidden = fixture("fixture-private", "product", "active", "private");
    const groups = getPublicApplicationGroups(siteRegistry);
    expect(groups.products).toHaveLength(2);
    expect(groups.research).toHaveLength(5);
    expect(groups.other).toHaveLength(0);
    const registry = createSiteRegistry([...SITE_NODES, product, research, prototype, other, hidden]);
    const expanded = getPublicApplicationGroups(registry);
    expect(expanded.products).toContain(product);
    expect(expanded.research).toContain(research);
    expect(expanded.research).toContain(prototype);
    expect(expanded.other).toContain(other);
    const ids = [...expanded.products, ...expanded.research, ...expanded.other].map(node => node.id);
    expect(ids).not.toContain(hidden.id);
    expect(ids).toHaveLength(new Set(ids).size);
    expect(ids.sort()).toEqual(registry.getChildren(PUBLIC_APPLICATIONS_ID).filter(node => node.visibility === "public").map(node => node.id).sort());
  });
  it("includes a new ordinary public project without a second catalog", () => {
    const node: SiteNodeDefinition = {
      id: "ecosystem.technologies.applications.fixture",
      parent: "ecosystem.technologies.applications",
      slug: "fixture", title: "Fixture", shortTitle: "Fixture", summary: "Test project",
      visibility: "public", status: "building", type: "product", projectRepository: "Fixture",
    };
    const projects = getPublicProjects(createSiteRegistry([...SITE_NODES,node]));
    expect(projects.find(project=>project.id===node.id)?.website).toBe("https://superior-mi-labs.github.io/Fixture/");
    expect(publicProjectDestinations({...node,visibility:"authenticated"})).toBeNull();
    expect(publicProjectDestinations(siteRegistry.requireNode("hub.account"))).toBeNull();
  });
});
