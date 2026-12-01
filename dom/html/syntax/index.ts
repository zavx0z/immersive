/**
Описывает HTML-фрагмент в контексте выбранного элемента. Один допуск HTML-тегов
связывает разбор исходника и обратную сериализацию у владельца DOM.
Синтаксические данные затем материализует Document или читает Template.

@packageDocumentation
*/
import type {DefaultTreeAdapterTypes as HTMLTree} from "parse5"
import type {ImmersiveDomHtmlSyntax} from "./contract"
export type {ImmersiveDomHtmlSyntax} from "./contract"

/** Разбирает исходник в замороженные узлы, пригодные для повторного чтения. */
function parseHtmlFragment(
  source: ImmersiveDomHtmlSyntax.Input[0],
  contextTagName: ImmersiveDomHtmlSyntax.Input[1] = "body",
): ImmersiveDomHtmlSyntax.Output {
  if (typeof source !== "string") throw new TypeError("HTML fragment source must be a string")
  if (typeof contextTagName !== "string" || contextTagName.length === 0) throw new TypeError("HTML fragment context must have a tag name")
  // Bun и browser bundle инициализируют parser при первом строковом обращении.
  const {defaultTreeAdapter: adapter, html, parseFragment} = require("parse5") as typeof import("parse5")
  const name = contextTagName.toLowerCase()
  assertSupportedTag(name)
  const context = adapter.createElement(name, html.NS.HTML, [])
  const fragment = parseFragment(context, source, {})

  function syntaxNode(node: HTMLTree.ChildNode): ImmersiveDomHtmlSyntax.Output[number] {
    if (adapter.isTextNode(node)) return Object.freeze({type: "text", value: node.value})
    if (adapter.isCommentNode(node)) return Object.freeze({type: "comment", value: node.data})
    if (!adapter.isElementNode(node) || node.namespaceURI !== html.NS.HTML) {
      unsupported("HTML fragment supports only HTML elements, text and comments")
    }
    assertSupportedTag(node.tagName)
    return Object.freeze({
      type: "element",
      name: node.tagName,
      attrs: Object.freeze(node.attrs.map(({name, value}) => Object.freeze({name, value}))),
      children: Object.freeze(node.childNodes.map(syntaxNode)),
    })
  }

  return Object.freeze(fragment.childNodes.map(syntaxNode))
}

/**
Проверяет нормализованное имя тега по общему допуску HTML-фрагмента.

@throws Ошибка `NotSupportedError` для `template`, `svg` или `math`.
*/
function assertSupportedTag(name: string): void {
  if (name === "template" || name === "svg" || name === "math") {
    unsupported(`HTML fragment does not implement ${name} element semantics`)
  }
}

function unsupported(message: string): never {
  const error = new Error(message)
  error.name = "NotSupportedError"
  throw error
}

export default Object.assign(parseHtmlFragment, {assertSupportedTag})
