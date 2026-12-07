import type {Document} from "@zavx0z/immersive-dom"
import type {SpaceElement} from "@zavx0z/immersive-dom/space"
import type {ViewPointElement} from "@zavx0z/immersive-dom/viewpoint"
import type {ImmersiveBrowserDocumentEnvironmentClipboard} from "@zavx0z/immersive-browser-document-environment-clipboard"

type DocumentClipboardController = ImmersiveBrowserDocumentEnvironmentClipboard.Output

/** Размер и положение Canvas в CSS px; `dpr` переводит их в пиксели буфера. */
type RootSize = Readonly<{width: number; height: number; left: number; top: number; dpr: number}>
type FrameLoop = "demand" | "always"

/**
Состояние подключения, доступное уже при первом выполнении App.

`document` — тот же semantic Document, в который монтируются компоненты.
`size` меняется только вместе с размером, положением Canvas или плотностью пикселей.
`invalidate` объединяет запросы: несколько вызовов до кадра дают один кадр.
*/
type RootState = Readonly<{
  document: Document
  size: RootSize
  frameloop: FrameLoop
  clipboard: DocumentClipboardController
  invalidate(): void
}>

/** К началу кадра авторские Space и ViewPoint уже смонтированы и проверены. */
type FrameState = RootState & Readonly<{space: SpaceElement; viewPoint: ViewPointElement}>
type FrameCallback = (state: FrameState, delta: number) => void

/** Общий размер, планирование кадров и команды одного Browser Document. */
export declare namespace ImmersiveBrowserDocumentEnvironment {
  /**
  Начальное состояние одного подключения.

  @property document - Semantic Document монтируемого приложения.

  @property size - Начальный viewport в CSS px и плотность пикселей Canvas.

  @property frameloop - Кадр по запросу или непрерывный цикл.
  */
  type Input = readonly [document: Document, size: RootSize, frameloop: FrameLoop]

  /**
  Состояние и жизненный цикл подключения, доступные до первого кадра.

  @property read - Текущий снимок Document, viewport, режима и Clipboard.

  @property pendingFrame - Есть ли запрос кадра, ещё не обслуженный общим циклом.

  @property subscribe - Наблюдает изменения состояния и возвращает снятие подписки.

  @property subscribeFrame - Наблюдает кадры того же Space и ViewPoint.

  @property connect - Подключает планировщик представления к ожидающим запросам кадров.

  @property setFrameloop - Применяет новый режим того же цикла.

  @property resize - Публикует изменения размеров и плотности Canvas.

  @property frame - Вызывает подписки перед кадром, возвращая прошедшее время в секундах.

  @property dispose - Снимает подписки и освобождает регистрацию Document и Clipboard.
  */
  type Output = Readonly<{
    read(): RootState
    pendingFrame(): boolean
    subscribe(listener: () => void): () => void
    subscribeFrame(listener: FrameCallback): () => void
    connect(requestFrame: () => void): void
    setFrameloop(frameloop: FrameLoop): void
    resize(size: RootSize): void
    frame(space: SpaceElement, viewPoint: ViewPointElement, now: number): number
    dispose(): void
  }>
}
