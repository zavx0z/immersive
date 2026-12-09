/** Живое дерево сохраняет ссылку на параметр и обновляет снимок после записи. */
import {afterAll, describe, expect, test} from "bun:test"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import NodeTree from "@zavx0z/immersive-nodes-tree"

describe.each([
  {name: "Изменение числа", props: {id: "first", initial: 1, next: 2}},
  {name: "Переход через ноль", props: {id: "second", initial: -1, next: 0}},
])("$name", ({props}) => {
  const parameter = new Parameter<number>("value", props.initial)
  const tree = new NodeTree({nodes: [{id: props.id, parameters: [parameter]}]})
  afterAll(() => tree.dispose())
  const before = tree.getSnapshot()
  const retained = tree.parameter(props.id, "value")
  const revisions: number[] = []
  const release = tree.subscribe(change => revisions.push(change.revision))
  parameter.set(props.next)
  const after = tree.getSnapshot()
  const stable = tree.getSnapshot()
  release()

  test("Топология сохраняет переданный параметр", () => {
    expect(retained, "Дерево возвращает тот же экземпляр").toBe(parameter)
    expect(after.topologyRevision, "Запись значения не меняет топологию").toBe(before.topologyRevision)
  })

  test("Снимок обновляется один раз", () => {
    expect(before.nodes[0]?.parameters[0]?.value, "Прежний снимок сохраняет значение").toBe(props.initial)
    expect(after.nodes[0]?.parameters[0]?.value, "Новый снимок содержит записанное число").toBe(props.next)
    expect(stable, "Повторное чтение сохраняет ссылку").toBe(after)
    expect(revisions, "Подписчик видит одну ревизию").toEqual([1])
  })
})
