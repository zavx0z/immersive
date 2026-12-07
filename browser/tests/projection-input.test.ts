import {readSpatialHit} from "@zavx0z/immersive-space"
import {afterEach, expect, test} from "bun:test"
import {acquireDocumentAuthorStyleSheetOwner, createDocument, DragEvent, KeyboardEvent as SemanticKeyboardEvent, type DataTransfer, type HTMLElement} from "@zavx0z/immersive-dom"
import {Object3D, Raycaster, Space, TrueTypeFont, Vector3, ViewPoint} from "@zavx0z/immersive-engine"
import type {RenderComposition, Renderer, RenderOverlay} from "@zavx0z/immersive-webgpu"
import {createDocumentOverlayRuntime} from "../document/src/overlay-runtime.ts"
import {createDocumentPlaneRuntime} from "../document/src/plane-runtime.ts"
import type {DocumentNativeInputHost} from "../document/src/native-input-host.ts"
import {createDocumentSpaceRuntimeWithSeams, type DocumentSpaceRuntime, type CreateDocumentSpaceRuntimeOptions} from "../document/src/space-runtime.ts"

const runtimes: DocumentSpaceRuntime[] = []
afterEach(() => {
  for (const runtime of runtimes.splice(0)) runtime.dispose()
})

// Only GPU submission, native text proxies and scheduling are substituted.
// CPU layout, hit testing, projection geometry, dispatch and scrolling are real.
const fixture = async (readImageSize?: Renderer["readImageSize"], styleSheets: readonly string[] = [], clientRect = {left: 0, top: 0, width: 200, height: 200}, initialCursor = "", timers?: {setTimer(callback: () => void, delay: number): unknown; clearTimer(handle: unknown): void}, pickSpatial?: CreateDocumentSpaceRuntimeOptions["pickSpatial"], requested?: () => void) => {
  const document = createDocument()
  const root = document.createElement("div")
  document.append(root)
  const listeners = new Map<string, EventListenerOrEventListenerObject>()
  const captured = new Set<number>()
  const nativeDocument = Object.assign(new EventTarget(), {
    fullscreenEnabled: true,
    fullscreenElement: null as HTMLCanvasElement | null,
    async exitFullscreen() {
      nativeDocument.fullscreenElement = null
      nativeDocument.dispatchEvent(new Event("fullscreenchange"))
    },
  })
  const canvas = {
    ownerDocument: nativeDocument,
    async requestFullscreen() {
      nativeDocument.fullscreenElement = canvas
      nativeDocument.dispatchEvent(new Event("fullscreenchange"))
    },
    width: 200,
    height: 200,
    style: {touchAction: "auto", cursor: initialCursor},
    getBoundingClientRect: () => clientRect,
    addEventListener(type: string, listener: EventListenerOrEventListenerObject) { listeners.set(type, listener) },
    removeEventListener(type: string) { listeners.delete(type) },
    setPointerCapture(id: number) { captured.add(id) },
    releasePointerCapture(id: number) { captured.delete(id) },
    hasPointerCapture(id: number) { return captured.has(id) },
  } as unknown as HTMLCanvasElement
  const camera = new ViewPoint({position: {x: 0, y: -100, z: 0}, fov: Math.PI / 2, far: 2000})
  camera.update()
  const cameraInputs: string[] = []
  camera.pan = () => { cameraInputs.push("pan") }
  camera.orbit = () => { cameraInputs.push("orbit") }
  camera.zoom = () => { cameraInputs.push("zoom") }
  const font = {
    unitsPerEm: 1000,
    ascent: 800,
    descent: 200,
    mapCharToGlyph: () => 0,
    getGlyphOutline: () => ({points: new Float32Array(), onCurve: new Uint8Array(), contours: new Uint16Array()}),
    getHMetric: () => ({advanceWidth: 500, lsb: 0}),
  } as unknown as TrueTypeFont
  const nativeHost = {
    nativeInput: {},
    nativeTextArea: {},
    setActiveRoot() {},
    synchronize() {},
    dispose() {},
  } as unknown as DocumentNativeInputHost
  const engineRenderer = {
    ...(readImageSize === undefined ? {} : {readImageSize}),
    dispose() {}, setPixelRatio() {},
    setSize() {},
    invalidateGeometry() {},
    renderComposition(composition: RenderComposition) {
      const overlays = composition.overlays == null
        ? []
        : Array.isArray(composition.overlays)
          ? composition.overlays
          : [composition.overlays as RenderOverlay]
      for (const overlay of overlays) {
        overlay.updateForViewPoint?.(composition.viewPoint, {updateWorldMatrix: false})
      }
      composition.space.updateWorldMatrix(true, {parents: true})
    },
  } as unknown as Renderer
  const runtime = await createDocumentSpaceRuntimeWithSeams({
    canvas, document, font, styleSheets, cameraGestures: true,
    ...(pickSpatial === undefined ? {} : {pickSpatial}),
  }, {
    createEngineRenderer: () => engineRenderer,
    initializeEngineRenderer: async () => {},
    createSpace: () => new Space(),
    createViewPoint: () => camera,
    createWorldViewPoint: () => camera,
    createRaycaster: () => new Raycaster(),
    createNativeInputHost: () => nativeHost,
    createPlaneRuntime: createDocumentPlaneRuntime,
    createOverlayRuntime: createDocumentOverlayRuntime,
    createResizeObserver: () => ({observe() {}, disconnect() {}}),
    readCanvasRect: () => clientRect,
    devicePixelRatio: () => 1,
    requestFrame: () => { requested?.(); return 1 },
    cancelFrame() {},
    setTimer: timers?.setTimer ?? (() => 1),
    clearTimer: timers?.clearTimer ?? (() => {}),
    now: () => 0,
  })
  runtimes.push(runtime)
  const element = (style: string, parent: HTMLElement = root, tag: "div" | "button" = "div") => {
    const node = document.createElement(tag)
    node.setAttribute("style", style)
    parent.append(node)
    return node
  }
  const projections = new Map<string, HTMLElement>()
  const projection = (kind: "overlay" | "plane", id: string, z = 0) => {
    const node = element("position: relative; width: 200px; height: 200px")
    projections.set(id, node)
    if (kind === "overlay") runtime.addOverlay({root: node})
    else runtime.addPlane({
      root: node, viewport: {width: 200, height: 200}, worldUnitsPerPixel: 1,
      transform: {position: {x: 0, y: -z, z: 0}, quaternion: {x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2}},
    })
    return node
  }
  const emit = (type: string, x: number, y: number, extra: Record<string, unknown> = {}) => {
    let prevented = false
    const event = {
      type,
      clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true,
      button: 0, buttons: type === "pointerdown" ? 1 : 0, pressure: 0, timeStamp: 1,
      deltaX: 0, deltaY: 20, deltaZ: 0, deltaMode: 0,
      ctrlKey: false, shiftKey: false, altKey: false, metaKey: false,
      cancelable: true, preventDefault() { prevented = true }, ...extra,
    } as unknown as Event
    const listener = listeners.get(type)
    if (typeof listener === "function") listener(event)
    else listener?.handleEvent(event)
    return prevented
  }
  const observe = (node: HTMLElement) => {
    const events: string[] = []
    for (const type of ["pointermove", "pointerdown", "pointerup", "pointercancel", "click", "wheel"]) {
      node.addEventListener(type, () => { events.push(type) })
    }
    return events
  }
  return {runtime, canvas, document, captured, cameraInputs, camera, engineRenderer, element, projection, projections, emit, observe}
}

