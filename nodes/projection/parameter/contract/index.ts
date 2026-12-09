import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesModelTreeExternalStore} from "@zavx0z/immersive-nodes-model-tree-external-store"
import type {ParameterInput} from "./types"
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"

type NodeTreeSnapshot = ReturnType<Tree.Output["getSnapshot"]>
type ParameterSnapshot = NodeTreeSnapshot["nodes"][number]["parameters"][number]
type CoreSocket = NonNullable<Tree.Input[0]["nodes"][number]["sockets"]>[number]

type ParameterStore = ReturnType<ImmersiveNodesModelTreeExternalStore.Output<NodeTreeSnapshot, ParameterSnapshot>["parameter"]>

/** Проекция заимствованного снимка или Store в готовые параметры того же Document. */
export declare namespace ImmersiveNodesProjectionParameter {
  type Input = Readonly<{
    nodeId: string
    snapshot: ParameterSnapshot
    sockets: readonly CoreSocket[]
    store?: ParameterStore | undefined
    connectedSocketKeys?: ReadonlySet<string> | undefined
    resolvedSocketSides?: ReadonlyMap<string, "left" | "right"> | undefined
    spacingBefore?: "small" | "medium" | undefined
    style?: CssStyle | undefined
    onInput?: ((change: ParameterInput, event: Event) => void) | undefined
    onChange?: ((change: ParameterInput, event: Event) => void) | undefined
    onSocketActivate?: ((socketId: string, event: Event) => void) | undefined
  }>

  type Output = JSX.Element
}
