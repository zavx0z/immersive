import type {Node, NodeJsonValue, ParameterReference} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesModelTreeTemplateInstance} from "@zavx0z/immersive-nodes-model-tree-template-instance"

/** Привязка шаблона к готовой ноде с заимствованными параметрами. */
export declare namespace ImmersiveNodesModelTreeTemplateNode {
  /** Шаблон, идентичность экземпляра и уже собранная нода. */
  type Input<
    TParameter extends ParameterReference,
    TNodeMetadata extends NodeJsonValue,
    TSocketMetadata extends NodeJsonValue,
  > = readonly [
    /** Описание шаблона ноды. */
    template: ImmersiveNodesModelTreeTemplateInstance.Input[0],
    /** Адрес экземпляра в данном шаблоне. */
    identity: ImmersiveNodesModelTreeTemplateInstance.Input[1],
    /** Исходная нода, её параметры, разъёмы и метаданные. */
    node: Omit<Node<TParameter, TNodeMetadata, TSocketMetadata>, "instance">,
  ]

  /** Неизменяемая форма ноды с сохранённым типом и экземплярами Parameter Store. */
  type Output<
    TParameter extends ParameterReference,
    TNodeMetadata extends NodeJsonValue,
    TSocketMetadata extends NodeJsonValue,
  > = Node<TParameter, TNodeMetadata, TSocketMetadata>
}
