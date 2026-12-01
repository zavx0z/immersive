/** Плоскость документа связывает логические координаты с физическим расположением одного корня. */
import {describe, expect, test} from "bun:test"
import {Object3D, Ray, Vector3} from "@zavx0z/immersive-engine"
import DocumentPlane from "@zavx0z/immersive-renderer-document-plane"

describe.each([
  {name: "Одинаковый масштаб осей", props: {scaleX: 2, scaleY: undefined}},
  {name: "Независимый вертикальный масштаб", props: {scaleX: 2, scaleY: 3}},
])("$name", ({props}) => {
  const content = new Object3D()
  const plane = new DocumentPlane({
    content,
    viewport: {width: 80, height: 40},
    worldUnitsPerPixel: props.scaleX,
    ...(props.scaleY === undefined ? {} : {worldUnitsPerPixelY: props.scaleY}),
  })

  test("Преобразует логическую точку и пересечение луча", () => {
    const point = {x: 20, y: 10}
    const scaleY = props.scaleY ?? props.scaleX
    const world = plane.documentPointToWorld(point)
    expect(world, "Начало мировой плоскости находится в центре логической области").toEqual(new Vector3(-40, 10 * scaleY, 0))
    expect(plane.worldPointToDocument(world), "Обратное преобразование сохраняет исходную точку").toEqual(point)
    const ray = new Ray(new Vector3(world.x, world.y, 10), new Vector3(0, 0, -1))
    expect(plane.intersectRay(ray), "Вход по лучу даёт ту же логическую точку и мировое расстояние").toMatchObject({
      inside: true,
      documentPoint: point,
      distance: 10,
    })
  })

  test("Сохраняет корень при изменении размеров и масштаба", () => {
    plane.configure({width: 100, height: 60}, 3, 4)
    expect(plane, "Плоскость участвует в графе того же Engine").toBeInstanceOf(Object3D)
    expect(plane.content, "Configure сохраняет экземпляр корня").toBe(content)
    expect(content.parent, "Тот же корень остаётся потомком плоскости").toBe(plane)
    expect(plane.documentPointToWorld({x: 50, y: 30}), "Центр новой области совпадает с мировым началом плоскости").toEqual(new Vector3())
  })
})
