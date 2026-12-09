import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"

type NodeInstanceReference = NonNullable<Tree.Input[0]["nodes"][number]["instance"]>
type NodeTemplate = Tree.Output["templates"][number]

/** Общая ссылка на экземпляр шаблона ноды или графа. */
export declare namespace ImmersiveNodesModelTreeTemplateInstance {
  /** Шаблон и адрес экземпляра. */
  type Input = readonly [
    /** Описание шаблона ноды или графа. */
    template: NodeTemplate,
    /** Идентификатор экземпляра и локальный идентификатор внутри него. */
    identity: Readonly<{id: string, localId: string}>,
  ]

  /** Неизменяемая ссылка на экземпляр и точную версию исходного шаблона. */
  type Output = NodeInstanceReference
}