test.each(["overlay", "plane"] as const)("%s title uses the loaded backend font for its background bounds", async kind => {
  const f = await fixture()
  const owner = f.projection(kind, "title-owner")
  const button = f.element("width: 120px; height: 24px", owner, "button")
  button.title = "Immersive"
  const projection = kind === "overlay" ? f.runtime.getOverlay(owner)! : f.runtime.getPlane(owner)!
  const base = projection.flush()
  projection.interaction.pointerMove(base, {clientX: 10, clientY: 10, timeStamp: performance.now() - 501})
  const frame = projection.flush()
  const background = frame.displayList.find(item => item.key === "ua:title-background")
  // This font has 500-unit advances at 1000 units/em: 6 px at the 12 px title size.
  expect(background).toMatchObject({kind: "rect", width: 70, color: "#111827"})
  expect(projection.interaction.tooltip?.lines).toEqual(["Immersive"])
})

test("DOM id остаётся CSS-селектором без замены проекции", async () => {
  const f = await fixture(undefined, ["#before { background: #112233; } #after { background: #445566; }"])
  const owner = f.projection("plane", "style-owner")
  const projection = f.runtime.getPlane(owner)!
  const color = () => projection.frame.displayList.find(item => item.kind === "rect" && item.node === owner)
  owner.id = "before"
  f.runtime.render()
  expect(color()).toMatchObject({color: "#112233"})
  owner.id = "after"
  f.runtime.render()
  expect(color()).toMatchObject({color: "#445566"})
  expect(f.runtime.getPlane(owner)).toBe(projection)
})

test("resizing Display and HUD preserves the Renderer and advances already presented revisions", async () => {
  const f = await fixture()
  for (const kind of ["plane", "overlay"] as const) {
    const root = f.projection(kind, kind)
    root.setAttribute("style", "width:100%;height:100%;overflow:auto")
    const button = f.element("box-sizing:border-box;width:100%;height:40px", root, "button")
    f.runtime.render()
    button.textContent = "second frame"
    f.runtime.render()
    const projection = kind === "plane" ? f.runtime.getPlane(f.projections.get(kind)!)! : f.runtime.getOverlay(f.projections.get(kind)!)!
    const renderer = projection.renderer
    let revision = projection.frame.revision
    expect(revision).toBeGreaterThan(1)
    for (const width of [160, 240, 120]) {
      const frame = projection.resize({width, height: 180})
      expect(projection.renderer === renderer).toBe(true)
      expect(frame.revision).toBeGreaterThan(revision)
      expect(frame.viewport).toEqual({width, height: 180})
      expect(frame.boxByNode.get(button)?.width).toBe(width)
      expect(button.parentElement === root).toBe(true)
      revision = frame.revision
    }
  }
})

test("wheel plus stationary-pointer hover does not leave an unstyled projection dirty", async () => {
  const f = await fixture()
  const display = f.projection("plane", "scroll-hover")
  display.setAttribute("style", "width:200px;height:200px;overflow:auto")
  for (let index = 0; index < 20; index++) {
    const row = f.element("width:200px;height:40px;line-height:20px", display)
    const span = f.document.createElement("span")
    span.textContent = `Row ${index}`
    row.append(span)
  }
  f.runtime.render()
  f.emit("pointermove", 40, 15)
  f.runtime.render()
  const projection = f.runtime.getPlane(f.projections.get("scroll-hover")!)!
  for (let step = 0; step < 8; step++) {
    f.emit("wheel", 40, 15, {deltaY:40})
    f.runtime.render()
    expect(projection.renderer.flush() === projection.frame).toBe(true)
  }
  expect(display.scrollTop).toBe(320)
})

test("decoded image dimensions invalidate both HUD and Display layout", async () => {
  let ready = false
  const waiting = new Set<() => void>()
  const f = await fixture((_src, changed) => {
    if (ready) return {width: 640, height: 360}
    waiting.add(changed)
    return null
  })
  for (const kind of ["overlay", "plane"] as const) {
    const root = f.projection(kind, kind)
    const image = f.document.createElement("img")
    image.src = "fixture.gif"
    image.width = 100
    root.append(image)
  }
  f.runtime.render()
  expect(waiting.size).toBe(2)
  ready = true
  for (const changed of waiting) changed()
  f.runtime.render()
  for (const projection of [f.runtime.getOverlay(f.projections.get("overlay")!), f.runtime.getPlane(f.projections.get("plane")!)]) {
    const image = projection!.root.firstChild!
    expect(projection!.frame!.boxByNode.get(image)).toMatchObject({width: 100, height: 56.25})
  }
})

test("image sizing signal проходит Space composition и освобождается только у удалённого HUD/Display img", async () => {
  const signals = new Map<string, AbortSignal>()
  const f = await fixture((src, _changed, signal) => {
    expect(signal).toBeDefined()
    signals.set(src, signal!)
    return null
  })
  const images = []
  for (const kind of ["overlay", "plane"] as const) {
    const owner = f.projection(kind, `signal-${kind}`)
    const image = f.document.createElement("img")
    image.src = `pending-${kind}.png`
    image.width = 100
    owner.append(image)
    images.push(image)
  }
  f.runtime.render()
  expect(signals.size).toBe(2)
  const hudSignal = signals.get("pending-overlay.png")
  const displaySignal = signals.get("pending-plane.png")
  images[0]!.remove()
  expect(hudSignal!.aborted).toBeTrue()
  expect(displaySignal!.aborted).toBeFalse()
  f.runtime.dispose()
  expect(displaySignal!.aborted).toBeTrue()
})

test("[BRW-002] пустой HUD пропускает hover, click и wheel к Display", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const scroll = f.element("width: 100px; height: 100px; overflow: auto", display)
  f.element("width: 100px; height: 300px; background: #333", scroll)
  const hud = f.projection("overlay", "hud")
  f.element("width: 200px; height: 200px; border: 1px solid #555; box-sizing: border-box", hud)
  const events = f.observe(scroll)
  f.runtime.render()
  f.emit("pointermove", 40, 40)
  expect(f.runtime.hoveredPlaneRoot).toBe(f.projections.get("display")!)
  expect(f.runtime.hoveredOverlayRoot).toBeNull()
  f.emit("pointerdown", 40, 40)
  f.emit("pointerup", 40, 40)
  expect(f.emit("wheel", 40, 40)).toBe(true)
  expect(scroll.scrollTop).toBe(20)
  expect(events).toEqual(["pointermove", "pointerdown", "pointerup", "click", "wheel"])
  expect(f.cameraInputs).toEqual([])
})

test("[BRW-002] панель HUD перекрывает Display даже без интерактивных контролов", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const lower = f.element("width: 100px; height: 100px; background: #111", display)
  const hud = f.projection("overlay", "hud")
  const panel = f.element("width: 50px; height: 50px; background: #333", hud)
  const lowerEvents = f.observe(lower)
  const hudEvents = f.observe(panel)
  f.runtime.render()
  for (const type of ["pointermove", "pointerdown", "pointerup", "wheel"]) f.emit(type, 20, 20)
  expect(hudEvents).toEqual(["pointermove", "pointerdown", "pointerup", "click", "wheel"])
  expect(lowerEvents).toEqual([])
  f.emit("pointermove", 70, 70)
  expect(f.runtime.hoveredPlaneRoot).toBe(f.projections.get("display")!)
  expect(f.runtime.hoveredOverlayRoot).toBeNull()
  expect(lowerEvents).toEqual(["pointermove"])
})

