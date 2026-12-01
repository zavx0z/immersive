/** Разбор возвращает нормализованный скелет документа и проверенные адреса. */
import {describe, expect, test} from "bun:test"
import parseMarkdown from "@zavx0z/immersive-markdown-parser"

describe.each([
  {name: "Документ с относительной ссылкой", props: {source: "# Документ\n\n[Читать](./guide.md)", baseUrl: "/docs/"}, blocks: ["heading", "paragraph"], href: "/docs/guide.md"},
  {name: "Пустой исходник", props: {source: ""}, blocks: [], href: undefined},
])("$name", ({props, blocks, href}) => {
  const result = parseMarkdown(props)

  test("Структура блоков", () => {
    expect(result.blocks.map(block => block.kind), "Блоки сохраняют порядок исходника").toEqual([...blocks])
    expect(Object.isFrozen(result), "Корневая модель пригодна для повторного чтения").toBe(true)
  })

  test("Допущенный адрес", () => {
    const paragraph = result.blocks.find(block => block.kind === "paragraph")
    const link = paragraph?.content.find(part => part.kind === "link")
    expect(link?.href, "Адрес ссылки разрешается относительно базы документа").toBe(href)
  })
})
