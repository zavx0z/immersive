import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveTechJsonValueOwn} from "@zavx0z/immersive-tech-json-value-own"
import type {ImmersiveNodesModelTreeTemplateInstance} from "@zavx0z/immersive-nodes-model-tree-template-instance"

type NodeJsonValue = ImmersiveTechJsonValueOwn.Input[0]
type Node<P extends ParameterReference, N extends NodeJsonValue, S extends NodeJsonValue> = Tree.Input<P, NodeJsonValue, N, S>[0]["nodes"][number]
type ParameterReference = NonNullable<Tree.Input[0]["nodes"][number]["parameters"]>[number]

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