test("[BRW-002] пустой ближний Display пропускает ввод к содержимому дальнего", async () => {
  const f = await fixture()
  const back = f.projection("plane", "back")
  const button = f.element("width: 100px; height: 100px", back, "button")
  const front = f.projection("plane", "front", 10)
  f.element("width: 30px; height: 30px; background: #333", front)
  const events = f.observe(button)
  f.runtime.render()
  f.emit("pointermove", 70, 70)
  f.emit("pointerdown", 70, 70)
  f.emit("pointerup", 70, 70)
  expect(f.runtime.hoveredPlaneRoot).toBe(f.projections.get("back")!)
  expect(events).toContain("click")
  f.emit("pointermove", 10, 10)
  expect(f.runtime.hoveredPlaneRoot).toBe(f.projections.get("front")!)
})

test("[BRW-002] захват HUD сохраняется при выходе за элемент и отменяется при удалении проекции", async () => {
  const f = await fixture()
  const hud = f.projection("overlay", "hud")
  const panel = f.element("width: 40px; height: 40px; background: #333", hud)
  panel.addEventListener("pointerdown", event => panel.setPointerCapture((event as unknown as {pointerId: number}).pointerId))
  const events = f.observe(panel)
  f.runtime.render()
  f.emit("pointerdown", 20, 20)
  const held = f.runtime.getOverlay(hud)
  hud.id = "renamed-during-capture"
  f.runtime.render()
  expect(f.runtime.getOverlay(hud)).toBe(held)
  f.emit("pointermove", 180, 180, {buttons: 1})
  expect(f.runtime.activeOverlayRoot).toBe(f.projections.get("hud")!)
  expect(events).toEqual(["pointerdown", "pointermove"])
  expect(f.cameraInputs).toEqual([])
  f.runtime.removeOverlay(f.projections.get("hud")!)
  expect(events).toContain("pointercancel")
  expect(f.captured.size).toBe(0)
})

test("[BRW-002] прокрученный до конца HUD не отдаёт колесо скрытому Display или камере", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const lower = f.element("width: 100px; height: 100px; background: #111", display)
  const hud = f.projection("overlay", "hud")
  const scroll = f.element("width: 80px; height: 60px; overflow: auto", hud)
  f.element("width: 80px; height: 200px", scroll)
  const events = f.observe(lower)
  f.runtime.render()
  f.emit("wheel", 20, 20, {deltaY: 500})
  expect(scroll.scrollTop).toBe(140)
  f.emit("wheel", 20, 20, {deltaY: 100})
  expect(scroll.scrollTop).toBe(140)
  expect(events).toEqual([])
  expect(f.cameraInputs).toEqual([])
})

test("[BRW-002] свободное место HUD и Display пропускает ввод к Space", async () => {
  const f = await fixture()
  f.projection("overlay", "hud")
  f.projection("plane", "display")
  let doubleClicks = 0
  const world = new Space()
  f.runtime.addWorld({
    space: world, viewport: {x: 100, y: 100, width: 100, height: 100},
    viewPoint: f.runtime.snapshotViewPoint(), onDoubleClick() { doubleClicks++ },
  })
  f.runtime.render()
  f.emit("pointermove", 150, 150)
  expect(f.runtime.hoveredWorldSpace).toBe(world)
  f.emit("pointerdown", 150, 150)
  f.emit("pointermove", 155, 155, {buttons: 1})
  f.emit("pointerup", 155, 155)
  f.emit("wheel", 150, 150)
  f.emit("dblclick", 150, 150)
  expect(doubleClicks).toBe(1)
  expect(f.cameraInputs).toEqual(["orbit", "pan"])
})

test("[BRW-002] contextmenu и dblclick выбирают тот же элемент и сохраняют bubbling и preventDefault", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const lower = f.element("width: 100px; height: 100px; background: #111", display)
  const hud = f.projection("overlay", "hud")
  const upper = f.element("width: 30px; height: 30px; background: #333", hud)
  const events: unknown[] = []
  for (const type of ["contextmenu", "dblclick"]) {
    display.addEventListener(type, event => {
      events.push([type, event.target])
      event.preventDefault()
    })
    upper.addEventListener(type, event => events.push([type, event.target]))
  }
  f.runtime.render()
  expect(f.emit("contextmenu", 70, 70, {button: 2})).toBe(true)
  expect(f.emit("dblclick", 70, 70, {detail: 2})).toBe(true)
  expect(f.emit("contextmenu", 10, 10, {button: 2})).toBe(false)
  expect(f.emit("dblclick", 10, 10, {detail: 2})).toBe(false)
  expect(events).toEqual([
    ["contextmenu", lower], ["dblclick", lower], ["contextmenu", upper], ["dblclick", upper],
  ])
})

test("[BRW-ATTACH-COORDINATES] Z-up Display преобразует CSS px в мм и обратно в общий client input", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const button = f.element("width: 200px; height: 200px", display, "button")
  const events = f.observe(button)
  f.runtime.updatePlane(f.projections.get("display")!, {worldUnitsPerPixel: 0.5})
  f.runtime.render()
  const plane = f.runtime.getPlane(f.projections.get("display")!)!.plane
  const top = plane.documentPointToWorld({x: 100, y: 0})
  expect(top.x).toBeCloseTo(0)
  expect(top.y).toBeCloseTo(0)
  expect(top.z).toBeCloseTo(50)
  const client = f.runtime.projectPoint(f.projections.get("display")!, {x: 100, y: 100})!
  expect(client.x).toBeCloseTo(100)
  expect(client.y).toBeCloseTo(100)
  f.runtime.dispatchPointer("pointerdown", {clientX: client.x, clientY: client.y})
  f.runtime.dispatchPointer("pointerup", {clientX: client.x, clientY: client.y})
  expect(events).toContain("click")
})

test("projection input uses current transforms without traversing unrelated HUD content", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const button = f.element("position:absolute;left:80px;top:80px;width:40px;height:40px", display, "button")
  const hud = f.projection("overlay", "hud")
  const events = f.observe(button)
  f.runtime.render()
  let unrelatedUpdates = 0
  const unrelated = new Object3D()
  const originalUpdate = unrelated.updateMatrix.bind(unrelated)
  unrelated.updateMatrix = () => {
    unrelatedUpdates += 1
    originalUpdate()
  }
  f.runtime.getOverlay(hud)!.overlay.content.add(unrelated)
  const plane = f.runtime.getPlane(display)!.plane
  plane.position.x = 40

  f.emit("pointerdown", 140, 100)
  f.emit("pointermove", 145, 100, {buttons: 1})
  expect(f.runtime.activePlaneRoot === display).toBe(true)
  f.emit("pointerup", 145, 100)
  f.emit("wheel", 140, 100)
  expect(events).toEqual(["pointerdown", "pointermove", "pointerup", "click", "wheel"])
  expect(f.cameraInputs).toEqual([])
  expect(unrelatedUpdates).toBe(0)
})

test("bounded-world and camera input do not require projection descendant matrices", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const world = new Space()
  let doubleClicks = 0
  f.runtime.addWorld({
    space: world,
    viewport: {x: 100, y: 100, width: 100, height: 100},
    viewPoint: f.runtime.snapshotViewPoint(),
    onDoubleClick() { doubleClicks += 1 },
  })
  f.runtime.render()
  let descendantUpdates = 0
  const descendant = new Object3D()
  descendant.updateMatrix = () => { descendantUpdates += 1 }
  f.runtime.getPlane(display)!.plane.content.add(descendant)

  f.emit("pointermove", 150, 150)
  expect(f.runtime.hoveredWorldSpace).toBe(world)
  f.emit("pointerdown", 150, 150)
  f.emit("pointermove", 155, 155, {buttons: 1})
  f.emit("pointerup", 155, 155)
  f.emit("wheel", 150, 150)
  f.emit("dblclick", 150, 150)
  f.emit("wheel", 20, 20)
  expect(f.cameraInputs).toEqual(["orbit", "pan", "pan"])
  expect(doubleClicks).toBe(1)
  expect(descendantUpdates).toBe(0)
})

