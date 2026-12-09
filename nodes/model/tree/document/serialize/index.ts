/**
Запись переносимого документа в канонический JSON.
Сериализация сохраняет адресуемые сущности и значения параметров документа.

@packageDocumentation
*/
import hydrateNodeTree from "@zavx0z/immersive-nodes-model-tree-document-hydrate"
import type {NodeJsonValue} from "@zavx0z/immersive-nodes-tree"
import type {ImmersiveNodesModelTreeDocumentSerialize as Contract} from "./contract"

export type {ImmersiveNodesModelTreeDocumentSerialize} from "./contract"

/**
Записывает документ после его проверки и канонического восстановления.

@param document - Переносимые сущности и значения дерева.
@param options - Политики, применяемые при проверке и восстановлении.
@returns Каноническое представление документа в JSON.
*/
export default function serializeNodeTreeDocument(
  document: Contract.Input[0],
  options: NonNullable<Contract.Input[1]> = {},
): Contract.Output {
  const tree = hydrateNodeTree(document as unknown as NodeJsonValue, options)
  const canonical = tree.document()
  tree.dispose()
  return JSON.stringify(canonical)
}
