import type {Object3D, Ray, Vector3} from "@zavx0z/immersive-engine"
import type {RenderViewport} from "@zavx0z/immersive-renderer-html"

/**
Логическая точка относительно верхнего левого угла области.

@property x - Горизонтальная координата в логических пикселях.

@property y - Вертикальная координата в логических пикселях, растёт вниз.
*/
type DocumentPoint = Readonly<{
  x: number
  y: number
}>

/**
Пересечение луча с бесконечной плоскостью и его положение относительно конечной области.

@property worldPoint - Точка пересечения в координатах Engine.

@property documentPoint - Логическая точка пересечения. Может находиться за границами области.

@property distance - Расстояние от начала луча до пересечения в мировых единицах.

@property inside - Принадлежность конечной непустой области, включая её границы.

@property nearestDocumentPoint - Точка пересечения, ограниченная краями логической области по обеим осям.

@property nearestWorldPoint - Мировые координаты ограниченной точки.

@property nearestDistance - Мировое расстояние между пересечением и ограниченной точкой.
*/
type Intersection = Readonly<{
  worldPoint: Vector3
  documentPoint: DocumentPoint
  distance: number
  inside: boolean
  nearestDocumentPoint: DocumentPoint
  nearestWorldPoint: Vector3
  nearestDistance: number
}>

/** Пространственная плоскость логической области документа. */
export declare namespace ImmersiveRendererDocumentPlane {
  /**
  Корень содержимого, логические размеры и масштаб плоскости при создании.

  @property content - Существующий корень Engine. Плоскость добавляет его своим потомком и сохраняет его identity.

  @property viewport - Конечные неотрицательные ширина и высота в логических пикселях. Плоскость сохраняет копию размеров.

  @property worldUnitsPerPixel - Конечное положительное число мировых единиц на один логический пиксель по горизонтали.

  @property [worldUnitsPerPixelY] - Такой же масштаб по вертикали. По умолчанию равен горизонтальному масштабу.
  */
  interface Input {
    readonly content: Object3D
    readonly viewport: RenderViewport
    readonly worldUnitsPerPixel: number
    readonly worldUnitsPerPixelY?: number
  }

  /**
  Один Engine Object3D с началом координат в центре области.

  @property content - Изначальный корень с началом координат в верхнем левом углу. Пустая область его скрывает.

  @property viewport - Текущие размеры логической области.

  @property worldUnitsPerPixel - Текущий горизонтальный масштаб плоскости.

  @property worldUnitsPerPixelY - Текущий вертикальный масштаб плоскости.

  @property resize - Меняет размеры области, сохраняя оба масштаба и корень.

  @property setWorldUnitsPerPixel - Меняет оба масштаба на одно значение, сохраняя область и корень.

  @property configure - Проверяет и меняет размеры и масштабы вместе. Отсутствующий масштаб Y равен новому масштабу X.

  @property documentPointToWorld - Переводит логическую точку в мировую. При переданном target записывает результат в этот Vector3.

  @property worldPointToDocument - Применяет обратное преобразование. Для точки на плоскости возвращает исходные логические координаты.

  @property containsDocumentPoint - Включает границы конечной непустой области.

  @property nearestDocumentPoint - Ограничивает координаты конечной областью, сохраняя переданную точку.

  @property distanceToDocumentBounds - Возвращает расстояние до логической области в пикселях. Для точки внутри оно равно нулю.

  @property intersectRay - Пересекает луч с плоскостью. Параллельный луч и пересечение позади начала луча возвращают null.
  */
  interface Output extends Object3D {
    readonly content: Object3D
    readonly viewport: RenderViewport
    readonly worldUnitsPerPixel: number
    readonly worldUnitsPerPixelY: number
    resize(viewport: RenderViewport): void
    setWorldUnitsPerPixel(value: number): void
    configure(viewport: RenderViewport, worldUnitsPerPixel: number, worldUnitsPerPixelY?: number): void
    documentPointToWorld(point: DocumentPoint, target?: Vector3): Vector3
    worldPointToDocument(point: Vector3): DocumentPoint
    containsDocumentPoint(point: DocumentPoint): boolean
    nearestDocumentPoint(point: DocumentPoint): DocumentPoint
    distanceToDocumentBounds(point: DocumentPoint): number
    intersectRay(ray: Ray): Intersection | null
  }
}
