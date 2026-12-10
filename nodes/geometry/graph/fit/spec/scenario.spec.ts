/**
Вписывание сохраняет центр графа при ограничениях viewport и масштаба.

@packageDocumentation
*/
import {describe, expect, test} from "bun:test"
import fitGraph from "@zavx0z/immersive-nodes-geometry-graph-fit"

describe.each([
  {
    name: "Ограничение шириной viewport",
    props: {bounds: {x: 20, y: -10, width: 100, height: 50}, width: 300, height: 180, padding: 20, minScale: 0.1, maxScale: 3},
    expected: {x: -32, y: 51, scale: 2.6},
  },
  {
    name: "Нижняя граница масштаба",
    props: {bounds: {x: -50, y: 80, width: 2000, height: 800}, width: 300, height: 180, padding: 20, minScale: 0.25, maxScale: 3},
    expected: {x: -87.5, y: -30, scale: 0.25},
  },
  {
    name: "Верхняя граница масштаба",
    props: {bounds: {x: 20, y: -10, width: 100, height: 50}, width: 300, height: 180, padding: 20, minScale: 0.1, maxScale: 0.5},
    expected: {x: 115, y: 82.5, scale: 0.5},
  },
  {
    name: "Нулевой размер графа и отступ больше viewport",
    props: {bounds: {x: 10, y: -20, width: 0, height: 0}, width: 15, height: 5, padding: 20, minScale: 0, maxScale: 10},
    expected: {x: -2.5, y: 22.5, scale: 1},
  },
] as const)("$name", ({props, expected}) => {
  const result = fitGraph(props.bounds, props.width, props.height, props.padding, props.minScale, props.maxScale)

  test("Преобразование", () => {
    expect(result, "Масштаб учитывает отступ и границы, смещение совмещает центры").toEqual(expected)
    expect(Object.isFrozen(result), "Рассчитанное преобразование неизменяемо").toBe(true)
  })
})