test("Browser delegates projection matrix traversal to the composition renderer exactly once", async () => {
  const f = await fixture()
  const display = f.projection("plane", "display")
  const hud = f.projection("overlay", "hud")
  f.runtime.render()
  const planeMarker = new Object3D()
  const overlayMarker = new Object3D()
  f.runtime.getPlane(display)!.plane.content.add(planeMarker)
  f.runtime.getOverlay(hud)!.overlay.content.add(overlayMarker)
  const updates = [0, 0]
  for (const [index, marker] of [planeMarker, overlayMarker].entries()) {
    const update = marker.updateMatrix.bind(marker)
    marker.updateMatrix = () => {
      updates[index] = updates[index]! + 1
      update()
    }
  }
  const renderComposition = f.engineRenderer.renderComposition.bind(f.engineRenderer)
  let presentations = 0
  f.engineRenderer.renderComposition = composition => {
    expect(updates).toEqual([0, 0])
    renderComposition(composition)
    expect(updates).toEqual([1, 1])
    presentations += 1
  }
  f.runtime.subscribeBeforeRender(() => {
    planeMarker.position.x += 10
    overlayMarker.position.x += 20
  })

  for (let index = 1; index <= 2; index += 1) {
    updates.fill(0)
    f.runtime.render()
    expect(planeMarker.modelMatrix.elements[12]).toBe(index * 10)
    expect(overlayMarker.modelMatrix.elements[12]).toBe(index * 20)
  }
  expect(presentations).toBe(2)
})


test("[BRW-CLIENT-RECT] Element rectangles use native client coordinates for HUD and Display without remounting", async () => {
  const f = await fixture(undefined, [], {left: 50, top: 75, width: 400, height: 200})
  const hud = f.projection("overlay", "hud-bounds")
  const display = f.projection("plane", "display-bounds")
  const node = f.element("position:absolute;left:20px;top:30px;width:40px;height:25px;padding:3px;border:2px solid red", hud, "button")
  f.runtime.render()
  const initial = node.getBoundingClientRect()
  expect(initial.x).toBeCloseTo(70)
  expect(initial.y).toBeCloseTo(105)
  expect(initial.width).toBeCloseTo(50)
  expect(initial.height).toBeCloseTo(35)
  f.runtime.updatePlane(display, {worldUnitsPerPixel: 0.5})
  display.append(node)
  const spatial = node.getBoundingClientRect()
  expect(spatial.x).toBeCloseTo(210)
  expect(spatial.y).toBeCloseTo(140)
  expect(spatial.width).toBeCloseTo(25)
  expect(spatial.height).toBeCloseTo(17.5)
  expect(initial.width).toBe(50)
  node.setAttribute("style", "position:absolute;left:20px;top:30px;width:60px;height:25px;padding:0;border:0")
  expect(node.getBoundingClientRect().width).toBeCloseTo(30)
  hud.append(node)
  expect(node.getBoundingClientRect().x).toBeCloseTo(70)
  expect(node.getBoundingClientRect().width).toBeCloseTo(60)
  f.runtime.dispose()
  expect(node.getBoundingClientRect().width).toBe(0)
})


test.each(["overlay", "plane"] as const)("%s передаёт CSS cursor на Canvas для native и программного ввода", async kind => {
  const f = await fixture(undefined, ["button:hover {cursor: ew-resize}"])
  const owner = f.projection(kind, "cursor")
  const button = f.element("width:80px;height:40px;cursor:ns-resize", owner, "button")
  f.runtime.render()
  f.emit("pointermove", 10, 10)
  expect(f.canvas.style.cursor).toBe("ns-resize")
  button.setAttribute("style", "width:80px;height:40px")
  f.runtime.render()
  expect(f.canvas.style.cursor).toBe("ew-resize")
  f.emit("pointerleave", 220, 220)
  expect(f.canvas.style.cursor).toBe("")
  f.runtime.dispatchPointer("pointermove", {clientX: 10, clientY: 10, pointerId: 1})
  expect(f.canvas.style.cursor).toBe("ew-resize")
  f.runtime.dispose()
  expect(f.canvas.style.cursor).toBe("")
})

test.each(["overlay", "plane"] as const)("%s сохраняет cursor resize при capture предка и сбрасывает после выхода", async kind => {
  const f = await fixture(undefined, [], {left: 0, top: 0, width: 200, height: 200}, "crosshair")
  const owner = f.projection(kind, "capture-cursor")
  const handle = f.element("width:80px;height:40px;cursor:nwse-resize", owner, "button")
  handle.addEventListener("pointerdown", event => owner.setPointerCapture((event as unknown as PointerEvent).pointerId))
  f.runtime.render()
  f.emit("pointerdown", 10, 10)
  f.emit("pointermove", 160, 160, {buttons: 1})
  expect(f.canvas.style.cursor).toBe("nwse-resize")
  f.emit("pointerleave", 220, 220, {buttons: 1})
  expect(f.canvas.style.cursor).toBe("nwse-resize")
  handle.setAttribute("style", "width:80px;height:40px;cursor:grabbing")
  f.runtime.render()
  expect(f.canvas.style.cursor).toBe("grabbing")
  f.emit("pointerup", 220, 220)
  expect(f.canvas.style.cursor).toBe("crosshair")
})

test("HUD cursor перекрывает Display, удаление проекции и unmount восстанавливают host", async () => {
  const f = await fixture(undefined, [], {left: 0, top: 0, width: 200, height: 200}, "crosshair")
  const display = f.projection("plane", "display-cursor")
  f.element("width:80px;height:40px;cursor:ew-resize", display, "button")
  const hud = f.projection("overlay", "hud-cursor")
  f.element("width:80px;height:40px;cursor:ns-resize", hud, "button")
  f.runtime.render()
  f.emit("pointermove", 10, 10)
  expect(f.canvas.style.cursor).toBe("ns-resize")
  f.runtime.removeOverlay(hud)
  f.runtime.render()
  expect(f.canvas.style.cursor).toBe("ew-resize")
  f.runtime.dispose()
  expect(f.canvas.style.cursor).toBe("crosshair")
})


test("touch не заменяет курсор мыши, pointercancel завершает курсор жеста", async () => {
  const f = await fixture()
  const hud = f.projection("overlay", "touch-cursor")
  const handle = f.element("width:80px;height:40px;cursor:grab", hud, "button")
  handle.addEventListener("pointerdown", event => hud.setPointerCapture((event as unknown as PointerEvent).pointerId))
  f.runtime.render()
  f.emit("pointermove", 10, 10)
  expect(f.canvas.style.cursor).toBe("grab")
  f.emit("pointermove", 160, 160, {pointerType: "touch", pointerId: 2})
  expect(f.canvas.style.cursor).toBe("grab")
  f.emit("pointerdown", 10, 10)
  f.emit("pointercancel", 10, 10)
  expect(f.canvas.style.cursor).toBe("")
})

const nativeFileTransfer = (files: readonly File[] = []) => ({
  types: ["Files"],
  files: Object.assign([...files], {item: (index: number) => files[index] ?? null}),
  dropEffect: "none",
  effectAllowed: "all",
  getData() { return "" },
})

