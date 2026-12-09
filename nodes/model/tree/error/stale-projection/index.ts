/**
Проекция завершилась после перехода дерева на другую ревизию.
Ошибка сохраняет обе ревизии для диагностики причины.

@packageDocumentation
*/
import type {ImmersiveNodesModelTreeErrorStaleProjection as Contract} from "./contract"

export type {ImmersiveNodesModelTreeErrorStaleProjection} from "./contract"

/** Ошибка дерева со сведениями об исходной и текущей ревизиях. */
export default class StaleNodeTreeProjectionError extends Error implements Contract.Output {
  constructor(
    readonly sourceRevision: Contract.Input[0],
    readonly currentRevision: Contract.Input[1],
  ) {
    super(`Stale NodeTree projection: ${sourceRevision} < ${currentRevision}`)
    this.name = "StaleNodeTreeProjectionError"
  }
}
