/** Состояние общего кадра доступно по тому же Document от запуска до освобождения. */
import {afterAll, describe, expect, test} from "bun:test"
import {createDocument} from "@zavx0z/immersive-dom"
import createEnvironment from "@zavx0z/immersive-browser-document-environment"

/** @remarks Оба режима используют один viewport и одну регистрацию Document. */
describe.each([
  {name: "Запрос кадра по изменению", props: {frameloop: "demand", width: 640}},
  {name: "Непрерывный кадр", props: {frameloop: "always", width: 800}},
])("$name", ({props}) => {
  const document = createDocument()
  const environment = createEnvironment(document, {width: props.width, height: 480, left: 0, top: 0, dpr: 1}, props.frameloop)
  afterAll(() => environment.dispose())

  test("Регистрация и наблюдение", () => {
    expect(createEnvironment.forDocument(document), "Скомпилированный hook получает существующее окружение").toBe(environment)
    expect(environment.read().frameloop, "Сохраняется выбранный цикл кадров").toBe(props.frameloop)
    expect(environment.read().clipboard.document, "Clipboard принадлежит этому Document").toBe(document)
    let requested = 0
    environment.connect(() => {requested++})
    environment.read().invalidate()
    expect(requested, "Запрос передаётся существующему планировщику").toBe(1)
    environment.dispose()
    expect(createEnvironment.forDocument(document), "Регистрация заканчивается вместе с окружением").toBeNull()
  })
})
