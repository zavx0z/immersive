/** Mermaid монтирует семантическую область диаграммы в Document хоста. */
import {afterAll, describe, expect, test} from "bun:test"
import {createHeadless} from "@zavx0z/immersive-headless"
import Mermaid from "@zavx0z/immersive-markdown-mermaid"

describe.each([
  {name: "Горизонтальный flowchart", props: {source: "flowchart LR\nA --> B"}},
  {name: "Вертикальный flowchart", props: {source: "flowchart TD\nA --> B"}},
])("$name", async ({props}) => {
  const headless = createHeadless({width: 480, height: 300})
  afterAll(() => headless.dispose())
  const element = await headless.render(<Mermaid source={props.source} />)

  test("Область диаграммы", () => {
    expect(element.localName, "Диаграмма занимает семантическую секцию").toBe("section")
    expect(element.getAttribute("data-mermaid"), "Область существует сразу, пока граф готовится асинхронно").toBe("")
  })
})
