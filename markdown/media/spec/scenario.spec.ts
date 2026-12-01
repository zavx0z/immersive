/** Один контекст документа получает назначение от хоста авторской композиции. */
import {describe, expect, test} from "bun:test"
import MarkdownMediaContext from "@zavx0z/immersive-markdown-media"

describe.each([{name: "Документ без назначения медиа", props: {}}])("$name", () => {
  test("Начальное состояние контекста", () => {
    expect(MarkdownMediaContext.defaultValue, "Хост медиа появляется при предоставлении контекста приложением").toBeNull()
    expect(Object.isFrozen(MarkdownMediaContext), "Объект identity сохраняет своё начальное значение").toBe(true)
  })
})
