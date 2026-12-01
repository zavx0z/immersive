import {describe, expect, test} from "bun:test"
import validateSlotContracts from "@zavx0z/immersive-jsx-slot-contract"

describe.each([
  {name: "Безымянная область", field: "default", expected: ""},
  {name: "Именованная область", field: "header", expected: "header"},
  {name: "Имя с другим регистром", field: "Default", expected: "Default"},
  {name: "Имя с пробелами", field: " default ", expected: " default "},
])("$name", ({field, expected}) => {
  test("Имя поля контракта", () => {
    expect(validateSlotContracts.nameForField(field), "Только поле default обозначает безымянную область").toBe(expected)
  })
})
