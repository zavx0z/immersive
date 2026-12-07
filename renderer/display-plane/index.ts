/**
Пространственная плоскость дисплея с ленивой растровой поверхностью Engine.
Renderer выделяет и освобождает GPU-цели, используя созданный здесь материал.

@packageDocumentation
*/
import {ImageMaterial, Matrix4, Mesh, TexturedPlaneGeometry} from "@zavx0z/immersive-engine"
import type {RenderViewport} from "@zavx0z/immersive-renderer-html"
import RendererWebGpuDocumentPlane from "@zavx0z/immersive-renderer-document-plane"
import type {ImmersiveRendererDisplayPlane} from "./contract"
export type {ImmersiveRendererDisplayPlane} from "./contract"

/** Internal texture source, resolved by the owning Renderer without a URL or image loader. */
class DisplayRasterMaterial extends ImageMaterial {
  constructor() { super({src: "", fit: "cover"}) }
}

/**
Физический дисплей с прямым рисованием существующего графа содержимого.
Первое чтение surface или rasterMaterial создаёт CPU-поверхность. Renderer
обращается к ней при растровом проходе.
Номинальная матрица сохраняется независимо от наличия GPU-текстуры.
Backdrop blur требует внешней сцены: Renderer выбирает для такого содержимого
прямое рисование в общий кадр, сохраняя размер и тот же граф содержимого.
*/
export default class RendererWebGpuDisplayPlane extends RendererWebGpuDocumentPlane implements ImmersiveRendererDisplayPlane.Output {
  #surface: Mesh | null = null
  #rasterSize: RenderViewport

  /** Отличает собственный источник растровой матрицы от изображения с обычным URL. */
  static isRasterMaterial(value: unknown): boolean {
    return value instanceof DisplayRasterMaterial
  }

  constructor(options: ImmersiveRendererDisplayPlane.Input) {
    super(options)
    this.#rasterSize = validateRasterSize(options.rasterSize)
  }

  get rasterSurface(): Mesh | null { return this.#surface }
  get surface(): Mesh {
    if (this.#surface === null) {
      this.#surface = new Mesh(new TexturedPlaneGeometry(), new DisplayRasterMaterial())
      this.#surface.frustumCulled = false
      this.#surface.name = "display-pixel-matrix"
      this.add(this.#surface)
      this.syncSurface()
    }
    return this.#surface
  }
  get rasterMaterial(): ImageMaterial { return this.surface.material as DisplayRasterMaterial }
  get rasterSize(): RenderViewport { return this.#rasterSize }
  setRasterSize(value: RenderViewport): void { this.#rasterSize = validateRasterSize(value) }

  override configure(viewport: RenderViewport, units: number, unitsY: number = units): void {
    super.configure(viewport, units, unitsY)
    this.syncSurface()
  }

  /** Derived orthographic raster projection of this plane, not an independently owned camera. */
  rasterProjection(): Matrix4 {
    const width = this.viewport.width * this.worldUnitsPerPixel
    const height = this.viewport.height * this.worldUnitsPerPixelY
    const inverse = new Matrix4().copy(this.matrixWorld).invert()
    return new Matrix4().set(
      2 / width, 0, 0, 0,
      0, 2 / height, 0, 0,
      0, 0, -1 / 2000000, 0.5,
      0, 0, 0, 1,
    ).multiply(inverse)
  }

  private syncSurface(): void {
    const surface = this.#surface
    if (surface === null) return
    const width = this.viewport.width * this.worldUnitsPerPixel
    const height = this.viewport.height * this.worldUnitsPerPixelY
    surface.scale.set(width, height, 1)
    const material = surface.material as DisplayRasterMaterial
    material.boxAspect = width / height
    surface.updateMatrix()
  }
}

function validateRasterSize(value: RenderViewport): RenderViewport {
  if (![value.width, value.height].every(v => Number.isSafeInteger(v) && v > 0)) {
    throw new RangeError("Display raster dimensions must be positive integers")
  }
  return Object.freeze({...value})
}
