/** Ресурсы обнаруживаются по порядку чтения нормализованных блоков. */
import {describe, expect, test} from "bun:test"
import markdownDestinations from "@zavx0z/immersive-markdown-destination"

describe.each([
  {name: "Повтор адреса", props: {source: "[Ссылка](./guide.md) ![Фото](./photo.png) [Ещё](./guide.md)"}, expected: ["./guide.md", "./photo.png"]},
  {name: "Адрес вне разрешённого протокола", props: {source: '<a href="javascript:alert(1)">Текст</a>'}, expected: []},
])("$name", ({props, expected}) => {
  const result = markdownDestinations(props)
  test("Адреса ресурсов", () => {
    expect(result.destinations, "В выдаче сохраняется первое вхождение каждого разрешённого адреса").toEqual(expected)
    expect(Object.isFrozen(result.destinations), "Читатель получает неизменяемый список").toBe(true)
  })
})
