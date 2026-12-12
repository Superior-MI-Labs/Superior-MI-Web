import { describe, expect, it } from "vitest";
import { createSiteRegistry } from "./registry";
import { SITE_NODES, siteRegistry } from "./site-registry";
import type { SiteNodeDefinition } from "./types";

describe("SiteRegistry", () => {
  it("derives the AIR route from the canonical hierarchy", () => {
    expect(siteRegistry.getRoute("ecosystem.technologies.air")).toBe(
      "/ecosystem/technologies/air",
    );
  });

  it("resolves routes back to canonical nodes", () => {
    expect(
      siteRegistry.resolveRoute("/ecosystem/technologies/air/")?.id,
    ).toBe("ecosystem.technologies.air");
  });

  it("normalizes query strings and hashes during route lookup", () => {
    expect(
      siteRegistry.resolveRoute(
        "/ecosystem/technologies/air?source=test#details",
      )?.id,
    ).toBe("ecosystem.technologies.air");
  });

  it("derives breadcrumbs from the same hierarchy", () => {
    expect(
      siteRegistry
        .getBreadcrumbs("ecosystem.technologies.air")
        .map((crumb) => crumb.title),
    ).toEqual(["Superior MI", "Ecosystem", "Technologies", "AIR"]);
  });

  it("passes the ordinary-node extension test without plumbing changes", () => {
    const energy: SiteNodeDefinition = {
      id: "ecosystem.energy",
      parent: "ecosystem",
      slug: "energy",
      title: "Superior MI Energy",
      shortTitle: "Energy",
      summary: "Architecture acceptance-test node.",
      type: "organization",
      status: "future",
      visibility: "public",
    };

    const extended = createSiteRegistry([...SITE_NODES, energy]);

    expect(extended.getRoute("ecosystem.energy")).toBe("/ecosystem/energy");
    expect(extended.resolveRoute("/ecosystem/energy")?.id).toBe(
      "ecosystem.energy",
    );
    expect(
      extended.getChildren("ecosystem").some((node) => node.id === energy.id),
    ).toBe(true);
    expect(
      extended.getBreadcrumbs("ecosystem.energy").map((crumb) => crumb.title),
    ).toEqual(["Superior MI", "Ecosystem", "Energy"]);
  });

  it("rejects non-public and unsafe project repository references", () => {
    const fixture: SiteNodeDefinition = {
      id: "ecosystem.fixture",
      parent: "ecosystem",
      slug: "fixture",
      title: "Fixture",
      shortTitle: "Fixture",
      summary: "Fixture.",
      type: "product",
      status: "building",
      visibility: "public",
    };
    for (const projectRepository of ["", "../elsewhere", "https://example.org", "a/b", "a?x", "a#b", "a%2Fb", "a b"]) {
      expect(() => createSiteRegistry([...SITE_NODES, { ...fixture, projectRepository }])).toThrow(/Invalid public project repository/);
    }
    expect(() => createSiteRegistry([...SITE_NODES, { ...fixture, visibility: "authenticated", projectRepository: "Example" }])).toThrow(/Invalid public project repository/);
    expect(createSiteRegistry([...SITE_NODES, { ...fixture, projectRepository: "Example-Project" }]).requireNode(fixture.id).projectRepository).toBe("Example-Project");
  });

  it("derives incoming and outgoing connections without reversing authored semantics", () => {
    const prefix = "ecosystem.technologies.applications.";
    const atlas = siteRegistry.getPublicConnections(prefix + "atlas");
    expect(atlas).toEqual(expect.arrayContaining([
      expect.objectContaining({ direction: "incoming", type: "uses", node: expect.objectContaining({ id: prefix + "worlds" }) }),
      expect.objectContaining({ direction: "incoming", type: "uses", node: expect.objectContaining({ id: prefix + "chatgpt-integration" }) }),
    ]));
    const plugin = siteRegistry.getPublicConnections(prefix + "chatgpt-integration");
    expect(plugin).toEqual(expect.arrayContaining([
      expect.objectContaining({ direction: "outgoing", type: "uses", node: expect.objectContaining({ id: prefix + "atlas" }) }),
      expect.objectContaining({ direction: "outgoing", type: "uses", node: expect.objectContaining({ id: prefix + "nexus" }) }),
    ]));
    expect(plugin.some((connection) => connection.node.id === prefix + "browser-extension")).toBe(false);
  });

  it("omits private relationships in both directions and deduplicates public connections", () => {
    const atlas = "ecosystem.technologies.applications.atlas";
    const worlds = "ecosystem.technologies.applications.worlds";
    const nodes: SiteNodeDefinition[] = SITE_NODES.map((node) =>
      node.id === "hub.account" ? { ...node, relationships: [{ target: atlas, type: "uses" }] } :
      node.id === atlas ? { ...node, relationships: [{ target: "hub.account", type: "related" }] } :
      node.id === worlds ? { ...node, relationships: [{ target: atlas, type: "uses" }, { target: atlas, type: "uses" }] } : node);
    const registry = createSiteRegistry(nodes);
    const connections = registry.getPublicConnections(atlas);
    expect(connections.some((connection) => connection.node.id === "hub.account")).toBe(false);
    expect(connections.filter((connection) => connection.node.id === worlds && connection.direction === "incoming")).toHaveLength(1);
    expect(registry.getPublicConnections("hub.account")).toEqual([]);
    expect(registry.getPublicConnections("unknown")).toEqual([]);
  });

  it("rejects duplicate ids", () => {
    expect(() =>
      createSiteRegistry([...SITE_NODES, SITE_NODES[1]]),
    ).toThrow(/Duplicate site node id/);
  });

  it("prevents public routes from revealing nonpublic ancestry", () => {
    for (const visibility of ["authenticated", "internal", "private"] as const) {
      const parent: SiteNodeDefinition = {
        id: "ecosystem.restricted", parent: "ecosystem", slug: "restricted",
        title: "Restricted fixture", shortTitle: "Restricted", summary: "Fixture.",
        type: "utility", status: "planned", visibility,
      };
      const child: SiteNodeDefinition = {
        id: parent.id + ".child", parent: parent.id, slug: "child",
        title: "Child fixture", shortTitle: "Child", summary: "Fixture.",
        type: "utility", status: "planned", visibility: "public",
      };
      expect(() => createSiteRegistry([...SITE_NODES, parent, child])).toThrow(/require public ancestors/);
      expect(createSiteRegistry([...SITE_NODES, parent, { ...child, visibility }]).getRoute(child.id))
        .toBe("/ecosystem/restricted/child");
    }
    for (const node of siteRegistry.nodes.filter(node => node.visibility === "public")) {
      expect(siteRegistry.getAncestors(node.id).every(parent => parent.visibility === "public")).toBe(true);
    }
  });

  it("rejects missing parents", () => {
    const broken: SiteNodeDefinition = {
      id: "missing.child",
      parent: "missing",
      slug: "child",
      title: "Broken",
      shortTitle: "Broken",
      summary: "Broken fixture.",
      type: "utility",
      status: "future",
      visibility: "public",
    };

    expect(() => createSiteRegistry([...SITE_NODES, broken])).toThrow(
      /missing parent/,
    );
  });

  it("rejects hierarchy ids that drift from parent and slug", () => {
    const broken: SiteNodeDefinition = {
      id: "ecosystem.wrong",
      parent: "ecosystem",
      slug: "right",
      title: "Broken",
      shortTitle: "Broken",
      summary: "Broken fixture.",
      type: "utility",
      status: "future",
      visibility: "public",
    };

    expect(() => createSiteRegistry([...SITE_NODES, broken])).toThrow(
      /must mirror hierarchy/,
    );
  });

  it("rejects missing relationship targets", () => {
    const brokenNodes: SiteNodeDefinition[] = SITE_NODES.map((node) =>
      node.id === "community"
        ? {
            ...node,
            relationships: [
              {
                target: "does-not-exist",
                type: "related" as const,
              },
            ],
          }
        : node,
    );

    expect(() => createSiteRegistry(brokenNodes)).toThrow(
      /missing relationship target/,
    );
  });
});
