/**
Невозможность разместить карточки и контейнеры с указанием исходной причины.
Свидетельство сохраняет идентификаторы карточек и имя числового поля.

@packageDocumentation
*/
import type {ImmersiveNodesLayoutAlgorithmCompoundError as Contract} from "./contract"

export type {ImmersiveNodesLayoutAlgorithmCompoundError} from "./contract"

/** Структурированный отказ с ID нарушения и именем числового поля. */
export default class CompoundLayoutError extends Error implements Contract.Output {
  override readonly name = "CompoundLayoutError"

  constructor(
    readonly code: Contract.Input[0],
    readonly witness: Contract.Input[1],
  ) {
    super(`COMPOUND_${code}: ${witness.nodeIds.join(", ")}${witness.field ? ` (${witness.field})` : ""}`)
  }
}
