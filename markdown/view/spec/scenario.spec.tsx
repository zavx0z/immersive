/** Представление сохраняет семантику заголовка и общий адресный разбор Markdown. */
import {afterAll, describe, expect, test} from "bun:test"
import {createHeadless} from "@zavx0z/immersive-headless"
import Markdown from "@zavx0z/immersive-markdown-view"

describe.each([
  {name: "Относительная ссылка", props: {source: "# Документ\n\n[Читать](./guide.md)", baseUrl: "/docs/"}, href: "/docs/guide.md"},
  {name: "Абсолютная ссылка", props: {source: "# Документ\n\n[Читать](https://example.test/guide)"}, href: "https://example.test/guide"},
])("$name", async ({props, href}) => {
  const headless = createHeadless({width: 520, height: 260})
  afterAll(() => headless.dispose())
  const element = await headless.render(
    <Markdown
      source={props.source}
      baseUrl={props.baseUrl}
    />,
  )
  test("Документ и ссылка", () => {
    expect(element.localName, "Весь Markdown размещается в одном article").toBe("article")
    expect(element.querySelector("h1")?.textContent, "Заголовок сохраняет уровень и содержание").toBe("Документ")
    expect(element.querySelector("a")?.getAttribute("href"), "Представление использует адрес из общего разбора").toBe(href)
  })
})
