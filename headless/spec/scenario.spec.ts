/** Headless отрисовывает один живой компонент и снимает кадр по его границам. */
import {afterAll, describe, expect, test} from "bun:test"
import createHeadless from "@zavx0z/immersive-headless"
import Typography from "@zavx0z/immersive-ui-component-typography"

describe.each([
  {name: "Живой текст и его снимок", props: {width: 320, height: 180}},
])("$name", ({props}) => {
  const headless = createHeadless(props)
  afterAll(() => headless.dispose())

  test("Новый текст обновляет существующий элемент и его снимок", async () => {
    const element = await headless.renderComponent(Typography, {text: "Первый кадр"})
    const updated = await headless.renderComponent(Typography, {text: "Следующий кадр"})
    expect(updated, "Повторная отрисовка сохраняет экземпляр элемента").toBe(element)
    expect(updated.isConnected, "Элемент остаётся смонтированным в Document").toBe(true)
    expect(updated.textContent, "Обновлённый элемент содержит новый текст").toBe("Следующий кадр")

    const frame = await headless.capture(updated)
    expect(frame.width, "Снимок текста занимает ненулевую область").toBeGreaterThan(0)
    expect(frame.height, "Снимок текста имеет ненулевую высоту").toBeGreaterThan(0)
    expect(frame.rgba.byteLength, "RGBA содержит каждый пиксель снятой области").toBe(frame.width * frame.height * 4)
    const image = await headless.screenshot(updated, "image")
    const metadata = await image.metadata()
    expect([metadata.width, metadata.height], "Bun.Image показывает ту же область, что и capture").toEqual([frame.width, frame.height])
  })
})
