import { describe, expect, it } from "vitest";
import { siteRegistry } from "../registry";
import { projectRegistryToGraph } from "../graph/project-registry";
import { projectPublicSearchEntries, searchPublicNodes } from "./public-search";

describe("shared public discovery", () => {
  const publicGraph = projectRegistryToGraph(siteRegistry);
  const entries = projectPublicSearchEntries(publicGraph.nodes);
  it("uses canonical routes and no private nodes or graph layout data", () => {
    const mixedGraph = projectRegistryToGraph(siteRegistry, {
      allowedVisibilities: ["public", "authenticated", "internal", "private"],
    });
    expect(projectPublicSearchEntries(mixedGraph.nodes)).toEqual(entries);
    expect(entries.map(entry => entry.id)).toEqual(publicGraph.nodes.map(node => node.id));
    expect(entries.some(entry => entry.id === "hub.account")).toBe(false);
    for (const entry of entries) {
      expect(siteRegistry.resolveRoute(entry.route)?.id).toBe(entry.id);
      expect(Object.keys(entry).sort()).toEqual(["id","label","route","status","summary","title","type"]);
    }
  });
  it("matches titles, descriptions and types case-insensitively; reports actual counts", () => {
    expect(searchPublicNodes(entries, "  SUPERIOR MI BROWSER EXTENSION ").entries).toEqual([
      expect.objectContaining({ id: "ecosystem.technologies.applications.browser-extension" }),
    ]);
    expect(searchPublicNodes(entries, "paint-first").entries).toEqual([
      expect.objectContaining({ id: "ecosystem.technologies.applications.worlds" }),
    ]);
    const broad = searchPublicNodes(entries, "research");
    expect(broad.total).toBeGreaterThanOrEqual(broad.entries.length);
    expect(broad.entries.length).toBeLessThanOrEqual(8);
    expect(searchPublicNodes(entries, "    ")).toEqual({ total: 0, entries: [] });
    expect(searchPublicNodes(entries, "no-such-superior-mi-node")).toEqual({ total: 0, entries: [] });
  });
});
