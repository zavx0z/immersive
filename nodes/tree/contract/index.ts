import type {
  Frame,
  GraphScope,
  Link,
  Node,
  NodeGroup,
  NodeJsonValue,
  NodeTemplate,
  NodeTreeChange,
  NodeTreeDefinition,
  NodeTreeDelta,
  NodeTreeDocument,
  NodeTreeGenerationView,
  NodeTreeReconcileRequest,
  NodeTreeReconcileResult,
  NodeTreeSnapshot,
  ParameterReference,
} from "./model"
import type {NodeTreeProjectionRequest, NodeTreeProjector} from "./projection"

/** Вход конструктора и публичные операции живого дерева. */
export declare namespace ImmersiveNodesTree {
  /** Конструктор принимает только определение графа. */
  type Input<
    P extends ParameterReference = ParameterReference,
    F extends NodeJsonValue = NodeJsonValue,
    N extends NodeJsonValue = NodeJsonValue,
    S extends NodeJsonValue = NodeJsonValue,
    L extends NodeJsonValue = NodeJsonValue,
  > = readonly [definition: NodeTreeDefinition<P, F, N, S, L>]

  /** Открытые члены экземпляра. Тип самого класса остаётся номинальным. */
  interface Output<
    P extends ParameterReference = ParameterReference,
    F extends NodeJsonValue = NodeJsonValue,
    N extends NodeJsonValue = NodeJsonValue,
    S extends NodeJsonValue = NodeJsonValue,
    L extends NodeJsonValue = NodeJsonValue,
  > {
    readonly revision: number
    readonly topologyRevision: number
    readonly frames: readonly Frame<F>[]
    readonly scopes: readonly GraphScope[]
    readonly groups: readonly NodeGroup[]
    readonly templates: readonly NodeTemplate[]
    readonly nodes: readonly Node<P, N, S>[]
    readonly links: readonly Link<L>[]
    definition(): NodeTreeDefinition<P, F, N, S, L>
    document(): NodeTreeDocument<P, F, N, S, L>
    parameter(nodeId: string, parameterId: string): P
    subscribe(listener: (change: NodeTreeChange) => void): () => void
    subscribeDelta(listener: (delta: NodeTreeDelta) => void): () => void
    reconcile(request: NodeTreeReconcileRequest<P, F, N, S, L>): NodeTreeReconcileResult
    snapshot(): NodeTreeSnapshot<P, F, N, S, L>
    getSnapshot(): NodeTreeSnapshot<P, F, N, S, L>
    toJSON(): NodeTreeSnapshot<P, F, N, S, L>
    project<TContext, TProjection>(
      projector: NodeTreeProjector<
        NodeTreeGenerationView<P, F, N, S, L>,
        NodeTreeSnapshot<P, F, N, S, L>,
        TContext,
        TProjection
      >,
      request: NodeTreeProjectionRequest<TContext>,
    ): Promise<TProjection>
    clearProjectionCache(): void
    dispose(): void
  }
}
