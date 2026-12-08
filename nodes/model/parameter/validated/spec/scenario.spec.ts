/** Значение проверяется до записи, а ревизия меняется только при допустимом новом значении. */
import {describe, expect, test} from "bun:test"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import createValidatedParameter from "@zavx0z/immersive-nodes-model-parameter-validated"

describe.each([
  {name: "Запись неотрицательного числа", props: {id: "value", initialValue: 2, nextValue: 4}},
])("$name", ({props}) => {
  const checkedValues: unknown[] = []
  const parameter = createValidatedParameter<number, {label: string}>(
    props.id,
    props.initialValue,
    {label: "Значение"},
    {id: "float", version: 1},
    (type, value) => {
      checkedValues.push(value)
      return type.id === "float" && type.version === 1 && typeof value === "number" && value >= 0
    },
  )

  test("Проверка каждой записи", () => {
    expect(parameter, "Параметр использует общий класс Store").toBeInstanceOf(Parameter)
    expect(checkedValues, "Начальное значение проверено при создании параметра").toEqual([props.initialValue])
    const initial = parameter.snapshot()
    const revisions: number[] = []
    const unsubscribe = parameter.subscribe(() => revisions.push(parameter.revision))
    try {
      expect(() => parameter.set(-1), "Недопустимое значение отклоняется").toThrow(TypeError)
      expect(parameter.snapshot(), "Отказ сохраняет прежний снимок").toEqual(initial)
      expect(revisions, "Отказ не уведомляет подписчика").toEqual([])

      expect(parameter.set(props.initialValue), "Равное значение не записывается").toBe(false)
      expect(checkedValues, "Проверка выполняется и для равного значения").toEqual([props.initialValue, -1, props.initialValue])
      expect(revisions, "Равное значение не уведомляет подписчика").toEqual([])

      expect(parameter.set(props.nextValue), "Допустимое новое значение записывается").toBe(true)
      expect(checkedValues, "Новое значение тоже проходит проверку").toEqual([props.initialValue, -1, props.initialValue, props.nextValue])
      expect(parameter.snapshot(), "Снимок отражает новое значение и одну ревизию").toEqual({
        ...initial,
        value: props.nextValue,
        revision: 1,
      })
      expect(revisions, "Подписчик получает одно уведомление после записи").toEqual([1])
    } finally {
      unsubscribe()
    }
  })
})
