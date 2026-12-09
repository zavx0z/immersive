/**
Строит числовое представление пути связи для графа. Сохраняет геометрию
нормализованного маршрута и касательные исходной осевой линии. Обрезка видимой
линии и построение формы маркера используют независимые числовые операции.

@packageDocumentation
*/
import arrowGeometry, {type ImmersiveNodesMarkerGeometry} from "@zavx0z/immersive-nodes-marker-geometry"
import trimCubicCurves, {type ImmersiveNodesRoutingCubicTrim} from "@zavx0z/immersive-nodes-routing-cubic-trim"
import {VECTOR_PATH_COORDINATE_LIMIT} from "@zavx0z/immersive-dom/html/vector-path-element"

import type {ImmersiveNodesRoutingLinkPath as Contract} from "./contract"
import type {LinkPathBounds, LinkPathPoint} from "./contract/shapes.ts"

export type {ImmersiveNodesRoutingLinkPath} from "./contract"

/** Сегмент кубического пути той же формы, что вход цепочки {@link ImmersiveNodesRoutingCubicTrim.Input}. */
type LinkCubicCurve = ImmersiveNodesRoutingCubicTrim.Input[0][number]

/** Привязка маркера из первого аргумента {@link ImmersiveNodesMarkerGeometry.Input}. */
type MarkerPlacement = ImmersiveNodesMarkerGeometry.Input[0]

/**
Числовой маркер отделён от осевой линии; размеры заданы в координатах маршрута.

@property length - Положительная длина наконечника.

@property width - Положительная полная ширина основания.

@property offset - Неотрицательное смещение от исходного конца внутрь маршрута.
*/
type LinkMarkerStyle = Readonly<{length: number, width: number, offset: number}>

/**
Числовой маркер с замкнутым контуром на одной стороне линии.

@property side - Конец связи, которому принадлежит маркер.

@property tip - Кончик маркера, та же точка что первая в `points`.

@property points - Кончик и два края основания в порядке контура.

@property d - Замкнутая строка команд маркера.
*/
type LinkMarkerGeometry = Readonly<{
  side: "start" | "end"
  tip: LinkPathPoint
  points: readonly [LinkPathPoint, LinkPathPoint, LinkPathPoint]
  d: string
}>

/** Маршрут, принадлежащий входу {@link Contract.Input}. */
type LinkRoute = Contract.Input

/** Числовая проекция из {@link Contract.Output}, которой принадлежит кэш. */
type LinkPathProjection = Contract.Output

/**
Участок ортогонального маршрута после скругления углов.

@property kind - Линия между точками либо кубический участок скругления.

@property from - Точка начала участка по направлению обхода.

@property to - Точка завершения участка по направлению обхода.

@property control1 - Управляющая точка кубического участка со стороны начала.

@property control2 - Управляющая точка кубического участка со стороны конца.
*/
type PlannedSegment =
  | Readonly<{kind: "line"; from: LinkPathPoint; to: LinkPathPoint}>
  | Readonly<{
    kind: "cubic"
    from: LinkPathPoint
    control1: LinkPathPoint
    control2: LinkPathPoint
    to: LinkPathPoint
  }>

/**
Исходные опорные точки касательных, привязанные к живой проекции. Для укороченной
кубической линии используются точки исходной оси.
*/
const terminals = new WeakMap<LinkPathProjection, Readonly<{start: LinkPathPoint; startNext: LinkPathPoint; end: LinkPathPoint; endPrevious: LinkPathPoint}>>()

/**
Кэш результата на нормализованном маршруте. `null` означает, что ортогональная проекция пока не вычислена.
*/
const pathProjections = new WeakMap<object, LinkPathProjection | null>()
/**
Множество кубических маршрутов, созданных собственной фабрикой {@link createCubicLinkRoute}.
*/
const projectedRoutes = new WeakSet<object>()
/**
Верхний предел числа сегментов в одном пути.
*/
const LINK_PATH_SEGMENT_LIMIT = 256

