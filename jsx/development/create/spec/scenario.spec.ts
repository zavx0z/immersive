import {describe, expect, test} from "bun:test"
import jsxDEV from "@zavx0z/immersive-jsx-development-create"
import {authoredComponent} from "./fixture/index.ts"

describe.each([
  {name: "Компонент с отладочными метаданными", props: [authoredComponent, {text: "Текст"}, "key", false, {fileName: "example.tsx", lineNumber: 3}, {}] as const},
])("$name", ({props}) => {
  let error: unknown
  try {
    jsxDEV(...props)
  } catch (cause) {
    error = cause
  }

  test("Причина отказа", () => {
    expect(error instanceof Error ? error.message : null, "Протокол указывает на обязательную компиляцию JSX до исполнения компонента")
      .toBe("JSX требует предварительной компиляции в DOM-компонент")
  })
})
