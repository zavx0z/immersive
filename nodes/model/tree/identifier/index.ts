/**
Проверяет идентификаторы сущностей и ссылок дерева перед созданием или публикацией.

@packageDocumentation
*/
import type {ImmersiveNodesModelTreeIdentifier as Contract} from "./contract"

export type {ImmersiveNodesModelTreeIdentifier} from "./contract"

/**
@param value - Идентификатор сущности или ссылки.
@param label - Контекст идентификатора для сообщения об ошибке.
@throws {Error} Идентификатор пуст или не является строкой.
*/
export default function requireIdentifier(value: Contract.Input[0], label: Contract.Input[1]): Contract.Output {
  if (typeof value !== "string" || value.trim().length === 0) throw new Error(`${label} id must be non-empty`)
}
