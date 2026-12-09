import type {ImmersiveNodesModelTreeDocumentHydrate} from "@zavx0z/immersive-nodes-model-tree-document-hydrate"

/** Запись канонического переносимого документа дерева. */
export declare namespace ImmersiveNodesModelTreeDocumentSerialize {
  /** Документ и политики проверки при записи. */
  type Input = readonly [
    /** Переносимые сущности и значения дерева. */
    document: ReturnType<ImmersiveNodesModelTreeDocumentHydrate.Output["document"]>,
    /** Политики, применяемые при проверке и восстановлении. */
    options?: ImmersiveNodesModelTreeDocumentHydrate.Input[1],
  ]

  /** Каноническое представление документа в JSON. */
  type Output = string
}
