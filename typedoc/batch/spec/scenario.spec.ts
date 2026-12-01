import {describe, expect, test} from "bun:test"
import {resolve} from "node:path"
import analyzeTypeDocs from "@zavx0z/immersive-typedoc-batch"

describe.each([
  {name: "Два файла контракта", props: {root: resolve(import.meta.dir, ".."), paths: ["contract/result.ts", "contract/index.ts"]}},
])("$name", async ({props}) => {
  const result = await analyzeTypeDocs(props)

  test("Порядок ответов", () => {
    expect(result.results.map(row => ({path: row.path, ok: row.ok})),
      "Два прочитанных контракта возвращаются по одному результату на путь в порядке обращения").toEqual([
        {path: resolve(props.root, "contract/result.ts"), ok: true},
        {path: resolve(props.root, "contract/index.ts"), ok: true},
      ])
  })
})
