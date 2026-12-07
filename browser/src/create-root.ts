import {createDomRoot, type DOMRenderOptions} from "@zavx0z/immersive-dom/root"
import type {ImmersiveBrowserDocument} from "@zavx0z/immersive-browser-document"
import type {ImmersiveBrowser} from "../contract"

type CreateContent = NonNullable<NonNullable<ImmersiveBrowserDocument.Input[2]>["content"]>

/** Очередь компонентного render исполняется общим Document lifecycle. */
export function createComponentRoot(
  openDocument: (content: CreateContent) => ImmersiveBrowserDocument.Output,
): ImmersiveBrowser.Output {
  let pending: {input: unknown; props: unknown; options: DOMRenderOptions} | undefined
  let empty = false
  const host = openDocument(document => {
    const body = document.querySelector("body")!
    const content = createDomRoot(body)
    return {
      commit() {
        const next = pending
        if (next !== undefined) {
          pending = undefined
          content.render(typeof next.input === "function"
            ? {type: next.input, props: next.props, ...next.options}
            : next.input)
          empty = next.input === null
          if (empty) body.replaceChildren()
        }
        return !empty
      },
      flush: () => document.flushTasks(),
      unmount: () => content.unmount(),
    }
  })
  const root: ImmersiveBrowser.Output = Object.freeze({
    document: host.document,
    whenReady: host.whenReady,
    render(input?: unknown, props?: unknown, renderOptions: DOMRenderOptions = {}) {
      if (arguments.length !== 0) pending = {input, props, options: renderOptions}
      host.render()
    },
    unmount: host.unmount,
  })
  return root
}
