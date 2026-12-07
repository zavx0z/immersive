import {expect, test} from "bun:test"
import {mkdtemp, rm} from "node:fs/promises"
import {join, resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {createDocument} from "@zavx0z/immersive-dom"
import {createDomRoot as createRoot} from "@zavx0z/immersive-dom"
import {createSpaceElementFactories, readSpaceTree} from "@zavx0z/immersive-space"
import type {DOMComponentConstructor as CompiledTemplate} from "@zavx0z/immersive-dom"
import JsxCompilerSession from "@zavx0z/immersive-jsx-compiler-session"
import createEnvironment from "@zavx0z/immersive-browser-document-environment"

test("Browser createRoot компилирует App, фиксированные соседи обходятся без key и сохраняют состояние", async () => {
  const directory = await mkdtemp(join(import.meta.dir, ".application-"))
  const cwd = resolve(import.meta.dir, "../../../..")
  const compiler = new JsxCompilerSession({cwd, sourceRoots: [import.meta.dir, join(cwd, "browser/index.ts")]})
  try {
    await compiler.prepareFiles([join(import.meta.dir, "application.fixture.tsx"), join(import.meta.dir, "browser-hook-invalid.fixture.tsx")])
    const sourcePath = join(import.meta.dir, "application.fixture.tsx")
    const result = await compiler.compileFile(sourcePath)
    expect(result.code).not.toContain("<TestApp")
    expect(result.code).not.toContain("HostBinding")
    expect(result.code).toContain("root.render(")
    expect(result.code).toContain("mountBrowser(canvas, {borrowed: {stylesheets: []}}).render(")
    expect(result.code).toContain('from "@zavx0z/immersive-browser-document-environment"')
    expect(result.code).not.toContain("GetEnvironment")
    const invalidPath = join(import.meta.dir, "browser-hook-invalid.fixture.tsx")
    const invalid = await compiler.compileFile(invalidPath).then(() => null, error => error)
    expect(invalid).toBeInstanceOf(Error)
    expect(invalid.message).toContain("useSpace must be called unconditionally")
    const path = join(directory, "application.ts")
    await Bun.write(join(directory, "browser.ts"), `
      export const calls = []
      export default function createRoot() {
        return {render(value) { calls.push(value) }}
      }
    `)
    await Bun.write(path, result.code.replaceAll('"@zavx0z/immersive-browser"', '"./browser.ts"'))
    const module = await import(pathToFileURL(path).href) as {
      connect(canvas: HTMLCanvasElement): unknown
      connectHost(canvas: HTMLCanvasElement): unknown
      connectShadowed(canvas: HTMLCanvasElement, local: (canvas: HTMLCanvasElement) => {render(value: unknown): void}): unknown
      TestApp: CompiledTemplate<{label: string}>
      BrowserHooks: CompiledTemplate<Record<string, never>>
      ResourcesApp: CompiledTemplate<{href: string; frameloop: "demand" | "always"}>
    }
    module.connect({} as HTMLCanvasElement)
    module.connectHost({} as HTMLCanvasElement)
    const boundary = await import(pathToFileURL(join(directory, "browser.ts")).href)
    expect(boundary.calls).toHaveLength(2)
    expect(boundary.calls[0].type).toBe(module.TestApp)
    expect(boundary.calls[0].props).toEqual({label: "Первый"})
    expect(boundary.calls[1].props).toEqual({label: "Host"})
    const shadowed: unknown[] = []
    module.connectShadowed({} as HTMLCanvasElement, () => ({render(value) {shadowed.push(value)}}))
    expect(shadowed).toMatchObject([{type: module.TestApp, props: {label: "Местный host"}}])
    expect(boundary.calls).toHaveLength(2)
    const document = createDocument()
    const root = createRoot(document)
    root.render(module.TestApp, {label: "Первый"})
    const buttons = [...document.querySelectorAll("button")]
    buttons[0]!.dispatchEvent(new (await import("@zavx0z/immersive-dom")).MouseEvent("click", {bubbles: true}))
    root.flush()
    expect(buttons[0]!.textContent).toBe("Первый: 1")
    root.render(module.TestApp, {label: "Обновлённый"})
    root.flush()
    expect([...document.querySelectorAll("button")]).toEqual(buttons)
    expect(buttons[0]!.textContent).toBe("Обновлённый: 1")
    expect(buttons[1]!.textContent).toBe("Второй: 0")
    expect(buttons[0]!.getAttribute("data-document-type")).toBe("9")
    expect(buttons[0]!.getAttribute("data-ref-connected")).toBe("true")
    const size = {width: 640, height: 480, left: 0, top: 0, dpr: 1}
    const environment = createEnvironment(document, size, "demand")
    try {
      root.render(module.BrowserHooks, {})
      expect(document.querySelector("div")?.textContent).toBe("640")
      environment.resize({...size, width: 720})
      root.flush()
      expect(document.querySelector("div")?.textContent).toBe("720")
    } finally {environment.dispose()}
    root.unmount()
    const spatial = createDocument({elementFactories: createSpaceElementFactories()})
    const html = spatial.createElement("html")
    const body = spatial.createElement("body")
    html.append(body)
    spatial.append(html)
    const resources = createRoot(body)
    resources.render(module.ResourcesApp, {href: "/dark.css", frameloop: "demand"})
    const link = spatial.querySelector("link")!
    const tree = readSpaceTree(spatial)
    expect(body.children).toEqual([link, tree.space])
    expect(link.getAttribute("href")).toBe("/dark.css")
    resources.render(module.ResourcesApp, {href: "/light.css", frameloop: "always"})
    resources.flush()
    expect(spatial.querySelector("link")).toBe(link)
    expect(link.getAttribute("href")).toBe("/light.css")
    expect(readSpaceTree(spatial).space).toBe(tree.space)
    expect(tree.space.frameloop).toBe("always")
    resources.unmount()
    const typeOnly = join(directory, "type-only-root.tsx")
    await Bun.write(join(directory, "tsconfig.json"), JSON.stringify({extends: "../../tsconfig.json", files: ["type-only-root.tsx"]}))
    await Bun.write(typeOnly, `
import type mountBrowser from "@zavx0z/immersive-browser"
function App() { return <main /> }
export const connect = (canvas: HTMLCanvasElement) => mountBrowser(canvas).render(<App />)
`)
    const typeOnlyError = await compiler.compileFile(typeOnly).then(() => null, error => error)
    expect(typeOnlyError).toBeInstanceOf(Error)
    expect(typeOnlyError.message).toContain("createRoot must be imported as a runtime value")
  } finally {
    try { await compiler.close() } finally {
      await rm(directory, {recursive: true, force: true})
    }
  }
}, 30_000)
