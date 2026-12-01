import type {JsxElement, JsxFragment, JsxSelfClosingElement} from "typescript/unstable/ast"

/** JSX-узел, к которому удалось проследить выражение через объявления TypeScript. */
export type JsxOrigin = JsxElement | JsxSelfClosingElement | JsxFragment
