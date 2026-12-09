/**
Точка маршрута в локальных координатах графа.

@property x - Координата по горизонтальной оси.

@property y - Координата по вертикальной оси.
*/
export type LinkPathPoint = Readonly<{
  x: number
  y: number
}>

/**
Охватывающий прямоугольник проекции. Для кубической цепочки учитываются управляющие точки.

@property x - Левая граница в координатах графа.

@property y - Верхняя граница в координатах графа.

@property width - Расстояние между левой и правой границами.

@property height - Расстояние между верхней и нижней границами.
*/
export type LinkPathBounds = Readonly<{
  x: number
  y: number
  width: number
  height: number
}>

/**
Путь в порядке обхода от начала до конца связи.

@property kind - Ортогональные точки либо подготовленная проекция кубического маршрута.

@property points - Повороты и концы ортогонального пути.

@property projection - Проекция, полученная при построении кубической цепочки.
*/
export type LinkRoute =
  | Readonly<{
    kind: "orthogonal"
    points: readonly LinkPathPoint[]
  }>
  | Readonly<{
    kind: "path"
    projection: LinkPathProjection
  }>

/**
Числовое представление контура в локальных координатах маршрута.

@property d - Строка команд контура.

@property bounds - Охватывающий прямоугольник в тех же координатах.

@property segmentCount - Число реально выданных прямых и кубических сегментов.
*/
export type LinkPathProjection = Readonly<{
  d: string
  bounds: LinkPathBounds
  segmentCount: number
}>
