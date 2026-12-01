import {describe, expect, test} from "bun:test"
import {resolve} from "node:path"
import analyzeTypeDoc from "@zavx0z/immersive-typedoc-parser"

describe.each([
  {name: "Контракт разового чтения", props: {root: resolve(import.meta.dir, ".."), path: "contract/index.ts"}},
])("$name", async ({props}) => {
  const result = await analyzeTypeDoc(props)

  test("Публичные роли", () => {
    expect(result.document.declarations.map(declaration => declaration.name),
      "Разбор сохраняет квалифицированные имена входа и результата из пространства типов").toEqual([
        "ImmersiveTypedocParser.Input", "ImmersiveTypedocParser.Output",
      ])
  })

  test("Связь с исходником", () => {
    expect(result.sources.find(source => source.path === resolve(props.root, props.path))?.digest,
      "У исходника контракта есть снимок SHA-256 для проверки перед публикацией").toMatch(/^[a-f0-9]{64}$/u)
  })
})
