import type {Document} from "@zavx0z/immersive-dom"
import type {TrueTypeFont} from "@zavx0z/immersive-engine"
import type {Root as Presentation, RootLinkedAuthorStyleSheet, BrowserFontFaceSource} from "./presentation.ts"

/**
Авторское содержимое управляется в такте нативного подключения.

@property commit - Применяет последний запрос render и сообщает, есть ли дерево приложения.

@property flush - Обрабатывает накопленные задачи того же Document перед кадром.

@property unmount - Освобождает созданное вызывающей стороной содержимое до закрытия презентации.
*/
type DocumentContent = Readonly<{
  commit(): boolean
  flush(): void
  unmount(): void
}>

/**
Ресурсы уже существуют у среды, предоставившей native Canvas.

@property [font] - Готовый основной шрифт страницы.

@property [fontSources] - Дополнительные шрифты, разрешаемые относительно native baseURI.

@property [stylesheets] - Упорядоченные native links, остающиеся у создавшей их среды.
*/
type BorrowedResources = Readonly<{
  font?: TrueTypeFont
  fontSources?: readonly BrowserFontFaceSource[]
  stylesheets?: readonly RootLinkedAuthorStyleSheet[]
}>

/** Одно подключение semantic Document к native Canvas. */
export declare namespace ImmersiveBrowserDocument {
  /**
  Нативный Canvas, параметры подключения и способ наполнить Document.
  Без setup вызывающий строит дерево императивно.

  @property canvas - Нативный Canvas страницы, захватываемый одним подключением.

  @property [options] - Плотность пикселей и наблюдатель ошибок подключения.

  @property [options.pixelRatio] - Положительная конечная плотность. По умолчанию берётся значение окна.

  @property [options.onUncaughtError] - Ошибка подготовки ресурсов или кадра. По умолчанию console.error.

  @property [setup] - Авторское наполнение и ресурсы вызывающей среды.

  @property [setup.content] - Создаёт содержимое в уже созданном Document.

  @property [setup.borrowed] - Шрифты и native links, предоставленные вызывающей средой.
  */
  type Input = readonly [canvas: HTMLCanvasElement, options?: Readonly<{
    /** Положительная конечная плотность пикселей. По умолчанию используется значение окна. */
    pixelRatio?: number
    /** Ошибка подготовки ресурсов или кадра. По умолчанию console.error. */
    onUncaughtError?: (error: Error) => void
  }>, setup?: Readonly<{
    content?(document: Document): DocumentContent
    borrowed?: BorrowedResources
  }>]

  /**
  Document и жизненный цикл его нативного представления.

  @property document - Semantic Document, доступный до подготовки первого кадра.

  @property whenReady - Ожидает презентацию последнего запроса render.

  @property render - Запускает подготовку или запрашивает синхронизацию существующего дерева.

  @property unmount - Освобождает подключение. Начатая подготовка GPU удерживает Canvas до cleanup.
  */
  type Output = Readonly<{
    document: Document
    whenReady(): Promise<Presentation>
    render(): void
    unmount(): void
  }>
}
