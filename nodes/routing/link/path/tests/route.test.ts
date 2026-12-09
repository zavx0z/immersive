/** Проекция и подготовка кубического маршрута сохраняют одно состояние пути. */
import {expect, test} from "bun:test"
import projectLinkRoute from "@zavx0z/immersive-nodes-routing-link-path"

test("Свойства default вызывают операции того же пути", () => {
  expect(projectLinkRoute.length).toBe(1)
  expect(Object.isExtensible(projectLinkRoute)).toBe(true)
  for (const name of ["normalizeLinkRoute", "createCubicLinkRoute", "projectLinkEndpoints", "projectLinkArrowheads", "projectLinkMarkers"] as const) {
    const descriptor = Object.getOwnPropertyDescriptor(projectLinkRoute, name)
    expect(descriptor?.value).toBe(projectLinkRoute[name])
    expect(descriptor?.writable).toBe(false)
    expect(descriptor?.configurable).toBe(false)
  }

  const orthogonal = projectLinkRoute.normalizeLinkRoute({kind: "orthogonal", points: [{x: 0, y: 0}, {x: 20, y: 0}]})
  const projected = projectLinkRoute(orthogonal)
  expect(projectLinkRoute.normalizeLinkRoute(orthogonal)).toBe(orthogonal)
  expect(projectLinkRoute(orthogonal)).toBe(projected)

  const route = projectLinkRoute.createCubicLinkRoute([{
    startPoint: {x: 0, y: 0},
    controlPoints: [{x: 0, y: 32}, {x: 0, y: 64}],
    endPoint: {x: 0, y: 96},
  }], {start: 4, end: 8})
  const visible = projectLinkRoute(route)
  expect(projectLinkRoute(projectLinkRoute.normalizeLinkRoute(route))).toBe(visible)
  expect(visible.bounds.y).toBeCloseTo(4, 7)
  expect(visible.bounds.height).toBeCloseTo(84, 7)
  expect(projectLinkRoute.projectLinkEndpoints(route)).toEqual({
    start: {position: {x: 0, y: 0}, direction: {x: 0, y: -1}},
    end: {position: {x: 0, y: 96}, direction: {x: 0, y: 1}},
  })
  expect(projectLinkRoute.projectLinkArrowheads(route, true, true).map(marker => marker.side)).toEqual(["start", "end"])
  expect(projectLinkRoute.projectLinkMarkers(route, {end: {length: 10, width: 8, offset: 4}})[0]?.tip).toEqual({x: 0, y: 92})

  expect(() => projectLinkRoute({kind: "path", projection: visible})).toThrow("Link route: path requires createCubicLinkRoute")
})
