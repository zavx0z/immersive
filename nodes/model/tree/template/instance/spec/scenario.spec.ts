/** Ссылка хранит точную версию шаблона и адрес экземпляра. */
import {describe, expect, test} from "bun:test"
import instanceReference, {type ImmersiveNodesModelTreeTemplateInstance} from "@zavx0z/immersive-nodes-model-tree-template-instance"

describe.each([
  {
    name: "Точная ссылка на шаблон",
    props: {template: {id: "example/number-source", version: 2, kind: "node"}, identity: {id: "instance:source", localId: "source"}},
    expected: {id: "instance:source", templateId: "example/number-source", templateVersion: 2, localId: "source", frozen: true},
  },
  {
    name: "Сначала проверяется идентификатор шаблона",
    props: {template: {id: " ", version: 0, kind: "graph"}, identity: {id: "", localId: ""}},
    expected: {kind: "Error", message: "Template id must be non-empty"},
  },
  {
    name: "Идентификатор экземпляра предшествует локальному адресу",
    props: {template: {id: "example/subgraph", version: 0, kind: "graph"}, identity: {id: "", localId: ""}},
    expected: {kind: "Error", message: "Template instance id must be non-empty"},
  },
  {
    name: "Локальный адрес предшествует проверке версии",
    props: {template: {id: "example/subgraph", version: 0, kind: "graph"}, identity: {id: "instance:scope", localId: ""}},
    expected: {kind: "Error", message: "Template local identity id must be non-empty"},
  },
  {
    name: "Версия шаблона должна быть положительной",
    props: {template: {id: "example/subgraph", version: 0, kind: "graph"}, identity: {id: "instance:scope", localId: "scope"}},
    expected: {kind: "TypeError", message: "Template version must be a positive safe integer: example/subgraph"},
  },
] as const)("$name", ({props, expected}) => {
  let result: ImmersiveNodesModelTreeTemplateInstance.Output | Error
  try {
    result = instanceReference(props.template, props.identity)
  } catch (error) {
    if (!(error instanceof Error)) throw error
    result = error
  }

  test("Ссылка или точный отказ", () => {
    expect(result instanceof Error ? {kind: result.name, message: result.message} : {...result, frozen: Object.isFrozen(result)},
      "Результат раскрывает неизменяемую ссылку либо первую нарушенную часть идентичности").toEqual(expected)
  })
})
