/** Прямой и скруглённый путь получаются из точек готового ортогонального маршрута. */
import {describe, expect, test} from "bun:test"
import projectLinkRoute from "@zavx0z/immersive-nodes-routing-link-path"

describe.each([
  {
    name: "Прямая линия",
    props: {route: {kind: "orthogonal", points: [{x: 0, y: 0}, {x: 20, y: 0}]}},
    expected: {d: "M 0 0 L 20 0", bounds: {x: 0, y: 0, width: 20, height: 0}, segmentCount: 1},
  },
  {
    name: "Скруглённый поворот",
    props: {route: {kind: "orthogonal", points: [{x: 0, y: 0}, {x: 0, y: 30}, {x: 20, y: 30}]}},
    expected: {
      d: "M 0 0 L 0 20 C 0 26.666666666666664 3.333333333333334 30 10 30 L 20 30",
      bounds: {x: 0, y: 0, width: 20, height: 30},
      segmentCount: 3,
    },
  },
] as const)("$name", ({props, expected}) => {
  const projection = projectLinkRoute(props.route)

  test("Контур маршрута", () => {
    expect(projection.d, "Контур проходит между заданными концами с ожидаемым скруглением").toBe(expected.d)
    expect(projection.segmentCount, "Количество сегментов включает переход в углу, если он присутствует").toBe(expected.segmentCount)
  })

  test("Границы маршрута", () => {
    expect(projection.bounds, "Границы охватывают исходные точки ортогональной линии").toEqual(expected.bounds)
  })
})
