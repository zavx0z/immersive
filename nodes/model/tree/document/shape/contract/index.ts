import type {NodeJsonValue} from "@zavx0z/immersive-nodes-tree"

/** Проверка формы документа редактора. */
export declare namespace ImmersiveNodesModelTreeDocumentShape {
  /** Вход с переносимыми JSON-данными. */
  type Input = readonly [
    /** JSON-данные документа. */
    value: NodeJsonValue,
  ]

  /** Версия, необходимая для полей проверенного документа. */
  type Output = 1 | 2
}
