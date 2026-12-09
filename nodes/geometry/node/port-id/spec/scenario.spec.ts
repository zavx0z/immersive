/** Адрес порта Layout сохраняет границы идентификаторов ноды и сокета. */
import {describe, expect, test} from "bun:test"
import portId from "@zavx0z/immersive-nodes-geometry-node-port-id"

describe.each([
  {name: "Обычный адрес", props: {nodeId: "node", socketId: "out"}},
  {name: "Слеш в ноде", props: {nodeId: "node/part", socketId: "out"}},
  {name: "Слеш в сокете", props: {nodeId: "node", socketId: "part/out"}},
])("$name", ({props}) => {
  const result = portId(props.nodeId, props.socketId)
  test("Однозначный адрес порта", () => {
    expect(JSON.parse(result), "Идентификаторы сохраняются без потерь").toEqual([props.nodeId, props.socketId])
  })
})
