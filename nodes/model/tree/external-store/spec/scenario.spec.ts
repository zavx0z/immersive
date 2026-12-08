/** При добавлении узла подписчик получает обновление с прежними частями снимка. */
import {afterAll, describe, expect, test} from "bun:test"
import createNodeTreeExternalStore from "@zavx0z/immersive-nodes-model-tree-external-store"
import {createNodeTree} from "@zavx0z/immersive-nodes-tree"

describe.each([
  {name: "Одиночное добавление узла", props: {nodeId: "added"}},
])("$name", ({props}) => {
  const tree = createNodeTree({frames: [{id: "frame"}], nodes: [{id: "source", frameId: "frame"}]})
  afterAll(() => tree.dispose())
  const store = createNodeTreeExternalStore(tree)

  test("Уведомление с прежними частями снимка", () => {
    const initial = store.getTopologyUpdate()
    const updates: Array<ReturnType<typeof store.getTopologyUpdate>> = []
    const unsubscribe = store.subscribeTopology(() => updates.push(store.getTopologyUpdate()))
    try {
      tree.reconcile({
        expectedRevision: tree.revision,
        definition: {...tree.definition(), nodes: [...tree.nodes, {id: props.nodeId}]},
      })
      const update = store.getTopologyUpdate()
      expect([initial.mode, update.mode], "Одиночное добавление даёт сокращённое обновление топологии")
        .toEqual(["initial", "append-node"])
      expect(updates, "Подписчик получает одно обновление текущего снимка").toEqual([update])
      expect(update.snapshot.nodes.map(node => node.id), "Добавленный узел следует за существующими")
        .toEqual(["source", props.nodeId])
      expect(update.snapshot.nodes[0], "Первый узел сохраняет идентичность снимка").toBe(initial.snapshot.nodes[0])
      expect(update.snapshot.frames, "Список Frames повторно используется без изменений").toBe(initial.snapshot.frames)
    } finally {
      unsubscribe()
    }
  })
})
