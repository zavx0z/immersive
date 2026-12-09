/**
Структурный запрос содержит ревизию, которая отличается от текущей ревизии дерева.
Ошибка сохраняет обе ревизии для диагностики причины.

@packageDocumentation
*/
import type {ImmersiveNodesModelTreeErrorRevisionConflict as Contract} from "./contract"

export type {ImmersiveNodesModelTreeErrorRevisionConflict} from "./contract"

/** Ошибка дерева со сведениями об исходной и текущей ревизиях. */
export default class NodeTreeRevisionConflictError extends Error implements Contract.Output {
  constructor(
    readonly expectedRevision: Contract.Input[0],
    readonly currentRevision: Contract.Input[1],
  ) {
    super(`NodeTree revision conflict: expected ${expectedRevision}, current ${currentRevision}`)
    this.name = "NodeTreeRevisionConflictError"
  }
}
