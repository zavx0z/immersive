import {expect, test} from "bun:test"
import {createDocument} from "@zavx0z/immersive-dom"
import {nativeElementClasses} from "../contract/native-elements.ts"

test("встроенные конструкторы сгенерированного JSX совпадают с фабриками Document", () => {
  const document = createDocument()
  for (const [tag, constructorName] of Object.entries(nativeElementClasses)) {
    const element = document.createElement(tag)
    expect(element.constructor.name, tag).toBe(constructorName)
  }
})
