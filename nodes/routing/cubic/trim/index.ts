/**
Обрезает готовую цепочку кубических сегментов на заданную длину с обоих концов.

@packageDocumentation
*/
import type {ImmersiveNodesRoutingCubicTrim as Contract} from "./contract"

export type {ImmersiveNodesRoutingCubicTrim} from "./contract"

/**
Сегмент цепочки из публичного входа {@link Contract.Input}.
Разрез вычисляет граничную точку и управляющие точки частей; исходный сегмент сохраняется.
*/
type LinkCubicCurve = Contract.Input[0][number]
/**
Координаты точки сегмента {@link LinkCubicCurve} в системе исходного маршрута.
*/
type LinkPathPoint = LinkCubicCurve["startPoint"]

/**
Обрезает цепочку по расстоянию вдоль кривых. Начальный и конечный зазоры
отсчитываются от противоположных концов одной цепочки. Места разрезов
находятся по численной оценке пройденной длины.

@param curves - Кубические сегменты в порядке обхода маршрута. Исходный массив и его точки сохраняются.

@param start - Неотрицательная длина от начала цепочки в единицах её координат.

@param end - Неотрицательная длина от конца цепочки в тех же единицах.

@returns Цепочка между двумя разрезами. При нулевых зазорах, недостаточной
длине или отсутствии оставшегося сегмента возвращается исходный массив.

@throws Error, если зазор отрицателен или сумма зазоров не является конечным числом.
*/
export default function trimCubicCurves(curves: Contract.Input[0], start: Contract.Input[1], end: Contract.Input[2]): Contract.Output {
  if (!Number.isFinite(start + end) || start < 0 || end < 0) throw new Error("Недопустимый промежуток линии")
  if (!start && !end) return curves
  const lengths = curves.map(curve => arcLength(curve))
  const total = lengths.reduce((a, b) => a + b, 0)
  // Desktop оставляет исходную короткую линию, когда оба промежутка не помещаются.
  if (total < start + end) return curves
  const result: LinkCubicCurve[] = []
  let position = 0
  curves.forEach((curve, index) => {
    const length = lengths[index]!
    const from = Math.max(0, start - position)
    const to = Math.min(length, total - end - position)
    position += length
    if (to <= from) return
    const t0 = from === 0 ? 0 : parameterAtLength(curve, from)
    const t1 = to === length ? 1 : parameterAtLength(curve, to)
    const prefix = t1 === 1 ? curve : split(curve, t1)[0]
    result.push(t0 === 0 ? prefix : split(prefix, t0 / t1)[1])
  })
  return result.length ? result : curves
}

/**
Находит параметр разреза для расстояния от начала одного сегмента.
Сравнение с {@link arcLength} делит интервал параметра пополам 42 раза.

@param curve - Сегмент, в пределах которого уже локализован разрез.

@param length - Расстояние от начала сегмента до разреза в единицах исходных координат.

@returns Середина оставшегося интервала параметра между 0 и 1.
*/
function parameterAtLength(curve: LinkCubicCurve, length: number): number {
  let low = 0
  let high = 1
  for (let i = 0; i < 42; i += 1) {
    const middle = (low + high) / 2
    if (arcLength(curve, middle) < length) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/**
Вычисляет длину пройденной части кубической кривой как интеграл модуля её
производной. Начальная оценка Симпсона уточняется на половинах интервала.

@param curve - Сегмент с двумя управляющими точками в системе координат маршрута.

@param end - Верхний предел параметра от 0 до 1. При значении 1 измеряется весь сегмент.

@returns Численная длина участка от параметра 0 до верхнего предела в единицах координат.
*/
function arcLength(curve: LinkCubicCurve, end = 1): number {
  /**
  Вычисляет модуль производной кубической кривой для подынтегрального выражения.

  @param t - Параметр точки измерения от 0 до верхнего предела интегрирования.

  @returns Скорость перемещения по кривой в единицах координат на единицу параметра.
  */
  const speed = (t: number): number => {
    const [a, b] = curve.controlPoints
    const p = curve.startPoint
    const q = curve.endPoint
    const u = 1 - t
    return 3 * Math.hypot(u * u * (a.x - p.x) + 2 * u * t * (b.x - a.x) + t * t * (q.x - b.x), u * u * (a.y - p.y) + 2 * u * t * (b.y - a.y) + t * t * (q.y - b.y))
  }
  /**
  Уточняет оценку Симпсона, повторно используя известные скорости. При допустимой
  разнице оценок или исчерпании глубины возвращает сумму с поправкой по разнице.

  @param a - Левая граница текущего интервала параметра.

  @param b - Правая граница этого интервала.

  @param fa - Вычисленная скорость на левой границе.

  @param fm - Вычисленная скорость в середине интервала.

  @param fb - Вычисленная скорость на правой границе.

  @param estimate - Предыдущая оценка длины всего интервала по трём скоростям.

  @param tolerance - Допуск для текущего интервала. Начальное значение 1e-8
  делится пополам для каждой дочерней оценки.

  @param depth - Оставшееся число уровней деления. Начальная глубина равна 16.

  @returns Уточнённая оценка длины в единицах координат кривой.
  */
  const integrate = (a: number, b: number, fa: number, fm: number, fb: number, estimate: number, tolerance: number, depth: number): number => {
    const middle = (a + b) / 2
    const leftSpeed = speed((a + middle) / 2)
    const rightSpeed = speed((middle + b) / 2)
    const left = (middle - a) * (fa + 4 * leftSpeed + fm) / 6
    const right = (b - middle) * (fm + 4 * rightSpeed + fb) / 6
    const delta = left + right - estimate
    if (depth === 0 || Math.abs(delta) <= 15 * tolerance) return left + right + delta / 15
    return integrate(a, middle, fa, leftSpeed, fm, left, tolerance / 2, depth - 1) + integrate(middle, b, fm, rightSpeed, fb, right, tolerance / 2, depth - 1)
  }
  const a = speed(0)
  const m = speed(end / 2)
  const b = speed(end)
  return integrate(0, end, a, m, b, end * (a + 4 * m + b) / 6, 1e-8, 16)
}

/**
Делит кубическую кривую последовательной интерполяцией её управляющих точек.

@param curve - Исходный сегмент; его начальная и конечная точки сохраняются на внешних концах разреза.

@param t - Параметр разреза от 0 до 1 внутри переданного сегмента.

@returns Два сегмента в порядке обхода с общей точкой на разрезе.
*/
function split(curve: LinkCubicCurve, t: number): readonly [LinkCubicCurve, LinkCubicCurve] {
  /**
  Выполняет один шаг линейной интерполяции при построении двух частей кривой.

  @param a - Точка начала интерполируемого отрезка.

  @param b - Точка конца отрезка.

  @returns Новая точка на доле отрезка, заданной параметром текущего разреза.
  */
  const mix = (a: LinkPathPoint, b: LinkPathPoint): LinkPathPoint => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t})
  const a = mix(curve.startPoint, curve.controlPoints[0])
  const b = mix(curve.controlPoints[0], curve.controlPoints[1])
  const c = mix(curve.controlPoints[1], curve.endPoint)
  const d = mix(a, b)
  const e = mix(b, c)
  const middle = mix(d, e)
  return [{startPoint: curve.startPoint, controlPoints: [a, d], endPoint: middle}, {startPoint: middle, controlPoints: [e, c], endPoint: curve.endPoint}]
}
