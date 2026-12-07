import {mutationAffectsProjection, stateAffectsProjection} from "./projection-invalidation.ts"
import type {RenderImageSize} from "@zavx0z/immersive-renderer-html"
import type {RendererFontFace} from "@zavx0z/immersive-webgpu"
import type {
  BufferGeometry,
  TrueTypeFont,
  ViewPoint,
} from "@zavx0z/immersive-engine"
import {
  subscribeDocumentAuthorStyleSheets,
  subscribeDocumentVideoChanges,
  subscribeDocumentCompiledStyleSheets,
  subscribeDocumentTextHighlights,
  subscribeDocumentScrollIntoViewRequests,
  clearDocumentScrollIntoViewRequests,
  type Document,
  type Element,
  type Node,
} from "@zavx0z/immersive-dom"
import {
  createDocumentInteractionController,
  hitTestProjection,
  createDocumentInteractionState,
  createDocumentRenderer,
  fulfillScrollIntoViewRequests,
  type CreateDocumentRendererOptions,
  type DocumentInteractionController,
  type DocumentInteractionState,
  type DocumentRenderer,
  type PointerInput,
  type RenderFrame,
  type RenderViewport,
  type WheelInput,
} from "@zavx0z/immersive-renderer-html"
import {
  RendererWebGpuBackend,
  type RendererWebGpuBackendOptions,
} from "@zavx0z/immersive-webgpu"
import RendererWebGpuScreenOverlay, {type ImmersiveRendererScreenOverlay} from "@zavx0z/immersive-renderer-screen-overlay"

export type CreateDocumentOverlayRuntimeOptions = Readonly<{
  projectClientPoint?: CreateDocumentRendererOptions["projectClientPoint"]
  document: Document
  root: Node
  styleSheets: readonly string[]
  font: TrueTypeFont
  fontFaces?: readonly RendererFontFace[] | undefined
  measureImage?: (src: string, changed: () => void, signal?: AbortSignal) => RenderImageSize | null
  viewport: RenderViewport
  distance?: number
  invalidateGeometry(geometry: BufferGeometry): void
  requestFrame(): void
  requestPresentation(): void
  interactionState?: DocumentInteractionState
  tooltipDelayMs?: number
  caretVisible?: () => boolean
}>

export type DocumentOverlayRuntimeFrameSubscriber = (frame: RenderFrame) => void

/** Caller-owned semantic document projected into one camera-locked overlay. */
export type DocumentOverlayRuntime = Readonly<{
  document: Document
  root: Node
  styleSheets: readonly string[]
  font: TrueTypeFont
  renderer: DocumentRenderer
  interaction: DocumentInteractionController
  interactionState: DocumentInteractionState
  backend: RendererWebGpuBackend
  overlay: RendererWebGpuScreenOverlay
  frame: RenderFrame
  viewport: RenderViewport
  disposed: boolean
  flush(): RenderFrame
  resize(viewport: RenderViewport): RenderFrame
  updateForViewPoint(viewPoint: ViewPoint): void
  pointerMove(input: PointerInput): Element | null
  pointerDown(input: PointerInput): Element | null
  pointerUp(input: PointerInput): Element | null
  pointerCancel(input: PointerInput): void
  wheel(input: WheelInput): Element | null
  subscribe(subscriber: DocumentOverlayRuntimeFrameSubscriber): () => void
  dispose(): void
}>

/** Internal exact owner seams for GPU-independent lifecycle tests. */
export type DocumentOverlayRuntimeSeams = Readonly<{
  createBackend(options: RendererWebGpuBackendOptions): RendererWebGpuBackend
  createOverlay(options: ImmersiveRendererScreenOverlay.Input): RendererWebGpuScreenOverlay
  createDocumentRenderer(options: CreateDocumentRendererOptions): DocumentRenderer
  createInteraction(options: Readonly<{
    document: Document
    interactionState: DocumentInteractionState
    tooltipDelayMs: number
    caretVisible?: () => boolean
    textMeasurer: NonNullable<CreateDocumentRendererOptions["textMeasurer"]>
    hitTest: typeof hitTestProjection
  }>): DocumentInteractionController
  now(): number
}>