/**
Проверяет вход и создаёт зафиксированную копию маршрута для общего кэша.
Нормализованный объект повторно возвращается в том же экземпляре.

@param route - Точки ортогонального маршрута либо путь из {@link createCubicLinkRoute}.

@returns Маршрут, пригодный для кэширования и проекции.

@throws TypeError при неподтверждённом кубическом пути, неверном виде, числе,
координатах или расположении ортогональных точек. RangeError при превышении
{@link LINK_PATH_SEGMENT_LIMIT}.
*/
function normalizeLinkRoute(route: LinkRoute): LinkRoute {
  if (!route || typeof route !== "object") routeError("needs object")
  if (pathProjections.has(route)) return route
  if (route.kind === "orthogonal") {
    if (!Array.isArray(route.points) || route.points.length < 2) {
      routeError("needs >=2 orthogonal points")
    }
    if (route.points.length > LINK_PATH_SEGMENT_LIMIT + 1) assertSegmentLimit(route.points.length - 1)
    const points = route.points.map(frozenPoint)
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1]!
      const point = points[index]!
      if (samePoint(previous, point)) routeError(`point ${index} repeats previous`)
      if (previous.x !== point.x && previous.y !== point.y) {
        routeError(`run ${index - 1} not axis-aligned`)
      }
    }
    const normalized = Object.freeze({
      kind: "orthogonal" as const,
      points: Object.freeze(points),
    })
    pathProjections.set(normalized, null)
    return normalized
  }
  if (route.kind === "path") {
    if (!projectedRoutes.has(route)) routeError("path requires createCubicLinkRoute")
    const normalized = Object.freeze({kind: "path" as const, projection: route.projection})
    pathProjections.set(normalized, route.projection)
    return normalized
  }
  return routeError("kind orthogonal|path")
}

/**
Вычисляет контур `vector-path` в координатах маршрута и сохраняет результат на
нормализованном объекте. Кубический путь получает уже подготовленную проекцию.

@param route - Маршрут по {@link Contract.Input}; нормализованный маршрут сохраняет
связанный экземпляр проекции при повторном обращении.

@returns Контур, охватывающие границы и число сегментов по {@link Contract.Output}.

@throws TypeError при недопустимом маршруте. RangeError при превышении лимита сегментов.
*/
function projectLinkRoute(route: LinkRoute): LinkPathProjection {
  const normalized = normalizeLinkRoute(route)
  const cached = pathProjections.get(normalized)
  if (cached) return cached
  const projection = normalized.kind === "orthogonal" ? projectOrthogonalRoute(normalized) : normalized.projection
  pathProjections.set(normalized, projection)
  return projection
}

/**
Готовит кубический маршрут к проекции и при необходимости обрезает видимую
линию по длине. Опорные точки маркеров остаются на исходной оси.

@param curves - Непустая непрерывная цепочка с двумя управляющими точками на сегмент.

@param gaps - Неотрицательные отступы от начала и конца в координатах цепочки.
Пропущенные значения считаются нулём.

@returns Зарегистрированный путь, доступный через {@link projectLinkRoute}.

@throws TypeError при недопустимой цепочке или координатах. RangeError при превышении
лимита сегментов. Error из {@link trimCubicCurves} для отрицательного зазора или
не конечной суммы зазоров.
*/
function createCubicLinkRoute(curves: readonly LinkCubicCurve[], gaps: Readonly<{start?: number; end?: number}> = {}): LinkRoute {
  if (!Array.isArray(curves) || curves.length === 0) routeError("needs cubic")
  assertSegmentLimit(curves.length)
  const normalized = curves.map((curve, index): LinkCubicCurve => {
    if (!curve || typeof curve !== "object" || !Array.isArray(curve.controlPoints) || curve.controlPoints.length !== 2) {
      routeError(`curve ${index} needs 2 controls`)
    }
    const result = Object.freeze({
      startPoint: frozenPoint(curve.startPoint),
      controlPoints: Object.freeze([
        frozenPoint(curve.controlPoints[0]),
        frozenPoint(curve.controlPoints[1]),
      ]) as readonly [LinkPathPoint, LinkPathPoint],
      endPoint: frozenPoint(curve.endPoint),
    })
    if (samePoint(result.startPoint, result.endPoint) &&
      result.controlPoints.every((control) => samePoint(control, result.startPoint))) routeError(`curve ${index} is a point`)
    if (index > 0 && !samePoint(curves[index - 1]!.endPoint, result.startPoint)) routeError(`curve ${index} disconnected`)
    return result
  })
  const original = projectCubicRoute(Object.freeze({kind: "cubic", curves: Object.freeze(normalized)}))
  const trimmed = trimCubicCurves(normalized, gaps.start ?? 0, gaps.end ?? 0)
  const projection = trimmed === normalized ? original : projectCubicRoute({kind: "cubic", curves: trimmed})
  terminals.set(projection, terminals.get(original)!)
  const route = Object.freeze({kind: "path" as const, projection})
  projectedRoutes.add(route)
  return route
}

