/** Сериализация сохраняет переносимые данные в каноническом порядке полей. */
import {describe, expect, test} from "bun:test"
import serializeNodeTreeDocument from "@zavx0z/immersive-nodes-model-tree-document-serialize"

describe.each([
  {name: "Пустой документ v1", props: {document: {links: {order: [], byId: {}}, nodes: {order: [], byId: {}},
    frames: {order: [], byId: {}}, formatVersion: 1 as const}}},
])("$name", ({props}) => {
  const serialized = serializeNodeTreeDocument(props.document)

  test("Канонический JSON", () => {
    expect(JSON.parse(serialized), "Переносимые данные совпадают с исходным документом").toEqual(props.document)
    expect(Object.keys(JSON.parse(serialized)), "Порядок полей следует каноническому документу дерева").toEqual([
      "formatVersion", "frames", "nodes", "links",
    ])
  })
})