const defaultSeams = (): DocumentOverlayRuntimeSeams => Object.freeze({
  createBackend: (options) => new RendererWebGpuBackend(options),
  createOverlay: (options) => new RendererWebGpuScreenOverlay(options),
  createDocumentRenderer,
  createInteraction: (options) => createDocumentInteractionController(options),
  now: () => performance.now(),
})

/** Creates one semantic screen overlay without allocating canvas or Engine hosts. */
export function createDocumentOverlayRuntime(
  options: CreateDocumentOverlayRuntimeOptions,
): DocumentOverlayRuntime {
  return createDocumentOverlayRuntimeWithSeams(options, defaultSeams())
}

/** Internal exact-seam constructor for lifecycle and routing tests. */
export function createDocumentOverlayRuntimeWithSeams(
  options: CreateDocumentOverlayRuntimeOptions,
  seams: DocumentOverlayRuntimeSeams,
): DocumentOverlayRuntime {
  validateOptions(options)
  validateSeams(seams)
  const styleSheets = Object.freeze([...options.styleSheets])
  const tooltipDelayMs = finiteNonNegative(options.tooltipDelayMs ?? 500, "tooltipDelayMs")
  if (
    options.interactionState !== undefined &&
    options.interactionState.document !== options.document
  ) throw new TypeError("interactionState belongs to another Document")
  const interactionState = options.interactionState ?? createDocumentInteractionState(options.document)
  let requestBackendPresentation = (): void => {}
  let backend: RendererWebGpuBackend | null = null
  let textMeasurer: NonNullable<CreateDocumentRendererOptions["textMeasurer"]> | null = null
  let overlay: RendererWebGpuScreenOverlay | null = null
  let renderer: DocumentRenderer | null = null
  let interaction: DocumentInteractionController | null = null
  let currentFrame: RenderFrame | null = null
  let unsubscribeMutations = (): void => {}
  let unsubscribeStateChanges = (): void => {}
  let unsubscribeTextHighlights = (): void => {}
  let unsubscribeScrollIntoView = (): void => {}
  let unsubscribeVideo = (): void => {}
  let unsubscribeAuthorStyleSheets = (): void => {}
  let unsubscribeCompiledStyleSheets = (): void => {}
  let disposed = false
  let requestVersion = 0
  const subscribers = new Set<DocumentOverlayRuntimeFrameSubscriber>()

  const requestFrame = (): void => {
    if (disposed) return
    requestVersion += 1
    options.requestFrame()
  }
  const requestFrameUnlessSignaled = (version: number): void => {
    if (requestVersion === version) requestFrame()
  }

  let imageSizeChanged = (): void => {}
  const onImageSizeChanged = (): void => imageSizeChanged()
  const imageMeasurer = options.measureImage === undefined ? undefined : {
    measureImage: (src: string, signal?: AbortSignal) => options.measureImage!(src, onImageSizeChanged, signal),
  }
  const cleanupOwners = (): void => {
    requestBackendPresentation = (): void => {}
    unsubscribeMutations()
    unsubscribeStateChanges()
    unsubscribeTextHighlights()
    unsubscribeScrollIntoView()
    clearDocumentScrollIntoViewRequests(options.document, options.root)
    options.document.removeEventListener("selectionchange", requestFrame)
    unsubscribeVideo()
    unsubscribeAuthorStyleSheets()
    unsubscribeCompiledStyleSheets()
    unsubscribeMutations = () => {}
    unsubscribeStateChanges = () => {}
    unsubscribeTextHighlights = () => {}
    unsubscribeAuthorStyleSheets = () => {}
    unsubscribeCompiledStyleSheets = () => {}
    interaction?.dispose()
    renderer?.dispose()
    backend?.dispose()
  }

  try {
    backend = seams.createBackend({
      font: options.font,
      ...(options.fontFaces === undefined ? {} : {fontFaces: options.fontFaces}),
      invalidateGeometry: options.invalidateGeometry,
      requestPresentation: () => requestBackendPresentation(),
    })
    textMeasurer = backend.textMeasurer ?? null
    if (textMeasurer === null) throw new Error("Document overlay font has no text measurer")
    overlay = seams.createOverlay({
      content: backend.root,
      viewport: options.viewport,
      ...(options.distance === undefined ? {} : {distance: options.distance}),
    })
    renderer = seams.createDocumentRenderer({
      projectClientPoint: options.projectClientPoint,
      document: options.document,
      root: options.root,
      viewport: options.viewport,
      styleSheets,
      interactionState,
      textMeasurer,
      ...(imageMeasurer === undefined ? {} : {imageMeasurer}),
    })
    interaction = seams.createInteraction({
      hitTest: hitTestProjection,
      document: options.document,
      interactionState,
      tooltipDelayMs,
      ...(options.caretVisible === undefined ? {} : {caretVisible: options.caretVisible}),
      textMeasurer,
    })
    requestBackendPresentation = (): void => {
      if (!disposed) options.requestPresentation()
    }
    unsubscribeMutations = options.document.subscribeMutations(batch => {
      if (mutationAffectsProjection(batch, options.root, interactionState)) requestFrame()
    })
    unsubscribeStateChanges = options.document.subscribeStateChanges(batch => {
      if (stateAffectsProjection(batch, options.root)) requestFrame()
    })
    options.document.addEventListener("selectionchange", requestFrame)
    unsubscribeTextHighlights = subscribeDocumentTextHighlights(options.document, requestFrame)
    unsubscribeScrollIntoView = subscribeDocumentScrollIntoViewRequests(options.document, request => {
      if (options.root.contains(request.target)) requestFrame()
    })
    unsubscribeVideo = subscribeDocumentVideoChanges(options.document, video => {
      if (options.root.contains(video)) requestFrame()
    })
    unsubscribeAuthorStyleSheets = subscribeDocumentAuthorStyleSheets(options.document, requestFrame)
    unsubscribeCompiledStyleSheets = subscribeDocumentCompiledStyleSheets(options.document, requestFrame)
  } catch (error) {
    cleanupOwners()
    throw error
  }

  const requiredBackend = backend
  const requiredOverlay = overlay
  const requiredRenderer = renderer
  const requiredInteraction = interaction
  if (
    requiredBackend === null ||
    textMeasurer === null ||
    requiredOverlay === null ||
    requiredRenderer === null ||
    requiredInteraction === null
  ) throw new Error("Document overlay runtime owners were not created")
  imageSizeChanged = () => {
    if (disposed) return
    requiredRenderer.invalidate(requiredRenderer.root)
    requestFrame()
  }

  const flush = (): RenderFrame => {
    assertActive(disposed)
    const frame = requiredInteraction.composeFrame(fulfillScrollIntoViewRequests(requiredRenderer), seams.now())
    requiredBackend.applyFrame(frame)
    currentFrame = frame
    for (const subscriber of [...subscribers]) subscriber(frame)
    if (!disposed) options.requestPresentation()
    return frame
  }

  const resize = (viewport: RenderViewport): RenderFrame => {
    assertActive(disposed)
    validateViewport(viewport)
    requiredOverlay.resize(viewport)
    requiredRenderer.resize(viewport)
    return flush()
  }

  const subscribe = (subscriber: DocumentOverlayRuntimeFrameSubscriber): (() => void) => {
    assertActive(disposed)
    if (typeof subscriber !== "function") throw new TypeError("Frame subscriber must be a function")
    subscribers.add(subscriber)
    if (currentFrame !== null) subscriber(currentFrame)
    return () => subscribers.delete(subscriber)
  }

  const runtime: DocumentOverlayRuntime = Object.freeze({
    document: options.document,
    root: options.root,
    styleSheets,
    font: options.font,
    ...(options.fontFaces === undefined ? {} : {fontFaces: options.fontFaces}),
    get renderer() { return requiredRenderer },
    interaction: requiredInteraction,
    interactionState,
    backend: requiredBackend,
    overlay: requiredOverlay,
    get frame() {
      if (currentFrame === null) throw new Error("Document overlay runtime has not flushed")
      return currentFrame
    },
    get viewport() { return requiredOverlay.viewport },
    get disposed() { return disposed },
    flush,
    resize,
    updateForViewPoint(viewPoint) {
      assertActive(disposed)
      requiredOverlay.updateForViewPoint(viewPoint)
    },
    pointerMove(input) {
      assertActive(disposed)
      const version = requestVersion
      const target = requiredInteraction.pointerMove(requiredRenderer.flush(), input)
      requestFrameUnlessSignaled(version)
      return target
    },
    pointerDown(input) {
      assertActive(disposed)
      const version = requestVersion
      const target = requiredInteraction.pointerDown(requiredRenderer.flush(), input)
      requestFrameUnlessSignaled(version)
      return target
    },
    pointerUp(input) {
      assertActive(disposed)
      const version = requestVersion
      const target = requiredInteraction.pointerUp(requiredRenderer.flush(), input)
      requestFrameUnlessSignaled(version)
      return target
    },
    pointerCancel(input) {
      assertActive(disposed)
      const version = requestVersion
      requiredInteraction.pointerCancel(requiredRenderer.flush(), input)
      requestFrameUnlessSignaled(version)
    },
    wheel(input) {
      assertActive(disposed)
      const version = requestVersion
      const target = requiredInteraction.wheel(requiredRenderer.flush(), input)
      requestFrameUnlessSignaled(version)
      return target
    },
    subscribe,
    dispose() {
      if (disposed) return
      disposed = true
      subscribers.clear()
      cleanupOwners()
    },
  })

  try {
    flush()
    return runtime
  } catch (error) {
    runtime.dispose()
    throw error
  }
}

