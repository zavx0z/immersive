import type {GraphScope, NodeJsonValue} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesModelTreeTemplateInstance} from "@zavx0z/immersive-nodes-model-tree-template-instance"

/** Привязка шаблона графа к существующей вложенной области. */
export declare namespace ImmersiveNodesModelTreeTemplateScope {
  /** Шаблон, идентичность экземпляра и исходная область. */
  type Input<TMetadata extends NodeJsonValue> = readonly [
    /** Описание шаблона графа. */
    template: ImmersiveNodesModelTreeTemplateInstance.Input[0],
    /** Адрес экземпляра в данном шаблоне. */
    identity: ImmersiveNodesModelTreeTemplateInstance.Input[1],
    /** Идентификатор области, её родитель и метаданные при наличии. */
    scope: Omit<GraphScope<TMetadata>, "instance" | "kind">,
  ]

  /** Неизменяемая область с типом subgraph и ссылкой на версию шаблона. */
  type Output<TMetadata extends NodeJsonValue> = GraphScope<TMetadata>
}
