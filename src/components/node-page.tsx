import type { SiteNodeDefinition } from "@/registry";
import { NodePageShell } from "./node-page-shell";
import { StandardPageContent } from "./standard-page-content";

export function NodePage({ node, showNetworkLink = false }: { node: SiteNodeDefinition; showNetworkLink?: boolean }) {
  return (
    <NodePageShell node={node} showNetworkLink={showNetworkLink}>
      <StandardPageContent node={node} />
    </NodePageShell>
  );
}
