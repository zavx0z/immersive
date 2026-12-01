import {describe, expect, test} from "bun:test"
import jsx from "@zavx0z/immersive-jsx-runtime-create"
import {authoredComponent} from "./fixture/index.ts"

describe.each([
  {name: "Авторский компонент", props: [authoredComponent, {text: "Содержимое"}, "text"] as const},
])("$name", ({props}) => {
  let error: unknown
  try {
    jsx(...props)
  } catch (cause) {
    error = cause
  }

  test("Причина отказа", () => {
    expect(error instanceof Error ? error.message : null, "Протокол указывает на обязательную компиляцию JSX до исполнения компонента")
      .toBe("JSX требует предварительной компиляции в DOM-компонент")
  })
})
