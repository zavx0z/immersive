/** Контракт одной позиции JSX-слота. */
export declare namespace ImmersiveJsxSlotChild {
  /**
  Позиционные аргументы статического назначения одного JSX expression.
  Имя определяется AST; content содержит уже вычисленный результат expression.
  Содержимое проверяется принимающим runtime по kind, включая пустую коллекцию.
  */
  type Input = readonly [
    name: string,
    content: unknown,
    kind: "conditional" | "keyed",
  ]

  /**
  Неизменяемое описание одной синтаксической позиции JSX-слота.

  @property @zavx0z/immersive-jsx/slot-child - Публичный discriminator общего транспорта.

  @property name - Статическое имя области; пустая строка обозначает default.

  @property content - Результат expression без монтирования и нормализации.

  @property kind - Conditional сохраняет пустую позицию, keyed сохраняет границу списка.
  */
  interface Output {
    readonly "@zavx0z/immersive-jsx/slot-child": true
    readonly name: string
    readonly content: unknown
    readonly kind: "conditional" | "keyed"
  }
}