/**
Строит линии и скругления, сохраняет касательные по крайним точкам исходного пути.

@param route - Нормализованный ортогональный маршрут.

@returns Проекция с границами исходных точек и числом реально выданных сегментов.

@throws TypeError, если проекция пуста. RangeError при превышении лимита сегментов.
*/
function projectOrthogonalRoute(route: Extract<LinkRoute, {kind: "orthogonal"}>): LinkPathProjection {
  const segments = planOrthogonalSegments(route.points, 10)
  if (segments.length === 0) routeError("projection is empty")
  assertSegmentLimit(segments.length)
  const commands = [`M ${coordinate(segments[0]!.from.x)} ${coordinate(segments[0]!.from.y)}`]
  for (const segment of segments) {
    commands.push(segment.kind === "line"
      ? `L ${coordinate(segment.to.x)} ${coordinate(segment.to.y)}`
      : `C ${coordinate(segment.control1.x)} ${coordinate(segment.control1.y)} ${coordinate(segment.control2.x)} ${coordinate(segment.control2.y)} ${coordinate(segment.to.x)} ${coordinate(segment.to.y)}`)
  }
  const projection = Object.freeze({
    d: commands.join(" "),
    bounds: pointBounds(route.points),
    segmentCount: segments.length,
  })
  terminals.set(projection, {start: route.points[0]!, startNext: route.points[1]!, end: route.points.at(-1)!, endPrevious: route.points.at(-2)!})
  return projection
}

/**
Переводит готовые кубические сегменты в SVG-совместимый контур и записывает
крайние касательные по первым различающимся управляющим точкам.

@param route - Проверенная непустая цепочка в координатах маршрута.

@returns Контур, границы оболочки точек и число сегментов.

@throws RangeError при превышении лимита сегментов.
*/
function projectCubicRoute(route: Readonly<{kind: "cubic"; curves: readonly LinkCubicCurve[]}>): LinkPathProjection {
  assertSegmentLimit(route.curves.length)
  const first = route.curves[0]!
  const commands = [`M ${coordinate(first.startPoint.x)} ${coordinate(first.startPoint.y)}`]
  for (const curve of route.curves) {
    commands.push(`C ${coordinate(curve.controlPoints[0].x)} ${coordinate(curve.controlPoints[0].y)} ${coordinate(curve.controlPoints[1].x)} ${coordinate(curve.controlPoints[1].y)} ${coordinate(curve.endPoint.x)} ${coordinate(curve.endPoint.y)}`)
  }
  const bounds = pointBounds(route.curves.flatMap(({startPoint, controlPoints, endPoint}) => [
    startPoint,
    ...controlPoints,
    endPoint,
  ]))
  const projection = Object.freeze({d: commands.join(" "), bounds, segmentCount: route.curves.length})
  const last = route.curves.at(-1)!
  terminals.set(projection, {
    start: first.startPoint,
    startNext: [...first.controlPoints, first.endPoint].find(point => !samePoint(point, first.startPoint))!,
    end: last.endPoint,
    endPrevious: [last.controlPoints[1], last.controlPoints[0], last.startPoint].find(point => !samePoint(point, last.endPoint))!,
  })
  return projection
}

