/** Растровая поверхность сохраняет содержимое мировой плоскости и создаётся по требованию. */
import {describe, expect, test} from "bun:test"
import {ImageMaterial, Object3D, Vector3} from "@zavx0z/immersive-engine"
import DocumentPlane from "@zavx0z/immersive-renderer-document-plane"
import DisplayPlane from "@zavx0z/immersive-renderer-display-plane"

describe.each([
  {name: "Совпадающий размер матрицы и области", props: {rasterSize: {width: 80, height: 40}}},
  {name: "Матрица с большей плотностью пикселей", props: {rasterSize: {width: 160, height: 80}}},
])("$name", ({props}) => {
  const content = new Object3D()
  const display = new DisplayPlane({content, viewport: {width: 80, height: 40}, worldUnitsPerPixel: 2, rasterSize: props.rasterSize})

  test("Ленивая поверхность и собственный материал матрицы", () => {
    expect(display, "Display сохраняет прототип DocumentPlane").toBeInstanceOf(DocumentPlane)
    expect(display.rasterSurface, "Подготовка мировой плоскости ещё не создаёт поверхность растра").toBeNull()
    expect(display.rasterSize, "Размер матрицы хранится отдельной копией").toEqual(props.rasterSize)
    expect(display.rasterSize, "Входной объект размеров не хранится по ссылке").not.toBe(props.rasterSize)
    display.setRasterSize({width: 120, height: 60})
    expect(display.rasterSurface, "Новые номинальные размеры не выделяют mesh заранее").toBeNull()
    const surface = display.surface
    const material = display.rasterMaterial
    expect(surface.parent, "Поверхность добавлена к тому же Display").toBe(display)
    expect(surface.material, "Материал принадлежит существующей поверхности").toBe(material)
    expect(DisplayPlane.isRasterMaterial(material), "Renderer узнаёт специальный источник растровой матрицы").toBe(true)
    expect(DisplayPlane.isRasterMaterial(new ImageMaterial({src: "", fit: "cover"})), "Совпавшие свойства обычного изображения не дают identity растра").toBe(false)
    display.configure({width: 100, height: 60}, 2, 3)
    expect(display.content, "Configure сохраняет исходный граф содержимого").toBe(content)
    expect(display.rasterSurface, "Configure обновляет готовую поверхность на месте").toBe(surface)
    expect(display.rasterMaterial, "Материал остаётся ключом той же поверхности").toBe(material)
    expect(surface.scale, "Масштаб поверхности следует обеим осям плоскости").toEqual(new Vector3(200, 180, 1))
    const corner = display.documentPointToWorld({x: 0, y: 0}).applyMatrix4(display.rasterProjection())
    expect(corner.x, "Левый край мировой плоскости переходит в левый край растра").toBeCloseTo(-1, 5)
    expect(corner.y, "Верхний край мировой плоскости переходит в верхний край растра").toBeCloseTo(1, 5)
  })
})
