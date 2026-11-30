import type {JsxCompileResult, JsxCompilerStats} from "./compilation.ts"

/** Конфигурация и открытая сессия компиляции JSX. */
export declare namespace ImmersiveJsxCompilerSession {
  /**
  Конфигурация одной сессии семантической компиляции JSX.

  @property cwd - Рабочая директория TypeScript API для поиска конфигурации проекта.

  @property sourceRoots - Непустой список файлов или директорий, которым разрешена
  компиляция JSX. Контракты типов могут импортироваться из других директорий:
  их изменения учитываются как семантические зависимости, без разрешения компиляции их кода.

  @property [styleSourceRootIds] - Необязательные публичные идентификаторы корней
  для происхождения CSS. Число идентификаторов совпадает с sourceRoots.

  @property [customConditions] - Условия разрешения модулей отдельной сборки.

  @property [sourceFiles] - Корневые исходники отдельной сборки.
  */
  type Input = Readonly<{
    cwd: string
    sourceRoots: readonly string[]
    styleSourceRootIds?: readonly string[]
    /** Native package exports conditions для отдельной сборки; исходные tsconfig не изменяются. */
    customConditions?: readonly string[]
    /** Точные owned root files отдельной сборки; зависимости читаются штатным resolver через imports. */
    sourceFiles?: readonly string[]
  }>

  /**
  Открытая сессия компиляции. Кеш, TypeScript project и ресурсы принадлежат экземпляру.

  @property cwd - Рабочая директория проекта TypeScript.

  @property sourceRoots - Абсолютные корни авторских исходников.

  @property styleSourceRootIds - Идентификаторы источников CSS либо null.

  @property stats - Текущие счётчики кеша и снимков TypeScript.

  @property accepts - Проверяет принадлежность пути разрешённым корням.

  @property prepareFiles - Подготавливает исходники перед компиляцией.

  @property refreshFiles - Обновляет состояние открытых исходников.

  @property transformFile - Возвращает готовый код одного файла.

  @property compileFile - Возвращает код, соответствие позиций и сведения об использованных возможностях.

  @property prepareSlotAuthoringFile - Подготавливает передачу слотов перед JSX-трансляцией сценария.

  @property close - Дожидается очереди и освобождает ресурсы сессии.
  */
  type Output = Readonly<{
    cwd: string
    sourceRoots: readonly string[]
    styleSourceRootIds: readonly string[] | null
    stats: JsxCompilerStats
    accepts(path: string): boolean
    prepareFiles(sourcePaths: readonly string[]): Promise<void>
    refreshFiles(sourcePaths: readonly string[]): Promise<void>
    transformFile(sourcePath: string): Promise<string>
    compileFile(sourcePath: string, sourceText?: string): Promise<JsxCompileResult>
    prepareSlotAuthoringFile(sourcePath: string, transportModule?: string): Promise<string>
    close(): Promise<void>
  }>
}
