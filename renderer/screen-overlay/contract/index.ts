import type {Matrix4, Object3D, ViewPoint} from "@zavx0z/immersive-engine"
import type {RenderViewport} from "@zavx0z/immersive-renderer-html"

/** Проекция одного корня HUD поверх общей сцены. */
export declare namespace ImmersiveRendererScreenOverlay {
  /**
  Корень содержимого и геометрия проекции при создании.

  @property content - Существующий корень Engine. Проекция использует тот же объект и добавляет его своим потомком.

  @property viewport - Конечные неотрицательные ширина и высота в логических пикселях. Проекция сохраняет копию размеров.

  @property [distance] - Расстояние от камеры вдоль направления взгляда в мировых единицах. Конечное положительное число, по умолчанию 600.
  */
  interface Input {
    readonly content: Object3D
    readonly viewport: RenderViewport
    readonly distance?: number
  }

  /**
  Один Engine Object3D с настройками экранной проекции.

  @property content - Изначальный корень, перемещаемый и масштабируемый при подгонке проекции.

  @property distance - Текущее расстояние от камеры для подгонки и вычисления матрицы HUD.

  @property viewport - Текущие размеры логической области, доступные для чтения.

  @property resize - Меняет размеры проекции с проверкой обеих координат, сохраняя корень содержимого.

  @property updateForViewPoint - Подгоняет содержимое под текущий ViewPoint. При нулевой ширине или высоте скрывает его. Для общего обхода сцены принимает updateWorldMatrix: false.

  @property viewProjectionForViewPoint - Записывает проекцию HUD с собственной глубиной в переиспользуемую матрицу. Следующий вызов перезаписывает её значения.
  */
  interface Output extends Object3D {
    readonly content: Object3D
    distance: number
    readonly viewport: RenderViewport
    resize(viewport: RenderViewport): void
    updateForViewPoint(viewPoint: ViewPoint, options?: Readonly<{updateWorldMatrix?: boolean}>): void
    viewProjectionForViewPoint(viewPoint: ViewPoint): Matrix4
  }
}
