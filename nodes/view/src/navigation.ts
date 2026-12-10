import type {GraphTransform} from "../../shared/graph/contracts.ts"

/**
Исходное преобразование GraphView без сдвига, с единичным масштабом.
Это общий замороженный снимок для начального состояния.
*/
export const IDENTITY_TRANSFORM: GraphTransform = Object.freeze({x: 0, y: 0, scale: 1})

/**
Проверяет числовой параметр навигации и возвращает его без преобразования.

@param value - Проверяемое число.

@param label - Имя параметра для сообщения об ошибке.

@returns То же число после проверки конечности.

@throws TypeError, если значение не является конечным числом.
*/
export function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite`)
  return value
}

/**
Проверяет размер или масштаб GraphView. Возвращает исходное число.

@param value - Конечное число строго больше нуля.

@param label - Имя параметра для сообщения об ошибке.

@returns То же положительное число после проверки.

@throws TypeError для неконечного числа. RangeError для нуля и отрицательного числа.
*/
export function positive(value: number, label: string): number {
  finite(value, label)
  if (value <= 0) throw new RangeError(`${label} must be positive`)
  return value
}

/**
Ограничивает масштаб при навигации.

@param value - Запрошенный масштаб.

@param minimum - Нижняя граница, которая применяется первой.

@param maximum - Верхняя граница, которая применяется последней.

@returns Масштаб после применения обеих границ.
*/
export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}
