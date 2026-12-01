import {afterAll, describe, expect, test} from "bun:test"
import {resolve} from "node:path"
import createTypeDocSession from "@zavx0z/immersive-typedoc-session"

const root = resolve(import.meta.dir, "..")
const path = resolve(root, "contract/result.ts")

describe.each([
  {name: "Документ одного снимка", props: {root, paths: [path]}},
])("$name", async ({props}) => {
  const session = await createTypeDocSession(props)
  afterAll(() => session.close())
  const result = await session.analyze(path)
  await session.verify()

  test("Общая форма документа", () => {
    expect(result.document.declarations.map(declaration => declaration.name),
      "Чтение открытого исходника раскрывает фактический тип, который сессия отдаёт Parser и Batch").toEqual(["Analysis"])
  })
})