/**
Проверяет ресурсный предел сегментов до построения или расширения пути.

@param segmentCount - Число уже имеющихся либо планируемых сегментов.

@throws RangeError, если число больше {@link LINK_PATH_SEGMENT_LIMIT}.
*/
function assertSegmentLimit(segmentCount: number): void {
  if (segmentCount > LINK_PATH_SEGMENT_LIMIT) {
    throw new RangeError(`Link Path limit: ${segmentCount}/${LINK_PATH_SEGMENT_LIMIT}`)
  }
}

/**
Готовит прямые участки и скругляет неколлинеарные повороты. Длина скругления
на каждом плече ограничена половиной длины соответствующего соседнего участка.

@param points - Проверенные точки ортогонального маршрута в порядке обхода.

@param radius - Максимальная длина скругления в исходных координатах. Ноль оставляет углы прямыми.

@returns План сегментов без прямых участков нулевой длины.

@throws RangeError при превышении лимита во время построения.
*/
function planOrthogonalSegments(points: readonly LinkPathPoint[], radius: number): readonly PlannedSegment[] {
  const segments: PlannedSegment[] = []
  let cursor = points[0]!
  for (let index = 1; index < points.length; index += 1) {
    const corner = points[index]!
    const next = points[index + 1]
    if (next === undefined || radius === 0 || collinear(points[index - 1]!, corner, next)) {
      appendLine(segments, cursor, corner)
      assertSegmentLimit(segments.length)
      cursor = corner
      continue
    }
    const previous = points[index - 1]!
    const entry = toward(corner, previous, Math.min(radius, distance(previous, corner) / 2))
    const exit = toward(corner, next, Math.min(radius, distance(corner, next) / 2))
    appendLine(segments, cursor, entry)
    if (!samePoint(entry, exit)) {
      segments.push({
        kind: "cubic",
        from: entry,
        control1: lerp(entry, corner, 2 / 3),
        control2: lerp(exit, corner, 2 / 3),
        to: exit,
      })
    }
    assertSegmentLimit(segments.length)
    cursor = exit
  }
  return segments
}

/**
Добавляет прямой участок, когда его концы различаются.

@param segments - Изменяемый план текущего маршрута.

@param from - Точка начала участка.

@param to - Точка завершения участка.
*/
function appendLine(segments: PlannedSegment[], from: LinkPathPoint, to: LinkPathPoint): void {
  if (!samePoint(from, to)) segments.push({kind: "line", from, to})
}

/**
Проверяет координаты по {@link VECTOR_PATH_COORDINATE_LIMIT}, устраняет
отрицательный ноль и создаёт замороженную копию точки.

@param point - Проверяемая точка исходного маршрута.

@returns Зафиксированная координата в той же системе.

@throws TypeError при недопустимой координате или нечисловой точке.
*/
function frozenPoint(point: LinkPathPoint): LinkPathPoint {
  if (!point || typeof point !== "object" || !Number.isFinite(point.x + point.y) ||
    Math.max(Math.abs(point.x), Math.abs(point.y)) > VECTOR_PATH_COORDINATE_LIMIT) {
    routeError("finite point")
  }
  return Object.freeze({x: point.x === 0 ? 0 : point.x, y: point.y === 0 ? 0 : point.y})
}

/**
Формирует единое сообщение об ошибке структуры маршрута.

@param detail - Причина нарушения после префикса `Link route`.

@throws TypeError с контекстом маршрута и указанной причиной.
*/
function routeError(detail: string): never {
  throw new TypeError(`Link route: ${detail}`)
}

/**
Вычисляет охватывающий прямоугольник по координатам переданного набора точек.
Для кубического пути это оболочка точек, включая управляющие.

@param points - Непустой набор проверенных точек.

@returns Зафиксированные левый верхний угол и размеры прямоугольника.
*/
function pointBounds(points: readonly LinkPathPoint[]): LinkPathBounds {
  let left = Number.POSITIVE_INFINITY
  let top = Number.POSITIVE_INFINITY
  let right = Number.NEGATIVE_INFINITY
  let bottom = Number.NEGATIVE_INFINITY
  for (const point of points) {
    left = Math.min(left, point.x)
    top = Math.min(top, point.y)
    right = Math.max(right, point.x)
    bottom = Math.max(bottom, point.y)
  }
  return Object.freeze({x: left, y: top, width: right - left, height: bottom - top})
}

