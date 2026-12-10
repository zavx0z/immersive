/**
Пересечение учитывает касание границы и отступ видимой области.

@packageDocumentation
*/
import {describe, expect, test} from "bun:test"
import intersects from "@zavx0z/immersive-nodes-geometry-graph-intersection"

describe.each([
  {
    name: "Касание угла",
    props: {viewport: {x: 10, y: 20, width: 100, height: 50}, rect: {x: 110, y: 70, width: 4, height: 4}},
    expected: true,
  },
  {
    name: "Зазор до границы",
    props: {viewport: {x: 10, y: 20, width: 100, height: 50}, rect: {x: 111, y: 69, width: 4, height: 4}},
    expected: false,
  },
  {
    name: "Касание за счёт положительного overscan",
    props: {viewport: {x: 10, y: 20, width: 100, height: 50, overscan: 5}, rect: {x: 115, y: 70, width: 4, height: 4}},
    expected: true,
  },
  {
    name: "Потеря пересечения при отрицательном overscan",
    props: {viewport: {x: 10, y: 20, width: 100, height: 50, overscan: -5}, rect: {x: 10, y: 30, width: 4, height: 4}},
    expected: false,
  },
  {
    name: "Видимая область не задана",
    props: {viewport: undefined, rect: {x: 500, y: 700, width: 4, height: 4}},
    expected: true,
  },
] as const)("$name", ({props, expected}) => {
  const visible = intersects(props.viewport, props.rect)

  test("Попадание в область", () => {
    expect(visible, "Пересечение учитывает границы viewport и переданный отступ").toBe(expected)
  })
})
