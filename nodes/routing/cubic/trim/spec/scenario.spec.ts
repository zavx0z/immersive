/** Длина зазоров определяет видимую часть готовой кубической цепочки. */
import {describe, expect, test} from "bun:test"
import trimCubicCurves from "@zavx0z/immersive-nodes-routing-cubic-trim"

describe.each([
  {
    name: "Зазоры с обоих концов",
    props: {
      curves: [{startPoint: {x: 0, y: 0}, controlPoints: [{x: 10, y: 0}, {x: 20, y: 0}], endPoint: {x: 30, y: 0}}],
      start: 6,
      end: 9,
    },
    expected: {startX: 6, endX: 21, sameChain: false},
  },
  {
    name: "Цепочка без зазоров",
    props: {
      curves: [{startPoint: {x: 0, y: 0}, controlPoints: [{x: 10, y: 0}, {x: 20, y: 0}], endPoint: {x: 30, y: 0}}],
      start: 0,
      end: 0,
    },
    expected: {startX: 0, endX: 30, sameChain: true},
  },
] as const)("$name", ({props, expected}) => {
  const result = trimCubicCurves(props.curves, props.start, props.end)

  test("Концы видимой цепочки", () => {
    expect(result[0]?.startPoint.x, "Начальный зазор отсчитывается вдоль цепочки").toBeCloseTo(expected.startX, 7)
    expect(result.at(-1)?.endPoint.x, "Конечный зазор отсчитывается от конца цепочки").toBeCloseTo(expected.endX, 7)
  })

  test("Возвращаемая цепочка", () => {
    expect(result === props.curves, "При нулевых зазорах сохраняется исходный массив").toBe(expected.sameChain)
  })
})
