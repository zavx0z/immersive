/** Причина отказа до публикации геометрии. */
type Code = "DUPLICATE_NODE" | "UNKNOWN_PARENT" | "CYCLE_DETECTED" | "INVALID_GEOMETRY"

/**
Исходные данные, к которым относится отказ.

@property nodeIds - Затронутые идентификаторы. Для цикла перечисляется путь с повтором начальной ноды.

@property [field] - Имя недопустимого числового поля, если ошибка связана с геометрией.
*/
type Witness = Readonly<{
  nodeIds: readonly string[]
  field?: string
}>

/** Структурированный отказ алгоритма Compound. */
export declare namespace ImmersiveNodesLayoutAlgorithmCompoundError {
  /**
  Два позиционных аргумента конструктора.

  @property code - Причина отказа, по которой потребитель выбирает реакцию.

  @property witness - Идентификаторы карточек и имя числового поля из исходного запроса.
  */
  type Input = readonly [code: Code, witness: Witness]

  /**
  Ошибка, которую потребитель может распознать и перевести в собственную диагностику.

  @property name - Устойчивое имя ошибки CompoundLayoutError.

  @property code - Причина отказа, по которой потребитель выбирает реакцию.

  @property witness - Идентификаторы и числовое поле, которыми вызван отказ.
  */
  interface Output extends Error {
    readonly name: "CompoundLayoutError"
    readonly code: Code
    readonly witness: Witness
  }
}
