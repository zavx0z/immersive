/** Позиционные аргументы и публичные свойства ошибки компиляции JSX. */
export declare namespace ImmersiveJsxCompilerError {
  /** Причина отказа и путь исходного файла в порядке аргументов конструктора. */
  type Input = readonly [message: string, sourcePath: string]

  /**
  Ошибка компиляции с полным сообщением и отдельным путём исходника.

  @property sourcePath - Путь файла, переданный конструктору.
  */
  interface Output extends Error {
    readonly sourcePath: string
  }
}
