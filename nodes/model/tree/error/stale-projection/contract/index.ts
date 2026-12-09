/** Проекция завершилась после перехода дерева на другую ревизию. */
export declare namespace ImmersiveNodesModelTreeErrorStaleProjection {
  /** Две ревизии в порядке, в котором их принимает конструктор. */
  type Input = readonly [
    /** Ревизия дерева, захваченная перед вычислением проекции. */
    sourceRevision: number,
    /** Ревизия дерева в момент обнаружения ошибки. */
    currentRevision: number,
  ]

  /** Error с исходным именем, сообщением и двумя ревизиями для диагностики. */
  interface Output extends Error {
    /** Ревизия дерева, захваченная перед вычислением проекции. */
    readonly sourceRevision: number
    /** Ревизия дерева в момент обнаружения ошибки. */
    readonly currentRevision: number
  }
}
