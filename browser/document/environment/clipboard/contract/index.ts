import type {Document, Element} from "@zavx0z/immersive-dom"

type ClipboardResult = Readonly<{
  status: "copied" | "pasted" | "empty" | "cancelled" | "stale" | "unavailable" | "error"
  message?: string
}>

type ClipboardMenuState = Readonly<{
  open: boolean
  x: number
  y: number
  canCopy: boolean
  canPaste: boolean
  pending: boolean
  error: string | null
}>

type ClipboardAccess = Readonly<{
  readText(): Promise<string>
  writeText(text: string): Promise<void>
}>

type DocumentClipboardController = Readonly<{
  document: Document
  getSnapshot(): ClipboardMenuState
  subscribe(listener: () => void): () => void
  configure(readSelectionText: () => string, synchronize: () => void, menuPoint?: (target: Element | null) => Readonly<{x: number; y: number}>): void
  openContextMenu(target: Element | null, point?: Readonly<{x: number; y: number}>): boolean
  close(): void
  copy(): Promise<ClipboardResult>
  paste(): Promise<ClipboardResult>
  handleNative(event: globalThis.ClipboardEvent, target?: Element | null): boolean
  dispose(): void
}>

/** Буфер обмена, команды и состояние меню одного Document. */
export declare namespace ImmersiveBrowserDocumentEnvironmentClipboard {
  /**
  Подключение буфера к одному существующему Document.

  @property document - Semantic Document активного Browser Experience.

  @property [options] - Операции системного буфера, чтение выделения и синхронизация host.

  @property [options.access] - Host чтения и записи текста системного буфера.

  @property [options.readSelectionText] - Поставщик текста текущего выделения.

  @property [options.requestFrame] - Запрос общего кадра при изменениях состояния меню.

  @property [options.synchronizeInput] - Синхронизация текущего ввода после команды.
  */
  type Input = readonly [document: Document, options?: Readonly<{
    access?: ClipboardAccess
    readSelectionText?: () => string
    requestFrame?: () => void
    synchronizeInput?: () => void
  }>]

  /**
  Команды буфера и состояние меню данного Document.

  @property document - Document, которому принадлежит выделение и ввод.

  @property getSnapshot - Текущее состояние и положение меню.

  @property subscribe - Наблюдает изменения меню и возвращает снятие подписки.

  @property configure - Подключает чтение выделения, синхронизацию и координаты представления.

  @property openContextMenu - Выбирает цель и открывает меню, когда есть доступная команда.

  @property close - Закрывает меню и отменяет устаревшие операции.

  @property copy - Копирует выделенный текст через существующий host.

  @property paste - Вставляет текст в сохранённую актуальную цель.

  @property handleNative - Обрабатывает браузерное событие буфера для выбранной цели.

  @property dispose - Отменяет команды и освобождает регистрацию для этого Document.
  */
  type Output = DocumentClipboardController
}
