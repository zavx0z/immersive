import type {ImmersiveTypedocSession} from "@zavx0z/immersive-typedoc-session"

/** Разовый разбор экспортируемых контрактов TypeScript. */
export declare namespace ImmersiveTypedocParser {
  /**
  Рабочий контекст и один документируемый исходник.

  @property root - Рабочий каталог для разрешения исходника и настроек TypeScript.
  Относительный root разрешается от текущего рабочего каталога процесса.

  @property path - Путь к файлу с экспортируемыми type/interface, включая типы
  в ambient namespace. Относительный путь разрешается от root.
  */
  type Input = Readonly<{
    root: string
    path: string
  }>

  /** Документ, схемы и снимки входов, полученные до закрытия собственной сессии. */
  type Output = Awaited<ReturnType<ImmersiveTypedocSession.Output["analyze"]>>
}
