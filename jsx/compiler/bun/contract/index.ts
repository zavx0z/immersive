import type {ImmersiveJsxCompilerSession} from "@zavx0z/immersive-jsx-compiler-session"

/** Параметры подключения JSX-компилятора и плагин для Bun. */
export declare namespace ImmersiveJsxCompilerBun {
  /**
  Подключение JSX к сборке Bun или к постоянному загрузчику Bun.plugin.

  @property sourceRoots - Непустой список файлов или директорий, которые обрабатывает плагин.

  @property [cwd] - Директория для разрешения относительных корней и поиска проекта TypeScript.

  @property [capabilityManifestPath] - Путь для записи сведений об использованных возможностях после успешной сборки.

  @property [persistent] - Оставляет сессию открытой после сборки. Обязателен при регистрации через Bun.plugin.

  @property [session] - Готовая сессия для компиляции. Без неё плагин создаёт сессию по переданным корням.

  @property [styleSourceRootIds] - Публичные идентификаторы корней для происхождения CSS в создаваемой сессии.

  @property [customConditions] - Условия разрешения модулей TypeScript в создаваемой сессии.

  @property [sourceFiles] - Точные корневые файлы TypeScript для создаваемой сессии.

  @property [sourceTransform] - Преобразует прочитанный текст перед компиляцией, сохраняя исходный файл на диске.

  @property [onCompiled] - Получает путь, текст после преобразования и результат компиляции с позициями в этом тексте.
  */
  type Input = Readonly<{
    cwd?: string
    capabilityManifestPath?: string
    persistent?: boolean
    session?: ImmersiveJsxCompilerSession.Output
    sourceRoots: readonly string[]
    styleSourceRootIds?: readonly string[]
    customConditions?: readonly string[]
    sourceFiles?: readonly string[]
    sourceTransform?: (path: string, source: string) => string | Promise<string>
    onCompiled?: (
      path: string,
      source: string,
      result: Awaited<ReturnType<ImmersiveJsxCompilerSession.Output["compileFile"]>>,
    ) => void | Promise<void>
  }>

  /** Штатный плагин Bun для преобразования исходников и завершения сборки JSX. */
  type Output = Bun.BunPlugin
}
