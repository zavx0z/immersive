import type Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import type {default as NodeTree, ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"

type NodeJsonValue = ReturnType<Tree.Output["parameter"]>["value"]
type FoundationNodeTreeOptions = NonNullable<Parameters<typeof NodeTree.create>[1]>

/** Восстановление живого дерева из переносимого документа. */
export declare namespace ImmersiveNodesModelTreeDocumentHydrate {
  /** Данные для восстановления и применяемые политики. */
  type Input = readonly [
    /** Переносимый JSON-документ или его текст. */
    source: string | NodeJsonValue,
    /** Политики проверки дерева и типизированных значений. */
    options?: FoundationNodeTreeOptions,
  ]

  /** Каноническое живое дерево с независимыми хранилищами параметров. */
  type Output = NodeTree<Parameter<NodeJsonValue, NodeJsonValue>>
}
