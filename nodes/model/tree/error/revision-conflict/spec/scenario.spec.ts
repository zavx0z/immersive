/** Структурный запрос содержит ревизию, которая отличается от текущей ревизии дерева. */
import {describe, expect, test} from "bun:test"
import NodeTreeRevisionConflictError from "@zavx0z/immersive-nodes-model-tree-error-revision-conflict"

describe.each([
  {name: "Структурное изменение по прежней ревизии", props: {expectedRevision: 2, currentRevision: 3}},
])("$name", ({props}) => {
  const error = new NodeTreeRevisionConflictError(props.expectedRevision, props.currentRevision)

  test("Ошибка сохраняет сведения о ревизиях", () => {
    expect(error, "Результат можно обработать как Error").toBeInstanceOf(Error)
    expect(error.name, "Имя ошибки пригодно для диагностики").toBe("NodeTreeRevisionConflictError")
    expect(error.message, "Сообщение содержит обе ревизии").toBe("NodeTree revision conflict: expected 2, current 3")
    expect(error.expectedRevision, "Исходная ревизия доступна в отдельном поле").toBe(props.expectedRevision)
    expect(error.currentRevision, "Текущая ревизия доступна в отдельном поле").toBe(props.currentRevision)
  })
})
