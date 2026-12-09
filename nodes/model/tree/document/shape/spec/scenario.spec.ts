/** Требуемая версия зависит от состава документа редактора. */
import {describe, expect, test} from "bun:test"
import requireNodeTreeDocumentShape from "@zavx0z/immersive-nodes-model-tree-document-shape"

describe.each([
  {name: "Базовая форма", props: {document: {formatVersion: 1, frames: {order: [], byId: {}},
    nodes: {order: [], byId: {}}, links: {order: [], byId: {}}}, expected: 1}},
  {name: "Группа требует v2", props: {document: {formatVersion: 1, frames: {order: [], byId: {}},
    nodes: {order: [], byId: {}}, links: {order: [], byId: {}}, groups: {order: ["group"], byId: {group: {}}}}, expected: 2}},
  {name: "Неизвестная версия", props: {document: {formatVersion: 3, frames: {order: [], byId: {}},
    nodes: {order: [], byId: {}}, links: {order: [], byId: {}}}, expected: "Malformed NodeTree document"}},
])("$name", ({props}) => {
  let result: number | TypeError
  try {
    result = requireNodeTreeDocumentShape(props.document)
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    result = error
  }

  test("Результат проверки формы", () => {
    expect(result instanceof TypeError ? result.message : result, "Форма определяет требуемую версию или причину отказа").toBe(props.expected)
  })
})
