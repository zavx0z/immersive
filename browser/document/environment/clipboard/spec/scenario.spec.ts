/** Буфер обмена принадлежит существующему Document и освобождается вместе с ним. */
import {afterAll, describe, expect, test} from "bun:test"
import {createDocument} from "@zavx0z/immersive-dom"
import createClipboard from "@zavx0z/immersive-browser-document-environment-clipboard"

/** @remarks Наблюдение доступно для каждого отдельного Document без создания контроллера извне. */
describe.each([{name: "Буфер обмена страницы", props: {title: "Пример"}}])("$name", ({props}) => {
  const document = createDocument()
  const body = document.createElement("main")
  body.setAttribute("data-owner", props.title)
  document.append(body)
  const clipboard = createClipboard(document)
  afterAll(() => clipboard.dispose())

  test("Общий controller", () => {
    expect(createClipboard.forDocument(document), "Интерфейс использует controller этого Document").toBe(clipboard)
    expect(clipboard.document, "Команды сохраняют исходный Document").toBe(document)
    expect(clipboard.getSnapshot().open, "Контекстное меню изначально закрыто").toBe(false)
    clipboard.dispose()
    expect(createClipboard.forDocument(document), "Освобождение удаляет регистрацию").toBeNull()
  })
})
