import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesGeometryNodePlan} from "@zavx0z/immersive-nodes-geometry-node-plan"

type NodeTreeNodeSnapshot = ReturnType<Tree.Output["getSnapshot"]>["nodes"][number]

/** Планирует геометрию снимка ноды по представлениям параметров. */
export declare namespace ImmersiveNodesGeometryNodeProject {
  type Input = readonly [
    snapshot: NodeTreeNodeSnapshot,
    width?: number,
    connectedSocketKeys?: ReadonlySet<string>,
    resolvedSocketSides?: ReadonlyMap<string, "left" | "right">,
    presentation?: Readonly<{
      kind?: "parameter" | "content" | "diagram" | undefined
      collapsed?: boolean | undefined
      contentVisible?: boolean | undefined
      shape?: "rectangle" | "oval" | "circle" | undefined
      height?: number | undefined
    }>
  ]
  type Output = ImmersiveNodesGeometryNodePlan.Output
}
