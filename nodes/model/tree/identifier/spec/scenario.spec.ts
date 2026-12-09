/** Идентификатор проверяется до записи адреса сущности дерева. */
import {describe, expect, test} from "bun:test"
import requireIdentifier, {type ImmersiveNodesModelTreeIdentifier} from "@zavx0z/immersive-nodes-model-tree-identifier"

describe.each([
  {
    name: "Непустой идентификатор области",
    props: {value: "  nested  ", label: "Graph Scope"},
    expected: undefined,
  },
  {
    name: "Пробельный идентификатор шаблона",
    props: {value: " \t ", label: "Template"},
    expected: {kind: "Error", message: "Template id must be non-empty"},
  },
] as const)("$name", ({props, expected}) => {
  let result: ImmersiveNodesModelTreeIdentifier.Output | Error
  try {
    result = requireIdentifier(props.value, props.label)
  } catch (error) {
    if (!(error instanceof Error)) throw error
    result = error
  }

  test("Проверка идентификатора", () => {
    expect(result instanceof Error ? {kind: result.name, message: result.message} : result,
      "Проверка принимает непустую строку или сообщает роль отвергнутого идентификатора").toEqual(expected)
  })
})
