/** Структурный запрос содержит ревизию, которая отличается от текущей ревизии дерева. */
export declare namespace ImmersiveNodesModelTreeErrorRevisionConflict {
  /** Две ревизии в порядке, в котором их принимает конструктор. */
  type Input = readonly [
    /** Ревизия, на которой основано структурное изменение. */
    expectedRevision: number,
    /** Ревизия дерева в момент обнаружения ошибки. */
    currentRevision: number,
  ]

  /** Error с исходным именем, сообщением и двумя ревизиями для диагностики. */
  interface Output extends Error {
    /** Ревизия, на которой основано структурное изменение. */
    readonly expectedRevision: number
    /** Ревизия дерева в момент обнаружения ошибки. */
    readonly currentRevision: number
  }
}
