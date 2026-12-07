/** Ошибка упаковки сохраняет причину и исходное числовое поле. */
import {describe, expect, test} from "bun:test"
import CompoundLayoutError from "@zavx0z/immersive-nodes-layout-algorithm-compound-error"

describe.each([
  {name: "Недопустимая ширина", props: {code: "INVALID_GEOMETRY" as const, witness: {nodeIds: ["card"], field: "width"}}},
])("$name", ({props}) => {
  const error = new CompoundLayoutError(props.code, props.witness)

  test("Сохраняет Error и данные для потребителя", () => {
    expect(error, "Потребитель распознаёт настоящий Error").toBeInstanceOf(Error)
    expect(error.name, "Имя ошибки указывает на алгоритм").toBe("CompoundLayoutError")
    expect(error.code, "Код доступен без разбора строки").toBe("INVALID_GEOMETRY")
    expect(error.witness, "Свидетельство остаётся исходным объектом").toBe(props.witness)
    expect(error.message, "Сообщение связывает код с карточкой и полем").toBe("COMPOUND_INVALID_GEOMETRY: card (width)")
  })
})