const validateOptions = (options: CreateDocumentOverlayRuntimeOptions): void => {
  if (options === null || typeof options !== "object") throw new TypeError("Runtime options are required")
  if (options.document === null || typeof options.document !== "object") {
    throw new TypeError("document must be an @zavx0z/immersive-dom Document")
  }
  if (options.root === null || typeof options.root !== "object") {
    throw new TypeError("root must be an @zavx0z/immersive-dom Node")
  }
  if (options.root !== options.document && options.root.ownerDocument !== options.document) {
    throw new Error("root belongs to another Document")
  }
  if (!Array.isArray(options.styleSheets) || options.styleSheets.some((sheet) => typeof sheet !== "string")) {
    throw new TypeError("styleSheets must be an array of CSS strings")
  }
  if (options.font === null || typeof options.font !== "object") {
    throw new TypeError("font is required and must be a resolved TrueTypeFont")
  }
  validateViewport(options.viewport)
  if (options.distance !== undefined) finitePositive(options.distance, "distance")
  if (typeof options.invalidateGeometry !== "function") throw new TypeError("invalidateGeometry must be a function")
  if (typeof options.requestFrame !== "function") throw new TypeError("requestFrame must be a function")
  if (typeof options.requestPresentation !== "function") throw new TypeError("requestPresentation must be a function")
}

const validateSeams = (seams: DocumentOverlayRuntimeSeams): void => {
  if (seams === null || typeof seams !== "object") throw new TypeError("Runtime seams are required")
  for (const name of [
    "createBackend",
    "createOverlay",
    "createDocumentRenderer",
    "createInteraction",
    "now",
  ] as const) {
    if (typeof seams[name] !== "function") throw new TypeError(`Runtime seam ${name} must be a function`)
  }
}

const validateViewport = (viewport: RenderViewport): void => {
  if (
    viewport === null ||
    typeof viewport !== "object" ||
    !Number.isFinite(viewport.width) ||
    !Number.isFinite(viewport.height) ||
    viewport.width < 0 ||
    viewport.height < 0
  ) throw new RangeError("viewport must be finite and non-negative")
}

const finiteNonNegative = (value: number, label: string): number => {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`${label} must be finite and non-negative`)
  return value
}

const finitePositive = (value: number, label: string): number => {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${label} must be finite and positive`)
  return value
}

const assertActive = (disposed: boolean): void => {
  if (disposed) throw new Error("Document overlay runtime is disposed")
}
