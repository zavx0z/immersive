/**
Параметр проверяет допустимость значения при создании и перед каждой записью.
При отказе сохраняются значение и ревизия. Подписчики получают уведомление после допустимого изменения.

@packageDocumentation
*/
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import ownNodeValueType from "@zavx0z/immersive-nodes-model-parameter-value-type"
import ownNodeJsonValue, {type ImmersiveTechJsonValueOwn} from "@zavx0z/immersive-tech-json-value-own"
import type {ImmersiveNodesModelParameterValidated as Contract} from "./contract"

export type {ImmersiveNodesModelParameterValidated} from "./contract"

/**
Создаёт параметр, который сохраняет переданную проверку значения для последующих записей.

@param id - Идентификатор параметра.
@param initialValue - Начальное значение.
@param presentation - Данные представления параметра.
@param valueType - Идентификатор и версия типа значения.
@param validate - Проверяет скопированное значение для указанного типа.
@returns Параметр с обычными снимками, revision и подписками.
@throws {TypeError} Некорректные JSON или тип значения, отсутствие проверки или отказ начального значения.
*/
export default function createValidatedParameter<
  TValue extends ImmersiveTechJsonValueOwn.Input[0],
  TPresentation extends ImmersiveTechJsonValueOwn.Input[0] = null,
>(
  id: Contract.Input<TValue, TPresentation>[0],
  initialValue: Contract.Input<TValue, TPresentation>[1],
  presentation: Contract.Input<TValue, TPresentation>[2],
  valueType: Contract.Input<TValue, TPresentation>[3],
  validate: Contract.Input<TValue, TPresentation>[4],
): Contract.Output<TValue, TPresentation> {
  if (typeof validate !== "function") throw new TypeError("Parameter value validator must be a function")
  const ownedType = ownNodeValueType(valueType, `Parameter type: ${id}`)
  const ownedValue = ownNodeJsonValue(initialValue, `Parameter value: ${id}`)
  if (validate(ownedType, ownedValue) !== true) {
    throw new TypeError(`Parameter value does not satisfy its value type: ${id}/${ownedType.id}`)
  }
  return new RuntimeValidatedParameter(id, ownedValue, presentation, ownedType, validate)
}

class RuntimeValidatedParameter<
  TValue extends ImmersiveTechJsonValueOwn.Input[0],
  TPresentation extends ImmersiveTechJsonValueOwn.Input[0],
> extends Parameter<TValue, TPresentation> {
  readonly #validate: Contract.Input<TValue, TPresentation>[4]

  constructor(
    id: string,
    initialValue: TValue,
    presentation: TPresentation,
    valueType: Contract.Input<TValue, TPresentation>[3],
    validate: Contract.Input<TValue, TPresentation>[4],
  ) {
    super(id, initialValue, presentation, valueType)
    this.#validate = validate
  }

  override set(value: TValue): boolean {
    const owned = ownNodeJsonValue(value, `Parameter value: ${this.id}`)
    const valueType = this.valueType!
    if (this.#validate(valueType, owned) !== true) {
      throw new TypeError(`Parameter value does not satisfy its value type: ${this.id}/${valueType.id}`)
    }
    return super.set(owned)
  }
}
