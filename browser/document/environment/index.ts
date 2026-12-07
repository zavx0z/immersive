/**
State, общий frame loop и clipboard подключённого semantic Document.
Тот же объект используется Browser lifecycle и скомпилированными frame hooks.

@packageDocumentation
*/
import type {Document} from "@zavx0z/immersive-dom"
import type {SpaceElement} from "@zavx0z/immersive-dom/space"
import type {ViewPointElement} from "@zavx0z/immersive-dom/viewpoint"
import createDocumentClipboardController from "@zavx0z/immersive-browser-document-environment-clipboard"
import type {ImmersiveBrowserDocumentEnvironment} from "./contract"
export type {ImmersiveBrowserDocumentEnvironment} from "./contract"

type RootEnvironment = ImmersiveBrowserDocumentEnvironment.Output
type RootSize = ImmersiveBrowserDocumentEnvironment.Input[1]
type FrameLoop = ImmersiveBrowserDocumentEnvironment.Input[2]
type RootState = ReturnType<RootEnvironment["read"]>
type FrameCallback = Parameters<RootEnvironment["subscribeFrame"]>[0]
type FrameState = Parameters<FrameCallback>[0]

const environments = new WeakMap<Document, RootEnvironment>()

/** Возвращает подключение того же Document для адаптеров авторства, не создавая новое. */
function documentEnvironment(document: Document): RootEnvironment | null {
  return environments.get(document) ?? null
}

function createRootEnvironment(document: Document, size: RootSize, frameloop: FrameLoop): RootEnvironment {
  let request = () => {}
  let disposed = false
  let previousTime: number | null = null
  let pending = false
  let inFrame = false
  const listeners = new Set<() => void>()
  const frames = new Set<FrameCallback>()
  const invalidate = () => {
    if (disposed) return
    pending = true
    if (!inFrame) request()
  }
  const clipboard = createDocumentClipboardController(document, {requestFrame: invalidate})
  let state: RootState = Object.freeze({document, size: Object.freeze({...size}), frameloop, clipboard, invalidate})
  const environment = Object.freeze({
    read: () => state,
    pendingFrame: () => pending,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    subscribeFrame(listener: FrameCallback) {
      frames.add(listener)
      return () => { frames.delete(listener) }
    },
    connect(requestFrame: () => void) {
      request = requestFrame
      if (pending) request()
    },
    setFrameloop(frameloop: FrameLoop) {
      if (disposed || state.frameloop === frameloop) return
      state = Object.freeze({...state, frameloop})
      for (const listener of listeners) listener()
      invalidate()
    },
    resize(size: RootSize) {
      const previous = state.size
      if (disposed || previous.width === size.width && previous.height === size.height &&
        previous.left === size.left && previous.top === size.top && previous.dpr === size.dpr) return
      state = Object.freeze({...state, size: Object.freeze({...size})})
      for (const listener of listeners) listener()
    },
    frame(space: SpaceElement, viewPoint: ViewPointElement, now: number) {
      pending = false
      const delta = previousTime === null ? 0 : Math.max(0, (now - previousTime) / 1000)
      previousTime = now
      const frame: FrameState = {...state, space, viewPoint}
      inFrame = true
      try {
        document.transaction(() => {
          for (const listener of frames) listener(frame, delta)
        })
      } finally {
        inFrame = false
      }
      return delta
    },
    dispose() {
      disposed = true
      listeners.clear()
      frames.clear()
      clipboard.dispose()
      if (environments.get(document) === environment) environments.delete(document)
      request = () => {}
    },
  })
  environments.set(document, environment)
  return environment
}

/** Создаёт environment; forDocument читает тот же объект для скомпилированных hooks. */
export default Object.assign(createRootEnvironment, {forDocument: documentEnvironment})
