/**
Числовой контракт размещения прямоугольника графа во viewport.
Координаты и размеры выражаются в CSS px в своих системах координат.
*/
export declare namespace ImmersiveNodesGeometryGraphFit {
  /**
  Границы в координатах графа, ширина и высота viewport, отступ с каждой
  стороны и нижняя и верхняя границы безразмерного масштаба.
  */
  type Input = readonly [
    bounds: Readonly<{x: number; y: number; width: number; height: number}>,
    width: number,
    height: number,
    padding: number,
    minScale: number,
    maxScale: number,
  ]

  /**
  Неизменяемое преобразование из координат графа в координаты viewport.
  Сначала применяется масштаб, затем смещение.

  @property x - Смещение по горизонтали в CSS px viewport.

  @property y - Смещение по вертикали в CSS px viewport.

  @property scale - Безразмерный масштаб по обеим осям.
  */
  type Output = Readonly<{x: number; y: number; scale: number}>
}
