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

// Presentation projection of the canonical Applications branch, including ordinary
// public children without repository links. Maturity is not access authorization.
export const PUBLIC_APPLICATIONS_ID = "ecosystem.technologies.applications";

export function getPublicApplicationGroups(registry: SiteRegistry) {
  const children = registry.getChildren(PUBLIC_APPLICATIONS_ID)
    .filter(node => node.visibility === "public")
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const research = children.filter(node => node.type === "research" || node.status === "research");
  const products = children.filter(node => node.type === "product" && node.status !== "research");
  const other = children.filter(node => node.type !== "research" && node.status !== "research" && node.type !== "product");
  return Object.freeze({
    products: Object.freeze(products),
    research: Object.freeze(research),
    other: Object.freeze(other),
  });
}
