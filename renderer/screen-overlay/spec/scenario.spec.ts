/** Экранная проекция удерживает один корень HUD при обновлении ViewPoint и размеров. */
import {describe, expect, test} from "bun:test"
import {Object3D, ViewPoint} from "@zavx0z/immersive-engine"
import ScreenOverlay from "@zavx0z/immersive-renderer-screen-overlay"

describe.each([
  {name: "Видимая область HUD", props: {width: 200, height: 100, distance: 300, visible: true}},
  {name: "Нулевая ширина HUD", props: {width: 0, height: 100, distance: undefined, visible: false}},
])("$name", ({props}) => {
  const content = new Object3D()
  const viewPoint = new ViewPoint({})
  const overlay = new ScreenOverlay({
    content,
    viewport: {width: props.width, height: props.height},
    ...(props.distance === undefined ? {} : {distance: props.distance}),
  })
  overlay.updateForViewPoint(viewPoint)

  test("Использует существующий корень и тип Engine", () => {
    expect(overlay, "Проекция участвует в композиции того же Engine").toBeInstanceOf(Object3D)
    expect(overlay.content, "Содержимое сохраняет identity").toBe(content)
    expect(content.parent, "Проекция размещает исходный корень в своей ветви").toBe(overlay)
    expect(overlay.distance, "Необязательное расстояние по умолчанию равно 600").toBe(props.distance ?? 600)
    expect(content.visible, "При нулевой ширине корень скрыт").toBe(props.visible)
  })

  test("Удерживает проекцию и содержимое при изменении размеров", () => {
    const projection = overlay.viewProjectionForViewPoint(viewPoint)
    overlay.resize({width: 320, height: 160})
    overlay.updateForViewPoint(viewPoint)
    expect(content.visible, "Ненулевые размеры показывают тот же корень").toBe(true)
    expect(overlay.content, "Resize не создаёт другой корень").toBe(content)
    expect(overlay.viewport, "Проекция хранит обновлённые размеры").toEqual({width: 320, height: 160})
    expect(overlay.viewProjectionForViewPoint(viewPoint), "Вычисленная матрица переиспользуется").toBe(projection)
  })
})
