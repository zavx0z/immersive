import {describe, expect, test} from "bun:test"
import JsxCompileError, {type ImmersiveJsxCompilerError} from "@zavx0z/immersive-jsx-compiler-error"

describe.each([
  {name: "Ошибка компонента", props: {message: "Неизвестный слот", sourcePath: "/app/panel.tsx"}},
  {name: "Ошибка сценария", props: {message: "children запрещён", sourcePath: "/app/spec/example.tsx"}},
])("$name", ({props}) => {
  const input: ImmersiveJsxCompilerError.Input = [props.message, props.sourcePath]
  const actual: ImmersiveJsxCompilerError.Output = new JsxCompileError(...input)
  test("Источник и причина", () => {
    expect(actual, "Потребитель распознаёт диагностический класс компилятора").toBeInstanceOf(JsxCompileError)
    expect(actual, "Обработчик обычных ошибок получает экземпляр Error").toBeInstanceOf(Error)
    expect({name: actual.name, message: actual.message, sourcePath: actual.sourcePath}, "Стандартная ошибка сохраняет причину вместе с файлом для отчёта сборки").toEqual({name: "JsxCompileError", message: `${props.sourcePath}: ${props.message}`, sourcePath: props.sourcePath})
  })
})
