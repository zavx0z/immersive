import {expect, test} from "bun:test"
import {realpath} from "node:fs/promises"
import {dirname, resolve} from "node:path"
import JsxCompilerSession from "@zavx0z/immersive-jsx-compiler-session"

const root = resolve(import.meta.dir, "../..")
const packageRoot = resolve(root, "nodes")

const publicOwners = Object.freeze({
  "./view": ["./view/index.tsx", "GraphView"],
  "./editor": ["./editor/index.tsx", "GraphEditor"],
} as const)

test("[NODES-001] каждый public TSX является compilable natural owner", async () => {
  const packageJson = await readPackageJson(packageRoot)
  expect(packageJson.exports["."]).toBe(undefined)
  expect(Object.entries(packageJson.exports)
    .filter(([, target]) => target.endsWith(".tsx"))
    .map(([subpath]) => subpath)).toEqual(Object.keys(publicOwners))
  expect(packageJson.exports["./view/tree"]).toBe("./view/tree.ts")
  for (const former of ["./link", "./link/contract/input", "./link/types"]) {
    expect(packageJson.exports[former]).toBeUndefined()
  }
  expect(packageJson.exports["./frame"]).toBeUndefined()
  expect(packageJson.exports["./marker/arrow"]).toBeUndefined()
  expect(packageJson.exports["./marker/arrow/contract/input"]).toBeUndefined()

  const sources: {path: string, owner: string, declaration: string}[] = Object.entries(publicOwners).map(([subpath, [target, owner]]) => {
    expect(packageJson.exports[subpath]).toBe(target)
    return {path: resolve(packageRoot, target), owner, declaration: `export function ${owner}(`}
  })
  for (const [directory, specifier, owner] of [
    ["link", "@zavx0z/immersive-nodes-link", "Link"],
    ["frame", "@zavx0z/immersive-nodes-frame", "Frame"],
    ["marker/arrow", "@zavx0z/immersive-nodes-marker-arrow", "Arrow"],
  ] as const) {
    const ownerRoot = resolve(packageRoot, directory)
    const ownerSource = resolve(ownerRoot, "index.tsx")
    const manifest = await readPackageJson(ownerRoot)
    expect(manifest.exports).toEqual({".": "./index.tsx"})
    expect(await realpath(Bun.resolveSync(specifier, packageRoot))).toBe(await realpath(ownerSource))
    sources.push({path: ownerSource, owner, declaration: `export default function ${owner}(`})
  }

  const compiler = new JsxCompilerSession({
    cwd: root,
    sourceRoots: [packageRoot, resolve(root, "ui")],
  })
  try {
    for (const {path, owner, declaration} of sources) {
      const source = await Bun.file(path).text()
      expect(source).toContain(declaration)
      expect(source).not.toContain(`export {${owner}} from`)
      expect(source).not.toContain(`export { ${owner} } from`)
      const compiled = await compiler.compileFile(path)
      expect(compiled.code).toContain('from "@zavx0z/immersive-dom"')
      expect(compiled.code).not.toMatch(/from ["']@zavx0z\/immersive-component(?:\/[^"']*)?["']/u)
    }
  } finally {
    await compiler.close()
  }
}, 30_000)

test("[NODES-002] скрытые presentation substitutes отсутствуют", async () => {
  const source = await productionSource()
  for (const forbidden of ["NodeCard", "ParameterRow", "SocketPort", "NodeConnection"]) {
    expect(source).not.toContain(forbidden)
  }
  for (const removedFile of ["parameter-public.ts", "node-card.tsx", "parameter-row.tsx", "socket-port.tsx"]) {
    expect(await Bun.file(resolve(packageRoot, removedFile)).exists()).toBe(false)
  }
})

test("[NODES-003] Nodes не создаёт platform owners", async () => {
  const packageJson = await readPackageJson(packageRoot)
  for (const dependency of [
    "@zavx0z/immersive-browser",
    "@zavx0z/immersive-renderer-html",
    "@zavx0z/immersive-webgpu",
  ]) {
    expect(packageJson.dependencies?.[dependency]).toBeUndefined()
  }

  const source = await productionSource()
  for (const forbidden of [
    "HTMLCanvasElement",
    "createDocument(",
    "createExperience(",
    "new Renderer(",
    "new Space(",
    "new ViewPoint(",
    "createViewPoint(",
    "createSpace(",
    "requestAnimationFrame(",
  ]) {
    expect(source).not.toContain(forbidden)
  }
})