/**
Сдвигает точку на заданное расстояние в направлении другой точки.

@param from - Начальная точка луча.

@param to - Точка, задающая направление луча.

@param amount - Длина смещения в координатах пути.

@returns Точка на луче либо исходный экземпляр при длине до направления не больше Number.EPSILON.
*/
function toward(from: LinkPathPoint, to: LinkPathPoint, amount: number): LinkPathPoint {
  const length = distance(from, to)
  if (length <= Number.EPSILON) return from
  const ratio = amount / length
  return {x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio}
}

/**
Интерполирует точку на доле отрезка, сохраняя исходные точки.

@param from - Начало отрезка.

@param to - Конец отрезка.

@param t - Доля от начала, при скруглении используется от 0 до 1.

@returns Вычисленная точка в координатах отрезка.
*/
function lerp(from: LinkPathPoint, to: LinkPathPoint, t: number): LinkPathPoint {
  return {x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t}
}

/**
Измеряет евклидову длину отрезка в координатах маршрута.

@param left - Первый конец отрезка.

@param right - Второй конец отрезка.

@returns Длина между концами.
*/
function distance(left: LinkPathPoint, right: LinkPathPoint): number {
  return Math.hypot(right.x - left.x, right.y - left.y)
}

/**
Сравнивает равенство координат без учёта ссылок на объекты.

@param left - Первая точка.

@param right - Вторая точка.

@returns Совпадение обеих координат.
*/
function samePoint(left: LinkPathPoint, right: LinkPathPoint): boolean {
  return left.x === right.x && left.y === right.y
}

/**
Проверяет, образуют ли два участка одну прямую в допуске векторного произведения.

@param previous - Точка до поворота.

@param corner - Проверяемый угол.

@param next - Точка после поворота.

@returns Признак модуля векторного произведения меньше `1e-6`.
*/
function collinear(previous: LinkPathPoint, corner: LinkPathPoint, next: LinkPathPoint): boolean {
  const cross = (corner.x - previous.x) * (next.y - corner.y) - (corner.y - previous.y) * (next.x - corner.x)
  return Math.abs(cross) < 1e-6
}

/**
Записывает координату в числовую строку команды пути.

@param value - Координата из проекции.

@returns Строка числа с одинаковой записью нулей обоих знаков.
*/
function coordinate(value: number): string {
  return String(value === 0 ? 0 : value)
}

/**
Проецирует открытые наконечники по касательным исходной осевой линии.
Если обе стороны выключены, проекция маршрута не вычисляется.

@param route - Маршрут связи.

@param start - Выдавать открытый наконечник со стороны начала. По умолчанию выключено.

@param end - Выдавать открытый наконечник со стороны конца. По умолчанию выключено.

@returns Стороны и незамкнутые контуры в порядке от начала к концу.

@throws Ошибка {@link projectLinkRoute}, если запрошен наконечник недопустимого маршрута.
*/
function projectLinkArrowheads(route: LinkRoute, start = false, end = false): readonly Readonly<{side: "start" | "end"; d: string}>[] {
  if (!start && !end) return []
  const geometry = terminals.get(projectLinkRoute(route))!
  return [
    ...(start ? [{side: "start" as const, d: arrowhead(geometry.start, geometry.startNext)}] : []),
    ...(end ? [{side: "end" as const, d: arrowhead(geometry.end, geometry.endPrevious)}] : []),
  ]
}

