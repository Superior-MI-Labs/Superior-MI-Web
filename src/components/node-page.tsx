import type { SiteNodeDefinition } from "@/registry";
import { NodePageShell } from "./node-page-shell";
import { StandardPageContent } from "./standard-page-content";

export function NodePage({ node }: { node: SiteNodeDefinition }) {
  return (
    <NodePageShell node={node}>
      <StandardPageContent node={node} />
    </NodePageShell>
  );
}
