import {expect, test} from "bun:test"
import createNodeTreeExternalStore from "@zavx0z/immersive-nodes-model-tree-external-store"
import {createNodeTree} from "@zavx0z/immersive-nodes-tree"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"

test("Общие и адресные снимки используют исходное дерево", () => {
  const {tree, sourceValue} = createFixture("labels")
  try {
    const store = createNodeTreeExternalStore(tree)
    const before = store.getSnapshot()
    expect(store.getSnapshot()).toBe(before)
    expect(store.getSnapshot()).toBe(tree.getSnapshot())

    const parameterStore = store.parameter("source", "value")
    expect(store.parameter("source", "value")).toBe(parameterStore)
    expect(parameterStore.getSnapshot()).toEqual(sourceValue.snapshot())
    let treeNotifications = 0
    let parameterNotifications = 0
    const unsubscribeTree = store.subscribe(() => treeNotifications += 1)
    const unsubscribeParameter = parameterStore.subscribe(() => parameterNotifications += 1)

    try {
      sourceValue.set(3)
      const after = store.getSnapshot()
      expect(after).not.toBe(before)
      expect(before.nodes[0]?.parameters[0]?.value).toBe(1)
      expect(after.nodes[0]?.parameters[0]?.value).toBe(3)
      expect(parameterStore.getSnapshot()).toEqual(sourceValue.snapshot())
      expect(treeNotifications).toBe(1)
      expect(parameterNotifications).toBe(1)
    } finally {
      unsubscribeTree()
      unsubscribeParameter()
    }
  } finally {
    tree.dispose()
  }
})

test("Адресная подписка получает изменения своего параметра до отписки", () => {
  const {tree} = createFixture("none")
  const store = createNodeTreeExternalStore(tree)
  const target = store.parameter("target", "value")
  let treeNotifications = 0
  let targetNotifications = 0
  const unsubscribeTree = store.subscribe(() => treeNotifications += 1)
  const unsubscribeTarget = target.subscribe(() => targetNotifications += 1)
  try {
    tree.parameter("source", "value").set(2)
    const afterSource = {tree: treeNotifications, target: targetNotifications}
    tree.parameter("target", "value").set(4)
    const afterTarget = {tree: treeNotifications, target: targetNotifications}
    const targetSnapshot = target.getSnapshot()
    unsubscribeTarget()
    unsubscribeTree()
    tree.parameter("target", "value").set(6)
    expect({
      afterSource,
      afterTarget,
      afterUnsubscribe: {tree: treeNotifications, target: targetNotifications},
      targetSnapshot,
      stableStore: target === store.parameter("target", "value"),
    }).toEqual({
      afterSource: {tree: 1, target: 0},
      afterTarget: {tree: 2, target: 1},
      afterUnsubscribe: {tree: 2, target: 1},
      targetSnapshot: {id: "value", value: 4, revision: 1, presentation: null},
      stableStore: true,
    })
  } finally {
    unsubscribeTarget()
    unsubscribeTree()
    tree.dispose()
  }
})

test("Канал топологии различает начальный снимок, добавление и полное обновление", () => {
  const {tree} = createFixture("none")
  const store = createNodeTreeExternalStore(tree)
  const modes = [store.getTopologyUpdate().mode]
  let notifications = 0
  const unsubscribe = store.subscribeTopology(() => notifications += 1)
  try {
    tree.parameter("source", "value").set(2)
    const afterValueWrite = notifications
    tree.reconcile({
      expectedRevision: tree.revision,
      definition: {...tree.definition(), nodes: [...tree.nodes, {id: "appended"}]},
    })
    modes.push(store.getTopologyUpdate().mode)
    const appendDelta = store.getTopologyUpdate().delta
    tree.reconcile({
      expectedRevision: tree.revision,
      definition: {...tree.definition(), nodes: tree.nodes.filter(node => node.id !== "appended")},
    })
    modes.push(store.getTopologyUpdate().mode)
    expect({
      modes,
      afterValueWrite,
      topologyNotifications: notifications,
      appendDelta,
      finalNodes: store.getTopologySnapshot().nodes.map(node => node.id),
    }).toMatchObject({
      modes: ["initial", "append-node", "full"],
      afterValueWrite: 0,
      topologyNotifications: 2,
      appendDelta: {added: [{kind: "node", id: "appended"}], removed: [], updated: []},
      finalNodes: ["source", "target"],
    })
  } finally {
    unsubscribe()
    tree.dispose()
  }
})

function createFixture(presentation: "labels" | "none") {
  const labelled = presentation === "labels"
  const sourceValue = new Parameter<number, {label: string} | null>("value", 1, labelled ? {label: "Source"} : null)
  const targetValue = new Parameter<number, {label: string} | null>("value", 0, labelled ? {label: "Target"} : null)
  const tree = createNodeTree({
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
        ...(labelled ? {frameId: "frame"} : {}),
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
  return {tree, sourceValue}
}
