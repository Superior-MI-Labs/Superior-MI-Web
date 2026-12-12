import type { SiteNodeDefinition } from "../registry";
import { getPublicGraphLayout } from "../graph/public-graph";
import { NetworkExplorer } from "./network/network-explorer";
import { NodePage } from "./node-page";

interface NodeExperienceProps {
  node: SiteNodeDefinition;
}

export async function NodeExperience({ node }: NodeExperienceProps) {
  const graph = await getPublicGraphLayout();

  const graphFirst = node.id === "ecosystem";
  const network = (
    <section className="network-stage" id="network-explorer" aria-label="Explore Superior MI" tabIndex={-1}>
      <NetworkExplorer graph={graph} activeNodeId={node.id} />
    </section>
  );
  const content = (
    <div className="content-stage">
      <NodePage node={node} showNetworkLink={!graphFirst} />
    </div>
  );

  return (
    <div className={graphFirst ? "node-experience" : "node-experience node-experience--content-first"}>
      {graphFirst ? network : content}
      {graphFirst ? content : network}
    </div>
  );
}
