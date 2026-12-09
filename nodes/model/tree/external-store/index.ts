/**
Предоставляет снимки и подписки заимствованного NodeTree.

Снимок всего дерева отслеживает значения и топологию. Отдельная подписка
наблюдает только топологию, а адрес узла и параметра выдаёт подписку на его значение.

@packageDocumentation
*/
import type {default as NodeTree, ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesModelTreeExternalStore as Contract} from "./contract"

type NodeJsonValue = ReturnType<Tree.Output["parameter"]>["value"]
type NodeTreeParameterSnapshot<P extends ParameterReference> = ReturnType<Tree.Output<P>["getSnapshot"]>["nodes"][number]["parameters"][number]
type NodeTreeSnapshot<
  P extends ParameterReference,
  F extends NodeJsonValue,
  N extends NodeJsonValue,
  S extends NodeJsonValue,
  L extends NodeJsonValue,
> = ReturnType<Tree.Output<P, F, N, S, L>["getSnapshot"]>
type NodeTreeTopologyDelta = Extract<Parameters<Parameters<Tree.Output["subscribeDelta"]>[0]>[0], {kind: "topology"}>
type ParameterReference = NonNullable<Tree.Input[0]["nodes"][number]["parameters"]>[number]

export type {ImmersiveNodesModelTreeExternalStore} from "./contract"

/**
Связывает синхронные снимки и уведомления с переданным деревом.

При одиночном добавлении узла снимок топологии удерживает прежние части.
Подписка параметра использует тот же экземпляр, который хранит дерево.
Клиент завершает свои подписки, а создатель дерева завершает его жизненный цикл.

@typeParam TParameter - Тип живого параметра в переданном дереве.
@typeParam TFrameMetadata - Метаданные Frame.
@typeParam TNodeMetadata - Метаданные узлов.
@typeParam TSocketMetadata - Метаданные сокетов.
@typeParam TLinkMetadata - Метаданные связей.
@param tree - Заимствованное дерево, которое создал и освобождает вызывающий код.
@returns Общий Store снимка дерева, канал топологии и адресные пары для параметров.
*/
export default function createNodeTreeExternalStore<
  TParameter extends ParameterReference,
  TFrameMetadata extends NodeJsonValue,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
  TLinkMetadata extends NodeJsonValue,
>(tree: Contract.Input<
  TParameter,
  TFrameMetadata,
  TNodeMetadata,
  TSocketMetadata,
  TLinkMetadata
>): Contract.Output<NodeTreeSnapshot<
  TParameter,
  TFrameMetadata,
  TNodeMetadata,
  TSocketMetadata,
  TLinkMetadata
>, NodeTreeParameterSnapshot<TParameter>> {
  type Snapshot = NodeTreeSnapshot<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  >
  type Store = Contract.Output<Snapshot, NodeTreeParameterSnapshot<TParameter>>
  type ParameterStore = ReturnType<Store["parameter"]>
  type ParameterStoreRecord = Readonly<{
    nodeId: string
    parameterId: string
    parameter: TParameter
    store: ParameterStore
  }>
  let topologyUpdate: ReturnType<Store["getTopologyUpdate"]> = Object.freeze({
    mode: "initial",
    snapshot: tree.getSnapshot(),
    delta: null,
  })
  const parameterStores = new Map<string, ParameterStoreRecord>()
  const topologyListeners = new Set<() => void>()
  const parameter = (nodeId: string, parameterId: string): ParameterStore => {
    const key = JSON.stringify([nodeId, parameterId])
    const current = tree.parameter(nodeId, parameterId)
    const retained = parameterStores.get(key)
    if (retained?.parameter === current) return retained.store
    let snapshot = current.snapshot() as NodeTreeParameterSnapshot<TParameter>
    const store = Object.freeze({
      subscribe(listener: () => void) {
        return current.subscribe(() => {
          snapshot = current.snapshot() as NodeTreeParameterSnapshot<TParameter>
          listener()
        })
      },
      getSnapshot() { return snapshot },
    }) satisfies ParameterStore
    parameterStores.set(key, Object.freeze({nodeId, parameterId, parameter: current, store}))
    return store
  }
  const pruneParameterStores = (): void => {
    for (const [key, record] of parameterStores) {
      try {
        if (tree.parameter(record.nodeId, record.parameterId) !== record.parameter) parameterStores.delete(key)
      } catch {
        parameterStores.delete(key)
      }
    }
  }
  tree.subscribeDelta(delta => {
    if (delta.kind !== "topology") return
    const appended = appendTopologySnapshot(topologyUpdate.snapshot, tree, delta)
    if (appended === null) pruneParameterStores()
    topologyUpdate = Object.freeze({
      mode: appended === null ? "full" : "append-node",
      snapshot: appended ?? tree.getSnapshot(),
      delta,
    })
    const errors: unknown[] = []
    for (const listener of [...topologyListeners]) {
      try { listener() } catch (error) { errors.push(error) }
    }
    if (errors.length > 0) throw new AggregateError(errors, "NodeTree topology store listener failure")
  })
  return Object.freeze({
    subscribe: (listener: () => void) => tree.subscribe(listener),
    getSnapshot: () => tree.getSnapshot(),
    subscribeTopology(listener: () => void) {
      topologyListeners.add(listener)
      let subscribed = true
      return () => {
        if (!subscribed) return
        subscribed = false
        topologyListeners.delete(listener)
      }
    },
    getTopologySnapshot: () => topologyUpdate.snapshot,
    getTopologyUpdate: () => topologyUpdate,
    parameter,
  })
}

function appendTopologySnapshot<
  TParameter extends ParameterReference,
  TFrameMetadata extends NodeJsonValue,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
  TLinkMetadata extends NodeJsonValue,
>(
  previous: NodeTreeSnapshot<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  >,
  tree: NodeTree<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>,
  delta: NodeTreeTopologyDelta,
): NodeTreeSnapshot<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata> | null {
  if (delta.removed.length !== 0 || delta.updated.length !== 0 ||
    tree.nodes.length !== previous.nodes.length + 1) return null
  const addedNodes = delta.added.filter(address => address.kind === "node")
  if (addedNodes.length !== 1) return null
  const addedId = addedNodes[0]!.id
  if (delta.added.some(address => address.kind !== "node" &&
    (!("nodeId" in address) || address.nodeId !== addedId))) return null
  const node = tree.nodes[tree.nodes.length - 1]
  if (node === undefined || node.id !== addedId) return null
  const snapshotNode = Object.freeze({
    id: node.id,
    ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
    ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
    ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
    ...(node.instance === undefined ? {} : {instance: node.instance}),
    parameters: Object.freeze((node.parameters ?? []).map(parameter => parameter.snapshot())),
    sockets: node.sockets ?? Object.freeze([]),
    ...(node.metadata === undefined ? {} : {metadata: node.metadata}),
  })
  return Object.freeze({
    ...previous,
    revision: delta.revision,
    topologyRevision: delta.topologyRevision,
    nodes: Object.freeze([...previous.nodes, snapshotNode]),
  }) as NodeTreeSnapshot<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>
}
