/** Восстановление создаёт собственное дерево и применяет политику к типизированным значениям. */
import {afterAll, describe, expect, test} from "bun:test"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import hydrateNodeTree from "@zavx0z/immersive-nodes-model-tree-document-hydrate"

describe.each([
  {name: "Документ v1", props: {formatVersion: 1, typed: false, initialChecks: []}},
  {name: "Типизированный документ v2", props: {formatVersion: 2, typed: true, initialChecks: [2, 2]}},
])("$name", ({props}) => {
  const checkedValues: unknown[] = []
  const tree = hydrateNodeTree({
    formatVersion: props.formatVersion,
    frames: {order: [], byId: {}},
    nodes: {order: ["source"], byId: {source: {
      parameters: {order: ["value"], byId: {value: {
        value: 2,
        presentation: {label: "Значение"},
        ...(props.typed ? {valueType: {id: "float", version: 1}} : {}),
      }}},
      sockets: {order: [], byId: {}},
    }}},
    links: {order: [], byId: {}},
  }, {
    validateParameterValue: (type, value) => {
      checkedValues.push(value)
      return type.id === "float" && typeof value === "number" && value >= 0
    },
  })
  afterAll(() => tree.dispose())

  test("Доступ к восстановленному дереву", () => {
    const parameter = tree.parameter("source", "value")
    expect(parameter, "Восстановление использует канонический класс Parameter").toBeInstanceOf(Parameter)
    expect(parameter.value, "Сохранённое значение доступно по адресу параметра").toBe(2)
    expect(tree.document().formatVersion, "Документ сохраняет версию своих данных").toBe(props.formatVersion)
    expect(checkedValues, "Политика применяется при создании типизированного Parameter и дерева").toEqual([...props.initialChecks])
    expect(Object.getOwnPropertyDescriptor(hydrateNodeTree, "maxFormatVersion"), "Верхняя поддерживаемая версия доступна только для чтения").toEqual({
      value: 2,
      enumerable: true,
      writable: false,
      configurable: false,
    })
  })
})