test("[NODES-004] адаптер GraphView читает исходный Store без второй модели", async () => {
  const nodeTreeSource = await Bun.file(resolve(packageRoot, "view/tree.ts")).text() + await Bun.file(resolve(packageRoot, "shared/node-tree/contracts.ts")).text() + await Bun.file(resolve(packageRoot, "shared/node-tree/view.ts")).text()
  const parameterSource = await Bun.file(Bun.resolveSync("@zavx0z/immersive-nodes-projection-parameter", packageRoot)).text()
  const propsStart = nodeTreeSource.indexOf("export type NodeTreeProps")
  const propsEnd = nodeTreeSource.indexOf("\n}>", propsStart)
  const propsContract = nodeTreeSource.slice(propsStart, propsEnd)

  expect(propsContract).toContain("store: NodeTreeStore")
  expect(propsContract).toContain("layout: LayoutResult")
  expect(propsContract).not.toMatch(/\bnodes\s*:/u)
  expect(propsContract).not.toMatch(/\blinks\s*:/u)
  expect(nodeTreeSource).toContain("const update = store.getTopologyUpdate()")
  expect(nodeTreeSource).toContain("props.store.parameter(nodeId, parameterId)")
  expect(nodeTreeSource).not.toMatch(/\bcreateNodeTree\s*\(/u)
  expect(parameterSource).toContain("getSnapshot: () => props.snapshot")
  expect(parameterSource).toContain("useSyncExternalStore(store.subscribe, store.getSnapshot)")
  expect(parameterSource).not.toMatch(/new\s+Parameter\s*\(/u)
})

test("[NODES-005] domain imports resolve only through public package contracts", async () => {
  const manifests = new Map([
    ["@zavx0z/immersive-nodes-tree", await readPackageJson(resolve(root, "nodes/tree"))],
    ["@zavx0z/immersive-nodes-layout", await readPackageJson(resolve(root, "nodes/layout"))],
    ["@zavx0z/immersive-ui-component-button-basic", await readPackageJson(resolve(root, "ui/component/button/basic"))],
  ])
  const specifiers = importSpecifiers(await productionSource())
    .filter(specifier => [...manifests.keys()].some(name =>
      specifier === name || specifier.startsWith(`${name}/`),
    ))
  expect(new Set(specifiers.map(specifier => specifier.split("/").slice(0, 2).join("/")))).toEqual(
    new Set(manifests.keys()),
  )

  for (const specifier of specifiers) {
    expect(specifier).not.toContain("/src/")
    const packageName = [...manifests.keys()].find(name =>
      specifier === name || specifier.startsWith(`${name}/`),
    )!
    const subpath = specifier === packageName ? "." : `.${specifier.slice(packageName.length)}`
    expect(manifests.get(packageName)?.exports[subpath]).toBeDefined()
  }
})

test("[NODES-006] projected Parameter render и геометрия используют один resolver", async () => {
  const parameterSource = await Bun.file(Bun.resolveSync("@zavx0z/immersive-nodes-projection-parameter", packageRoot)).text()
  const nodeFile = Bun.resolveSync("@zavx0z/immersive-nodes-geometry-node-project", packageRoot)
  const nodeSource = await Bun.file(nodeFile).text()
  const heightFile = Bun.resolveSync("@zavx0z/immersive-nodes-geometry-node-field-height", dirname(nodeFile))

  expect(parameterSource).toContain("const resolved = resolveProjectedParameterPresentation(snapshot)")
  const heightSource = await Bun.file(heightFile).text()
  expect(heightSource).toContain("projectedParameterFieldHeight(")
  const heightContract = await Bun.file(resolve(heightFile, "../contract/index.ts")).text()
  expect(heightContract).toContain('import type {ImmersiveNodesProjectionParameterPresentation} from "@zavx0z/immersive-nodes-projection-parameter-presentation"')
  expect(heightContract).toContain('type Input = ImmersiveNodesProjectionParameterPresentation.Output')
  expect(parameterSource).not.toContain("booleanSwitch")
  expect(parameterSource).not.toContain("collectionEditor")
  expect(nodeSource).toContain("const resolved = resolveProjectedParameterPresentation(parameter)")
  expect(nodeSource).toContain("projectedParameterFieldHeight(resolved)")
})

async function readPackageJson(path: string): Promise<Readonly<{
  dependencies?: Readonly<Record<string, string>>
  exports: Readonly<Record<string, string>>
}>> {
  const manifest = await Bun.file(resolve(path, "package.json")).json()
  return {...manifest, exports: Object.fromEntries(Object.entries(manifest.exports).map(([name, target]) => {
    if (typeof target === "string") return [name, target]
    if (target !== null && typeof target === "object" && "source" in target && typeof target.source === "string") return [name, target.source]
    throw new TypeError(`Public owner export has no source: ${name}`)
  }))}
}

async function productionSource(): Promise<string> {
  const visited = new Set<string>()
  const sources: string[] = []
  const visit = async (file: string): Promise<void> => {
    if (visited.has(file)) return
    visited.add(file)
    const source = await Bun.file(file).text()
    sources.push(source)
    const imports = new Bun.Transpiler({loader: file.endsWith(".tsx") ? "tsx" : "ts"}).scan(source).imports
    for (const entry of imports) {
      if (!entry.path.startsWith(".") && !entry.path.startsWith("@zavx0z/immersive-nodes/") && !/^@zavx0z\/immersive-nodes(?:-|\/)/u.test(entry.path)) continue
      const target = Bun.resolveSync(entry.path, dirname(file))
      if (target.startsWith(`${packageRoot}/`) && /\.[jt]sx?$/u.test(target)) await visit(target)
    }
  }
  // Проверяется исполняемое замыкание public exports: тестовые WebGPU fixtures
  // не являются production лишь из-за расположения внутри каталога компонента.
  const manifest = await readPackageJson(packageRoot)
  for (const target of Object.values(manifest.exports)) await visit(resolve(packageRoot, target))
  return sources.join("\n")
}

function importSpecifiers(source: string): readonly string[] {
  return [...source.matchAll(/(?:from\s+|import\()\s*["']([^"']+)["']/gu)]
    .map(match => match[1]!)
}
