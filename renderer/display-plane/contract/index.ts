import type {ImageMaterial, Matrix4, Mesh} from "@zavx0z/immersive-engine"
import type {ImmersiveRendererDocumentPlane} from "@zavx0z/immersive-renderer-document-plane"
import type {RenderViewport} from "@zavx0z/immersive-renderer-html"

/** Физический дисплей поверх пространственной плоскости документа. */
export declare namespace ImmersiveRendererDisplayPlane {
  /**
  Содержимое и логическая геометрия DocumentPlane с номинальными размерами матрицы.

  @property rasterSize - Положительные целые размеры растра. Матрица и логическая область меняются независимо.
  */
  interface Input extends ImmersiveRendererDocumentPlane.Input {
    readonly rasterSize: RenderViewport
  }

  /**
  Плоскость и её CPU-поверхность для растрового режима. GPU-цели принадлежат Renderer.

  @property rasterSurface - Уже созданная поверхность или null. Чтение сохраняет ленивое создание.

  @property surface - Та же поверхность при каждом обращении. Первое чтение создаёт mesh и материал.

  @property rasterMaterial - Материал поверхности, по которому Renderer находит собственную растровую цель.

  @property rasterSize - Неизменяемый снимок номинальной ширины и высоты матрицы.

  @property setRasterSize - Заменяет размеры матрицы с проверкой положительных целых значений.

  @property rasterProjection - Ортографическая матрица существующей плоскости в мировых координатах.
  */
  interface Output extends ImmersiveRendererDocumentPlane.Output {
    readonly rasterSurface: Mesh | null
    readonly surface: Mesh
    readonly rasterMaterial: ImageMaterial
    readonly rasterSize: RenderViewport
    setRasterSize(value: RenderViewport): void
    rasterProjection(): Matrix4
  }
}
