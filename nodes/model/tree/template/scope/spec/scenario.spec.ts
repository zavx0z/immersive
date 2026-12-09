/** Шаблон графа связывается с вложенной областью по её готовому адресу. */
import {describe, expect, test} from "bun:test"
import instantiateGraphTemplate from "@zavx0z/immersive-nodes-model-tree-template-scope"

describe.each([
  {
    name: "Вложенный граф в родительской области",
    props: {
      template: {id: "example/subgraph", version: 2, kind: "graph"},
      identity: {id: "instance:group", localId: "graph"},
      scope: {id: "nested", parentScopeId: "root", metadata: {labels: ["Вложенный граф"]}},
    },
  },
] as const)("$name", ({props}) => {
  const result = instantiateGraphTemplate(props.template, props.identity, props.scope)

  test("Адрес и ссылка", () => {
    expect(result, "Форма содержит вложенную область, её родителя и точную ссылку шаблона").toEqual({
      id: "nested",
      kind: "subgraph",
      parentScopeId: "root",
      instance: {id: "instance:group", templateId: "example/subgraph", templateVersion: 2, localId: "graph"},
      metadata: props.scope.metadata,
    })
    expect([result, result.instance].every(Object.isFrozen), "Область и ссылка неизменяемы").toBe(true)
  })

  test("Метаданные области", () => {
    const metadata: typeof props.scope.metadata | undefined = result.metadata
    expect(metadata, "Область получила копию переданных метаданных").not.toBe(props.scope.metadata)
    expect([metadata, metadata?.labels].every(Object.isFrozen), "Вложенные метаданные неизменяемы").toBe(true)
  })
})
