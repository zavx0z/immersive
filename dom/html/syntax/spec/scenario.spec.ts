/** Контекст и декодирование фрагмента сохраняются в общей форме узлов. */
import {describe, expect, test} from "bun:test"
import parseHtmlFragment from "@zavx0z/immersive-dom-html-syntax"

describe.each([
  {
    name: "Ячейка таблицы",
    props: {source: '<td title="A&amp;B">Текст', context: "TR"},
    expected: [{
      type: "element", name: "td", attrs: [{name: "title", value: "A&B"}],
      children: [{type: "text", value: "Текст"}],
    }],
  },
  {
    name: "Текст и комментарий",
    props: {source: '<!--комментарий-->&copy;', context: "body"},
    expected: [{type: "comment", value: "комментарий"}, {type: "text", value: "©"}],
  },
])("$name", ({props, expected}) => {
  const syntax = parseHtmlFragment(props.source, props.context)

  test("Синтаксические узлы", () => {
    expect(syntax, "HTML-контекст определяет форму узлов, атрибуты и текст уже декодированы").toEqual(expected)
    expect(Object.isFrozen(syntax), "Список узлов можно сохранить для повторного чтения").toBe(true)
    expect(syntax.every(Object.isFrozen), "Каждый узел результата сохраняет форму при повторном чтении").toBe(true)
  })
})