test.each(["overlay", "plane"] as const)("%s native drag доставляет FileList только в drop и передаёт cancellation/effect", async kind => {
  const f = await fixture()
  const owner = f.projection(kind, "drop-owner")
  const target = f.element("width:80px;height:50px;background:#333", owner)
  const file = new File(["native"], "drop.txt", {type: "text/plain"})
  const native = nativeFileTransfer([file])
  const calls: unknown[] = []
  let retained: DataTransfer | null = null
  let list: DataTransfer["files"] | null = null
  let received: File[] = []
  owner.addEventListener("dragover", event => {
    expect(event instanceof DragEvent).toBe(true)
    const drag = event as DragEvent
    calls.push([drag.type, drag.target, drag.clientX, drag.clientY, [...drag.dataTransfer!.types]])
    expect(drag.dataTransfer!.files.length).toBe(0)
    drag.dataTransfer!.dropEffect = "copy"
    drag.preventDefault()
  })
  owner.addEventListener("drop", event => {
    const drag = event as DragEvent
    calls.push([drag.type, drag.target])
    retained = drag.dataTransfer
    list = retained!.files
    expect(list.item(0)).toBe(file)
    expect(list[0]).toBe(file)
    received = Array.from(list)
    drag.preventDefault()
  })
  f.runtime.render()
  expect(f.emit("dragenter", 20, 20, {dataTransfer: native})).toBe(false)
  expect(f.emit("dragover", 20, 20, {dataTransfer: native})).toBe(true)
  expect(native.dropEffect).toBe("copy")
  expect(f.emit("drop", 20, 20, {dataTransfer: native})).toBe(true)
  expect(calls).toEqual([["dragover", target, 20, 20, ["Files"]], ["drop", target]])
  expect(retained!.files.length).toBe(0)
  expect(list!.item(0)).toBeNull()
  expect(retained!.types).toEqual([])
  expect(received).toEqual([file])
  expect(await received[0]!.text()).toBe("native")
  expect(f.cameraInputs).toEqual([])
})

test("native file drag выбирает содержимое дальнего Display через пустые HUD и ближний Display", async () => {
  const f = await fixture()
  const back = f.projection("plane", "back-drop")
  const target = f.element("width:100px;height:100px;background:#111", back)
  const front = f.projection("plane", "front-drop", 10)
  f.element("width:30px;height:30px;background:#222", front)
  const hud = f.projection("overlay", "empty-hud-drop")
  f.element("width:200px;height:200px;border:1px solid #555;box-sizing:border-box", hud)
  const calls: unknown[] = []
  f.document.addEventListener("drop", event => {
    calls.push(event.target)
    event.preventDefault()
  })
  f.runtime.render()
  expect(f.emit("dragover", 70, 70, {dataTransfer: nativeFileTransfer()})).toBe(false)
  expect(f.emit("drop", 70, 70, {dataTransfer: nativeFileTransfer([new File(["x"], "x.txt")])})).toBe(true)
  expect(calls).toEqual([target])
})

test("native drag lifecycle переходит между HUD/Display, очищается при выходе, удалении и dispose", async () => {
  const f = await fixture()
  const display = f.projection("plane", "drag-display")
  const lower = f.element("width:100px;height:100px;background:#111", display)
  const hud = f.projection("overlay", "drag-hud")
  const upper = f.element("width:30px;height:30px;background:#333", hud)
  const calls: unknown[] = []
  for (const type of ["dragenter", "dragleave", "dragover", "drop"]) {
    f.document.addEventListener(type, event => {
      const drag = event as DragEvent
      calls.push([type, drag.target, drag.relatedTarget])
    })
  }
  const native = nativeFileTransfer()
  f.runtime.render()
  f.emit("dragenter", 10, 10, {dataTransfer: native})
  f.emit("dragover", 10, 10, {dataTransfer: native})
  f.emit("dragover", 70, 70, {dataTransfer: native})
  f.emit("dragleave", 220, 220, {dataTransfer: native})
  f.emit("dragover", 10, 10, {dataTransfer: native})
  f.runtime.removeOverlay(hud)
  f.emit("dragover", 10, 10, {dataTransfer: native})
  f.runtime.dispose()
  const count = calls.length
  expect(f.emit("dragover", 10, 10, {dataTransfer: native})).toBe(false)
  expect(calls.length).toBe(count)
  expect(calls).toEqual([
    ["dragenter", upper, null], ["dragover", upper, null],
    ["dragleave", upper, lower], ["dragenter", lower, upper], ["dragover", lower, null],
    ["dragleave", lower, null], ["dragenter", upper, null], ["dragover", upper, null],
    ["dragleave", upper, null], ["dragenter", lower, null], ["dragover", lower, null],
    ["dragleave", lower, null],
  ])
})

test("same-Document перенос drag-цели из HUD в Display сохраняет Element и drop обработчик", async () => {
  const f = await fixture()
  const display = f.projection("plane", "reparent-display")
  const hud = f.projection("overlay", "reparent-hud")
  const target = f.element("width:60px;height:60px;background:#333", hud)
  const calls: string[] = []
  for (const type of ["dragenter", "dragleave", "dragover", "drop"]) {
    target.addEventListener(type, () => calls.push(type))
  }
  f.runtime.render()
  f.emit("dragover", 20, 20, {dataTransfer: nativeFileTransfer()})
  display.append(target)
  f.runtime.render()
  f.emit("dragover", 20, 20, {dataTransfer: nativeFileTransfer()})
  f.emit("drop", 20, 20, {dataTransfer: nativeFileTransfer([new File(["x"], "x.txt")])})
  expect(calls).toEqual(["dragenter", "dragover", "dragover", "drop"])
  expect(target.ownerDocument).toBe(f.document)
})

test("свободная область и отсоединённая цель не поглощают native drop", async () => {
  const f = await fixture()
  const display = f.projection("plane", "detached-drop")
  const target = f.element("width:60px;height:60px;background:#333", display)
  let drops = 0
  target.addEventListener("drop", event => { drops++; event.preventDefault() })
  f.runtime.render()
  const native = nativeFileTransfer([new File(["x"], "x.txt")])
  f.emit("dragover", 20, 20, {dataTransfer: native})
  target.remove()
  expect(f.emit("drop", 20, 20, {dataTransfer: native})).toBe(false)
  expect(f.emit("drop", 180, 180, {dataTransfer: native})).toBe(false)
  expect(drops).toBe(0)
})


test.each(["overlay", "plane"] as const)("%s input caret мигает через общий Experience scheduler", async kind => {
  let sequence = 0
  const timers = new Map<number, () => void>()
  const f = await fixture(undefined, [], {left: 0, top: 0, width: 200, height: 200}, "", {
    setTimer(callback) {const id = ++sequence; timers.set(id, callback); return id},
    clearTimer(handle) {timers.delete(handle as number)},
  })
  const owner = f.projection(kind, "input-caret")
  const input = f.document.createElement("input")
  input.setAttribute("style", "width:100px;height:24px;padding:0;border:0;font-size:12px;line-height:20px;color:#ffffff")
  input.value = "abcdef"
  owner.append(input)
  input.focus()
  input.setSelectionRange(3, 3)
  f.runtime.render()
  const projection = kind === "overlay" ? f.runtime.getOverlay(owner)! : f.runtime.getPlane(owner)!
  const before = projection.frame
  const caret = () => projection.frame.displayList.find(item => item.node === input && item.key === "caret")
  expect(caret()).toMatchObject({x: 18, opacity: 1})
  expect(timers.size).toBe(1)
  const pending = [...timers][0]!
  timers.delete(pending[0])
  pending[1]()
  f.runtime.render()
  expect(caret()).toMatchObject({x: 18, opacity: 0})
  expect(projection.frame.boxes).toBe(before.boxes)
  expect(projection.frame.hits).toBe(before.hits)
  input.setSelectionRange(2, 2)
  f.runtime.render()
  expect(caret()).toMatchObject({x: 12, opacity: 1})
  f.runtime.dispose()
  expect(timers.size).toBe(0)
})

