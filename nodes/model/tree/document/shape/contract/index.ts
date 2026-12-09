import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"

type NodeJsonValue = ReturnType<Tree.Output["parameter"]>["value"]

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
