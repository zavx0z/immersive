import {expect, test} from "bun:test"
import {resolve} from "node:path"
import {createDocument} from "@zavx0z/immersive-dom"
import {createDomRoot as createRoot} from "@zavx0z/immersive-dom"
import {createDocumentRenderer} from "@zavx0z/immersive-renderer-html"
import createJsxBunPlugin from "@zavx0z/immersive-jsx-compiler-bun"
import type {DOMComponentConstructor} from "@zavx0z/immersive-dom"
import type {ImmersiveNodesLink} from "@zavx0z/immersive-nodes-link"
import type {ImmersiveNodesRoutingLinkPath} from "@zavx0z/immersive-nodes-routing-link-path"

const rootPath = resolve(import.meta.dir, "../..")
Bun.plugin(createJsxBunPlugin({cwd: rootPath, persistent: true, sourceRoots: [resolve(rootPath, "nodes/projection/parameter"), resolve(rootPath, "nodes"), resolve(rootPath, "ui")]}))
const {default: Link} = await import("@zavx0z/immersive-nodes-link")
const {default: projectLinkRoute} = await import("@zavx0z/immersive-nodes-routing-link-path")
const {default: Arrow} = await import("@zavx0z/immersive-nodes-marker-arrow")
const {FilledMarker} = await import("./marker-slots.fixture.tsx")

const route = (y: number): ImmersiveNodesRoutingLinkPath.Input => ({kind: "orthogonal", points: [{x: 20, y}, {x: 180, y}]})

test("[MARKER-SLOTS] смешанные компоненты, исходные концы и identity при изменении маршрута", () => {
  const document = createDocument()
  const owner = document.createElement("div")
  document.append(owner)
  const root = createRoot(owner)
  const renderer = createDocumentRenderer({document, root: owner, viewport: {width: 400, height: 200}})
  const render = (extra: Partial<ImmersiveNodesLink.Input>) => root.render(Link as unknown as DOMComponentConstructor<ImmersiveNodesLink.Input>, {id: "edge", title: "Связь", route: route(20), ...extra})
  try {
    render({startMarker: Arrow, endMarker: FilledMarker})
    const link = owner.querySelector("[data-link-id]")!
    const start = owner.querySelector('[data-link-arrow="start"]')!
    const end = owner.querySelector('[data-link-arrow="end"]')!
    expect(start.getAttribute("d")).toBe("M 29 16 L 20 20 L 29 24")
    expect(end.getAttribute("d")).toBe("M 180 20 L 170 26 L 170 14 L 180 20")
    expect(renderer.flush().displayList.some(item => item.node === end && item.key === "path-fill")).toBe(true)
    render({route: route(60), startMarker: Arrow, endMarker: FilledMarker})
    expect(owner.querySelector("[data-link-id]")).toBe(link)
    expect(owner.querySelector('[data-link-arrow="start"]')).toBe(start)
    expect(owner.querySelector('[data-link-arrow="end"]')).toBe(end)
    expect(end.getAttribute("d")).toBe("M 180 60 L 170 66 L 170 54 L 180 60")
    render({startMarker: null, startArrow: true, endArrow: true})
    expect(owner.querySelector('[data-link-arrow="start"]')).toBeNull()
    expect(owner.querySelector('[data-link-arrow="end"]')!.getAttribute("data-marker-variant")).toBe("open")
    render({markers: [], startMarker: Arrow, endMarker: FilledMarker})
    expect(owner.querySelectorAll("[data-link-arrow]")).toHaveLength(0)
    const exact = projectLinkRoute.projectLinkMarkers(route(20), {end: {length: 13, width: 9, offset: 3}})
    render({markers: exact, endMarker: Arrow})
    const advanced = owner.querySelector('[data-link-arrow="end"]')!
    expect(advanced.getAttribute("d")).toBe(exact[0]!.d)
    expect(renderer.flush().displayList.some(item => item.node === advanced && item.key === "path-fill")).toBe(true)
    render({})
    expect(owner.querySelectorAll("[data-link-arrow]")).toHaveLength(0)
  } finally {
    root.unmount()
    renderer.dispose()
    owner.remove()
  }
})
