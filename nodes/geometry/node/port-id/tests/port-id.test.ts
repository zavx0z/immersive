/** Пары со слешем сохраняют разные адреса, а пустой идентификатор ноды отклоняется. */
import {expect, test} from "bun:test"
import portId from "@zavx0z/immersive-nodes-geometry-node-port-id"

test.each([
  {name: "Обычный адрес", props: {nodeId: "node", socketId: "out"}},
  {name: "Слеш в ноде", props: {nodeId: "node/part", socketId: "out"}},
  {name: "Слеш в сокете", props: {nodeId: "node", socketId: "part/out"}},
])("Однозначность и отказ · $name", ({props}) => {
  expect(portId("node/part", "out"), "Разделитель внутри идентификатора не смешивает адреса").not.toBe(portId("node", "part/out"))
  expect(() => portId("", props.socketId), "Пустой Node ID отклоняется").toThrow("non-empty")
})
