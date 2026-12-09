import {expect, test} from "bun:test"
import {dirname, resolve} from "node:path"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import NodeTreeRevisionConflictError from "@zavx0z/immersive-nodes-model-tree-error-revision-conflict"
import StaleNodeTreeProjectionError from "@zavx0z/immersive-nodes-model-tree-error-stale-projection"
import hydrateNodeTree from "@zavx0z/immersive-nodes-model-tree-document-hydrate"
import serializeNodeTreeDocument from "@zavx0z/immersive-nodes-model-tree-document-serialize"
import NodeTree, {type ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"

type NodeTreeChange = Parameters<Parameters<Tree.Output["subscribe"]>[0]>[0]

const packageRoot = resolve(import.meta.dir, "..")

test("[NODETREE-001] один NodeTree владеет topology и exact Parameter Store", () => {
  const {tree, sourceValue} = createFixture()
  try {
    expect(tree.frames.map(({id}) => id)).toEqual(["frame"])
    expect(tree.nodes.map(({id}) => id)).toEqual(["source", "target"])
    expect(tree.links).toEqual([{
      id: "link",
      from: {nodeId: "source", socketId: "out"},
      to: {nodeId: "target", socketId: "in"},
    }])
    expect(tree.nodes[0]?.parameters?.[0]).toBe(sourceValue)
    expect(tree.parameter("source", "value")).toBe(sourceValue)
    expect(tree.nodes[0]?.sockets?.[0]?.parameterId).toBe(sourceValue.id)

    const changes: NodeTreeChange[] = []
    tree.subscribe(change => changes.push(change))
    expect(sourceValue.set(2)).toBe(true)
    expect(tree.parameter("source", "value")).toBe(sourceValue)
    expect(changes).toEqual([{
      kind: "parameter",
      revision: 1,
      topologyRevision: 0,
      nodeId: "source",
      parameterId: "value",
      parameterRevision: 1,
    }])
  } finally {
    tree.dispose()
  }
})

test("[NODETREE-003] serialization preserves stable ids, values and relations", () => {
  const {tree, sourceValue} = createFixture()
  sourceValue.set(4)
  const serialized = serializeNodeTreeDocument(tree.document())
  const hydrated = hydrateNodeTree(serialized)
  try {
    expect(hydrated.document()).toEqual(tree.document())
    expect(hydrated.frames.map(({id}) => id)).toEqual(["frame"])
    expect(hydrated.nodes.map(({id}) => id)).toEqual(["source", "target"])
    expect(hydrated.links[0]).toEqual(tree.links[0])
    expect(hydrated.parameter("source", "value")).toBe(hydrated.parameter("source", "value"))
    expect(hydrated.parameter("source", "value")).not.toBe(sourceValue)
    expect(hydrated.parameter("source", "value").value).toBe(4)
    expect(serializeNodeTreeDocument(hydrated.document())).toBe(serialized)
  } finally {
    hydrated.dispose()
    tree.dispose()
  }
})

test("Tree бросает ошибки из их публичных пакетов", async () => {
  const {tree, sourceValue} = createFixture()
  try {
    const revision = tree.revision
    const pending = tree.project({project: () => 1}, {cacheKey: "scoped-stale-error", context: null})
    sourceValue.set(2)

    await expect(pending).rejects.toBeInstanceOf(StaleNodeTreeProjectionError)
    expect(() => tree.reconcile({expectedRevision: revision, definition: tree.definition()}))
      .toThrow(NodeTreeRevisionConflictError)
  } finally {
    tree.dispose()
  }
})

test("[NODETREE-004] NodeTree остаётся headless и предметно-нейтральным", async () => {
  const owners = await dependencyOwners(packageRoot)
  const source = (await Promise.all(owners.map(owner => productionSource(owner)))).join("\n")
  const forbiddenImports = [
    "@engine/",
    "@metafor/",
    "@zavx0z/immersive-browser",
    "@zavx0z/immersive-dom",
    "@zavx0z/immersive-engine",
    "@zavx0z/immersive-nodes-layout",
    "@zavx0z/immersive-nodes",
    "@zavx0z/immersive-nodes-parameter",
    "@zavx0z/immersive-nodes-socket",
    "@zavx0z/immersive-renderer-html",
    "@zavx0z/immersive-space",
    "@zavx0z/immersive-ui-component",
    "@zavx0z/immersive-webgpu",
  ]
  for (const specifier of importSpecifiers(source)) {
    expect(forbiddenImports.some(prefix => prefix.endsWith("/")
      ? specifier.startsWith(prefix)
      : specifier === prefix || specifier.startsWith(`${prefix}/`)), specifier).toBe(false)
  }
  expect(source).not.toContain("HTMLCanvasElement")
  expect(source).not.toContain("requestAnimationFrame")
})

function createFixture() {
  const sourceValue = new Parameter<number, {label: string}>("value", 1, {label: "Source"})
  const targetValue = new Parameter<number, {label: string}>("value", 0, {label: "Target"})
  const tree = NodeTree.create({
    frames: [{id: "frame"}],
    nodes: [
      {
        id: "source",
        frameId: "frame",
        parameters: [sourceValue],
        sockets: [{id: "out", direction: "output", parameterId: "value", side: "right"}],
      },
      {
        id: "target",
        frameId: "frame",
        parameters: [targetValue],
        sockets: [{id: "in", direction: "input", parameterId: "value", side: "left"}],
      },
    ],
    links: [{
      id: "link",
      from: {nodeId: "source", socketId: "out"},
      to: {nodeId: "target", socketId: "in"},
    }],
  })
  return {tree, sourceValue, targetValue}
}

async function productionSource(owner = packageRoot): Promise<string> {
  const sources: string[] = []
  for await (const relativePath of new Bun.Glob("**/*.ts").scan({cwd: owner})) {
    if (/(?:^|\/)(?:spec|test|tests|node_modules)(?:\/|$)/u.test(relativePath)) continue
    sources.push(await Bun.file(resolve(owner, relativePath)).text())
  }
  return sources.join("\n")
}

function importSpecifiers(source: string): readonly string[] {
  return [...source.matchAll(/(?:from\s+|import\()\s*["']([^"']+)["']/gu)]
    .map(match => match[1]!)
}

/** Проверяет весь runtime-граф модели, включая самостоятельных владельцев значений. */
async function dependencyOwners(start: string): Promise<string[]> {
  const owners = new Set<string>()
  const pending = [start]
  while (pending.length > 0) {
    const owner = pending.pop()!
    if (owners.has(owner)) continue
    owners.add(owner)
    const manifest = await Bun.file(resolve(owner, "package.json")).json()
    for (const name of Object.keys({...manifest.dependencies, ...manifest.peerDependencies})) {
      let dependency = dirname(Bun.resolveSync(name, owner))
      while (!await Bun.file(resolve(dependency, "package.json")).exists()) {
        const parent = dirname(dependency)
        if (parent === dependency) throw new Error(`Не найден владелец зависимости ${name}`)
        dependency = parent
      }
      pending.push(dependency)
    }
  }
  return [...owners]
}

test("Обычный конструктор и строгое создание сохраняют разные правила", () => {
  const definition = {nodes: [], scopes: [{id: "root", kind: "graph" as const}]}
  expect(() => new NodeTree(definition)).toThrow("Use NodeTree.create()")
  const tree = NodeTree.create(definition)
  try {
    expect(tree).toBeInstanceOf(NodeTree)
    expect(tree.document().formatVersion).toBe(2)
    expect(() => new NodeTree(definition)).toThrow("Use NodeTree.create()")
  } finally {
    tree.dispose()
  }
})
