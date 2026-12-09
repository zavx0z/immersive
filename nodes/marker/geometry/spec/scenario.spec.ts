/** Открытый и заполненный наконечники используют одну привязку к концу маршрута. */
import {describe, expect, test} from "bun:test"
import arrowGeometry from "@zavx0z/immersive-nodes-marker-geometry"

describe.each([
  {
    name: "Открытый наконечник",
    props: {placement: {position: {x: 20, y: 10}, direction: {x: 1, y: 0}},
      size: {length: 9, width: 8, offset: 0}, filled: false},
    expected: {tip: {x: 20, y: 10}, points: [{x: 20, y: 10}, {x: 11, y: 14}, {x: 11, y: 6}],
      d: "M 11 14 L 20 10 L 11 6"},
  },
  {
    name: "Заполненный наконечник со смещением",
    props: {placement: {position: {x: 0, y: 20}, direction: {x: 0, y: 1}},
      size: {length: 10, width: 12, offset: 2}, filled: true},
    expected: {tip: {x: 0, y: 18}, points: [{x: 0, y: 18}, {x: -6, y: 8}, {x: 6, y: 8}],
      d: "M 0 18 L -6 8 L 6 8 L 0 18"},
  },
])("$name", ({props, expected}) => {
  const result = arrowGeometry(props.placement, props.size, props.filled)

  test("Точки и контур", () => {
    expect(result, "Ось, размер и смещение определяют кончик, порядок точек и строку пути").toEqual(expected)
  })

  test("Форма результата", () => {
    expect(result.tip, "Кончик и первая точка представляют один объект").toBe(result.points[0])
    expect([result, result.points, ...result.points].map(Object.isFrozen),
      "Вызывающая сторона сама определяет неизменяемость результата").toEqual([false, false, false, false, false])
  })
})
