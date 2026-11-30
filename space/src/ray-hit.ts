import type {SpatialRay} from "../contract/spatial-ray.ts"
import type {SpatialVector} from "./props.ts"

/** Осевой габарит кандидата в координатах Space, в мм. */
type Bounds = Readonly<{min: SpatialVector; max: SpatialVector}>

/** Возвращает единичное направление для луча с конечным началом и конечной ненулевой длиной. */
export function normalizedRayDirection(ray: SpatialRay): SpatialVector | null {
  const length = Math.hypot(ray.direction.x, ray.direction.y, ray.direction.z)
  if (!Number.isFinite(length) || length === 0 || ![ray.origin.x, ray.origin.y, ray.origin.z].every(Number.isFinite)) return null
  return {x: ray.direction.x / length, y: ray.direction.y / length, z: ray.direction.z / length}
}

const axes = ["x", "y", "z"] as const

/**
Ограничивает точную проверку геометрии габаритом вдоль луча.

@param origin - Начало луча в XYZ Space.
@param direction - Единичное направление, чтобы расстояния соответствовали миллиметрам.
@param bounds - Кешированные границы кандидата по трём осям.
@param tolerance - Расширение габарита в мм, равное нулю для проверки поверхности.
@param farthest - Максимальное расстояние поиска в мм или Infinity до первого попадания.

@returns Пересекает ли луч габарит между началом и границей поиска включительно.
*/
export function rayIntersectsBounds(origin: SpatialVector, direction: SpatialVector, bounds: Bounds, tolerance: number, farthest: number): boolean {
  let near = 0
  let far = farthest
  for (const axis of axes) {
    const lower = bounds.min[axis] - tolerance
    const upper = bounds.max[axis] + tolerance
    const component = direction[axis]
    if (component === 0) {
      if (origin[axis] < lower || origin[axis] > upper) return false
      continue
    }
    const first = (lower - origin[axis]) / component
    const second = (upper - origin[axis]) / component
    near = Math.max(near, Math.min(first, second))
    far = Math.min(far, Math.max(first, second))
    if (near > far) return false
  }
  return true
}
