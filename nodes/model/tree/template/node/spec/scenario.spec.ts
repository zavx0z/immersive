/** Шаблон присоединяется к уже собранной ноде с её параметрами и разъёмами. */
import {describe, expect, test} from "bun:test"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import instantiateNodeTemplate from "@zavx0z/immersive-nodes-model-tree-template-node"

describe.each([
  {
    name: "Нода с живым параметром",
    props: {
      template: {id: "example/number-source", version: 1, kind: "node"},
      identity: {id: "instance:source", localId: "source"},
      parameter: {id: "value", value: 2, presentation: {label: "Значение"}},
      node: {
        id: "source",
        frameId: "frame",
        scopeId: "scope",
        groupId: "group",
        sockets: [{id: "out", direction: "output", parameterId: "value", side: "right",
          valueType: {id: "float", version: 1}, metadata: {labels: ["Выход"]}}],
        metadata: {labels: ["Источник"]},
      },
    },
  },
] as const)("$name", ({props}) => {
  const parameter = new Parameter(props.parameter.id, props.parameter.value, props.parameter.presentation)
  const parameters = [parameter]
  const result = instantiateNodeTemplate(props.template, props.identity, {...props.node, parameters})

  test("Нода и ссылка", () => {
    expect(result, "Нода сохраняет адреса области, группы и фрейма и получает точную ссылку").toMatchObject({
      id: "source",
      frameId: "frame",
      scopeId: "scope",
      groupId: "group",
      instance: {id: "instance:source", templateId: "example/number-source", templateVersion: 1, localId: "source"},
    })
    expect([result, result.instance].every(Object.isFrozen), "Форма ноды и её ссылка неизменяемы").toBe(true)
  })

  test("Заимствованный параметр", () => {
    const retained: typeof parameter | undefined = result.parameters?.[0]
    expect(retained, "Нода заимствует исходный типизированный Parameter Store").toBe(parameter)
    expect(result.parameters, "Состав параметров отделён от переданного массива").not.toBe(parameters)
    expect(Object.isFrozen(result.parameters), "Заимствованные параметры лежат в неизменяемом массиве").toBe(true)
  })

  test("Разъёмы и метаданные", () => {
    const metadata: typeof props.node.metadata | undefined = result.metadata
    const socketMetadata: typeof props.node.sockets[number]["metadata"] | undefined = result.sockets?.[0]?.metadata
    expect(result.sockets, "Разъём сохраняет сторону, привязку, тип и метаданные").toEqual(props.node.sockets)
    expect(result.sockets, "Массив разъёмов скопирован").not.toBe(props.node.sockets)
    expect(result.sockets?.[0], "Форма разъёма скопирована").not.toBe(props.node.sockets[0])
    expect(metadata, "Метаданные ноды сохраняют полный исходный состав").toEqual(props.node.metadata)
    expect(metadata, "Нода получает собственную копию метаданных").not.toBe(props.node.metadata)
    expect(socketMetadata, "Разъём получает собственную копию метаданных").not.toBe(props.node.sockets[0].metadata)
    expect([result.sockets, result.sockets?.[0], result.sockets?.[0]?.valueType, metadata, metadata?.labels,
      socketMetadata, socketMetadata?.labels].every(Object.isFrozen), "Копии разъёмов и вложенных данных неизменяемы").toBe(true)
  })
})
