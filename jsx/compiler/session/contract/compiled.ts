import type {Document, Element, HTMLElement, HTMLElementTagNameMap, DOMComponent, DOMComponentConstructor, DOMComponentContent, DOMGroup} from "@zavx0z/immersive-dom"
import type {nativeElementClasses} from "./native-elements.ts"

declare const compiledHookFactoryBrand: unique symbol

/** Тип корня из DOM Document. Для остальных тегов Document выбирает фабрику при создании. */
export type DOMIntrinsicTarget<Tag extends string> = Tag extends "slot" ? DOMGroup
  : Tag extends keyof typeof nativeElementClasses ? HTMLElementTagNameMap[Tag] : Element

type Constructor<Props, Target> = Target extends HTMLElement
  ? {new(document?: Document, props?: Readonly<Props>, content?: DOMComponentContent, context?: unknown): Target}
  : {new(document: Document, props?: Readonly<Props>, content?: DOMComponentContent, context?: unknown): Target}

export type CompiledDOMComponent<Props, Result, Target extends DOMComponent<Props> = DOMGroup & DOMComponent<Props>> =
  Pick<DOMComponentConstructor<Props>, keyof DOMComponentConstructor<Props>> & Constructor<Props, Target> & ((props: Props) => Result)

/** Только build-time договор фабрики: её конкретные методы генерируются из исходного hook. */
export type CompiledHookFactory<Author extends (...arguments_: any[]) => any> = Author & {
  readonly [compiledHookFactoryBrand]: true
}
