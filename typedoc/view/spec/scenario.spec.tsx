import {afterAll, describe, expect, test} from "bun:test"
import {createHeadless} from "@zavx0z/immersive-headless"
import TypeDoc, {type ImmersiveTypedocView as Contract} from "@zavx0z/immersive-typedoc-view"

/** Минимальный готовый справочник с TypeScript-исходником и описанием Markdown. */
const document: Contract.Input["document"] = {
  name: "Вход",
  declarations: [{name: "Input", kind: "type", signature: "type Input = Readonly<{title: string}>",
    comment: {summary: "**Название** предмета", examples: []}, members: []}],
}

describe.each([
  {name: "Справочник входа", props: {document, title: "Публичный вход"}},
])("$name", async ({props}) => {
  const headless = createHeadless({width: 480, height: 360})
  afterAll(() => headless.dispose())
  const result = await headless.render(
    <TypeDoc
      document={props.document}
      title={props.title}
    />,
  )

  test("Название справочника", () => {
    expect(result.querySelector("h1")?.textContent,
      "Видимый заголовок берётся из переданного названия справочника").toBe(props.title)
  })

  test("Сигнатура", () => {
    expect(result.querySelector("code")?.textContent,
      "Сигнатура сохраняет TypeScript-текст из готового документа").toBe("type Input = Readonly<{title: string}>")
  })

  test("Авторское описание", () => {
    expect(result.querySelector("strong")?.textContent,
      "Выделение в описании сохраняется при отображении Markdown").toBe("Название")
  })
})
