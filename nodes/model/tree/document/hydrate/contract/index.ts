import type Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import type {FoundationNodeTreeOptions, NodeJsonValue, NodeTree} from "@zavx0z/immersive-nodes-tree"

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
