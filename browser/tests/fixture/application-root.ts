import {createComponentRoot} from "../../src/create-root.ts"
import {createDocumentRootWithSeams} from "../../document/src/lifecycle.ts"

/** Выбор нативных ресурсов в тестах общей реализации приёма App. */
export function createRootWithSeams(
  canvas: Parameters<typeof createDocumentRootWithSeams>[0],
  options: Parameters<typeof createDocumentRootWithSeams>[1],
  seams: Parameters<typeof createDocumentRootWithSeams>[2],
) {
  return createComponentRoot(content => createDocumentRootWithSeams(canvas, options, seams, content))
}
