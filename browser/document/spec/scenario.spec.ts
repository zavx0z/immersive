/** Императивное подключение предоставляет Document до первого нативного кадра. */
import {afterAll, describe, expect, test} from "bun:test"
import createDocumentRoot from "@zavx0z/immersive-browser-document"

/** @remarks Размер native Canvas не меняет порядок подготовки и освобождения Document. */
describe.each([
  {name: "Настольная область", props: {width: 800, height: 600}},
  {name: "Компактная область", props: {width: 320, height: 240}},
])("$name", ({props}) => {
  const canvas = {ownerDocument: {}, getContext() {return null},
    getBoundingClientRect() {return {left: 0, top: 0, width: props.width, height: props.height}},
  } as unknown as HTMLCanvasElement
  const root = createDocumentRoot(canvas)
  afterAll(() => root.unmount())

  test("Императивное дерево", async () => {
    const document = root.document
    const paragraph = document.createElement("p")
    document.querySelector("body")!.append(paragraph)
    expect(paragraph.ownerDocument, "Узел создан в подключённом Document").toBe(document)
    expect(document.querySelector("p"), "Вызывающий заполняет существующее дерево").toBe(paragraph)
    const waiting = root.whenReady()
    root.unmount()
    await expect(waiting, "Закрытие отклоняет ожидание незапущенного кадра").rejects.toThrow("unmounted")
    expect(document.querySelector("body")?.childNodes, "Закрытие освобождает содержимое").toHaveLength(0)
  })
})
