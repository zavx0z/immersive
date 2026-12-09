/** Проекция завершилась после перехода дерева на другую ревизию. */
import {describe, expect, test} from "bun:test"
import StaleNodeTreeProjectionError from "@zavx0z/immersive-nodes-model-tree-error-stale-projection"

describe.each([
  {name: "Завершение расчёта по прежней ревизии", props: {sourceRevision: 2, currentRevision: 3}},
])("$name", ({props}) => {
  const error = new StaleNodeTreeProjectionError(props.sourceRevision, props.currentRevision)

  test("Ошибка сохраняет сведения о ревизиях", () => {
    expect(error, "Результат можно обработать как Error").toBeInstanceOf(Error)
    expect(error.name, "Имя ошибки пригодно для диагностики").toBe("StaleNodeTreeProjectionError")
    expect(error.message, "Сообщение содержит обе ревизии").toBe("Stale NodeTree projection: 2 < 3")
    expect(error.sourceRevision, "Исходная ревизия доступна в отдельном поле").toBe(props.sourceRevision)
    expect(error.currentRevision, "Текущая ревизия доступна в отдельном поле").toBe(props.currentRevision)
  })
})
