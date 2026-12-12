import type { GraphNodeProjection } from "../graph/types";

export type PublicSearchEntry = Pick<GraphNodeProjection, "id" | "label" | "title" | "summary" | "type" | "status" | "route">;

// Project only the fields needed by search; never deliver nonpublic entries.
export function projectPublicSearchEntries(nodes: readonly GraphNodeProjection[]): readonly PublicSearchEntry[] {
  return nodes.filter(node => node.visibility === "public").map(({ id, label, title, summary, type, status, route }) =>
    ({ id, label, title, summary, type, status, route }));
}

// Same matching and bounded results for both discovery surfaces. No separate index.
export function searchPublicNodes(entries: readonly PublicSearchEntry[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return { total: 0, entries: [] };
  const matches = entries.filter(node =>
    [node.label, node.title, node.summary, node.type].join(" ").toLowerCase().includes(normalized));
  return { total: matches.length, entries: matches.slice(0, 8) };
}
