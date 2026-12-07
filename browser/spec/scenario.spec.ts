/** Обычный и заимствованный host используют один Document приложения. */
import {afterAll, describe, expect, test} from "bun:test"
import createRoot from "@zavx0z/immersive-browser"

/** @remarks Варианты используют один контракт render и whenReady при разном владельце ресурсов. */
describe.each([
  {name: "Обычное подключение", props: {width: 640, borrowed: false}},
  {name: "Подключение с ресурсами страницы", props: {width: 800, borrowed: true}},
])("$name", ({props}) => {
  const canvas = {ownerDocument: {}, getContext() {return null},
    getBoundingClientRect() {return {left: 0, top: 0, width: props.width, height: 480}},
  } as unknown as HTMLCanvasElement
  const root = createRoot(canvas, props.borrowed ? {borrowed: {stylesheets: []}} : {})
  afterAll(() => root.unmount())

  test("Document и ожидание запроса", async () => {
    const document = root.document
    const pending = root.whenReady()
    root.render(null)
    const latest = root.whenReady()
    expect(latest, "Новый render получает собственное ожидание").not.toBe(pending)
    expect(root.whenReady(), "Повторное чтение видит ожидание того же запроса").toBe(latest)
    await expect(pending, "Пустое приложение отклоняет предыдущее ожидание").rejects.toThrow("no rendered application")
    await expect(latest, "Пустое приложение не выдаётся за готовую презентацию").rejects.toThrow("no rendered application")
    expect(root.document, "Запрос не заменяет Document").toBe(document)
  })
})
