import type { SiteNodeDefinition, SiteRegistry } from "./types";

// Public destinations only. Neither a launch link nor a Hub session grants app access.
export function publicProjectDestinations(node: SiteNodeDefinition) {
  if (node.visibility !== "public" || !node.projectRepository) return null;
  const slug = node.projectRepository;
  return Object.freeze({
    website: `https://superior-mi-labs.github.io/${slug}/`,
    source: `https://github.com/Superior-MI-Labs/${slug}`,
  });
}

export function getPublicProjects(registry: SiteRegistry) {
  return Object.freeze(registry.nodes.flatMap((node) => {
    const destinations = publicProjectDestinations(node);
    return destinations ? [Object.freeze({
      id: node.id,
      title: node.title,
      summary: node.summary,
      status: node.status,
      ...destinations,
    })] : [];
  }).sort((a, b) => a.title.localeCompare(b.title)));
}