test.each(["overlay", "plane"] as const)("%s content enters one fullscreen overlay, keeps DOM identity and returns input to its owner", async kind => {
  const f = await fixture()
  const owner = f.projection(kind, "fullscreen-owner", 30)
  const target = f.element("width:50px;height:40px;overflow:hidden", owner)
  const button = f.element("width:100%;height:100%", target, "button")
  const events = f.observe(button)
  f.runtime.render()
  const before = target.getBoundingClientRect()
  expect(() => f.runtime.addOverlay({root: target})).toThrow("overlap")
  await target.requestFullscreen()
  f.runtime.render()
  expect(f.document.fullscreenElement).toBe(target)
  expect(target.parentNode).toBe(owner)
  expect(target.getBoundingClientRect()).toMatchObject({x: 0, y: 0, width: 200, height: 200})
  expect(f.runtime.projectPoint(owner, {x: 0, y: 0})).toEqual({x: 0, y: 0})
  f.emit("pointerdown", 150, 150)
  f.emit("pointerup", 150, 150)
  expect(events).toContain("click")
  expect(f.cameraInputs).toEqual([])
  await f.document.exitFullscreen()
  f.runtime.render()
  expect(f.runtime.getOverlay(target)).toBeUndefined()
  expect(target.getBoundingClientRect()).toMatchObject({x: before.x, y: before.y, width: before.width, height: before.height})
  expect(target.parentNode).toBe(owner)
})

test("fullscreen Esc uses the native exit and does not reach the remote content; denial creates no overlay", async () => {
  const f = await fixture()
  const owner = f.projection("overlay", "fullscreen-escape")
  const target = f.element("width:50px;height:40px", owner)
  const button = f.element("width:40px;height:24px", target, "button")
  let keys = 0
  button.addEventListener("keydown", () => keys++)
  await target.requestFullscreen()
  expect(f.canvas.ownerDocument.fullscreenElement).toBe(f.canvas)
  button.dispatchEvent(new SemanticKeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true}))
  await Promise.resolve()
  expect(f.document.fullscreenElement).toBeNull()
  expect(f.canvas.ownerDocument.fullscreenElement).toBeNull()
  expect(keys).toBe(0)
  expect(f.runtime.getOverlay(target)).toBeUndefined()
  f.canvas.requestFullscreen = async () => {throw new Error("activation required")}
  await expect(target.requestFullscreen()).rejects.toThrow("activation required")
  expect(f.document.fullscreenElement).toBeNull()
  expect(f.runtime.getOverlay(target)).toBeUndefined()
})


test.each(["overlay", "plane"] as const)("%s pinch меняет ViewPoint над UI, удерживает anchor и оставляет обычную прокрутку", async kind => {
  const f = await fixture()
  const root = f.projection(kind, "pinch")
  const scroller = f.element("width: 200px; height: 200px; overflow: auto; background: red", root)
  f.element("width: 100px; height: 600px", scroller)
  const wheels = f.observe(scroller)
  const zooms: {delta: number; anchor: {clientX: number; clientY: number} | undefined}[] = []
  f.camera.zoom = (delta, anchor) => { zooms.push({delta, anchor}) }
  f.runtime.render()
  expect(f.emit("wheel", 50, 50, {ctrlKey: true, deltaY: 0.001, timeStamp: 100})).toBe(true)
  expect(f.emit("wheel", 190, 190, {ctrlKey: true, deltaY: 0.002, timeStamp: 110})).toBe(true)
  expect(zooms).toEqual([
    {delta: -0.001, anchor: {clientX: 50, clientY: 50}},
    {delta: -0.002, anchor: {clientX: 50, clientY: 50}},
  ])
  expect(scroller.scrollTop).toBe(0)
  expect(wheels).toEqual([])
  expect(f.emit("wheel", 50, 50, {deltaY: 20})).toBe(true)
  expect(scroller.scrollTop).toBe(20)
  expect(wheels).toEqual(["wheel"])
  f.emit("wheel", 75, 75, {ctrlKey: true, timeStamp: 120})
  expect(zooms.at(-1)?.anchor).toEqual({clientX: 75, clientY: 75})
  f.emit("wheel", 80, 80, {ctrlKey: true, timeStamp: 500})
  expect(zooms.at(-1)?.anchor).toEqual({clientX: 80, clientY: 80})
})

test.each(["overlay", "plane"] as const)("%s flush зависит от собственного DOM и наследуемого контекста", async kind => {
  const f = await fixture()
  const firstRoot = f.projection(kind, "first")
  const secondRoot = f.projection(kind, "second")
  const first = kind === "overlay" ? f.runtime.getOverlay(firstRoot)! : f.runtime.getPlane(firstRoot)!
  const second = kind === "overlay" ? f.runtime.getOverlay(secondRoot)! : f.runtime.getPlane(secondRoot)!
  const content = f.element("width: 50px; height: 50px; background: red", firstRoot)
  f.runtime.render()
  let firstFlushes = 0
  let secondFlushes = 0
  first.subscribe(() => { firstFlushes++ })
  second.subscribe(() => { secondFlushes++ })
  firstFlushes = secondFlushes = 0
  content.setAttribute("style", "width: 60px; height: 50px; background: red")
  f.runtime.render()
  expect([firstFlushes, secondFlushes]).toEqual([1, 0])
  firstFlushes = secondFlushes = 0
  const viewpoint = f.document.createElement("div")
  const parent = firstRoot.parentNode as HTMLElement
  parent.append(viewpoint)
  f.runtime.render()
  firstFlushes = secondFlushes = 0
  viewpoint.setAttribute("position", "10 20 30")
  f.runtime.restoreViewPoint(f.runtime.snapshotViewPoint())
  f.runtime.render()
  expect([firstFlushes, secondFlushes]).toEqual([0, 0])
  parent.setAttribute("style", "color: blue")
  f.runtime.render()
  expect([firstFlushes, secondFlushes]).toEqual([1, 1])
  firstFlushes = secondFlushes = 0
  secondRoot.append(content)
  f.runtime.render()
  expect([firstFlushes, secondFlushes]).toEqual([1, 1])
  const input = f.document.createElement("input")
  firstRoot.append(input)
  f.runtime.render()
  firstFlushes = secondFlushes = 0
  input.value = "local change"
  f.runtime.render()
  expect([firstFlushes, secondFlushes]).toEqual([1, 0])
  firstFlushes = secondFlushes = 0
  const styles = acquireDocumentAuthorStyleSheetOwner(f.document)
  styles.replace([{id: "global", cssText: "div { color: green }"}])
  f.runtime.render()
  expect([firstFlushes, secondFlushes]).toEqual([1, 1])
  styles.release()
})


test.each(["overlay", "plane"] as const)("%s обратная проекция сохраняет CSS координаты вне прямоугольника", async kind => {
  const f = await fixture(undefined, [], {left: 40, top: 20, width: 400, height: 300})
  const root = f.projection(kind, "inverse")
  if (kind === "plane") f.runtime.updatePlane(root, {
    worldUnitsPerPixel: 0.5,
    worldUnitsPerPixelY: 0.75,
    transform: {
      position: {x: 12, y: 5, z: 8},
      quaternion: {x: Math.sin(Math.PI / 6), y: 0, z: 0, w: Math.cos(Math.PI / 6)},
      scale: {x: 1.2, y: 0.8, z: 1},
    },
  })
  f.runtime.render()
  for (const point of [{x: 60, y: 40}, {x: -30, y: 250}]) {
    const client = f.runtime.projectPoint(root, point)!
    const inverse = f.runtime.unprojectPoint(root, client)!
    expect(inverse.x).toBeCloseTo(point.x, 3)
    expect(inverse.y).toBeCloseTo(point.y, 3)
  }
  expect(f.runtime.unprojectPoint(root, {x: NaN, y: 10})).toBeNull()
  if (kind === "plane") f.runtime.removePlane(root)
  else f.runtime.removeOverlay(root)
  expect(f.runtime.unprojectPoint(root, {x: 50, y: 50})).toBeNull()
})


