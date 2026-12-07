/**
Нативное подключение одного DOM к Canvas. Root владеет ресурсами, вводом и
общим кадром от запуска до освобождения.

@packageDocumentation
*/
import {loadDocumentDefaultFont} from "@zavx0z/immersive-engine/default-font"
import {createDocumentRootWithSeams} from "./src/lifecycle.ts"
import {createApplicationStyleSheets} from "./src/application-stylesheets.ts"
import {createBrowserLinkedAuthorStyleSheetHost} from "./src/linked-author-style-sheet-host.ts"
import {createDocumentSpaceRuntime} from "./src/space-runtime.ts"
import {loadFontFaces} from "./src/font-faces.ts"
import type {ImmersiveBrowserDocument} from "./contract"
export type {ImmersiveBrowserDocument} from "./contract"

/** Подключает либо императивное дерево, либо Document, наполняемый вызывающей композицией. */
export default function createDocumentRoot(
  canvas: ImmersiveBrowserDocument.Input[0],
  options: NonNullable<ImmersiveBrowserDocument.Input[1]> = {},
  setup?: ImmersiveBrowserDocument.Input[2],
): ImmersiveBrowserDocument.Output {
  const borrowed = setup?.borrowed
  const seams: Parameters<typeof createDocumentRootWithSeams>[2] = borrowed === undefined ? {
    loadFont: () => loadDocumentDefaultFont(canvas.ownerDocument),
    createRuntime: setup?.content === undefined
      ? async (input, claim) => createDocumentSpaceRuntime(input, claim)
      : createDocumentSpaceRuntime,
    createStyleSheets: createApplicationStyleSheets,
  } : {
    loadFont: () => borrowed.font ? Promise.resolve(borrowed.font) : loadDocumentDefaultFont(canvas.ownerDocument),
    createStyleSheets: (canvas, document, onError) => createApplicationStyleSheets(
      canvas, document, onError, createBrowserLinkedAuthorStyleSheetHost, borrowed.stylesheets,
    ),
    createRuntime: async (input, claim) => {
      const {createDocumentSpaceRuntime} = await import("./src/space-runtime.ts")
      const fontFaces = borrowed.fontSources === undefined ? undefined
        : await loadFontFaces(borrowed.fontSources, canvas.ownerDocument.baseURI)
      return createDocumentSpaceRuntime({...input, ...(fontFaces === undefined ? {} : {fontFaces})}, claim)
    },
  }
  return createDocumentRootWithSeams(canvas, options, seams, setup?.content)
}
