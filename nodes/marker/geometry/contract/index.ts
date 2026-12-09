type Point = Readonly<{x: number, y: number}>

/** Числовая геометрия наконечника на одном конце маршрута. */
export declare namespace ImmersiveNodesMarkerGeometry {
  /** Привязка, размер фигуры и признак заполненного контура. */
  type Input = readonly [
    /** Конец маршрута и единичное направление наружу от него. */
    placement: Readonly<{position: Point, direction: Point}>,
    /** Длина, полная ширина и смещение кончика внутрь пути в CSS-пикселях. */
    size: Readonly<{length: number, width: number, offset: number}>,
    /** Заполненный контур замыкается в кончике. */
    filled: boolean,
  ]

  /**
  Готовая геометрия. Вызывающая сторона владеет её последующей неизменяемостью.

  @property tip - Кончик наконечника, тот же объект что первый элемент points.

  @property points - Кончик, край основания по положительной нормали (-dy, dx), край по отрицательной нормали.

  @property d - Контур для semantic vector-path.
  */
  type Output = {tip: Point, points: readonly [Point, Point, Point], d: string}
}