test("spatial edge выбирается общим hit решением, сохраняет capture и bubbling click с id", async () => {
  let target: HTMLElement | null = null
  let enabled = true
  const f = await fixture(undefined, [], undefined, "", undefined, () => target === null || !enabled ? null : {target, hit: {id: "edge/entity/socket", distance: 90, point: {x: 0, y: 0, z: 0}}})
  target = f.element("", undefined, "div")
  const parent = target.parentElement!
  const events: string[] = []
  const ids: string[] = []
  let bubbles = 0
  parent.addEventListener("click", () => { bubbles++ })
  for (const type of ["pointerover", "pointerenter", "pointermove", "pointerdown", "gotpointercapture", "pointerup", "click", "lostpointercapture", "pointerout", "pointerleave"]) {
    target.addEventListener(type, event => {
      events.push(type)
      const hit = readSpatialHit(event)
      if (hit !== null) ids.push(hit.id)
      if (type === "pointerdown") target!.setPointerCapture(1)
    })
  }
  f.emit("pointermove", 100, 100)
  f.emit("pointerdown", 100, 100)
  expect(f.captured.has(1)).toBe(true)
  f.emit("pointermove", 160, 160)
  f.emit("pointerup", 160, 160)
  expect(f.captured.size).toBe(0)
  expect(bubbles).toBe(1)
  expect(events).toContain("gotpointercapture")
  expect(events).toContain("lostpointercapture")
  expect(ids.every(id => id === "edge/entity/socket")).toBe(true)
  expect(f.cameraInputs).toEqual([])
  enabled = false
  f.emit("pointermove", 100, 100)
  expect(events.slice(-2)).toEqual(["pointerout", "pointerleave"])
})

test("HUD и нарисованный ближний Display перекрывают spatial edge тем же выбором получателя", async () => {
  let target: HTMLElement | null = null
  let distance = 150
  const f = await fixture(undefined, [], undefined, "", undefined, () => target === null ? null : {target, hit: {id: "edge", distance, point: {x: 0, y: 0, z: 0}}})
  target = f.element("")
  const edgeEvents = f.observe(target)
  const plane = f.projection("plane", "occluding-display")
  const button = f.element("width: 200px; height: 200px", plane, "button")
  const buttonEvents = f.observe(button)
  f.emit("pointerdown", 100, 100)
  f.emit("pointerup", 100, 100)
  expect(buttonEvents).toContain("click")
  expect(edgeEvents).toEqual([])
  distance = 50
  f.emit("pointerdown", 100, 100)
  f.emit("pointerup", 100, 100)
  expect(edgeEvents).toContain("click")
  edgeEvents.length = 0
  const hud = f.projection("overlay", "occluding-hud")
  const hudButton = f.element("width: 200px; height: 200px", hud, "button")
  const hudEvents = f.observe(hudButton)
  f.emit("pointerdown", 100, 100)
  f.emit("pointerup", 100, 100)
  expect(hudEvents).toContain("click")
  expect(edgeEvents).toEqual([])
})

test("spatial edge отменяет pointer при удалении и не активируется при up над другой частью batch", async () => {
  let target: HTMLElement | null = null
  let id = "first"
  const f = await fixture(undefined, [], undefined, "", undefined, () => target === null ? null : {target, hit: {id, distance: 50, point: {x: 0, y: 0, z: 0}}})
  target = f.element("")
  const events = f.observe(target)
  f.emit("pointerdown", 100, 100)
  id = "second"
  f.emit("pointerup", 100, 100)
  expect(events).not.toContain("click")
  f.emit("pointerdown", 100, 100)
  expect(f.captured.has(1)).toBe(true)
  target.remove()
  expect(events).toContain("pointercancel")
  expect(f.captured.size).toBe(0)
})


test("мировые XYZ проецируются без Display в native client XY текущей камеры", async () => {
  const f = await fixture(undefined, [], {left: 40, top: 20, width: 400, height: 300})
  expect([...f.runtime.planeRoots]).toEqual([])
  expect(f.runtime.projectWorldPoint({x: 0, y: 0, z: 0})).toEqual({x: 240, y: 170})
  const point = f.runtime.projectWorldPoint({x: 20, y: 0, z: 15})!
  expect(point.x).toBeGreaterThan(240)
  expect(point.y).toBeLessThan(170)
  // Outside XY остаётся полезным для пересечения экранных bounds большого Repo.
  expect(f.runtime.projectWorldPoint({x: 1000, y: 0, z: 0})!.x).toBeGreaterThan(440)
  f.runtime.restoreViewPoint({position: {x: 30, y: -100, z: 0}, target: {x: 30, y: 0, z: 0}, fov: Math.PI / 2, near: .1, far: 2000})
  expect(f.runtime.projectWorldPoint({x: 0, y: 0, z: 0})!.x).toBeLessThan(240)
  expect([...f.runtime.planeRoots]).toEqual([])
})

test("мировая проекция исключает невалидные XYZ и точки за камерой или вне near/far", async () => {
  const f = await fixture()
  expect(f.runtime.projectWorldPoint({x: NaN, y: 0, z: 0})).toBeNull()
  expect(f.runtime.projectWorldPoint({x: 0, y: -100, z: 0})).toBeNull()
  expect(f.runtime.projectWorldPoint({x: 0, y: -101, z: 0})).toBeNull()
  expect(f.runtime.projectWorldPoint({x: 0, y: -99.99, z: 0})).toBeNull()
  expect(f.runtime.projectWorldPoint({x: 0, y: 3000, z: 0})).toBeNull()
  f.runtime.dispose()
  expect(() => f.runtime.projectWorldPoint({x: 0, y: 0, z: 0})).toThrow()
})


test("доступные вложенные Frame и их подписи отдают обычный trackpad wheel панорамированию Space", async () => {
  const f = await fixture()
  const root = f.projection("plane", "repo")
  const frame = f.element("position: absolute; left: 10px; top: 10px; width: 180px; height: 180px; background: #333", root)
  frame.setAttribute("role", "option")
  frame.setAttribute("tabindex", "0")
  const nested = f.element("position: absolute; left: 10px; top: 10px; width: 160px; height: 160px; background: #444", frame)
  nested.setAttribute("role", "option")
  nested.setAttribute("tabindex", "0")
  const label = f.element("height: 24px; width: 160px", nested)
  label.textContent = "Frame"
  const semantic: number[] = []
  frame.addEventListener("wheel", () => { semantic.push(1) })
  f.runtime.render()
  expect(f.emit("wheel", 40, 30, {deltaX: 10, deltaY: 5, timeStamp: 100})).toBe(true)
  expect(f.cameraInputs).toEqual(["pan"])
  expect(semantic).toEqual([1])
})

test("непрерывное trackpad pan сохраняет владельца при движении UI под указателем", async () => {
  const f = await fixture()
  const root = f.projection("plane", "repo")
  f.element("width: 200px; height: 200px; background: #333", root)
  f.runtime.render()
  f.emit("wheel", 50, 50, {deltaY: 10, timeStamp: 100})
  const button = f.element("position: absolute; left: 0; top: 0; width: 100px; height: 100px", root, "button")
  const controls = f.observe(button)
  f.runtime.render()
  f.emit("wheel", 50, 50, {deltaY: 10, timeStamp: 110})
  expect(f.cameraInputs).toEqual(["pan", "pan"])
  expect(controls).toEqual([])
  f.emit("wheel", 50, 50, {deltaY: 10, timeStamp: 300})
  expect(f.cameraInputs).toEqual(["pan", "pan"])
  expect(controls).toEqual(["wheel"])
})

