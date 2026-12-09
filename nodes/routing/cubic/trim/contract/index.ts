/**
Положение в плоскости маршрута. Все точки одной цепочки используют общую систему координат.

@property x - Координата по горизонтальной оси.

@property y - Координата по вертикальной оси.
*/
type Point = Readonly<{x: number, y: number}>

/**
Один направленный кубический сегмент Безье между двумя точками маршрута.

@property startPoint - Точка начала при параметре 0.

@property controlPoints - Две управляющие точки в порядке от начального конца к конечному.

@property endPoint - Точка конца при параметре 1.
*/
type CubicCurve = Readonly<{
  startPoint: Point
  controlPoints: readonly [Point, Point]
  endPoint: Point
}>

/** Обрезка готовой цепочки кубических сегментов по длине. */
export declare namespace ImmersiveNodesRoutingCubicTrim {
  /** Цепочка и длины обрезки в её системе координат. */
  type Input = readonly [
    /** Сегменты в порядке от начала пути к концу. */
    curves: readonly CubicCurve[],
    /** Конечная неотрицательная длина, удаляемая с начала цепочки. */
    start: number,
    /** Конечная неотрицательная длина, удаляемая с конца цепочки. */
    end: number,
  ]

  /** Укороченная цепочка либо прежний массив, когда обрезка не нужна или недостижима. */
  type Output = readonly CubicCurve[]
}
