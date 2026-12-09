import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"

type CoreSocket = NonNullable<Tree.Input[0]["nodes"][number]["sockets"]>[number]

/** Определяет сторону сокета по явному значению и направлению. */
export declare namespace ImmersiveNodesModelSocketSide {
  type Input = Pick<CoreSocket, "direction" | "side">
  type Output = NonNullable<CoreSocket["side"]>
}
