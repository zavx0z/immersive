/**
Определяет, пересекает ли прямоугольник графа видимую область с учётом
симметричного отступа. Касание границы входит в пересечение.

@packageDocumentation
*/
import type {ImmersiveNodesGeometryGraphIntersection as Contract} from "./contract"
export type {ImmersiveNodesGeometryGraphIntersection} from "./contract"

/**
Сравнивает границы по обеим осям. Если viewport не передан, считает
прямоугольник видимым без чтения его координат.

@param viewport - Видимая область в CSS px графа. Неуказанный overscan
равен нулю, положительный расширяет область, отрицательный сужает её.

@param rect - Границы прямоугольника в тех же координатах. Значения
используются в арифметике и сравнениях без нормализации или валидации.

@returns Прямоугольник попадает в область либо касается её границы.
*/
export default function intersects(viewport: Contract.Input[0], rect: Contract.Input[1]): Contract.Output {
  if (viewport === undefined) return true
  const padding = viewport.overscan ?? 0
  return rect.x + rect.width >= viewport.x - padding && rect.x <= viewport.x + viewport.width + padding &&
    rect.y + rect.height >= viewport.y - padding && rect.y <= viewport.y + viewport.height + padding
}
