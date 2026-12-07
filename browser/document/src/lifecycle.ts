import {createDocumentNavigationHost} from "./navigation.ts"
import {createDocument} from "@zavx0z/immersive-dom"
import {createSpaceElementFactories, readSpaceTree} from "@zavx0z/immersive-space"
import type {TrueTypeFont} from "@zavx0z/immersive-engine"
import {createAttachedRoot, type RootRuntimeFactory} from "./attach.ts"
import type {Root as Presentation} from "../contract/presentation.ts"
import createRootEnvironment from "@zavx0z/immersive-browser-document-environment"
import {claimBrowserPresentationHost} from "./presentation-host.ts"
import {createApplicationStyleSheets} from "./application-stylesheets.ts"

import type {ImmersiveBrowserDocument} from "../contract"

type DocumentRoot = ImmersiveBrowserDocument.Output
type DocumentRootOptions = NonNullable<ImmersiveBrowserDocument.Input[1]>
type CreateContent = NonNullable<ImmersiveBrowserDocument.Input[2]>["content"]

/** Internal seams used by lifecycle tests; not exported from the package entry. */
export function createDocumentRootWithSeams(
  canvas: HTMLCanvasElement,
  options: DocumentRootOptions,
  seams: {
    loadFont(): Promise<TrueTypeFont>
    createRuntime: RootRuntimeFactory
    createStyleSheets: typeof createApplicationStyleSheets
  },
  createContent?: CreateContent,
): DocumentRoot {
  if (!canvas || typeof canvas.getContext !== "function" || typeof canvas.getBoundingClientRect !== "function") {
    throw new TypeError("createRoot expects a native Canvas")
  }
  if (options.pixelRatio !== undefined && (!Number.isFinite(options.pixelRatio) || options.pixelRatio <= 0)) {
    throw new TypeError("pixelRatio must be positive and finite")
  }
  const rect = canvas.getBoundingClientRect()
  const claim = claimBrowserPresentationHost(canvas)
  const document = createDocument({elementFactories: createSpaceElementFactories()})
  const html = document.createElement("html")
  const body = document.createElement("body")
  const head = document.createElement("head")
  html.append(head, body)
  document.append(html)
  const environment = createRootEnvironment(document, {
    width: Math.max(1, Math.round(rect.width)), height: Math.max(1, Math.round(rect.height)),
    left: rect.left ?? 0, top: rect.top ?? 0,
    dpr: options.pixelRatio ?? canvas.ownerDocument?.defaultView?.devicePixelRatio ?? 1,
  }, "demand")
  const navigation = createDocumentNavigationHost(document, canvas.ownerDocument)
  let content: ReturnType<NonNullable<CreateContent>> | undefined
  try {
    content = createContent?.(document)
  } catch (error) {
    // У вызывающего ещё нет root для unmount. Сохраняем исходную ошибку setup.
    for (const release of [navigation.dispose, () => body.replaceChildren(), () => head.replaceChildren(), environment.dispose, claim.release]) {
      try { release() } catch { /* Освобождение последующих ресурсов должно продолжиться. */ }
    }
    throw error
  }
  let active = true
  let updating = false
  let scheduled = false
  let driving = false
  let preparingPresentation = false
  let pending = false
  let presentation: Presentation | null = null
  let font: TrueTypeFont | null = null
  let revision = 0
  const waiters = new Set<{resolve(value: Presentation): void; reject(error: Error): void}>()
  const newReady = () => {
    const promise = new Promise<Presentation>((resolve, reject) => { waiters.add({resolve, reject}) })
    void promise.catch(() => {})
    return promise
  }
  let ready = newReady()
  const resolveReady = (value: Presentation) => {
    for (const waiter of waiters) waiter.resolve(value)
    waiters.clear()
  }
  const rejectReady = (error: Error) => {
    for (const waiter of waiters) waiter.reject(error)
    waiters.clear()
  }
  const reported = new WeakSet<Error>()
  const report = (error: Error) => {
    if (!active || reported.has(error)) return
    reported.add(error)
    if (options.onUncaughtError) options.onUncaughtError(error)
    else console.error(error)
  }
  const styles = seams.createStyleSheets(canvas, document, report)

  const drive = async () => {
    scheduled = false
    if (!active || driving) return
    driving = true
    try {
      while (active && pending) {
        pending = false
        const currentRevision = revision
        updating = true
        let hasContent = true
        try {
          hasContent = content?.commit() ?? true
          content?.flush()
        } finally { updating = false }
        if (!hasContent) {
          presentation?.unmount()
          presentation = null
          environment.connect(() => {})
          rejectReady(new Error("The Browser root has no rendered application"))
          continue
        }
        const tree = readSpaceTree(document)
        environment.setFrameloop(tree.space.frameloop)
        styles.refresh()
        await styles.whenReady()
        if (!active) return
        font ??= await seams.loadFont()
        if (!active) return
        if (currentRevision !== revision) continue
        if (presentation && (presentation.space !== tree.space || presentation.viewPoint !== tree.viewPoint)) {
          presentation.unmount()
          presentation = null
        }
        if (!presentation) {
          preparingPresentation = true
          try {
            presentation = await createAttachedRoot({
              canvas,
              font,
              ...(options.pixelRatio === undefined ? {} : {pixelRatio: options.pixelRatio}),
            },
              document, content ?? null, environment, {release() {}}, seams.createRuntime, undefined,
              {active: () => active, updating: () => updating})
          } finally { preparingPresentation = false }
          if (!active) {
            presentation.unmount()
            presentation = null
            return
          }
        } else {
          presentation.render()
        }
        if (currentRevision === revision) {
          const current = presentation
          resolveReady(Object.freeze({
            ...current,
            get presentedFrame() { return current.presentedFrame },
            get disposed() { return current.disposed },
            unmount: root.unmount,
          }))
        }
      }
    } catch (error) {
      const normalized = error instanceof Error ? error : new Error(String(error))
      rejectReady(normalized)
      report(normalized)
    } finally {
      driving = false
      if (!active) claim.release()
      if (active && pending) schedule()
    }
  }
  const schedule = () => {
    if (scheduled || driving || !active) return
    scheduled = true
    queueMicrotask(() => { void drive() })
  }
  const root: DocumentRoot = Object.freeze({
    document,
    whenReady() {
      if (!active) return Promise.reject(new Error("Browser root was unmounted"))
      return ready
    },
    render() {
      if (!active) throw new Error("Cannot update an unmounted root")
      pending = true
      revision++
      ready = newReady()
      schedule()
    },
    unmount() {
      if (!active) return
      active = false
      navigation.dispose()
      pending = false
      rejectReady(new Error("Browser root was unmounted"))
      try { styles.dispose() } finally {
        updating = true
        try {
          content?.unmount()
          body.replaceChildren()
          document.querySelector("head")?.replaceChildren()
        } finally {
          updating = false
          try { presentation?.unmount() } finally {
            presentation = null
            environment.dispose()
            if (!preparingPresentation) claim.release()
          }
        }
      }
    },
  })
  return root
}
