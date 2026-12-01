import { describe, expect, it } from "vitest";
import {
  createSiteRegistry,
  SITE_NODES,
  siteRegistry,
  type SiteNodeDefinition,
} from "../registry";
import { projectRegistryToGraph } from "./project-registry";

describe("projectRegistryToGraph", () => {
  it("projects only public nodes by default", () => {
    const graph = projectRegistryToGraph(siteRegistry);

    expect(graph.nodes.map((node) => node.id).sort()).toEqual(
      siteRegistry.nodes.filter((node) => node.visibility === "public").map((node) => node.id).sort(),
    );
    expect(graph.nodes.some((node) => node.id === "hub.workspace")).toBe(false);
    expect(graph.nodes.some((node) => node.id === "hub.app-library")).toBe(
      false,
    );
  });

  it("projects each documented public application and its canonical hierarchy edge", () => {
    const parent = "ecosystem.technologies.applications";
    const graph = projectRegistryToGraph(siteRegistry);
    const projects = siteRegistry.getChildren(parent);
    expect(projects.map((node) => node.slug).sort()).toEqual(["atlas", "browser-extension", "chatgpt-integration", "nexus", "studio", "tabletop", "worlds"]);
    for (const project of projects) {
      expect(graph.nodes).toContainEqual(expect.objectContaining({ id: project.id, route: siteRegistry.getRoute(project.id) }));
      expect(graph.edges).toContainEqual(expect.objectContaining({ source: parent, target: project.id, kind: "hierarchy" }));
    }
  });

  it("projects qualified public application dependencies without implying local device connectivity", () => {
    const prefix = "ecosystem.technologies.applications.";
    const graph = projectRegistryToGraph(siteRegistry);
    for (const [source, target] of [["worlds", "atlas"], ["chatgpt-integration", "atlas"], ["chatgpt-integration", "nexus"]]) {
      expect(graph.edges).toContainEqual(expect.objectContaining({
        source: prefix + source,
        target: prefix + target,
        kind: "relationship",
        relationshipType: "uses",
      }));
    }
    expect(graph.edges.some((edge) => edge.kind === "relationship" &&
      edge.source === prefix + "chatgpt-integration" && edge.target === prefix + "browser-extension")).toBe(false);
    expect(graph.nodes.some((node) => node.id === "hub.account")).toBe(false);
  });

  it("projects canonical hierarchy edges", () => {
    const graph = projectRegistryToGraph(siteRegistry);

    expect(graph.edges).toContainEqual({
      id: "hierarchy:ecosystem.technologies->ecosystem.technologies.air",
      source: "ecosystem.technologies",
      target: "ecosystem.technologies.air",
      kind: "hierarchy",
    });
  });

  it("projects visible typed relationships", () => {
    const graph = projectRegistryToGraph(siteRegistry);

    expect(graph.edges).toContainEqual({
      id: "relationship:ecosystem.technologies.air:researches->ecosystem.labs",
      source: "ecosystem.technologies.air",
      target: "ecosystem.labs",
      kind: "relationship",
      relationshipType: "researches",
    });
  });

  it("drops relationships to nodes outside the visibility projection", () => {
    const graph = projectRegistryToGraph(siteRegistry);

    expect(
      graph.edges.some(
        (edge) =>
          edge.target === "hub.app-library" ||
          edge.target === "hub.compute-console" ||
          edge.target === "hub.developer-console",
      ),
    ).toBe(false);
  });

  it("can explicitly project authenticated nodes for future server-side use", () => {
    const graph = projectRegistryToGraph(siteRegistry, {
      allowedVisibilities: ["public", "authenticated"],
    });

    expect(graph.nodes.some((node) => node.id === "hub.workspace")).toBe(true);
    expect(
      graph.edges.some((edge) => edge.target === "hub.app-library"),
    ).toBe(true);
  });

  it("keeps every projected route round-trippable through the registry", () => {
    const graph = projectRegistryToGraph(siteRegistry);

    for (const node of graph.nodes) {
      expect(siteRegistry.resolveRoute(node.route)?.id).toBe(node.id);
    }
  });

  it("keeps projection order deterministic", () => {
    const first = projectRegistryToGraph(siteRegistry);
    const second = projectRegistryToGraph(siteRegistry);

    expect(second).toEqual(first);
    expect(first.nodes.map((node) => node.id)).toEqual(
      [...first.nodes.map((node) => node.id)].sort(),
    );
    expect(first.edges.map((edge) => edge.id)).toEqual(
      [...first.edges.map((edge) => edge.id)].sort(),
    );
  });

  it("automatically projects an ordinary extension node", () => {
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
    const graph = projectRegistryToGraph(extended);

    expect(graph.nodes).toContainEqual(
      expect.objectContaining({
        id: "ecosystem.energy",
        route: "/ecosystem/energy",
      }),
    );
    expect(graph.edges).toContainEqual({
      id: "hierarchy:ecosystem->ecosystem.energy",
      source: "ecosystem",
      target: "ecosystem.energy",
      kind: "hierarchy",
    });
  });
});
