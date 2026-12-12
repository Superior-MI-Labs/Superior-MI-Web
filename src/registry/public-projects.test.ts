import { describe, expect, it } from "vitest";
import { createSiteRegistry } from "./registry";
import { siteRegistry, SITE_NODES } from "./site-registry";
import { getPublicProjects, publicProjectDestinations } from "./public-projects";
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