test("UI scroll/editor и отмена semantic wheel сохраняют ввод при разрешённых ViewPoint controls", async () => {
  const f = await fixture()
  const root = f.projection("plane", "repo")
  const frame = f.element("width: 200px; height: 200px; background: #333", root)
  const scroll = f.element("width: 80px; height: 60px; overflow: auto", frame)
  f.element("width: 80px; height: 200px", scroll)
  const editor = f.element("position: absolute; left: 100px; top: 0; width: 90px; height: 70px; background: #555", frame)
  editor.setAttribute("contenteditable", "true")
  const inner = f.element("width: 80px; height: 60px; background: #666", editor)
  const input = f.document.createElement("input")
  input.setAttribute("style", "position: absolute; left: 100px; top: 100px; width: 90px; height: 40px")
  frame.append(input)
  f.runtime.render()
  f.emit("wheel", 20, 20, {deltaY: 500, timeStamp: 100})
  f.emit("wheel", 20, 20, {deltaY: 100, timeStamp: 300})
  expect(scroll.scrollTop).toBe(140)
  f.emit("wheel", 120, 20, {timeStamp: 500})
  f.emit("wheel", 120, 120, {timeStamp: 700})
  expect(f.cameraInputs).toEqual([])
  const editEvents = f.observe(inner)
  f.emit("wheel", 120, 20, {timeStamp: 900})
  expect(editEvents).toEqual(["wheel"])
  frame.addEventListener("wheel", event => event.preventDefault())
  expect(f.emit("wheel", 30, 150, {timeStamp: 1100})).toBe(true)
  expect(f.cameraInputs).toEqual([])
})


test("burst trackpad deltas применяются ровно один раз и объединяются в один RAF", async () => {
  let requests = 0
  const f = await fixture(undefined, [], {left: 0, top: 0, width: 200, height: 200}, "", undefined, undefined, () => { requests++ })
  const root = f.projection("plane", "repo")
  f.element("width: 200px; height: 200px; background: #333", root)
  const deltas: {x: number; y: number}[] = []
  f.camera.pan = (x, y) => { deltas.push({x, y}) }
  f.runtime.render()
  const initialFrames = f.runtime.presentedFrames
  requests = 0
  for (let i = 0; i < 30; i++) f.emit("wheel", 50, 50, {deltaX: 0.1, deltaY: 0.2, timeStamp: 100 + i})
  expect(deltas).toHaveLength(30)
  expect(deltas.reduce((sum, delta) => sum + delta.x, 0)).toBeCloseTo(3, 10)
  expect(deltas.reduce((sum, delta) => sum + delta.y, 0)).toBeCloseTo(6, 10)
  expect(requests).toBe(1)
  expect(f.runtime.presentedFrames).toBe(initialFrames)
  f.runtime.render()
  expect(f.runtime.presentedFrames).toBe(initialFrames + 1)
})

test("заморозка ViewPoint прекращает прежнее владение wheel burst", async () => {
  const f = await fixture()
  const root = f.projection("plane", "repo")
  f.element("width: 200px; height: 200px; background: #333", root)
  f.runtime.render()
  f.emit("wheel", 50, 50, {timeStamp: 100})
  const button = f.element("position: absolute; left: 0; top: 0; width: 100px; height: 100px", root, "button")
  const events = f.observe(button)
  f.runtime.setCameraGesturesEnabled(false)
  f.runtime.setCameraGesturesEnabled(true)
  f.runtime.render()
  f.emit("wheel", 50, 50, {timeStamp: 110})
  expect(f.cameraInputs).toEqual(["pan"])
  expect(events).toEqual(["wheel"])
})


test.each([{near: 10, far: 100}, {near: 10000, far: 22000}])("HUD сохраняет logical hit и click при независимом clip range Space %p", async clip => {
  const f = await fixture()
  const root = f.projection("overlay", "hud")
  const button = f.element("position: absolute; left: 20px; top: 10px; width: 60px; height: 40px; background: lime", root, "button")
  const events = f.observe(button)
  f.runtime.restoreViewPoint({...f.runtime.snapshotViewPoint(), ...clip})
  f.runtime.render()
  expect(f.runtime.projectPoint(root, {x: 40, y: 30})).toEqual({x: 40, y: 30})
  f.emit("pointerdown", 40, 30)
  f.emit("pointerup", 40, 30)
  expect(events).toContain("click")
  expect(f.document.activeElement).toBe(button)
})


test("native и программный pinch в fly режиме проходят плоскость target без потери фиксированного anchor", async () => {
  const f = await fixture()
  f.camera.position.set(0, 0, 100)
  f.camera.getTarget().set(0, 0, 0)
  f.camera.navigation = "fly"
  f.camera.flySpeed = 100
  f.camera.zoom = ViewPoint.prototype.zoom
  f.camera.update()
  f.runtime.render()
  f.emit("wheel", 100, 100, {ctrlKey: true, deltaY: -1, timeStamp: 100})
  f.emit("wheel", 180, 180, {ctrlKey: true, deltaY: -1, timeStamp: 110})
  expect(f.camera.position).toEqual(new Vector3(0, 0, -100))
  expect(f.camera.getTarget()).toEqual(new Vector3(0, 0, -200))
  f.runtime.dispatchWheel({clientX: 100, clientY: 100, ctrlKey: true, deltaY: -1})
  expect(f.camera.position.z).toBe(-200)
})

test.each([1, 2])("secondary button %s панорамирует над coarse spatial face через общий ViewPoint", async button => {
  let target: HTMLElement | null = null
  const f = await fixture(undefined, [], undefined, "", undefined, () => target === null ? null : {target, hit: {id: "entity-volume", distance: 50, point: {x: 0, y: 0, z: 0}}})
  target = f.element("")
  const events = f.observe(target)
  const buttons = button === 1 ? 4 : 2
  f.emit("pointerdown", 100, 100, {button, buttons})
  expect(events).toEqual(["pointerdown", "pointercancel"])
  expect(f.captured.has(1)).toBe(true)
  f.emit("pointermove", 120, 130, {button, buttons})
  f.emit("pointerup", 120, 130, {button, buttons: 0})
  expect(f.cameraInputs).toEqual(["pan"])
  expect(events).not.toContain("click")
  expect(f.captured.size).toBe(0)
})

test.each(["cancel", "capture", "frozen"] as const)("spatial %s сохраняет собственный secondary pointer lifecycle", async policy => {
  let target: HTMLElement | null = null
  const f = await fixture(undefined, [], undefined, "", undefined, () => target === null ? null : {target, hit: {id: "entity-volume", distance: 50, point: {x: 0, y: 0, z: 0}}})
  target = f.element("")
  const events = f.observe(target)
  if (policy === "frozen") f.runtime.setCameraGesturesEnabled(false)
  else target.addEventListener("pointerdown", event => {
    if (policy === "cancel") event.preventDefault()
    else target!.setPointerCapture(1)
  })
  f.emit("pointerdown", 100, 100, {button: 2, buttons: 2})
  f.emit("pointermove", 120, 130, {button: 2, buttons: 2})
  f.emit("pointerup", 120, 130, {button: 2, buttons: 0})
  expect(f.cameraInputs).toEqual([])
  expect(events).toEqual(["pointerdown", "pointermove", "pointerup"])
  expect(f.captured.size).toBe(0)
})
