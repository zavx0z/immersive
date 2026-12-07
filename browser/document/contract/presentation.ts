import type {ViewPointFrustumPlane} from "@zavx0z/immersive-engine"
import type {Document, HTMLElement as SemanticHTMLElement} from "@zavx0z/immersive-dom"
import type {DisplayElement} from "@zavx0z/immersive-dom/display"
import type {HUDElement} from "@zavx0z/immersive-dom/hud"
import type {SpaceElement} from "@zavx0z/immersive-dom/space"
import type {ViewPointElement} from "@zavx0z/immersive-dom/viewpoint"
import type {RenderFrame} from "@zavx0z/immersive-renderer-html"
import type {ImmersiveBrowserDocumentEnvironment} from "@zavx0z/immersive-browser-document-environment"

type DocumentClipboardController = ReturnType<ImmersiveBrowserDocumentEnvironment.Output["read"]>["clipboard"]

/**
Файл шрифта, который браузерный рендерер загружает для отображения текста.

@property family - Имя семейства, по которому стили интерфейса выбирают шрифт, например `sans-serif` или `monospace`.

@property weight - Насыщенность шрифта по шкале CSS от 1 до 1000. Например, 400 соответствует обычному тексту, 700 — полужирному.

@property style - Начертание текста: `normal` для прямого или `italic` для курсивного.

@property src - Адрес файла шрифта. Относительный адрес разрешается с учётом базового URL загрузки.
*/
export type BrowserFontFaceSource = Readonly<{
  family: string
  weight: number
  style: "normal" | "italic"
  src: string
}>

export type RootLinkedAuthorStyleSheet = Readonly<{
  id: string
  link: HTMLLinkElement
}>

/** x/y заданы в CSS px относительно browser window; это не локальные координаты Display. */
export type RootPointerInput = Readonly<{
  x: number
  y: number
  pointerId?: number
  pointerType?: string
  button?: number
  buttons?: number
  pressure?: number
  isPrimary?: boolean
  timeStamp?: number
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  shiftKey?: boolean
}>

export type RootWheelInput = Readonly<{
  x: number
  y: number
  deltaX: number
  deltaY: number
  deltaZ?: number
  deltaMode?: number
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  timeStamp?: number
}>

export type RootKeyInput = Readonly<{
  type: "keydown" | "keyup"
  key: string
  code?: string
  location?: number
  repeat?: boolean
  isComposing?: boolean
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
}>

/** Читает существующую проекцию того же Document, не создавая Renderer или отдельный ввод. */
export type RootDocumentProjection = Readonly<{
  kind: "display" | "hud"
  owner: DisplayElement | HUDElement
  readFrame(): RenderFrame | null
  subscribeFrames(listener: (frame: RenderFrame) => void): () => void
  projectPoint(point: Readonly<{x: number; y: number}>): Readonly<{x: number; y: number}> | null
  /** Обратный луч к плоскости Display; допускает координаты вне её прямоугольника. */
  unprojectPoint(point: Readonly<{x: number; y: number}>): Readonly<{x: number; y: number}> | null
}>

export type RootWorldRay = Readonly<{
  origin: Readonly<{x: number; y: number; z: number}>
  direction: Readonly<{x: number; y: number; z: number}>
}>

export type RootSpaceProjection = Readonly<{
  kind: "space"
  owner: SpaceElement
  /** XYZ в мм → native client XY; Display не требуется. */
  projectPoint(point: Readonly<{x: number; y: number; z: number}>): Readonly<{x: number; y: number}> | null
  /** Луч из eye через native client XY; не требует materialized Display. */
  rayForPoint(point: Readonly<{x: number; y: number}>): RootWorldRay | null
  /** Inward world planes того же ViewPoint; overscan задаётся в CSS px. */
  frustumPlanes(overscan?: number): readonly ViewPointFrustumPlane[]
  fly(distance: number, anchor?: Readonly<{clientX: number; clientY: number}>): void
  orbit(deltaX: number, deltaY: number): void
  pan(deltaX: number, deltaY: number): void
  zoom(delta: number, anchor?: Readonly<{clientX: number; clientY: number}>): void
}>

export type RootInput = Readonly<{
  pointerDown(input: RootPointerInput): void
  pointerMove(input: RootPointerInput): void
  pointerUp(input: RootPointerInput): void
  pointerCancel(input: RootPointerInput): void
  wheel(input: RootWheelInput): void
}>

/**
Презентация приложения, получаемая через whenReady подключённого корня.

Document, Space и ViewPoint — ссылки на уже смонтированное авторское дерево.
invalidate запрашивает кадр, render/resize нужны для явного управления и диагностики.
unmount освобождает ресурсы и подписки; повторный вызов безопасен.
*/
export type Root = Readonly<{
  input: RootInput
  clipboard: DocumentClipboardController
  canvas: HTMLCanvasElement
  document: Document
  space: SpaceElement
  viewPoint: ViewPointElement
  presentedFrame: number
  disposed: boolean
  getProjection(owner: SpaceElement): RootSpaceProjection
  getProjection(owner: DisplayElement | HUDElement): RootDocumentProjection
  subscribePresented(listener: (sequence: number) => void): () => void
  dispatchKey(
    owner: DisplayElement | HUDElement,
    target: SemanticHTMLElement,
    input: RootKeyInput,
  ): boolean
  dispatchText(
    owner: DisplayElement | HUDElement,
    target: SemanticHTMLElement,
    text: string,
  ): boolean
  resetViewPoint(): void
  render(): void
  invalidate(): void
  resize(): void
  captureLastPresentedFramePng(): Promise<Blob | null>
  unmount(): void
}>
