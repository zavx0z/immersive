/**
Переносимый документ восстанавливается в живое дерево с собственными параметрами.
Исходные данные проверяются до создания модели. Проверка типизированных значений сохраняется для дальнейших записей.

@packageDocumentation
*/
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import createValidatedParameter from "@zavx0z/immersive-nodes-model-parameter-validated"
import applyJsonPatch from "@zavx0z/immersive-tech-json-patch"
import NodeTree from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesModelTreeDocumentHydrate as Contract} from "./contract"
import {NODE_TREE_DOCUMENT_FORMAT_VERSION, requirePortableNodeTreeDocument} from "./src/document.ts"

type NodeJsonValue = Contract.Input[0]
type Ordered<T> = Pick<ReturnType<Contract.Output["document"]>["nodes"], "order"> & Readonly<{
  byId: Readonly<Record<string, T>>
}>

export type {ImmersiveNodesModelTreeDocumentHydrate} from "./contract"

/**
Восстанавливает дерево из документа с точными индексами order/byId.

@param source - Переносимый JSON-документ или его текст.
@param options - Политики проверки дерева и типизированных значений.
@returns Независимое дерево с новыми хранилищами параметров.
*/
function hydrateNodeTree(
  source: Contract.Input[0],
  options: NonNullable<Contract.Input[1]> = {},
): Contract.Output {
  const value = applyJsonPatch(typeof source === "string" ? parseJson(source) : source, [])
  const document = requirePortableNodeTreeDocument(value)
  const scopes = document.scopes === undefined
    ? undefined
    : entries(document.scopes, "Graph Scope").map(([id, scope]) => ({id, ...scope}))
  const groups = document.groups === undefined
    ? undefined
    : entries(document.groups, "Node Group").map(([id, group]) => ({id, ...group}))
  const templates = document.templates === undefined
    ? undefined
    : entries(document.templates, "Node Template").map(([id, template]) => ({id, ...template}))
  const frames = entries(document.frames, "Frame").map(([id, frame]) => ({id, ...frame}))
  const nodes = entries(document.nodes, "Node").map(([id, node]) => ({
    id,
    ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
    ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
    ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
    ...(node.instance === undefined ? {} : {instance: node.instance}),
    parameters: entries(node.parameters, `Parameter on ${id}`).map(([parameterId, parameter]) =>
      parameter.valueType !== undefined && options.validateParameterValue !== undefined
        ? createValidatedParameter(
            parameterId,
            parameter.value,
            parameter.presentation,
            parameter.valueType,
            options.validateParameterValue,
          )
        : new Parameter(
            parameterId,
            parameter.value,
            parameter.presentation,
            parameter.valueType,
          )),
    sockets: entries(node.sockets, `Socket on ${id}`).map(([socketId, socket]) => ({
      id: socketId,
      ...socket,
    })),
    ...(node.metadata === undefined ? {} : {metadata: node.metadata}),
  }))
  const links = entries(document.links, "Link").map(([id, link]) => ({id, ...link}))
  return NodeTree.create({
    ...(scopes === undefined ? {} : {scopes}),
    ...(groups === undefined ? {} : {groups}),
    ...(templates === undefined ? {} : {templates}),
    frames,
    nodes,
    links,
  }, options)
}

function parseJson(source: string): NodeJsonValue {
  try {
    return JSON.parse(source) as NodeJsonValue
  } catch (error) {
    throw new TypeError("Serialized NodeTree document must be valid JSON", {cause: error})
  }
}

function entries<T>(ordered: Ordered<T>, label: string): readonly (readonly [string, T])[] {
  const seen = new Set<string>()
  const result = ordered.order.map((id) => {
    if (seen.has(id)) throw new Error(`${label} order contains duplicate id: ${id}`)
    seen.add(id)
    if (!Object.hasOwn(ordered.byId, id)) throw new Error(`${label} order references missing byId entry: ${id}`)
    return [id, ordered.byId[id] as T] as const
  })
  for (const id of Object.keys(ordered.byId)) {
    if (!seen.has(id)) throw new Error(`${label} byId entry is missing from order: ${id}`)
  }
  return result
}

export default Object.defineProperty(hydrateNodeTree, "maxFormatVersion", {
  value: NODE_TREE_DOCUMENT_FORMAT_VERSION,
  enumerable: true,
  writable: false,
  configurable: false,
}) as typeof hydrateNodeTree & {
  /** Наибольшая версия переносимого документа, которую принимает восстановление. */
  readonly maxFormatVersion: typeof NODE_TREE_DOCUMENT_FORMAT_VERSION
}
