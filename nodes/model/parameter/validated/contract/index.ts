import type Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import type {ImmersiveNodesModelParameterValueType} from "@zavx0z/immersive-nodes-model-parameter-value-type"
import type {ImmersiveTechJsonValueOwn} from "@zavx0z/immersive-tech-json-value-own"

type JsonValue = ImmersiveTechJsonValueOwn.Input[0]
type ValueType = ImmersiveNodesModelParameterValueType.Output

/** Позиционный вход фабрики параметра и создаваемый ею Store. */
export declare namespace ImmersiveNodesModelParameterValidated {
  /** Аргументы передаются по порядку при создании параметра. */
  type Input<TValue extends JsonValue = JsonValue, TPresentation extends JsonValue = null> = readonly [
    /** Идентификатор параметра. */
    id: string,
    /** Исходное значение для проверки перед созданием параметра. */
    initialValue: TValue,
    /** JSON-данные представления параметра. */
    presentation: TPresentation,
    /** Идентификатор и версия проверяемого типа. */
    valueType: ValueType,
    /** Проверяет скопированное значение для указанного типа. Только true разрешает запись. */
    validate: (valueType: ValueType, value: JsonValue) => boolean,
  ]

  /** Параметр сохраняет проверку значения при последующих записях. */
  type Output<TValue extends JsonValue = JsonValue, TPresentation extends JsonValue = null> = Parameter<TValue, TPresentation>
}