/**
Строит два открытых отрезка наконечника от осевой касательной.
Числовая длина равна 9, половина ширины равна 4.

@param tip - Внешняя точка конца оси.

@param previous - Отличающаяся опорная точка касательной внутрь оси.

@returns Незамкнутый контур в координатах маршрута.
*/
function arrowhead(tip: LinkPathPoint, previous: LinkPathPoint): string {
  const length = Math.hypot(tip.x - previous.x, tip.y - previous.y)
  const dx = (tip.x - previous.x) / length
  const dy = (tip.y - previous.y) / length
  const left = {x: tip.x - dx * 9 - dy * 4, y: tip.y - dy * 9 + dx * 4}
  const right = {x: tip.x - dx * 9 + dy * 4, y: tip.y - dy * 9 - dx * 4}
  return `M ${coordinate(left.x)} ${coordinate(left.y)} L ${coordinate(tip.x)} ${coordinate(tip.y)} L ${coordinate(right.x)} ${coordinate(right.y)}`
}

/**
Вычисляет замкнутые контуры числовых маркеров, не монтируя элементы.
Геометрия берётся по касательным исходной линии, включая укороченный путь.

@param route - Маршрут, из которого сначала читаются опорные точки концов.

@param styles - Размеры и отступ маркера для каждой требуемой стороны.
Пропуск стороны оставляет её без маркера.

@returns Массив геометрии в порядке `start`, `end` для присутствующих стилей.

@throws Ошибка {@link projectLinkEndpoints} либо TypeError от недопустимого
размера, направления или координаты числового маркера.
*/
function projectLinkMarkers(route: LinkRoute, styles: Readonly<{start?: LinkMarkerStyle; end?: LinkMarkerStyle}>): readonly LinkMarkerGeometry[] {
  const endpoints = projectLinkEndpoints(route)
  return (["start", "end"] as const).flatMap(side => {
    const style = styles[side]
    if (!style) return []
    const geometry = arrowGeometry(endpoints[side], style, true)
    geometry.points.forEach(frozenPoint)
    return [{side, ...geometry}]
  })
}

/**
Возвращает концы и единичные направления, обращённые наружу от исходной оси.
Видимый укороченный контур не смещает эти данные.

@param route - Маршрут, подготовленный для {@link projectLinkRoute}.

@returns Положение и исходное направление на каждом конце.

@throws Ошибка {@link projectLinkRoute} при недопустимом маршруте.
*/
function projectLinkEndpoints(route: LinkRoute): Readonly<{start: MarkerPlacement; end: MarkerPlacement}> {
  const value = terminals.get(projectLinkRoute(route))!
  /**
  Вычисляет единичное направление наружу от найденной крайней точки оси.

  @param position - Конец исходной оси.

  @param previous - Отличающаяся от конца опорная точка внутрь оси.

  @returns Положение исходного конца и единичная касательная наружу.
  */
  const placement = (position: LinkPathPoint, previous: LinkPathPoint): MarkerPlacement => {
    const length = Math.hypot(position.x - previous.x, position.y - previous.y)
    return {position, direction: {x: (position.x - previous.x) / length, y: (position.y - previous.y) / length}}
  }
  return {start: placement(value.start, value.startNext), end: placement(value.end, value.endPrevious)}
}

/**
Сохраняет прежние операции как неизменяемые свойства той же вызываемой функции.
Все операции работают с состоянием текущего модуля.
*/
const operations = {
  normalizeLinkRoute: {value: normalizeLinkRoute, writable: false, configurable: false},
  createCubicLinkRoute: {value: createCubicLinkRoute, writable: false, configurable: false},
  projectLinkEndpoints: {value: projectLinkEndpoints, writable: false, configurable: false},
  projectLinkArrowheads: {value: projectLinkArrowheads, writable: false, configurable: false},
  projectLinkMarkers: {value: projectLinkMarkers, writable: false, configurable: false},
} as const

/** Вызываемая проекция и readonly свойства, полученные из реальных операций. */
type RoutePath = typeof projectLinkRoute & {
  readonly [Name in keyof typeof operations]: (typeof operations)[Name]["value"]
}

/**
Публичная проекция остаётся той же функцией {@link projectLinkRoute}. Собственные
операции доступны только для чтения, сама функция остаётся расширяемой.
*/
const path = Object.defineProperties(projectLinkRoute, operations) as RoutePath

export default path
