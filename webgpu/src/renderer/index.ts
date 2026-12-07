import {FrameInputState, type FrameInputs} from "./frame-input-state"
import {uiAttachmentAccess} from "./ui-attachment-access"
import {BackdropFilter, backdropCompositeShader} from "./backdrop-filter"
import {readBackdrop, requiresSceneBackdrop} from "../backdrop"
import RendererWebGpuDisplayPlane from "@zavx0z/immersive-renderer-display-plane"
import {selectDisplayRaster} from "../display-render-mode.ts"
import {Space} from "@zavx0z/immersive-engine"
import {ViewPoint} from "@zavx0z/immersive-engine"
import {Mesh} from "@zavx0z/immersive-engine"
import {InstancedSkinnedMesh} from "@zavx0z/immersive-engine"
import {InstancedMesh} from "@zavx0z/immersive-engine"
import {InstancedRoundedRect, ROUNDED_RECT_INSTANCE_RECORD_BYTE_LENGTH} from "@zavx0z/immersive-engine"
import {
  InstancedStrokedPath,
  StrokedPathInstanceLayer,
} from "@zavx0z/immersive-engine"
import {SkinnedMesh} from "@zavx0z/immersive-engine"
import {BufferAttribute, BufferGeometry} from "@zavx0z/immersive-engine"
import {WireframeInstancedMesh} from "@zavx0z/immersive-engine"
import {ColorPickerMaterial, HolographicMaterial, ImageMaterial, LineBasicMaterial, LineGlowMaterial, MeshBasicMaterial, MeshLambertMaterial, RadialBackdropMaterial, RoundedRectMaterial, TextMaterial, ThinFilmMaterial} from "@zavx0z/immersive-engine"
import {Matrix4, Vector3, Frustum} from "@zavx0z/immersive-engine"
import {LineSegments} from "@zavx0z/immersive-engine"
import {Text} from "@zavx0z/immersive-engine"
import {Object3D} from "@zavx0z/immersive-engine"
import {glassShader, glassCompositeShader} from "./shader/glass"
import {glassAbsorptionChannel} from "./glass-optics"
import {createGlassTargets, destroyGlassTargets, type GlassTargets} from "./glass-targets"
import thinFilmWGSL from "./shader/thin-film.wgsl" with {type: "text"}
import holographicWGSL from "./shader/holographic.wgsl" with {type: "text"}
import meshStaticWGSL from "./shader/mesh-static.wgsl" with {type: "text"}
import meshSkinnedWGSL from "./shader/mesh-skinned.wgsl" with {type: "text"}
import meshInstancedSkinnedWGSL from "./shader/mesh-instanced-skinned.wgsl" with {type: "text"}
import meshInstancedWGSL from "./shader/mesh-instanced.wgsl" with {type: "text"}

import lineShaderCode from "./shader/line.wgsl" with {type: "text"}
import {
  colorPickerShader as colorPickerShaderCode,
  imageExternalShader as imageExternalShaderCode,
  imageShader as imageShaderCode,
  meshBasicShader as meshBasicWGSL,
  radialBackdropShader as radialBackdropShaderCode,
  roundedShader as roundedShaderCode,
  roundedInstancedShader as roundedInstancedShaderCode,
  strokedPathInstancedShader as strokedPathInstancedShaderCode,
  textShader as textShaderCode,
} from "./shader/ui-shaders"
import {TEXT_COVER_FACE_STATE, TEXT_STENCIL_BACK_FACE_STATE, TEXT_STENCIL_FACE_STATE} from "./text-stencil"
import {
  LINE_OVERLAY_BLEND_STATE,
  LINE_SCENE_BLEND_STATE,
  LINE_SCENE_DEPTH_STATE,
  LINE_SILHOUETTE_DEPTH_STATE,
  LINE_NEAREST_COLOR_DEPTH_STATE,
} from "./line-pipeline"
import {classifyRenderItems, collectSpaceObjects, type LightItem, type RenderItem} from "./utils/render-list"
import {GlassMaterial} from "@zavx0z/immersive-engine"
import {TextureLoader, type TextureLease, type TextureEntry} from "../texture-loader"
import {
  alignedGpuFrameBytesPerRow,
  encodeRgbaFramePng,
  isCapturableGpuFrameFormat,
  unpackGpuFrameRgba,
} from "./frame-readback"
import {createSceneUniformLayout} from "./scene-uniform-layout"
import {
  BONE_MATRICES_SIZE,
  MAX_BONES,
  PER_OBJECT_UNIFORM_SIZE,
  planPerObjectUploads,
  populateBoneMatrixBlock,
  type PerObjectUploadPlan,
} from "./per-object-upload"
import {
  DEFAULT_MAX_PRESENTATION_CLIP_RECORDS,
  encodePresentationClipChains,
  PRESENTATION_CLIP_RANGE_FLOAT_OFFSET,
  PRESENTATION_CLIP_RECORD_FLOATS,
  PRESENTATION_CLIP_RECORD_SIZE,
  type PresentationClipRange,
} from "./presentation-clip-upload"
import {renderItemSupportsPresentationClips} from "./presentation-clip-support"
import {trimmedResourceCapacity} from "./resource-capacity"
import {RenderBundleCache, type RenderCommandEncoder} from "./render-bundle-cache"
import {
  applyBufferAttributeUploadPlan,
  planBufferAttributeUpload,
} from "./buffer-attribute-upload"
import {
  planRenderComposition,
  prepareCompositionWorldMatrices,
  prepareHiddenRenderDependencies,
  renderCompositionBackgroundShader,
  type PlannedRenderComposition,
  type RenderBoundedView,
  type RenderComposition,
  type RendererPhysicalViewport,
  type RenderOverlay,
} from "./render-composition"

export type {
  RenderBoundedView,
  RenderComposition,
  RendererPhysicalViewport,
  RenderOverlay,
} from "./render-composition"

if (import.meta.hot) {
  (import.meta.hot.accept as unknown as (dependencies: string[], callback: () => void) => void)([
    "./shader/mesh-basic.wgsl",
    "./shader/glass.wgsl",
    "./shader/glass-composite.wgsl",
    "./shader/thin-film.wgsl",
    "./shader/holographic.wgsl",
    "./shader/mesh-static.wgsl",
    "./shader/mesh-skinned.wgsl",
    "./shader/mesh-instanced.wgsl",
    "./shader/mesh-instanced-skinned.wgsl",
    "./shader/line.wgsl",
    "./shader/text.wgsl",
    "./shader/image.wgsl",
    "./shader/image-external.wgsl",
    "./shader/rounded.wgsl",
    "./shader/rounded-instanced.wgsl",
    "./shader/stroked-path-instanced.wgsl",
    "./shader/color-picker.wgsl",
  ], () => {
    if (typeof location !== "undefined") location.reload()
  })
}

// --- Константы для uniform-буферов ---
const INITIAL_RENDERABLE_CAPACITY = 512
const MAX_LIGHTS = 4 // Максимальное количество источников света
const WEBGPU_INIT_TIMEOUT_MS = 15000
const MAX_CACHED_RENDER_LAYERS = 32
const MAX_CACHED_BACKDROP_RUNS = 8
const CAPACITY_TRIM_DELAY_MS = 1000
const canvasConfigurationOwners = new WeakMap<GPUCanvasContext, GPUDevice>()

const LIGHT_STRUCT_SIZE = 32
const SCENE_UNIFORM_LAYOUT = createSceneUniformLayout(MAX_LIGHTS, LIGHT_STRUCT_SIZE)
const SCENE_UNIFORMS_SIZE = SCENE_UNIFORM_LAYOUT.byteSize

// --- Вспомогательные интерфейсы ---
interface GeometryBuffers {
  positionBuffer: GPUBuffer
  normalBuffer?: GPUBuffer
  uvBuffer?: GPUBuffer
  indexBuffer?: GPUBuffer
  colorBuffer?: GPUBuffer
  defaultLineColorBuffer?: GPUBuffer
  skinIndexBuffer?: GPUBuffer
  skinWeightBuffer?: GPUBuffer
  instanceBonesBuffer?: GPUBuffer
  instanceMatrixBuffer?: GPUBuffer // для инстансированных мешей
  instanceBuffer?: GPUBuffer // для WireframeInstancedMesh (матрица + параметры материала)
  roundedRectRecordBuffer?: GPUBuffer
  roundedRectOrderBuffer?: GPUBuffer
  roundedRectBorderColorBuffer?: GPUBuffer
  strokedPathStyleRecordBuffer?: GPUBuffer
  strokedPathSegmentRecordBuffer?: GPUBuffer
  strokedPathSegmentOrderBuffer?: GPUBuffer
}

type OptionalGeometryBufferKey = Exclude<keyof GeometryBuffers, "positionBuffer">

interface GeometryAttributeBinding {
  readonly attribute: BufferAttribute
  readonly version: number
}

interface RoundedRectInstanceBindGroupEntry {
  readonly borderColorBuffer: GPUBuffer
  readonly recordBuffer: GPUBuffer
  readonly orderBuffer: GPUBuffer
  readonly bindGroup: GPUBindGroup
}

interface StrokedPathInstanceBindGroupEntry {
  readonly styleRecordBuffer: GPUBuffer
  readonly segmentRecordBuffer: GPUBuffer
  readonly segmentOrderBuffer: GPUBuffer
  readonly bindGroup: GPUBindGroup
}

interface StrokedPathStorageValidationEntry {
  readonly styleBytes: number
  readonly segmentBytes: number
  readonly orderBytes: number
}

type DisplayRasterTarget = {
  texture: GPUTexture
  multisample: GPUTexture
  depth: GPUTexture
  width: number
  height: number
  glassTargets?: GlassTargets
}

interface PreparedRenderLayer {
  background: GPUColor | undefined
  glassObjects: RenderItem[]
  regularObjects: RenderItem[]
  overlayLines: RenderItem[]
  uiObjects: RenderItem[]
}

interface RenderViewUniformResources {
  matrix: Matrix4
  globalUniformBuffer: GPUBuffer
  sceneUniformBuffer: GPUBuffer
  globalBindGroup: GPUBindGroup
  backgroundUniformBuffer: GPUBuffer
  backgroundBindGroup: GPUBindGroup
}

interface PreparedCompositionLayer {
  root: Object3D
  layer: PreparedRenderLayer
  resources: RenderViewUniformResources
  viewport: RendererPhysicalViewport
  paintBackground: boolean
}

function hasDirectRenderItems(layer: PreparedRenderLayer): boolean {
  return layer.regularObjects.length > 0 || layer.glassObjects.length > 0 || layer.uiObjects.length > 0
}

/** Физическое стекло отделено от намеренно emissive ThinFilm/Holographic. */
function isPhysicalGlass(item: RenderItem): boolean {
  const raw = (item.object as Mesh | undefined)?.material
  return (Array.isArray(raw) ? raw[0] : raw) instanceof GlassMaterial
}

function isActivePhysicalGlass(item: RenderItem): boolean {
  const raw = (item.object as Mesh | undefined)?.material
  const material = Array.isArray(raw) ? raw[0] : raw
  return material instanceof GlassMaterial && material.visible && material.tintColor.a > 0
}

function isSilhouetteLine(item: RenderItem): boolean {
  const material = (item.object as LineSegments | undefined)?.material
  return item.type === "line" && material instanceof LineGlowMaterial && material.visibilityMode === "silhouette"
}

function isSceneGlowLine(item: RenderItem): boolean {
  const material = (item.object as LineSegments | undefined)?.material
  return item.type === "line" && material instanceof LineGlowMaterial && material.visibilityMode === "scene"
}

/**
 * Рендерер, использующий **WebGPU API** для отрисовки сцены.
 *
 * Основные особенности:
 * * Полная поддержка **WebGPU** (не поддерживает WebGL).
 * * Работает в пространстве отсечения с глубиной **[0, 1]**.
 * * Автоматически управляет буферами uniform-ов и пайплайнами.
 *
 * GlassMaterial — тонкие оболочки: Beer–Lambert поглощает проходящий свет,
 * Schlick/GGX отражает существующие источники. Цвет tint не является emission.
 * Два single-sample RGBA16F attachments накапливают optical depth/отражение без
 * сортировки Mesh; композиция независима от порядка до точности FP16.
 * Composite возвращает encoded premultiplied sRGB в текущий
 * unorm MSAA target перед прозрачными контурами/HUD. Глубина opaque читается
 * по каждому MSAA sample; покрытие границы single-sample стекла приближённое.
 *
 * Комплект texture занимает 20 байт на physical pixel (118809600 байт для
 * 2730×2176), общий для всех слоёв/batches одного target. Display matrix имеет
 * свой комплект только при наличии стекла. Resize/dispose освобождают его;
 * кадр без GlassMaterial не создаёт дополнительного прохода или textures.
 * Коэффициенты поглощения вычисляются на CPU один раз на загрузку batch, а не
 * на каждый fragment. Пиксели без стекла возвращают снимок opaque без gamma math.
 * FP16 накопление насыщается при экстремальном overdraw; перед exp/делением
 * composite ограничивает суммы. Многослойное отражение — взвешенное приближение,
 * не ray tracing, преломление или точный оптический путь внутри закрытого объёма.
 */
export class Renderer {
  private disposed = false
  private ownedDevice: GPUDevice | null = null
  private unsubscribeTextEviction: (() => void) | null = null
  private readonly imageSizeScopes = new Map<AbortSignal, {src: string; lease: TextureLease; release(): void}>()
  private readonly transientImageSizes = new Map<string, {lease: TextureLease; callbacks: Set<() => void>}>()
  private readonly imageMaterialLeases = new Map<ImageMaterial, {src: string; lease: TextureLease}>()

  constructor() {
    const renderer = new WeakRef(this)
    this.unsubscribeTextEviction = Text.onLayoutEvicted(geometry => renderer.deref()?.invalidateGeometry(geometry))
  }

  /** Signal связывает image sizing с semantic node; без signal probe заканчивается при ready/failed. */
  public readImageSize(src: string, onChange: () => void, signal?: AbortSignal): Readonly<{width: number; height: number}> | null {
    if (src.length === 0 || signal?.aborted || this.disposed) return null
    const device = this.device
    if (device === null) throw new Error("Renderer must be initialized before loading an image")
    if (signal !== undefined) {
      let current = this.imageSizeScopes.get(signal)
      if (current !== undefined && current.src !== src) {
        current.release()
        current = undefined
      }
      if (current === undefined) {
        const existing = TextureLoader.peek(src, device)
        let previous = existing?.status === "ready" ? `${existing.width}:${existing.height}` : existing?.status ?? "loading"
        const lease = TextureLoader.acquire(src, () => {
          const entry = lease.peek(device)
          const next = entry?.status === "ready" ? `${entry.width}:${entry.height}` : entry?.status ?? "idle"
          if (next !== previous && !signal.aborted && !this.disposed) {
            previous = next
            onChange()
          }
        }, {animate: false})
        const release = () => {
          signal.removeEventListener("abort", release)
          lease.release()
          if (this.imageSizeScopes.get(signal)?.lease === lease) this.imageSizeScopes.delete(signal)
        }
        current = {src, lease, release}
        this.imageSizeScopes.set(signal, current)
        signal.addEventListener("abort", release, {once: true})
      }
      const entry = current.lease.load(device)
      return entry.status === "ready" ? {width: entry.width, height: entry.height} : null
    }
    const ready = TextureLoader.peek(src, device)
    if (ready?.status === "ready") return {width: ready.width, height: ready.height}
    if (ready?.status === "failed") return null
    let pending = this.transientImageSizes.get(src)
    if (pending === undefined) {
      const callbacks = new Set<() => void>()
      const lease = TextureLoader.acquire(src, () => {
        const entry = lease.peek(device)
        if (entry?.status === "loading") return
        this.transientImageSizes.delete(src)
        lease.release()
        for (const callback of callbacks) if (!this.disposed) callback()
        callbacks.clear()
      }, {animate: false})
      pending = {lease, callbacks}
      this.transientImageSizes.set(src, pending)
    }
    pending.callbacks.add(onChange)
    pending.lease.load(device)
    return null
  }
  private imageEntry(material: ImageMaterial): TextureEntry {
    let current = this.imageMaterialLeases.get(material)
    if (current?.src !== material.src) {
      current?.lease.release()
      const lease = TextureLoader.acquire(material.src, () => {
        this.imageContentEpoch += 1
        this.imageMaterialEpochs.set(material, (this.imageMaterialEpochs.get(material) ?? 0) + 1)
        this.frameInputState.invalidate()
        const callback = material.onTextureChange
        if (callback !== undefined && this.device !== null && !TextureLoader.bindChangeListener(material.src, callback, this.device)) callback()
      }, {animate: true})
      current = {src: material.src, lease}
      this.imageMaterialLeases.set(material, current)
    }
    const entry = current.lease.load(this.device!)
    if (material.onTextureChange !== undefined) TextureLoader.bindChangeListener(material.src, material.onTextureChange, this.device!)
    return entry
  }
  private synchronizeImageMaterials(items: readonly RenderItem[]): void {
    const retained = new Set<ImageMaterial>()
    for (const item of items) {
      const object = item.object
      const material = object instanceof Mesh ? (Array.isArray(object.material) ? object.material[0] : object.material) : undefined
      if (material instanceof ImageMaterial && !RendererWebGpuDisplayPlane.isRasterMaterial(material)) {
        retained.add(material)
        this.imageEntry(material)
      }
    }
    for (const [material, current] of this.imageMaterialLeases) if (!retained.has(material)) {
      current.lease.release()
      this.imageMaterialLeases.delete(material)
    }
  }
  private readonly frameInputState = new FrameInputState()
  private imageContentEpoch = 0
  private readonly imageMaterialEpochs = new WeakMap<ImageMaterial, number>()
  private readonly geometryEpochs = new WeakMap<BufferGeometry, number>()
  private readonly backdropInputStates: FrameInputState[] = []
  private backdropFrame: {
    layers: readonly PreparedCompositionLayer[]
    items: RenderItem[]
    indices: ReadonlyMap<RenderItem, number>
    clips: Float32Array
    pending: (FrameInputs | null)[]
    reusable: boolean
  } | undefined
  private readonly sceneInputData = new WeakMap<GPUBuffer, Float32Array>()
  private device: GPUDevice | null = null
  private context: GPUCanvasContext | null = null
  private presentationFormat: GPUTextureFormat | null = null
  private basicMeshPipeline: GPURenderPipeline | null = null
  private glassMeshPipeline: GPURenderPipeline | null = null
  private glassCompositePipeline: GPURenderPipeline | null = null
  private glassCompositeLayout: GPUBindGroupLayout | null = null
  private glassDepthLayout: GPUBindGroupLayout | null = null
  private glassTargets: GlassTargets | null = null
  private thinFilmMeshPipeline: GPURenderPipeline | null = null
  private holographicMeshPipeline: GPURenderPipeline | null = null
  private staticMeshPipeline: GPURenderPipeline | null = null
  private instancedMeshPipeline: GPURenderPipeline | null = null
  private instancedSkinnedMeshPipeline: GPURenderPipeline | null = null
  private instanceBonesBindGroupLayout: GPUBindGroupLayout | null = null
  private instanceBonesBindGroups = new WeakMap<GPUBuffer, GPUBindGroup>()
  private skinnedMeshPipeline: GPURenderPipeline | null = null
  private linePipeline: GPURenderPipeline | null = null
  private lineOverlayPipeline: GPURenderPipeline | null = null
  private lineSilhouettePipeline: GPURenderPipeline | null = null
  private lineSceneDepthPipeline: GPURenderPipeline | null = null
  private lineSceneColorPipeline: GPURenderPipeline | null = null
  private instancedLinePipeline: GPURenderPipeline | null = null
  private textStencilPipeline: GPURenderPipeline | null = null
  private textCoverPipeline: GPURenderPipeline | null = null
  private textDepthCoverPipeline: GPURenderPipeline | null = null
  private readonly displayRasterTargets = new Map<RendererWebGpuDisplayPlane, DisplayRasterTarget>()
  private readonly displayRasterImages = new WeakMap<ImageMaterial, GPUTexture>()
  private readonly displayRasterModes = new WeakMap<Object3D, WeakSet<RendererWebGpuDisplayPlane>>()
  private displaySampler: GPUSampler | null = null

  private imagePipeline: GPURenderPipeline | null = null
  private externalImagePipeline: GPURenderPipeline | null = null
  private roundedPipeline: GPURenderPipeline | null = null
  private uiBasicMeshPipeline: GPURenderPipeline | null = null
  private uiImagePipeline: GPURenderPipeline | null = null
  private uiExternalImagePipeline: GPURenderPipeline | null = null
  private backdropFilter: BackdropFilter | null = null
  private backdropPipeline: GPURenderPipeline | null = null
  private backdropAlphaPipeline: GPURenderPipeline | null = null
  private uiRoundedPipeline: GPURenderPipeline | null = null
  private uiInstancedRoundedRectPipeline: GPURenderPipeline | null = null
  private uiInstancedMulticolorRoundedRectPipeline: GPURenderPipeline | null = null
  private uiInstancedStrokedPathPipeline: GPURenderPipeline | null = null
  private radialBackdropPipeline: GPURenderPipeline | null = null
  private uiRadialBackdropPipeline: GPURenderPipeline | null = null
  private colorPickerPipeline: GPURenderPipeline | null = null
  private uiColorPickerPipeline: GPURenderPipeline | null = null
  private imageBindGroupLayout: GPUBindGroupLayout | null = null
  private externalImageBindGroupLayout: GPUBindGroupLayout | null = null
  private roundedRectInstanceBindGroupLayout: GPUBindGroupLayout | null = null
  private strokedPathInstanceBindGroupLayout: GPUBindGroupLayout | null = null
  private imageSampler: GPUSampler | null = null
  private imageBindGroupCache: WeakMap<GPUTexture, GPUBindGroup> = new WeakMap()
  private roundedRectInstanceBindGroupCache = new Map<BufferGeometry, RoundedRectInstanceBindGroupEntry>()
  private strokedPathInstanceBindGroupCache = new Map<BufferGeometry, StrokedPathInstanceBindGroupEntry>()
  private strokedPathStorageValidationCache = new WeakMap<
    StrokedPathInstanceLayer,
    StrokedPathStorageValidationEntry
  >()

  // --- Глобальные ресурсы ---
  private globalBindGroupLayout: GPUBindGroupLayout | null = null
  private backgroundBindGroupLayout: GPUBindGroupLayout | null = null
  private backgroundPipeline: GPURenderPipeline | null = null
  private viewUniformResources: RenderViewUniformResources[] = []

  // --- Ресурсы для каждого объекта ---
  private perObjectUniformBuffer: GPUBuffer | null = null
  private boneMatricesBuffer: GPUBuffer | null = null
  private perObjectBindGroupLayout: GPUBindGroupLayout | null = null
  private perObjectBindGroup: GPUBindGroup | null = null
  private perObjectDataCPU: Float32Array | null = null
  private boneMatricesDataCPU: Float32Array | null = null
  private boneMatricesCapacity = 0
  private latestObjectCount = 0
  private latestSkinnedCount = 0
  private capacityTrimTimer: ReturnType<typeof setTimeout> | null = null
  private boneDynamicOffsets = new Uint32Array(INITIAL_RENDERABLE_CAPACITY)
  private perObjectCapacity = INITIAL_RENDERABLE_CAPACITY
  private presentationClipBuffer: GPUBuffer | null = null
  private presentationClipCapacity = 0
  private presentationClipRecordLimit = DEFAULT_MAX_PRESENTATION_CLIP_RECORDS
  private presentationClipRanges: ReadonlyMap<Object3D, PresentationClipRange> = new Map()

  private geometryCache: Map<BufferGeometry, GeometryBuffers> = new Map()
  private readonly renderBundleCaches = new Map<Object3D, RenderBundleCache>()
  private readonly glassRenderBundleCaches = new Map<Object3D, RenderBundleCache>()
  private readonly backdropRenderBundleCaches = new Map<Object3D, RenderBundleCache[]>()
  private geometryAttributeSources: WeakMap<BufferGeometry, Map<string, GeometryAttributeBinding>> = new WeakMap()
  private depthTexture: GPUTexture | null = null
  private depthTextureView: GPUTextureView | null = null
  private multisampleTexture: GPUTexture | null = null
  private multisampleTextureView: GPUTextureView | null = null
  private presentedFrameTexture: GPUTexture | null = null
  private hasPresentedFrame = false
  private sampleCount = 4 // MSAA
  private canvas: HTMLCanvasElement | null = null
  private readonly viewProjectionMatrices: Matrix4[] = []
  private readonly compositionFrustums: Frustum[] = []
  private readonly sceneUniformData = new ArrayBuffer(SCENE_UNIFORMS_SIZE)
  private readonly sceneUniformFloats = new Float32Array(this.sceneUniformData)
  private readonly sceneUniformUints = new Uint32Array(this.sceneUniformData)
  private readonly backgroundUniformData = new Float32Array(4)
  private readonly sceneViewNormalMatrix = new Matrix4()
  private readonly rasterViewMatrix = new Matrix4()
  private readonly sceneCameraPosition = new Vector3()
  private readonly sceneWorldLightPosition = new Vector3()
  private readonly meshNormalMatrix = new Matrix4()
  private readonly skinnedMeshWorldInverse = new Matrix4()
  private readonly skinnedBoneMatrix = new Matrix4()

  /**
   * Инициализирует WebGPU устройство и контекст.
   *
   * @throws Error Если браузер не поддерживает WebGPU или не удалось получить адаптер.
   */
  public async init(canvas: HTMLCanvasElement): Promise<void> {
    if (this.disposed) throw new Error("Renderer is disposed")
    if (this.ownedDevice !== null) throw new Error("Renderer is already initialized")
    if (!navigator.gpu) throw new Error("WebGPU не поддерживается браузером.")

    const adapter = await withWebGpuInitTimeout(navigator.gpu.requestAdapter(), "WebGPU adapter")
    if (!adapter) throw new Error("Не удалось получить WebGPU адаптер.")

    if (this.disposed) throw new Error("Renderer is disposed")
    const deviceRequest = adapter.requestDevice({requiredFeatures:
      adapter.features.has("dual-source-blending") ? ["dual-source-blending"] : []})
    let device: GPUDevice
    try {
      device = await withWebGpuInitTimeout(deviceRequest, "WebGPU device")
    } catch (error) {
      // Timeout прекращает ожидание, но не отменяет native requestDevice.
      // Позднее устройство принадлежит этой неуспешной попытке и не публикуется.
      void deviceRequest.then(lateDevice => lateDevice.destroy(), () => {})
      this.dispose()
      throw error
    }
    if (this.disposed) {
      device.destroy()
      throw new Error("Renderer is disposed")
    }
    this.device = device
    this.ownedDevice = device
    void device.lost?.then(() => this.frameInputState.invalidate())
    try {
      this.clearRenderBundleCaches()
      const presentationClipLimitBytes = Math.min(
        this.device.limits.maxStorageBufferBindingSize,
        this.device.limits.maxBufferSize,
      )
      const derivedPresentationClipRecordLimit = Math.floor(presentationClipLimitBytes / PRESENTATION_CLIP_RECORD_SIZE)
      this.presentationClipRecordLimit = Number.isFinite(derivedPresentationClipRecordLimit)
        ? Math.max(1, derivedPresentationClipRecordLimit)
        : DEFAULT_MAX_PRESENTATION_CLIP_RECORDS

      this.canvas = canvas
      this.context = this.canvas.getContext("webgpu")
      if (!this.context) throw new Error("Не удалось получить WebGPU контекст.")

      this.presentationFormat = navigator.gpu.getPreferredCanvasFormat()
      this.configureCanvasContext()

      await this.setupPipelines()
      if (this.disposed) throw new Error("Renderer is disposed")
    } catch (error) {
      this.dispose()
      throw error
    }
  }

  private configureCanvasContext(): void {
    if (!this.device || !this.context || !this.presentationFormat) return
    const usage =
      GPUTextureUsage.RENDER_ATTACHMENT |
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST
    this.context.configure({
      device: this.device,
      format: this.presentationFormat,
      alphaMode: 'premultiplied',
      usage,
    })
    canvasConfigurationOwners.set(this.context, this.device)
  }

  private async setupPipelines(): Promise<void> {
    this.frameInputState.invalidate()
    if (!this.device || !this.presentationFormat) return

    const globalBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX,
          buffer: {type: "uniform"},
        },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {type: "uniform"},
        },
      ],
    })
    this.globalBindGroupLayout = globalBindGroupLayout
    const backgroundBindGroupLayout = this.device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: GPUShaderStage.FRAGMENT,
        buffer: {type: "uniform"},
      }],
    })
    this.backgroundBindGroupLayout = backgroundBindGroupLayout
    const backgroundShaderModule = this.device.createShaderModule({
      code: renderCompositionBackgroundShader,
    })
    this.backgroundPipeline = this.device.createRenderPipeline({
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [backgroundBindGroupLayout],
      }),
      vertex: {module: backgroundShaderModule, entryPoint: "vs_main"},
      fragment: {
        module: backgroundShaderModule,
        entryPoint: "fs_main",
        targets: [{format: this.presentationFormat}],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "always",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })
    this.ensureViewUniformResourceCapacity(1)

    const perObjectBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {type: "uniform", hasDynamicOffset: true},
        },
        {
          binding: 1, // for skinning
          visibility: GPUShaderStage.VERTEX,
          buffer: {type: "uniform", hasDynamicOffset: true},
        },
        {
          binding: 2,
          visibility: GPUShaderStage.FRAGMENT,
          buffer: {type: "read-only-storage"},
        },
      ],
    })
    this.perObjectBindGroupLayout = perObjectBindGroupLayout

    this.roundedRectInstanceBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {type: "read-only-storage"},
        },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX,
          buffer: {type: "read-only-storage"},
        },
        {
          binding: 2,
          visibility: GPUShaderStage.FRAGMENT,
          buffer: {type: "read-only-storage"},
        },
      ],
    })

    this.strokedPathInstanceBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {type: "read-only-storage"},
        },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {type: "read-only-storage"},
        },
        {
          binding: 2,
          visibility: GPUShaderStage.VERTEX,
          buffer: {type: "read-only-storage"},
        },
      ],
    })

    this.createPerObjectResources(INITIAL_RENDERABLE_CAPACITY)

    this.imageBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.FRAGMENT,
          sampler: { type: "filtering" },
        },
        {
          binding: 1,
          visibility: GPUShaderStage.FRAGMENT,
          texture: { sampleType: "float", viewDimension: "2d" },
        },
      ],
    })
    this.externalImageBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.FRAGMENT,
          sampler: { type: "filtering" },
        },
        {
          binding: 1,
          visibility: GPUShaderStage.FRAGMENT,
          externalTexture: {},
        },
      ],
    })

    this.imageSampler = this.device.createSampler({
      magFilter: "linear",
      minFilter: "linear",
      mipmapFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge",
    })

    const pipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [globalBindGroupLayout, perObjectBindGroupLayout],
    })

    this.instanceBonesBindGroupLayout = this.device.createBindGroupLayout({
      entries: [{binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {type: "read-only-storage"}}],
    })
    const instancedSkinnedPipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [globalBindGroupLayout, perObjectBindGroupLayout, this.instanceBonesBindGroupLayout],
    })

    const roundedRectInstancePipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [
        globalBindGroupLayout,
        perObjectBindGroupLayout,
        this.roundedRectInstanceBindGroupLayout,
      ],
    })

    const strokedPathInstancePipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [
        globalBindGroupLayout,
        perObjectBindGroupLayout,
        this.strokedPathInstanceBindGroupLayout,
      ],
    })

    const imagePipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [globalBindGroupLayout, perObjectBindGroupLayout, this.imageBindGroupLayout],
    })
    const externalImagePipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [globalBindGroupLayout, perObjectBindGroupLayout, this.externalImageBindGroupLayout],
    })
    const depthStencil: GPUDepthStencilState = {
      depthWriteEnabled: true,
      depthCompare: "less",
      format: "depth24plus-stencil8",
    }
    const uiDepthStencil: GPUDepthStencilState = {
      depthWriteEnabled: false,
      depthCompare: "less-equal",
      format: "depth24plus-stencil8",
    }

    // --- Shader Modules ---
    const basicShaderModule = this.device.createShaderModule({
      code: meshBasicWGSL,
    })
    const glassShaderModule = this.device.createShaderModule({label: "glass-optical-depth", code: glassShader(this.sampleCount)})
    const glassCompositeModule = this.device.createShaderModule({label: "glass-linear-composite", code: glassCompositeShader})
    const thinFilmShaderModule = this.device.createShaderModule({
      code: thinFilmWGSL,
    })
    const holographicShaderModule = this.device.createShaderModule({
      code: holographicWGSL,
    })
    const staticShaderModule = this.device.createShaderModule({
      code: meshStaticWGSL,
    })
    const instancedShaderModule = this.device.createShaderModule({
      code: meshInstancedWGSL,
    })
    const instancedSkinnedShaderModule = this.device.createShaderModule({code: meshInstancedSkinnedWGSL})
    const skinnedShaderModule = this.device.createShaderModule({
      code: meshSkinnedWGSL,
    })
    const lineShaderModule = this.device.createShaderModule({
      code: lineShaderCode,
    })
    const roundedInstancedShaderModule = this.device.createShaderModule({
      label: "rounded-instanced",
      code: roundedInstancedShaderCode,
    })
    const strokedPathInstancedShaderModule = this.device.createShaderModule({
      code: strokedPathInstancedShaderCode,
    })
    const textShaderModule = this.device.createShaderModule({
      code: textShaderCode,
    })
    const imageShaderModule = this.device.createShaderModule({
      code: imageShaderCode,
    })
    const imageExternalShaderModule = this.device.createShaderModule({
      code: imageExternalShaderCode,
    })
    const roundedShaderModule = this.device.createShaderModule({
      label: "rounded",
      code: roundedShaderCode,
    })
    await Promise.all([roundedShaderModule, roundedInstancedShaderModule, glassShaderModule, glassCompositeModule].map(async module => {
      const diagnostics = await module.getCompilationInfo()
      const errors = diagnostics.messages.filter(message => message.type === "error")
      if (errors.length > 0) {
        throw new Error(`${module.label}: ${errors.map(message => `${message.lineNum}:${message.linePos} ${message.message}`).join("\n")}`)
      }
    }))
    const radialBackdropShaderModule = this.device.createShaderModule({
      label: "radialBackdropShader",
      code: radialBackdropShaderCode,
    })
    const colorPickerShaderModule = this.device.createShaderModule({
      label: "colorPickerShader",
      code: colorPickerShaderCode,
    })

    // --- Pipeline для MeshBasicMaterial: без освещения, цвет как задан в material.color ---
    this.basicMeshPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: basicShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: basicShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    this.glassDepthLayout = this.device.createBindGroupLayout({entries: [{
      binding: 0, visibility: GPUShaderStage.FRAGMENT,
      texture: {sampleType: "depth", multisampled: this.sampleCount > 1},
    }]})
    this.glassCompositeLayout = this.device.createBindGroupLayout({entries: [0, 1, 2].map(binding => ({
      binding, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: "unfilterable-float" as const},
    }))})
    const additive: GPUBlendState = {
      color: {srcFactor: "one", dstFactor: "one", operation: "add"},
      alpha: {srcFactor: "one", dstFactor: "one", operation: "add"},
    }
    this.glassMeshPipeline = await this.device.createRenderPipelineAsync({
      label: "GlassMaterial optical depth",
      layout: this.device.createPipelineLayout({bindGroupLayouts: [globalBindGroupLayout, perObjectBindGroupLayout, this.glassDepthLayout]}),
      vertex: {module: glassShaderModule, entryPoint: "vs_main", buffers: [
        {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
        {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
      ]},
      fragment: {module: glassShaderModule, entryPoint: "fs_main", targets: [
        {format: "rgba16float", blend: additive}, {format: "rgba16float", blend: additive},
      ]},
      primitive: {topology: "triangle-list", cullMode: "none"},
      // OIT is single-sample; the shader reads all existing opaque MSAA depth samples.
      multisample: {count: 1},
    })
    this.glassCompositePipeline = await this.device.createRenderPipelineAsync({
      label: "GlassMaterial linear composite",
      layout: this.device.createPipelineLayout({bindGroupLayouts: [this.glassCompositeLayout]}),
      vertex: {module: glassCompositeModule, entryPoint: "vs_main"},
      fragment: {module: glassCompositeModule, entryPoint: "fs_main", targets: [{format: this.presentationFormat}]},
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {format: "depth24plus-stencil8", depthWriteEnabled: false, depthCompare: "always"},
      multisample: {count: this.sampleCount},
    })

    this.thinFilmMeshPipeline = await this.device.createRenderPipelineAsync({
      label: "ThinFilmMaterial",
      layout: pipelineLayout,
      vertex: {
        module: thinFilmShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: thinFilmShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "less",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })

    this.holographicMeshPipeline = await this.device.createRenderPipelineAsync({
      label: "HolographicMaterial",
      layout: pipelineLayout,
      vertex: {
        module: holographicShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: holographicShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "less",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })

    this.uiBasicMeshPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: basicShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: basicShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    this.imagePipeline = await this.device.createRenderPipelineAsync({
      layout: imagePipelineLayout,
      vertex: {
        module: imageShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 8, attributes: [{shaderLocation: 1, offset: 0, format: "float32x2"}]},
        ],
      },
      fragment: {
        module: imageShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    this.externalImagePipeline = await this.device.createRenderPipelineAsync({
      layout: externalImagePipelineLayout,
      vertex: {
        module: imageExternalShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 8, attributes: [{shaderLocation: 1, offset: 0, format: "float32x2"}]},
        ],
      },
      fragment: {
        module: imageExternalShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    this.uiImagePipeline = await this.device.createRenderPipelineAsync({
      layout: imagePipelineLayout,
      vertex: {
        module: imageShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 8, attributes: [{shaderLocation: 1, offset: 0, format: "float32x2"}]},
        ],
      },
      fragment: {
        module: imageShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    this.uiExternalImagePipeline = await this.device.createRenderPipelineAsync({
      layout: externalImagePipelineLayout,
      vertex: {
        module: imageExternalShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 8, attributes: [{shaderLocation: 1, offset: 0, format: "float32x2"}]},
        ],
      },
      fragment: {
        module: imageExternalShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    // --- Pipeline для RoundedRectMaterial: SDF rounded box + alpha-blend ---
    // Layout = базовый perObject (без image-текстур) → используем pipelineLayout.
    // Vertex buffer 0 = position (float32x3), buffer 1 = normal (float32x3) —
    // тот же layout что и basicMesh, чтобы PlaneGeometry рендерилась без
    // изменений buffer setup.
    this.roundedPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: roundedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: roundedShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    this.uiRoundedPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: roundedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: roundedShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    const roundedRectDescriptor: GPURenderPipelineDescriptor = {
      label: "InstancedRoundedRect.ui",
      layout: roundedRectInstancePipelineLayout,
      vertex: {
        module: roundedInstancedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: roundedInstancedShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add"},
            alpha: {srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add"},
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    }
    this.uiInstancedRoundedRectPipeline = await this.device.createRenderPipelineAsync({
      ...roundedRectDescriptor,
      fragment: {...roundedRectDescriptor.fragment!, constants: {perSideBorderColors: 0}},
    })
    this.uiInstancedMulticolorRoundedRectPipeline = await this.device.createRenderPipelineAsync({
      ...roundedRectDescriptor,
      label: "InstancedRoundedRect.multicolor.ui",
      fragment: {...roundedRectDescriptor.fragment!, constants: {perSideBorderColors: 1}},
    })

    this.uiInstancedStrokedPathPipeline = await this.device.createRenderPipelineAsync({
      label: "InstancedStrokedPath.ui",
      layout: strokedPathInstancePipelineLayout,
      vertex: {
        module: strokedPathInstancedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: strokedPathInstancedShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add"},
            alpha: {srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add"},
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    this.colorPickerPipeline = await this.device.createRenderPipelineAsync({
      label: "ColorPickerMaterial",
      layout: pipelineLayout,
      vertex: {
        module: colorPickerShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: colorPickerShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add"},
            alpha: {srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add"},
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    this.uiColorPickerPipeline = await this.device.createRenderPipelineAsync({
      label: "ColorPickerMaterial.ui",
      layout: pipelineLayout,
      vertex: {
        module: colorPickerShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: colorPickerShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add"},
            alpha: {srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add"},
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    this.radialBackdropPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: radialBackdropShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: radialBackdropShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    this.uiRadialBackdropPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: radialBackdropShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: radialBackdropShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: uiDepthStencil,
      multisample: {count: this.sampleCount},
    })

    // --- Pipeline для Static Meshes с освещением ---
    this.staticMeshPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: staticShaderModule,
        entryPoint: "vs_main",
        buffers: [
          // position
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          // normal
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ],
      },
      fragment: {
        module: staticShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add",
            },
          },
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: true,
        depthCompare: "less",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })

    // --- Pipeline для Instanced Meshes ---
    this.instancedMeshPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: instancedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          // position
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          // normal
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
          // instance matrix (4 vec4)
          {
            arrayStride: 64,
            stepMode: "instance",
            attributes: [
              {shaderLocation: 2, offset: 0, format: "float32x4"},
              {shaderLocation: 3, offset: 16, format: "float32x4"},
              {shaderLocation: 4, offset: 32, format: "float32x4"},
              {shaderLocation: 5, offset: 48, format: "float32x4"},
            ],
          },
        ],
      },
      fragment: {
        module: instancedShaderModule,
        entryPoint: "fs_main",
        targets: [{format: this.presentationFormat}],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: true,
        depthCompare: "less",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })

    // --- Pipeline для Skinned Meshes ---
    this.skinnedMeshPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: skinnedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          // position
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          // normal
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
          // skinIndex
          {arrayStride: 8, attributes: [{shaderLocation: 2, offset: 0, format: "uint16x4"}]},
          // skinWeight
          {arrayStride: 16, attributes: [{shaderLocation: 3, offset: 0, format: "float32x4"}]},
        ],
      },
      fragment: {
        module: skinnedShaderModule,
        entryPoint: "fs_main",
        targets: [{
          format: this.presentationFormat,
          blend: {
            color: {
              srcFactor: "src-alpha",
              dstFactor: "one-minus-src-alpha",
              operation: "add"
            },
            alpha: {
              srcFactor: "one",
              dstFactor: "one-minus-src-alpha",
              operation: "add"
            }
          }
        }],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: true,
        depthCompare: "less",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })

    this.instancedSkinnedMeshPipeline = await this.device.createRenderPipelineAsync({
      label: "instanced-skinned-mesh",
      layout: instancedSkinnedPipelineLayout,
      vertex: {
        module: instancedSkinnedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
          {arrayStride: 8, attributes: [{shaderLocation: 2, offset: 0, format: "uint16x4"}]},
          {arrayStride: 16, attributes: [{shaderLocation: 3, offset: 0, format: "float32x4"}]},
          {arrayStride: 64, stepMode: "instance", attributes: [
            {shaderLocation: 4, offset: 0, format: "float32x4"},
            {shaderLocation: 5, offset: 16, format: "float32x4"},
            {shaderLocation: 6, offset: 32, format: "float32x4"},
            {shaderLocation: 7, offset: 48, format: "float32x4"},
          ]},
        ],
      },
      fragment: {
        module: instancedSkinnedShaderModule,
        entryPoint: "fs_main",
        targets: [{format: this.presentationFormat, blend: {
          color: {srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add"},
          alpha: {srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add"},
        }}],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil,
      multisample: {count: this.sampleCount},
    })

    // --- Pipelines для Lines ---
    const linePresentationFormat = this.presentationFormat
    const createLinePipeline = (
      label: string,
      blend: GPUBlendState,
      sampleCount: number,
      depthStencil?: GPUDepthStencilState,
      fragmentEntryPoint = "fs_main",
      writeMask?: GPUColorWriteFlags,
    ): Promise<GPURenderPipeline> => {
      const descriptor: GPURenderPipelineDescriptor = {
        label,
        layout: pipelineLayout,
        vertex: {
          module: lineShaderModule,
          entryPoint: "vs_main",
          buffers: [
            {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
            {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
          ],
        },
        fragment: {
          module: lineShaderModule,
          entryPoint: fragmentEntryPoint,
          targets: [
            {
              format: linePresentationFormat,
              blend,
              ...(writeMask === undefined ? {} : {writeMask}),
            },
          ],
        },
        primitive: {topology: "line-list"},
        multisample: {count: sampleCount},
      }
      if (depthStencil) descriptor.depthStencil = depthStencil
      return this.device!.createRenderPipelineAsync(descriptor)
    }
    this.linePipeline = await createLinePipeline(
      "scene line pipeline",
      LINE_SCENE_BLEND_STATE,
      this.sampleCount,
      LINE_SCENE_DEPTH_STATE,
    )
    this.lineOverlayPipeline = await createLinePipeline(
      "overlay line pipeline",
      LINE_OVERLAY_BLEND_STATE,
      1,
    )
    this.lineSilhouettePipeline = await createLinePipeline(
      "silhouette line pipeline",
      LINE_SCENE_BLEND_STATE,
      this.sampleCount,
      LINE_SILHOUETTE_DEPTH_STATE,
    )
    this.lineSceneDepthPipeline = await createLinePipeline(
      "scene line nearest depth pipeline",
      LINE_SCENE_BLEND_STATE,
      this.sampleCount,
      LINE_SCENE_DEPTH_STATE,
      "fs_scene",
      0,
    )
    this.lineSceneColorPipeline = await createLinePipeline(
      "scene line nearest color pipeline",
      LINE_SCENE_BLEND_STATE,
      this.sampleCount,
      LINE_NEAREST_COLOR_DEPTH_STATE,
      "fs_scene",
    )

    // --- Pipeline для Instanced Lines ---
    const lineInstancedWGSL = `
struct GlobalUniforms { viewProjectionMatrix: mat4x4<f32> };
@binding(0) @group(0) var<uniform> globalUniforms: GlobalUniforms;

struct Light {
  position: vec4<f32>,
  color: vec4<f32>,
};
struct SceneUniforms {
    viewMatrix: mat4x4<f32>,
    viewNormalMatrix: mat4x4<f32>,
    numLights: u32,
    lights: array<Light, 4>,
    cameraPosition: vec3<f32>,
    padding: f32,
};
@binding(1) @group(0) var<uniform> sceneUniforms: SceneUniforms;

struct PerObjectUniforms {
  modelMatrix: mat4x4<f32>,
};
@binding(0) @group(1) var<uniform> perObject: PerObjectUniforms;

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) worldPosition: vec3<f32>,
  @location(1) vertexColor: vec4<f32>,
  @location(2) instanceColor: vec4<f32>,
  @location(3) glowIntensity: f32,
  @location(4) glowColor: vec4<f32>,
  @location(5) inverseDistanceFade: f32,
};

@vertex
fn vs_main(
    @location(0) pos: vec3<f32>,
    @location(1) color: vec3<f32>,
    @location(2) instanceMatrix0: vec4<f32>,
    @location(3) instanceMatrix1: vec4<f32>,
    @location(4) instanceMatrix2: vec4<f32>,
    @location(5) instanceMatrix3: vec4<f32>,
    @location(6) instanceColor: vec4<f32>,
    @location(7) glowIntensity: f32,
    @location(8) glowColor: vec4<f32>,
    @location(9) inverseDistanceFade: f32
) -> VertexOutput {
  var out: VertexOutput;
  // Собираем матрицу инстанса из 4 векторов
  let instanceMatrix = mat4x4<f32>(
      instanceMatrix0,
      instanceMatrix1,
      instanceMatrix2,
      instanceMatrix3
  );
  // Комбинируем матрицу объекта и матрицу инстанса
  let worldMatrix = perObject.modelMatrix * instanceMatrix;
  let worldPos = (worldMatrix * vec4<f32>(pos, 1.0)).xyz;
  out.position = globalUniforms.viewProjectionMatrix * vec4<f32>(worldPos, 1.0);
  out.worldPosition = worldPos;
  out.vertexColor = vec4<f32>(color, 1.0);
  out.instanceColor = instanceColor;
  out.glowIntensity = glowIntensity;
  out.glowColor = glowColor;
  out.inverseDistanceFade = inverseDistanceFade;
  return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
  let distanceMm = distance(in.worldPosition, sceneUniforms.cameraPosition);
  let normalizedDistance = distanceMm * in.inverseDistanceFade;

  // Базовое затухание для обычных линий
  let baseFade = exp(-0.5 * normalizedDistance);

  // Эффект свечения: затухание намного медленнее
  let glowFade = exp(-0.5 * normalizedDistance / in.glowIntensity);

  // Смешиваем базовое затухание и свечение в зависимости от интенсивности
  let finalFade = mix(baseFade, glowFade, min(in.glowIntensity * 0.5, 1.0));

    // Используем цвет инстанса
    var finalColor = in.vertexColor.rgb * in.instanceColor.rgb;

    // Используем цвет свечения если он задан, иначе цвет инстанса
    let useGlowColor = in.glowColor.a > 0.5;
    finalColor = select(finalColor, in.glowColor.rgb, useGlowColor);

    return vec4<f32>(finalColor * finalFade, in.instanceColor.a * finalFade);
}
    `

    const lineInstancedShaderModule = this.device.createShaderModule({
      code: lineInstancedWGSL,
    })

    this.instancedLinePipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: lineInstancedShaderModule,
        entryPoint: "vs_main",
        buffers: [
          // position
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          // color (базовый цвет вершин)
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
          // instance buffer (матрица 16 floats + параметры материала 10 floats = 26 floats = 104 байта)
          {
            arrayStride: 104, // 26 * 4 байта
            stepMode: "instance",
            attributes: [
              // Матрица инстанса (16 floats)
              {shaderLocation: 2, offset: 0, format: "float32x4"},
              {shaderLocation: 3, offset: 16, format: "float32x4"},
              {shaderLocation: 4, offset: 32, format: "float32x4"},
              {shaderLocation: 5, offset: 48, format: "float32x4"},
              // Параметры материала (10 floats)
              {shaderLocation: 6, offset: 64, format: "float32x4"}, // color (rgba)
              {shaderLocation: 7, offset: 80, format: "float32"}, // glowIntensity
              {shaderLocation: 8, offset: 84, format: "float32x4"}, // glowColor (rgba)
              {shaderLocation: 9, offset: 100, format: "float32"}, // inverseDistanceFade
            ],
          },
        ],
      },
      fragment: {
        module: lineInstancedShaderModule,
        entryPoint: "fs_main",
        targets: [
          {
            format: this.presentationFormat,
            blend: {
              color: {
                srcFactor: "src-alpha",
                dstFactor: "one-minus-src-alpha",
                operation: "add",
              },
              alpha: {
                srcFactor: "one",
                dstFactor: "one-minus-src-alpha",
                operation: "add",
              },
            },
          },
        ],
      },
      primitive: {topology: "line-list"},
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "less",
        format: "depth24plus-stencil8",
      },
      multisample: {count: this.sampleCount},
    })

    // --- Pipelines для Text ---
    this.textStencilPipeline = await this.device.createRenderPipelineAsync({
      layout: pipelineLayout,
      vertex: {
        module: textShaderModule,
        entryPoint: "vs_main",
        buffers: [{arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]}],
      },
      fragment: {
        module: textShaderModule,
        entryPoint: "fs_stencil",
        targets: [{format: this.presentationFormat, writeMask: 0}],
      },
      primitive: {topology: "triangle-list", cullMode: "none"},
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "less",
        format: "depth24plus-stencil8",
        stencilFront: TEXT_STENCIL_FACE_STATE,
        stencilBack: TEXT_STENCIL_BACK_FACE_STATE,
      },
      multisample: {count: this.sampleCount},
    })

    const presentationFormat = this.presentationFormat
    if (!presentationFormat) throw new Error("Renderer presentation format is not initialized")

    const createTextCoverPipeline = (depthWriteEnabled: boolean): Promise<GPURenderPipeline> =>
      this.device!.createRenderPipelineAsync({
        layout: pipelineLayout,
        vertex: {
          module: textShaderModule,
          entryPoint: "vs_main",
          buffers: [{arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]}],
        },
        fragment: {
          module: textShaderModule,
          entryPoint: "fs_cover",
          targets: [{format: presentationFormat}],
        },
        primitive: {topology: "triangle-list", cullMode: "none"},
        depthStencil: {
          depthWriteEnabled,
          depthCompare: "less",
          format: "depth24plus-stencil8",
          stencilFront: TEXT_COVER_FACE_STATE,
          stencilBack: TEXT_COVER_FACE_STATE,
        },
        multisample: {count: this.sampleCount},
      })

    this.textCoverPipeline = await createTextCoverPipeline(false)
    this.textDepthCoverPipeline = await createTextCoverPipeline(true)

  }

  private ensureViewUniformResourceCapacity(required: number): void {
    if (!this.device || !this.globalBindGroupLayout || !this.backgroundBindGroupLayout) return
    while (this.viewUniformResources.length < required) {
      const globalUniformBuffer = this.device.createBuffer({
        size: 64,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      })
      const sceneUniformBuffer = this.device.createBuffer({
        size: SCENE_UNIFORMS_SIZE,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      })
      const backgroundUniformBuffer = this.device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      })
      this.viewUniformResources.push({
        matrix: new Matrix4(),
        globalUniformBuffer,
        sceneUniformBuffer,
        globalBindGroup: this.device.createBindGroup({
          layout: this.globalBindGroupLayout,
          entries: [
            {binding: 0, resource: {buffer: globalUniformBuffer}},
            {binding: 1, resource: {buffer: sceneUniformBuffer}},
          ],
        }),
        backgroundUniformBuffer,
        backgroundBindGroup: this.device.createBindGroup({
          layout: this.backgroundBindGroupLayout,
          entries: [{binding: 0, resource: {buffer: backgroundUniformBuffer}}],
        }),
      })
      this.viewProjectionMatrices.push(new Matrix4())
      this.compositionFrustums.push(new Frustum())
    }
  }

  private isReadyToRender(): boolean {
    return !!(
      this.device &&
      this.context &&
      this.basicMeshPipeline &&
      this.thinFilmMeshPipeline &&
      this.holographicMeshPipeline &&
      this.staticMeshPipeline &&
      this.uiBasicMeshPipeline &&
      this.instancedMeshPipeline &&
      this.skinnedMeshPipeline &&
      this.instancedSkinnedMeshPipeline &&
      this.linePipeline &&
      this.lineOverlayPipeline &&
      this.lineSilhouettePipeline &&
      this.lineSceneDepthPipeline &&
      this.lineSceneColorPipeline &&
      this.instancedLinePipeline &&
      this.textStencilPipeline &&
      this.textCoverPipeline &&
      this.textDepthCoverPipeline &&
      this.imagePipeline &&
      this.externalImagePipeline &&
      this.uiImagePipeline &&
      this.uiExternalImagePipeline &&
      this.roundedPipeline &&
      this.uiRoundedPipeline &&
      this.uiInstancedRoundedRectPipeline &&
      this.uiInstancedMulticolorRoundedRectPipeline &&
      this.uiInstancedStrokedPathPipeline &&
      this.radialBackdropPipeline &&
      this.uiRadialBackdropPipeline &&
      this.colorPickerPipeline &&
      this.uiColorPickerPipeline &&
      this.imageBindGroupLayout &&
      this.externalImageBindGroupLayout &&
      this.imageSampler &&
      this.globalBindGroupLayout &&
      this.backgroundBindGroupLayout &&
      this.backgroundPipeline &&
      this.viewUniformResources[0] &&
      this.perObjectUniformBuffer &&
      this.boneMatricesBuffer &&
      this.perObjectBindGroupLayout &&
      this.roundedRectInstanceBindGroupLayout &&
      this.strokedPathInstanceBindGroupLayout &&
      this.perObjectBindGroup &&
      this.perObjectDataCPU &&
      this.boneMatricesDataCPU &&
      this.presentationClipBuffer &&
      this.canvas
    )
  }

  public render(space: Space, viewPoint: ViewPoint): void {
    this.renderComposition({space, viewPoint})
  }

  /**
   * Reads the last frame copied by the normal render path. This submits only a
   * bounded texture-to-buffer copy and never requests or renders another frame.
   */
  public async captureLastPresentedFramePng(): Promise<Blob | null> {
    const device = this.device
    const texture = this.presentedFrameTexture
    const format = this.presentationFormat
    if (
      !device ||
      !texture ||
      !this.hasPresentedFrame ||
      !format ||
      !isCapturableGpuFrameFormat(format)
    ) return null

    const width = texture.width
    const height = texture.height
    const bytesPerRow = alignedGpuFrameBytesPerRow(width)
    const buffer = device.createBuffer({
      size: bytesPerRow * height,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    let mapped = false
    try {
      const encoder = device.createCommandEncoder()
      encoder.copyTextureToBuffer(
        {texture},
        {buffer, bytesPerRow, rowsPerImage: height},
        {width, height, depthOrArrayLayers: 1},
      )
      device.queue.submit([encoder.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      mapped = true
      const rgba = unpackGpuFrameRgba({
        bytes: new Uint8Array(buffer.getMappedRange()),
        bytesPerRow,
        format,
        width,
        height,
      })
      buffer.unmap()
      mapped = false
      return await encodeRgbaFramePng(rgba, width, height)
    } catch {
      return null
    } finally {
      if (mapped) buffer.unmap()
      buffer.destroy()
    }
  }

  public renderFrame(space: Space, viewPoint: ViewPoint): void
  public renderFrame(space: Space, overlay: RenderOverlay | readonly RenderOverlay[] | null | undefined, viewPoint: ViewPoint): void
  public renderFrame(
    space: Space,
    overlayOrViewPoint: RenderOverlay | readonly RenderOverlay[] | ViewPoint | null | undefined,
    maybeViewPoint?: ViewPoint,
  ): void {
    const viewPoint = maybeViewPoint ?? (overlayOrViewPoint as ViewPoint)
    if (!viewPoint) return
    const overlays = maybeViewPoint === undefined
      ? undefined
      : overlayOrViewPoint as RenderOverlay | readonly RenderOverlay[] | null | undefined
    this.renderComposition({
      space,
      viewPoint,
      ...(overlays === undefined ? {} : {overlays}),
    })
  }

  /**
   * Presents one base Space, ordered bounded descendant Spaces and optional
   * foreground overlays through the same Renderer, canvas and current texture.
   */
  public renderComposition(composition: RenderComposition): void {
    const canvas = this.canvas
    if (canvas === null) return
    const planned = planRenderComposition(composition, canvas)
    if (!this.isReadyToRender()) return
    this.backdropFilter?.abortFrame()
    this.backdropFrame = undefined
    prepareCompositionWorldMatrices(planned)

    const fullViewport: RendererPhysicalViewport = {
      x: 0,
      y: 0,
      width: Math.max(1, Math.floor(canvas.width)),
      height: Math.max(1, Math.floor(canvas.height)),
    }
    const rasterDisplays = new Set<RendererWebGpuDisplayPlane>()
    const excludedRoots = this.prepareDisplayModes(planned.space, planned.viewPoint, fullViewport, rasterDisplays, planned.excludedBaseRoots)
    const boundedExclusions = planned.boundedViews.map(view =>
      this.prepareDisplayModes(view.space, view.viewPoint, view.viewport, rasterDisplays))
    const overlayExclusions = planned.overlays.map(overlay =>
      this.prepareDisplayModes(overlay, planned.viewPoint, fullViewport, rasterDisplays))
    for (const plane of this.displayRasterTargets.keys()) {
      if (!rasterDisplays.has(plane)) this.releaseDisplay(plane)
    }
    this.ensureViewUniformResourceCapacity(1 + planned.boundedViews.length + planned.overlays.length + rasterDisplays.size)
    const baseResources = this.viewUniformResources[0]!
    const baseFrustum = this.prepareCompositionView(0, planned.viewPoint)

    this.updateTextures()

    const commandEncoder = this.device!.createCommandEncoder()
    const canvasTexture = this.context!.getCurrentTexture()
    const textureView = canvasTexture.createView()
    const frameRenderItems: RenderItem[] = []
    const baseLights: LightItem[] = []
    const baseLayer: PreparedCompositionLayer = {
      root: planned.space,
      layer: this.prepareRenderLayer(
        planned.space,
        frameRenderItems,
        baseLights,
        baseFrustum,
        excludedRoots,
        planned.space.background,
        planned.viewPoint.viewMatrix,
      ),
      resources: baseResources,
      viewport: fullViewport,
      paintBackground: false,
    }
    const boundedLayers: PreparedCompositionLayer[] = planned.boundedViews.map((view, index) => {
      const resources = this.viewUniformResources[index + 1]!
      const frustum = this.prepareCompositionView(index + 1, view.viewPoint)
      const lights: LightItem[] = []
      const layer = this.prepareRenderLayer(
        view.space,
        frameRenderItems,
        lights,
        frustum,
        boundedExclusions[index],
        view.space.background,
        view.viewPoint.viewMatrix,
      )
      this.updateSceneUniforms(resources.sceneUniformBuffer, lights, view.viewPoint.viewMatrix)
      return {root: view.space, layer, resources, viewport: view.viewport, paintBackground: true}
    })
    const overlayLayers: PreparedCompositionLayer[] = planned.overlays.map((overlay, index) => {
      const matrix = overlay.viewProjectionForViewPoint?.(planned.viewPoint)
      const resourceIndex = 1 + planned.boundedViews.length + index
      const resources = matrix === undefined ? baseResources : this.viewUniformResources[resourceIndex]!
      let frustum = baseFrustum
      if (matrix !== undefined) {
        resources.matrix.copy(matrix)
        this.device!.queue.writeBuffer(resources.globalUniformBuffer, 0, matrix.elements)
        frustum = this.compositionFrustums[resourceIndex]!.setFromProjectionMatrix(matrix)
      }
      return {
        root: overlay,
        layer: this.prepareRenderLayer(
          overlay,
          frameRenderItems,
          baseLights,
          frustum,
          overlayExclusions[index],
          undefined,
          planned.viewPoint.viewMatrix,
        ),
        resources,
        viewport: fullViewport,
        paintBackground: false,
      }
    })
    const rasterLayers = [...rasterDisplays].map((plane, index) => {
      const resourceIndex = 1 + planned.boundedViews.length + planned.overlays.length + index
      const resources = this.viewUniformResources[resourceIndex]!
      const matrix = plane.rasterProjection()
      resources.matrix.copy(matrix)
      this.device!.queue.writeBuffer(resources.globalUniformBuffer, 0, matrix.elements)
      const frustum = this.compositionFrustums[resourceIndex]!.setFromProjectionMatrix(matrix)
      const target = this.ensureDisplayRasterTarget(plane)
      const lights = [...baseLights]
      const layer = this.prepareRenderLayer(plane.content, frameRenderItems, lights, frustum)
      this.updateSceneUniforms(resources.sceneUniformBuffer, lights, this.rasterViewMatrix.copy(plane.matrixWorld).invert(), true)
      return {root: plane.content, layer, resources, viewport: {x: 0, y: 0, width: target.width, height: target.height}, paintBackground: false, target}
    })
    this.updateSceneUniforms(baseResources.sceneUniformBuffer, baseLights, planned.viewPoint.viewMatrix)
    for (const overlay of overlayLayers) {
      if (overlay.resources === baseResources) continue
      this.updateSceneUniforms(overlay.resources.sceneUniformBuffer, baseLights, planned.viewPoint.viewMatrix)
    }
    const preparedLayers = [baseLayer, ...boundedLayers, ...overlayLayers]
    const allLayers = [...preparedLayers, ...rasterLayers]
    const hasBackdrop = allLayers.some(({layer}) => layer.uiObjects.some(item => (readBackdrop(item.object)?.sigma ?? 0) > 0))
    if (hasBackdrop) {
      this.ensureBackdropPipeline()
      this.backdropFilter!.beginFrame(new Set<object>([
        ...(preparedLayers.some(({layer}) => layer.uiObjects.some(item => (readBackdrop(item.object)?.sigma ?? 0) > 0)) ? [this.canvas!] : []),
        ...rasterLayers.filter(({layer}) => layer.uiObjects.some(item => (readBackdrop(item.object)?.sigma ?? 0) > 0)).map(value => value.target.texture),
      ]))
    } else {
      this.backdropFilter?.beginFrame(new Set())
      this.backdropFilter?.endFrame()
    }
    this.pruneRenderBundleCaches(allLayers)
    if (!preparedLayers.some(({layer}) => layer.glassObjects.some(isActivePhysicalGlass))) {
      destroyGlassTargets(this.glassTargets)
      this.glassTargets = null
    }
    for (const raster of rasterLayers) if (!raster.layer.glassObjects.some(isActivePhysicalGlass)) {
      destroyGlassTargets(raster.target.glassTargets)
      delete raster.target.glassTargets
    }
    const renderIndexByItem = new Map<RenderItem, number>()
    frameRenderItems.forEach((item, index) => {
      if (!renderIndexByItem.has(item)) renderIndexByItem.set(item, index)
    })

    prepareHiddenRenderDependencies(planned, frameRenderItems)
    this.synchronizeImageMaterials(frameRenderItems)
    this.ensurePerObjectCapacity(frameRenderItems.length, frameRenderItems.reduce((count, item) => count + Number(item.type === "skinned-mesh"), 0))
    const presentationClipUpload = encodePresentationClipChains(
      frameRenderItems.map((item) => item.object),
      {maxRecords: this.presentationClipRecordLimit},
    )
    this.ensurePresentationClipCapacity(presentationClipUpload.data.length / PRESENTATION_CLIP_RECORD_FLOATS)
    this.presentationClipRanges = presentationClipUpload.ranges
    const uploadPlan = this.updatePerObjectData(frameRenderItems)
    const frameInputs = this.readFrameInputs(allLayers, frameRenderItems, presentationClipUpload.data)
    if (!frameInputs) this.frameInputState.invalidate()
    if (frameInputs && this.hasPresentedFrame && this.presentedFrameTexture && this.frameInputState.matches(frameInputs)) {
      commandEncoder.copyTextureToTexture({texture: this.presentedFrameTexture}, {texture: canvasTexture},
        {width: canvas!.width, height: canvas!.height, depthOrArrayLayers: 1})
      this.device!.queue.submit([commandEncoder.finish()])
      return
    }
    if (uploadPlan.uniformBytes > 0 && this.perObjectDataCPU && this.perObjectUniformBuffer) {
      this.device!.queue.writeBuffer(
        this.perObjectUniformBuffer,
        0,
        this.perObjectDataCPU.buffer,
        this.perObjectDataCPU.byteOffset,
        uploadPlan.uniformBytes,
      )
    }
    if (this.boneMatricesDataCPU && this.boneMatricesBuffer) {
      for (const range of uploadPlan.boneRanges) {
        this.device!.queue.writeBuffer(
          this.boneMatricesBuffer,
          range.byteOffset,
          this.boneMatricesDataCPU.buffer,
          this.boneMatricesDataCPU.byteOffset + range.byteOffset,
          range.byteLength,
        )
      }
    }
    if (presentationClipUpload.data.byteLength > 0 && this.presentationClipBuffer) {
      this.device!.queue.writeBuffer(this.presentationClipBuffer, 0, presentationClipUpload.data)
    }

    this.backdropFrame = {layers: allLayers, items: [], indices: renderIndexByItem, clips: presentationClipUpload.data, pending: [], reusable: true}
    for (const raster of rasterLayers) {
      this.renderPreparedLayer(commandEncoder, raster.target.texture.createView(), raster, renderIndexByItem, true, [0, 0, 0, 0], raster.target)
      this.renderOverlayLines(commandEncoder, raster.target.texture.createView(), raster, renderIndexByItem)
    }
    const directDrawLayers = preparedLayers.filter(({layer}) => hasDirectRenderItems(layer))
    if (boundedLayers.length > 0) {
      this.renderPreparedLayer(
        commandEncoder,
        textureView,
        baseLayer,
        renderIndexByItem,
        true,
        baseLayer.layer.background,
      )
      for (const bounded of boundedLayers) {
        this.renderPreparedLayer(commandEncoder, textureView, bounded, renderIndexByItem, false)
      }
      for (const overlay of overlayLayers) {
        if (!hasDirectRenderItems(overlay.layer)) continue
        this.renderPreparedLayer(commandEncoder, textureView, overlay, renderIndexByItem, false)
      }
    } else if (directDrawLayers.length === 0) {
      // Preserve background clearing even for a completely empty scene.
      this.renderPreparedLayer(
        commandEncoder,
        textureView,
        baseLayer,
        renderIndexByItem,
        true,
        baseLayer.layer.background,
      )
    } else {
      directDrawLayers.forEach((layer, index) => {
        // An empty root layer used to consume a complete MSAA resolve pass only
        // to clear the canvas. Clear in the first layer that actually draws.
        this.renderPreparedLayer(
          commandEncoder,
          textureView,
          layer,
          renderIndexByItem,
          index === 0,
          baseLayer.layer.background,
        )
      })
    }
    for (const prepared of preparedLayers) {
      this.renderOverlayLines(commandEncoder, textureView, prepared, renderIndexByItem)
    }
    if (this.presentedFrameTexture) {
      commandEncoder.copyTextureToTexture(
        {texture: canvasTexture},
        {texture: this.presentedFrameTexture},
        {
          width: this.canvas!.width,
          height: this.canvas!.height,
          depthOrArrayLayers: 1,
        },
      )
    }

    this.device!.queue.submit([commandEncoder.finish()])
    this.backdropFilter?.endFrame()
    this.backdropInputStates.length = this.backdropFrame.pending.length
    for (let index = 0; index < this.backdropFrame.pending.length; index++) {
      const inputs = this.backdropFrame.pending[index]
      if (inputs) this.backdropInputStates[index]!.commit(inputs)
      else this.backdropInputStates[index]!.invalidate()
    }
    this.backdropFrame = undefined
    this.hasPresentedFrame = this.presentedFrameTexture !== null
    if (frameInputs && this.hasPresentedFrame) this.frameInputState.commit(frameInputs)
  }

  /** Точные подготовленные GPU-входы. Незнакомый источник не получает право на replay. */
  private readFrameInputs(layers: readonly PreparedCompositionLayer[], items: readonly RenderItem[], clips: Float32Array,
    indices?: ReadonlyMap<RenderItem, number>): FrameInputs | null {
    const references: unknown[] = [this.device, this.presentationFormat, this.sampleCount, this.canvas!.width, this.canvas!.height]
    const data: ArrayBufferView[] = []
    const selected = indices ? new Set(items) : undefined
    if (indices) {
      for (const item of items) {
        const index = indices.get(item)
        if (index === undefined) return null
        const stride = PER_OBJECT_UNIFORM_SIZE / 4
        data.push(this.perObjectDataCPU!.subarray(index * stride, (index + 1) * stride))
        const range = this.presentationClipRanges.get(item.object)
        if (!range) return null
        data.push(clips.subarray(range.start * PRESENTATION_CLIP_RECORD_FLOATS, (range.start + range.count) * PRESENTATION_CLIP_RECORD_FLOATS))
      }
    } else {
      references.push(this.imageContentEpoch)
      data.push(clips)
      data.push(this.perObjectDataCPU!.subarray(0, items.length * (PER_OBJECT_UNIFORM_SIZE / 4)))
    }
    if (items.some(item => item.type === "skinned-mesh")) data.push(this.boneMatricesDataCPU!)
    for (const prepared of layers) {
      const scene = this.sceneInputData.get(prepared.resources.sceneUniformBuffer)
      if (!scene) return null
      data.push(prepared.resources.matrix.elements, scene)
      const {x, y, width, height} = prepared.viewport
      const color = prepared.layer.background
      references.push(prepared.root, x, y, width, height, prepared.paintBackground)
      if (color === undefined) references.push(undefined)
      else if ("r" in color) references.push(color.r, color.g, color.b, color.a)
      else if (Array.isArray(color)) references.push(...color)
      else return null
      for (const list of [prepared.layer.regularObjects, prepared.layer.glassObjects, prepared.layer.uiObjects, prepared.layer.overlayLines]) {
        const relevant = selected ? list.filter(item => selected.has(item)) : list
        references.push(relevant.length)
        for (const item of relevant) references.push(item.object, item.type)
      }
    }
    const attribute = (value: BufferAttribute | null | undefined) => {
      if (!value) {
        references.push(value)
        return true
      }
      if (value.constructor !== BufferAttribute || (typeof SharedArrayBuffer === "function" && value.array.buffer instanceof SharedArrayBuffer)) return false
      references.push(value, value.array, value.version, value.count, value.itemSize, value.array.byteLength)
      return true
    }
    const geometry = (value: BufferGeometry, rounded?: InstancedRoundedRect) => {
      references.push(value, this.geometryEpochs.get(value))
      if (!attribute(value.index)) return false
      const keys = Object.keys(value.attributes).sort()
      references.push(keys.length)
      for (const key of keys) {
        references.push(key)
        const valueAttribute = value.attributes[key]
        if (rounded && ["roundedRectRecords", "roundedRectOrder", "roundedRectBorderColors"].includes(key)) {
          // Общая storage-геометрия обслуживает разные paint runs. Изменение
          // последующего run не меняет прочитанные этим draw slots.
          if (!valueAttribute || valueAttribute.constructor !== BufferAttribute
            || (typeof SharedArrayBuffer === "function" && valueAttribute.array.buffer instanceof SharedArrayBuffer)) return false
          references.push(valueAttribute, valueAttribute.array, valueAttribute.itemSize)
          const order = value.attributes.roundedRectOrder?.array
          if (!(order instanceof Uint32Array)) return false
          const end = rounded.firstInstance + rounded.count
          if (end > order.length) return false
          if (key === "roundedRectOrder") data.push(order.subarray(rounded.firstInstance, end))
          else {
            const stride = key === "roundedRectRecords" ? ROUNDED_RECT_INSTANCE_RECORD_BYTE_LENGTH : 64
            const bytes = new Uint8Array(valueAttribute.array.buffer, valueAttribute.array.byteOffset, valueAttribute.array.byteLength)
            for (let index = rounded.firstInstance; index < end; index++) {
              const start = order[index]! * stride
              if (start + stride > bytes.length) return false
              data.push(bytes.subarray(start, start + stride))
            }
          }
        } else if (!attribute(valueAttribute)) return false
      }
      return true
    }
    for (const item of items) {
      const object = item.object
      references.push(object, item.type)
      const blur = readBackdrop(object)
      references.push(blur?.sigma, blur?.width, blur?.height)
      if (object instanceof InstancedRoundedRect || object instanceof InstancedStrokedPath) {
        references.push(object.firstInstance, object.count, object.layer)
        if (object instanceof InstancedRoundedRect) references.push(object.layer.hasBorderColors)
        else references.push(object.layer.styles.ownershipVersion)
        if (!geometry(object.geometry, indices && object instanceof InstancedRoundedRect ? object : undefined)) return null
        continue
      }
      const raw = object instanceof Mesh || object instanceof LineSegments || object instanceof WireframeInstancedMesh || object instanceof Text ? object.material : undefined
      const material = Array.isArray(raw) ? raw[0] : raw
      if (!(material instanceof MeshBasicMaterial || material instanceof MeshLambertMaterial || material instanceof RoundedRectMaterial
        || material instanceof ImageMaterial || material instanceof GlassMaterial || material instanceof TextMaterial
        || material instanceof LineBasicMaterial || material instanceof LineGlowMaterial || material instanceof ColorPickerMaterial
        || material instanceof RadialBackdropMaterial || material instanceof ThinFilmMaterial || material instanceof HolographicMaterial)) return null
      references.push(material, material.visible)
      if (material instanceof TextMaterial) references.push(material.depthWrite)
      if (material instanceof LineGlowMaterial) references.push(material.visibilityMode)
      if (material instanceof RoundedRectMaterial) references.push(material.width, material.height)
      if (material instanceof GlassMaterial) references.push(material.tintColor.a, material.thickness)
      if (material instanceof ImageMaterial) {
        references.push(material.src, this.imageMaterialEpochs.get(material))
        if (RendererWebGpuDisplayPlane.isRasterMaterial(material)) references.push(this.displayRasterImages.get(material))
        else {
          const entry = this.imageEntry(material)
          if (entry.status !== "ready" || entry.externalTextureSource !== undefined || entry.pendingBitmap || entry.pendingExternalSource) return null
          references.push(entry.texture, entry.width, entry.height)
        }
      }
      if (object instanceof Text) {
        if (!geometry(object.stencilGeometry) || !geometry(object.coverGeometry)) return null
      } else {
        if (!geometry(object.geometry)) return null
        if (object instanceof InstancedMesh || object instanceof WireframeInstancedMesh) references.push(object.count)
      }
    }
    return {references, data}
  }

  private prepareCompositionView(index: number, viewPoint: ViewPoint): Frustum {
    const resources = this.viewUniformResources[index]!
    const viewProjectionMatrix = this.viewProjectionMatrices[index]!
      .multiplyMatrices(viewPoint.projectionMatrix, viewPoint.viewMatrix)
    resources.matrix.copy(viewProjectionMatrix)
    this.device!.queue.writeBuffer(
      resources.globalUniformBuffer,
      0,
      viewProjectionMatrix.elements,
    )
    return this.compositionFrustums[index]!.setFromProjectionMatrix(viewProjectionMatrix)
  }

  /** Выбирает путь отдельно для каждого вида, не меняя граф и видимость содержимого. */
  private prepareDisplayModes(
    root: Object3D,
    viewPoint: ViewPoint,
    viewport: RendererPhysicalViewport,
    rasterDisplays: Set<RendererWebGpuDisplayPlane>,
    initialExclusions?: ReadonlySet<Object3D>,
  ): ReadonlySet<Object3D> {
    const excluded = new Set(initialExclusions)
    let modes = this.displayRasterModes.get(root)
    const visit = (object: Object3D): void => {
      if (!object.visible || excluded.has(object)) return
      if (object instanceof RendererWebGpuDisplayPlane) {
        if (!requiresSceneBackdrop(object.content) && selectDisplayRaster(object, viewPoint, viewport, modes?.has(object) ?? false)) {
          if (!modes) {
            modes = new WeakSet()
            this.displayRasterModes.set(root, modes)
          }
          modes.add(object)
          excluded.add(object.content)
          rasterDisplays.add(object)
          object.surface.updateWorldMatrix(true, {parents: true, children: false})
        } else {
          modes?.delete(object)
          if (object.rasterSurface) excluded.add(object.rasterSurface)
        }
        // Display является границей представления; повторный обход UI здесь не нужен.
        return
      }
      for (const child of object.children) visit(child)
    }
    visit(root)
    return excluded
  }

  private pruneRenderBundleCaches(layers: readonly PreparedCompositionLayer[]): void {
    const activeRoots = new Set(layers
      .filter(({layer, paintBackground}) => paintBackground || hasDirectRenderItems(layer))
      .map(({root}) => root))
    const glassRoots = new Set(layers.filter(({layer}) => layer.glassObjects.some(isActivePhysicalGlass)).map(({root}) => root))
    for (const [caches, roots] of [[this.renderBundleCaches, activeRoots], [this.glassRenderBundleCaches, glassRoots]] as const) {
      for (const [root, cache] of caches) {
        if (roots.has(root)) continue
        cache.clear()
        caches.delete(root)
      }
    }
    const backdropRoots = new Set(layers.filter(({layer}) => layer.uiObjects.some(item => (readBackdrop(item.object)?.sigma ?? 0) > 0)).map(({root}) => root))
    for (const [root, caches] of this.backdropRenderBundleCaches) {
      if (backdropRoots.has(root)) continue
      for (const cache of caches) cache.clear()
      this.backdropRenderBundleCaches.delete(root)
    }
  }

  private prepareRenderLayer(
    root: Object3D,
    frameRenderItems: RenderItem[],
    frameLights: LightItem[],
    frustum: Frustum,
    excludedRoots?: ReadonlySet<Object3D>,
    background?: GPUColor,
    viewMatrix?: Matrix4,
  ): PreparedRenderLayer {
    const allRenderItems: RenderItem[] = []
    const lights: LightItem[] = []
    collectSpaceObjects(root, allRenderItems, lights, frustum, excludedRoots)
    const {glassObjects, regularObjects, overlayLines, uiObjects} =
      classifyRenderItems(allRenderItems, viewMatrix, root)

    frameRenderItems.push(...allRenderItems)
    frameLights.push(...lights)

    return {
      background,
      glassObjects,
      regularObjects,
      overlayLines,
      uiObjects,
    }
  }

  private renderPreparedLayer(
    commandEncoder: GPUCommandEncoder,
    textureView: GPUTextureView,
    prepared: PreparedCompositionLayer,
    renderIndexByItem: ReadonlyMap<RenderItem, number>,
    clearColor: boolean,
    clearValue?: GPUColor,
    rasterTarget?: DisplayRasterTarget,
  ): void {
    const {root, layer, resources, viewport, paintBackground} = prepared
    const hasGlassMaterial = layer.glassObjects.some(isPhysicalGlass)
    const physical = hasGlassMaterial ? layer.glassObjects.filter(isActivePhysicalGlass) : []
    const glass = physical.length > 0 ? this.ensureGlassTargets(rasterTarget) : null
    const legacy = hasGlassMaterial ? layer.glassObjects.filter(item => !isPhysicalGlass(item)) : layer.glassObjects
    const ui = hasGlassMaterial ? layer.uiObjects.filter(item => !isPhysicalGlass(item)) : layer.uiObjects
    const blurStart = ui.findIndex(item => (readBackdrop(item.object)?.sigma ?? 0) > 0)
    const hasBackdrop = blurStart >= 0
    const initialUi = hasBackdrop ? ui.slice(0, blurStart) : ui
    const postGlassLines = glass === null ? [] : layer.regularObjects.filter(isSilhouetteLine)
    const regular = glass === null ? layer.regularObjects : layer.regularObjects.filter(item => !isSilhouetteLine(item))
    const sceneLines = regular.filter(isSceneGlowLine)
    const geometry = sceneLines.length === 0 ? regular : regular.filter(item => !isSceneGlowLine(item))
    this.backdropFrame?.items.push(...regular, ...physical, ...legacy, ...postGlassLines, ...layer.overlayLines, ...initialUi)
    const colorLoadOp: GPULoadOp = clearColor ? "clear" : "load"
    const renderPassDescriptor: GPURenderPassDescriptor = {
      colorAttachments: [
        {
          view: rasterTarget?.multisample.createView() ?? this.multisampleTextureView!,
          ...(glass ? {resolveTarget: glass.opaqueView} : hasBackdrop ? {} : {resolveTarget: textureView}),
          loadOp: colorLoadOp,
          storeOp: "store",
          clearValue: clearValue ?? layer.background ?? [0, 0, 0, 0],
        },
      ],
      depthStencilAttachment: {
        view: rasterTarget?.depth.createView() ?? this.depthTextureView!,
        depthClearValue: 1.0,
        depthLoadOp: "clear",
        depthStoreOp: "store",
        stencilClearValue: 0,
        stencilLoadOp: "clear",
        stencilStoreOp: "store",
      },
    }
    const passEncoder = commandEncoder.beginRenderPass(renderPassDescriptor)
    this.configurePassViewport(passEncoder, viewport)
    // Bundles inherit rasterization state from the pass, but capture their own
    // bindings. Text uses the same zero stencil reference for every draw.
    passEncoder.setStencilReference(0)
    if (paintBackground) {
      const color = layer.background ?? [0, 0, 0, 0]
      const components = "r" in color
        ? [color.r, color.g, color.b, color.a]
        : Array.from(color)
      this.backgroundUniformData[0] = components[0] ?? 0
      this.backgroundUniformData[1] = components[1] ?? 0
      this.backgroundUniformData[2] = components[2] ?? 0
      this.backgroundUniformData[3] = components[3] ?? 0
      this.device!.queue.writeBuffer(
        resources.backgroundUniformBuffer,
        0,
        this.backgroundUniformData,
      )
    }

    const record = (encoder: RenderCommandEncoder): void => {
      if (paintBackground) {
        encoder.setPipeline(this.backgroundPipeline!)
        encoder.setBindGroup(0, resources.backgroundBindGroup)
        encoder.draw(3)
      }
      encoder.setBindGroup(0, resources.globalBindGroup)
      // World scene lines выбирают ближайшую глубину до смешивания цвета.
      this.renderObjectList(encoder, geometry, renderIndexByItem, false, undefined, resources.globalBindGroup)
      this.renderObjectList(encoder, legacy, renderIndexByItem, false, undefined, resources.globalBindGroup)
      if (sceneLines.length > 0) {
        this.renderObjectList(encoder, sceneLines, renderIndexByItem, false, "depth")
        this.renderObjectList(encoder, sceneLines, renderIndexByItem, false, "color")
      }
      if (glass === null) this.renderObjectList(encoder, initialUi, renderIndexByItem, true, undefined, resources.globalBindGroup)
    }
    let cache = this.renderBundleCaches.get(root)
    if (cache === undefined && this.renderBundleCaches.size < MAX_CACHED_RENDER_LAYERS) {
      cache = new RenderBundleCache()
      this.renderBundleCaches.set(root, cache)
    }
    if (cache === undefined) record(passEncoder)
    else cache.execute(this.device!, {
      colorFormat: this.presentationFormat!,
      depthStencilFormat: "depth24plus-stencil8",
      sampleCount: this.sampleCount,
    }, passEncoder, record)

    passEncoder.end()
    if (glass !== null) {
      const accumulation = commandEncoder.beginRenderPass({label: "glass-accumulation", colorAttachments: glass.accumulationViews.map(view => ({
        view, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 0],
      }))})
      this.configurePassViewport(accumulation, viewport)
      const recordGlass = (encoder: RenderCommandEncoder) => {
        encoder.setBindGroup(0, resources.globalBindGroup)
        encoder.setBindGroup(2, glass.depthGroup)
        this.renderObjectList(encoder, physical, renderIndexByItem)
      }
      let glassCache = this.glassRenderBundleCaches.get(root)
      if (glassCache === undefined && this.glassRenderBundleCaches.size < MAX_CACHED_RENDER_LAYERS) {
        glassCache = new RenderBundleCache()
        this.glassRenderBundleCaches.set(root, glassCache)
      }
      if (glassCache === undefined) recordGlass(accumulation)
      else glassCache.execute(this.device!, {colorFormat: "rgba16float", additionalColorFormats: ["rgba16float"], sampleCount: 1}, accumulation, recordGlass)
      accumulation.end()
      const postDescriptor: GPURenderPassDescriptor = {
        colorAttachments: [{view: rasterTarget?.multisample.createView() ?? this.multisampleTextureView!, ...(hasBackdrop ? {} : {resolveTarget: textureView}), loadOp: "load", storeOp: "store"}],
        depthStencilAttachment: {view: rasterTarget?.depth.createView() ?? this.depthTextureView!, depthLoadOp: "load", depthStoreOp: "store", stencilLoadOp: "load", stencilStoreOp: "store"},
      }
      const composite = commandEncoder.beginRenderPass({...postDescriptor, label: "glass-composite"})
      this.configurePassViewport(composite, viewport)
      composite.setPipeline(this.glassCompositePipeline!)
      composite.setBindGroup(0, glass.compositeGroup)
      composite.draw(3)
      composite.end()
      if (initialUi.length > 0 || postGlassLines.length > 0) {
        const post = commandEncoder.beginRenderPass({...postDescriptor, label: "glass-lines-and-hud"})
        this.configurePassViewport(post, viewport)
        post.setStencilReference(0)
        post.setBindGroup(0, resources.globalBindGroup)
        this.renderObjectList(post, postGlassLines, renderIndexByItem)
        this.renderObjectList(post, initialUi, renderIndexByItem, true)
        post.end()
      }
    }
    if (hasBackdrop) this.renderBackdropUi(commandEncoder, textureView, prepared, ui.slice(blurStart), renderIndexByItem, rasterTarget)
  }

  /** UI-проход прерывается только перед blur; обычный путь и его bundles сохраняются. */
  private renderBackdropUi(command: GPUCommandEncoder, view: GPUTextureView, prepared: PreparedCompositionLayer,
    items: RenderItem[], indices: ReadonlyMap<RenderItem, number>, raster?: DisplayRasterTarget): void {
    const filter = this.backdropFilter!
    const source = raster?.multisample ?? this.multisampleTexture!
    let passResolves = false
    let passAccess = {depthReadOnly: false, stencilReadOnly: false}
    let caches = this.backdropRenderBundleCaches.get(prepared.root)
    if (caches === undefined && this.backdropRenderBundleCaches.size < MAX_CACHED_RENDER_LAYERS) {
      caches = []
      this.backdropRenderBundleCaches.set(prepared.root, caches)
    }
    let runIndex = 0
    const renderRun = (pass: GPURenderPassEncoder, draws: RenderItem[]): void => {
      if (draws.length === 0) return
      const record = (encoder: RenderCommandEncoder) => {
        encoder.setBindGroup(0, prepared.resources.globalBindGroup)
        this.renderObjectList(encoder, draws, indices, true, undefined, prepared.resources.globalBindGroup)
      }
      const cache = caches !== undefined && runIndex < MAX_CACHED_BACKDROP_RUNS
        ? caches[runIndex++] ??= new RenderBundleCache(131072 / MAX_CACHED_BACKDROP_RUNS)
        : undefined
      if (cache === undefined) record(pass)
      else cache.execute(this.device!, {
        colorFormat: this.presentationFormat!, depthStencilFormat: "depth24plus-stencil8",
        sampleCount: this.sampleCount, ...passAccess,
      }, pass, record)
    }
    const begin = (resolve: boolean, draws: readonly RenderItem[]) => {
      passResolves = resolve
      const access = passAccess = uiAttachmentAccess(draws)
      const pass = command.beginRenderPass({label: "ui-backdrop-ordered", colorAttachments: [{
        view: raster?.multisample.createView() ?? this.multisampleTextureView!, ...(resolve ? {resolveTarget: view} : {}), loadOp: "load", storeOp: "store",
      }], depthStencilAttachment: {view: raster?.depth.createView() ?? this.depthTextureView!,
        ...(access.depthReadOnly ? {depthReadOnly: true} : {depthLoadOp: "load", depthStoreOp: "store"}),
        ...(access.stencilReadOnly ? {stencilReadOnly: true} : {stencilLoadOp: "load", stencilStoreOp: "store"})}})
      this.configurePassViewport(pass, prepared.viewport)
      pass.setStencilReference(0)
      pass.setBindGroup(0, prepared.resources.globalBindGroup)
      return pass
    }
    let pass: GPURenderPassEncoder | null = null
    let start = 0
    let prefixStart = 0
    for (let index = 0; index < items.length; index++) {
      const item = items[index]!, backdrop = readBackdrop(item.object)
      if (!backdrop) continue
      if (index > start || pass !== null) {
        pass ??= begin(false, items.slice(start))
        renderRun(pass, items.slice(start, index))
      }
      start = index + 1
      if (backdrop.sigma === 0) continue
      const mesh = item.object as Mesh
      const material = mesh.material as RoundedRectMaterial
      const matrix = new Matrix4().multiplyMatrices(prepared.resources.matrix, item.worldMatrix)
      const center = new Vector3(0, 0, 0).applyMatrix4(matrix)
      const x = new Vector3(material.width / Math.max(backdrop.width, 1e-6), 0, 0).applyMatrix4(matrix)
      const y = new Vector3(0, material.height / Math.max(backdrop.height, 1e-6), 0).applyMatrix4(matrix)
      const pixelScale = Math.max(
        Math.hypot((x.x - center.x) * prepared.viewport.width, (x.y - center.y) * prepared.viewport.height),
        Math.hypot((y.x - center.x) * prepared.viewport.width, (y.y - center.y) * prepared.viewport.height),
      ) * 0.5
      const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, y]) => {
        const point = new Vector3(x! * material.width * .5, y! * material.height * .5, 0).applyMatrix4(matrix)
        return {x: prepared.viewport.x + (point.x + 1) * prepared.viewport.width * .5,
          y: prepared.viewport.y + (1 - point.y) * prepared.viewport.height * .5,
          front: matrix.elements[3]! * x! * material.width * .5 + matrix.elements[7]! * y! * material.height * .5 + matrix.elements[15]! > 0}
      })
      const bounds = corners.every(point => point.front && Number.isFinite(point.x) && Number.isFinite(point.y)) ? {
        left: Math.max(prepared.viewport.x, Math.min(...corners.map(point => point.x))),
        top: Math.max(prepared.viewport.y, Math.min(...corners.map(point => point.y))),
        right: Math.min(prepared.viewport.x + prepared.viewport.width, Math.max(...corners.map(point => point.x))),
        bottom: Math.min(prepared.viewport.y + prepared.viewport.height, Math.max(...corners.map(point => point.y))),
      } : undefined
      const sigma = Math.min(Math.max(source.width, source.height) * 2, Math.max(0.01, backdrop.sigma * pixelScale))
      const centerX = prepared.viewport.x + (center.x + 1) * prepared.viewport.width * .5
      const centerY = prepared.viewport.y + (1 - center.y) * prepared.viewport.height * .5
      const dx = [(x.x - center.x) * prepared.viewport.width * .5, (center.y - x.y) * prepared.viewport.height * .5]
      const dy = [(y.x - center.x) * prepared.viewport.width * .5, (center.y - y.y) * prepared.viewport.height * .5]
      const determinant = dx[0]! * dy[1]! - dx[1]! * dy[0]!
      let depth: {texture: GPUTexture, plane: readonly [number, number, number]} | undefined
      // Только мировому Display нужна отсечка более близких объектов. HUD уже
      // находится перед сценой и использует свой depth range, очищенный для UI.
      if (prepared.root instanceof Space && Number.isFinite(determinant) && Math.abs(determinant) > 1e-9) {
        const a = ((x.z - center.z) * dy[1]! - (y.z - center.z) * dx[1]!) / determinant
        const b = (dx[0]! * (y.z - center.z) - dy[0]! * (x.z - center.z)) / determinant
        depth = {texture: raster?.depth ?? this.depthTexture!, plane: [a, b, center.z - a * centerX - b * centerY]}
      }
      const frame = this.backdropFrame!
      frame.items.push(...items.slice(prefixStart, index + 1))
      prefixStart = index + 1
      const slot = frame.pending.length
      const state = this.backdropInputStates[slot] ??= new FrameInputState()
      const inputs = this.readFrameInputs(frame.layers, frame.items, frame.clips, frame.indices)
      frame.pending.push(inputs)
      // Сравниваем только новый отрезок paint order. Если изменился более ранний
      // отрезок, все последующие фильтры теряют право на reuse в этом кадре.
      frame.reusable = frame.reusable && inputs !== null && state.matches(inputs)
      frame.items = []
      const group = filter.encode(command, source, sigma, raster?.texture ?? this.canvas!, bounds, depth,
        {key: state, reusable: frame.reusable, beforeFilter: () => {
          pass?.end()
          pass = null
        }})
      const nextBlur = items.findIndex((next, nextIndex) => nextIndex > index && (readBackdrop(next.object)?.sigma ?? 0) > 0)
      // Готовые результаты можно последовательно смешать в одном UI pass.
      // Access учитывает весь остаток: cached blur больше не разрывает stencil.
      pass ??= begin(nextBlur === -1, items.slice(index))
      // A cached run may have executed bundles, which clear all pass bindings.
      pass.setBindGroup(0, prepared.resources.globalBindGroup)
      pass.setPipeline(this.backdropPipeline!)
      pass.setBindGroup(2, group)
      const renderIndex = indices.get(item)
      if (renderIndex !== undefined) {
        this.renderMesh(pass, mesh, item.worldMatrix, renderIndex)
        if (this.backdropAlphaPipeline) {
          pass.setPipeline(this.backdropAlphaPipeline)
          this.renderMesh(pass, mesh, item.worldMatrix, renderIndex)
        }
      }
    }
    this.backdropFrame?.items.push(...items.slice(prefixStart))
    if (start < items.length || pass !== null) {
      pass ??= begin(true, items.slice(start))
      renderRun(pass, items.slice(start))
      pass.end()
      if (!passResolves) {
        // При слиянии cached draws финальный pass был открыт до последнего blur.
        // Один resolve без повторного рисования завершает MSAA композицию.
        command.beginRenderPass({label: "backdrop-final-resolve", colorAttachments: [{
          view: raster?.multisample.createView() ?? this.multisampleTextureView!,
          resolveTarget: view, loadOp: "load", storeOp: "store",
        }]}).end()
      }
    }
    if (caches !== undefined) caches.length = runIndex
  }

  /** Создаётся лениво: отсутствие backdrop не добавляет текстуры или render passes. */
  private ensureBackdropPipeline(): void {
    if (this.backdropFilter) return
    this.backdropFilter = new BackdropFilter(this.device!, this.presentationFormat!)
    const dual = this.device!.features.has("dual-source-blending")
    // Optional WebGPU feature проверен на device; текущий lib.dom ещё не включает этот blend factor.
    const inverseCoverage = "one-minus-src1-alpha" as GPUBlendFactor
    const create = (mode: "dual" | "color" | "alpha") => {
      const module = this.device!.createShaderModule({label: `backdrop-rounded-mask:${mode}`, code: backdropCompositeShader(mode)})
      const blend: GPUBlendState = mode === "dual" ? {
        color: {srcFactor: "one", dstFactor: inverseCoverage, operation: "add"},
        alpha: {srcFactor: "one", dstFactor: inverseCoverage, operation: "add"},
      } : mode === "color" ? {
        color: {srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add"},
        alpha: {srcFactor: "zero", dstFactor: "one-minus-src-alpha", operation: "add"},
      } : {color: {srcFactor: "zero", dstFactor: "one", operation: "add"}, alpha: {srcFactor: "one", dstFactor: "one", operation: "add"}}
      return this.device!.createRenderPipeline({label: `backdrop-rounded-mask:${mode}`,
        layout: this.device!.createPipelineLayout({bindGroupLayouts: [this.globalBindGroupLayout!, this.perObjectBindGroupLayout!, this.backdropFilter!.compositeLayout]}),
        vertex: {module, entryPoint: "vs_main", buffers: [
          {arrayStride: 12, attributes: [{shaderLocation: 0, offset: 0, format: "float32x3"}]},
          {arrayStride: 12, attributes: [{shaderLocation: 1, offset: 0, format: "float32x3"}]},
        ]},
        fragment: {module, entryPoint: "fs_main", targets: [{format: this.presentationFormat!, blend, writeMask: mode === "alpha" ? 8 : 15}]},
        primitive: {topology: "triangle-list", cullMode: "none"},
        depthStencil: {format: "depth24plus-stencil8", depthWriteEnabled: false, depthCompare: "less-equal"},
        multisample: {count: this.sampleCount},
      })
    }
    this.backdropPipeline = create(dual ? "dual" : "color")
    this.backdropAlphaPipeline = dual ? null : create("alpha")
  }

  /** Один комплект на уже существующий render target, общий для всех его слоёв/batches. */
  private ensureGlassTargets(raster?: DisplayRasterTarget): GlassTargets {
    const current = raster?.glassTargets ?? (raster === undefined ? this.glassTargets : null)
    if (current !== null && current !== undefined) return current
    const depth = raster?.depth ?? this.depthTexture!
    const target = createGlassTargets(this.device!, raster?.width ?? this.canvas!.width, raster?.height ?? this.canvas!.height,
      this.presentationFormat!, this.glassCompositeLayout!, this.glassDepthLayout!, depth.createView({aspect: "depth-only"}))
    if (raster !== undefined) raster.glassTargets = target
    else this.glassTargets = target
    return target
  }

  private renderOverlayLines(
    commandEncoder: GPUCommandEncoder,
    textureView: GPUTextureView,
    prepared: PreparedCompositionLayer,
    renderIndexByItem: ReadonlyMap<RenderItem, number>,
  ): void {
    const {overlayLines} = prepared.layer
    if (overlayLines.length === 0) return
    const overlayPass = commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: textureView,
        loadOp: "load",
        storeOp: "store",
      }],
    })
    this.configurePassViewport(overlayPass, prepared.viewport)
    overlayPass.setBindGroup(0, prepared.resources.globalBindGroup)
    this.renderObjectList(overlayPass, overlayLines, renderIndexByItem)
    overlayPass.end()
  }

  /** Keeps every pass in physical backing pixels after a CSS/DPR resize. */
  private configurePassViewport(
    passEncoder: GPURenderPassEncoder,
    viewport?: RendererPhysicalViewport,
  ): void {
    if (!this.canvas) return
    const resolved = viewport ?? {
      x: 0,
      y: 0,
      width: Math.max(1, Math.floor(this.canvas.width)),
      height: Math.max(1, Math.floor(this.canvas.height)),
    }
    passEncoder.setViewport(resolved.x, resolved.y, resolved.width, resolved.height, 0, 1)
    passEncoder.setScissorRect(resolved.x, resolved.y, resolved.width, resolved.height)
  }


  private ensurePerObjectCapacity(required: number, skinnedCount = 0): void {
    this.latestObjectCount = required
    this.latestSkinnedCount = skinnedCount
    if (required > this.perObjectCapacity) {
      let nextCapacity = Math.max(1, this.perObjectCapacity)
      while (nextCapacity < required) nextCapacity *= 2
      this.createPerObjectResources(nextCapacity)
    }
    if (this.boneMatricesBuffer === null || skinnedCount > this.boneMatricesCapacity || skinnedCount === 0 && this.boneMatricesCapacity > 0) {
      let nextCapacity = skinnedCount === 0 ? 0 : Math.max(1, this.boneMatricesCapacity)
      while (nextCapacity < skinnedCount) nextCapacity *= 2
      this.createBoneMatricesResources(nextCapacity)
    }
    this.scheduleCapacityTrim()
  }

  /** Time-based low-water debounce работает и при demand loop без дальнейших кадров. */
  private scheduleCapacityTrim(): void {
    const uniform = trimmedResourceCapacity(this.perObjectCapacity, this.latestObjectCount, INITIAL_RENDERABLE_CAPACITY)
    const bones = trimmedResourceCapacity(this.boneMatricesCapacity, this.latestSkinnedCount, 1)
    if (uniform === this.perObjectCapacity && bones === this.boneMatricesCapacity) {
      if (this.capacityTrimTimer !== null) clearTimeout(this.capacityTrimTimer)
      this.capacityTrimTimer = null
      return
    }
    if (this.capacityTrimTimer !== null) return
    this.capacityTrimTimer = setTimeout(() => {
      this.capacityTrimTimer = null
      if (this.disposed || this.device === null) return
      const nextUniform = trimmedResourceCapacity(this.perObjectCapacity, this.latestObjectCount, INITIAL_RENDERABLE_CAPACITY)
      const nextBones = trimmedResourceCapacity(this.boneMatricesCapacity, this.latestSkinnedCount, 1)
      if (nextUniform !== this.perObjectCapacity) this.createPerObjectResources(nextUniform)
      if (nextBones !== this.boneMatricesCapacity) this.createBoneMatricesResources(nextBones)
    }, CAPACITY_TRIM_DELAY_MS)
  }

  private clearRenderBundleCaches(): void {
    for (const caches of [this.renderBundleCaches, this.glassRenderBundleCaches]) {
      for (const cache of caches.values()) cache.clear()
      caches.clear()
    }
    for (const caches of this.backdropRenderBundleCaches.values()) for (const cache of caches) cache.clear()
    this.backdropRenderBundleCaches.clear()
  }

  private createPerObjectResources(capacity: number): void {
    if (!this.device || !this.perObjectBindGroupLayout) return
    const previous = this.perObjectUniformBuffer
    this.perObjectUniformBuffer = this.device.createBuffer({
      size: capacity * PER_OBJECT_UNIFORM_SIZE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.perObjectDataCPU = new Float32Array(capacity * (PER_OBJECT_UNIFORM_SIZE / 4))
    this.boneDynamicOffsets = new Uint32Array(capacity)
    this.perObjectCapacity = capacity
    this.ensurePresentationClipCapacity(1)
    if (this.boneMatricesBuffer === null) this.createBoneMatricesResources(0)
    this.createPerObjectBindGroup()
    previous?.destroy()
  }

  /** Матрицы размещаются только для skinned slots; static paths разделяют валидный binding offset 0. */
  private createBoneMatricesResources(capacity: number): void {
    if (!this.device || !this.perObjectBindGroupLayout) return
    const previous = this.boneMatricesBuffer
    this.boneMatricesBuffer = this.device.createBuffer({
      size: Math.max(1, capacity) * BONE_MATRICES_SIZE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.boneMatricesDataCPU = new Float32Array(capacity * (BONE_MATRICES_SIZE / 4))
    this.boneMatricesCapacity = capacity
    this.createPerObjectBindGroup()
    previous?.destroy()
  }

  private ensurePresentationClipCapacity(required: number): void {
    if (!this.device) return
    const boundedRequired = Math.min(this.presentationClipRecordLimit, Math.max(1, Math.ceil(required)))
    if (this.presentationClipBuffer !== null && boundedRequired <= this.presentationClipCapacity) return
    let nextCapacity = Math.max(1, this.presentationClipCapacity)
    while (nextCapacity < boundedRequired) {
      nextCapacity = Math.min(this.presentationClipRecordLimit, nextCapacity * 2)
    }
    const previous = this.presentationClipBuffer
    this.presentationClipBuffer = this.device.createBuffer({
      size: nextCapacity * PRESENTATION_CLIP_RECORD_SIZE,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    this.presentationClipCapacity = nextCapacity
    this.createPerObjectBindGroup()
    previous?.destroy()
  }

  private createPerObjectBindGroup(): void {
    if (
      !this.device ||
      !this.perObjectBindGroupLayout ||
      !this.perObjectUniformBuffer ||
      !this.boneMatricesBuffer ||
      !this.presentationClipBuffer
    ) return
    this.clearRenderBundleCaches()
    this.perObjectBindGroup = this.device.createBindGroup({
      layout: this.perObjectBindGroupLayout,
      entries: [
        {
          binding: 0,
          resource: {
            buffer: this.perObjectUniformBuffer,
            size: PER_OBJECT_UNIFORM_SIZE,
          },
        },
        {
          binding: 1,
          resource: {
            buffer: this.boneMatricesBuffer,
            size: BONE_MATRICES_SIZE,
          },
        },
        {
          binding: 2,
          resource: {buffer: this.presentationClipBuffer},
        },
      ],
    })
  }

  private writePerObjectRgba(offsetFloats: number, color: {r: number, g: number, b: number, a: number}, alpha = color.a): void {
    const data = this.perObjectDataCPU
    if (!data) return
    data[offsetFloats] = color.r
    data[offsetFloats + 1] = color.g
    data[offsetFloats + 2] = color.b
    data[offsetFloats + 3] = alpha
  }

  private writePerObjectVec4(offsetFloats: number, x: number, y: number, z: number, w: number): void {
    const data = this.perObjectDataCPU
    if (!data) return
    data[offsetFloats] = x
    data[offsetFloats + 1] = y
    data[offsetFloats + 2] = z
    data[offsetFloats + 3] = w
  }

  private updatePerObjectData(objects: RenderItem[]): PerObjectUploadPlan {
    if (!this.perObjectDataCPU || !this.boneMatricesDataCPU) {
      return {uniformBytes: 0, boneRanges: []}
    }

    const objectCount = objects.length
    const usedFloats = objectCount * (PER_OBJECT_UNIFORM_SIZE / 4)
    this.perObjectDataCPU.fill(0, 0, usedFloats)
    const uploadPlan = planPerObjectUploads(objectCount, index => objects[index]?.type === "skinned-mesh")
    this.boneDynamicOffsets.fill(0, 0, objectCount)
    let boneSlot = 0

    for (let i = 0; i < objectCount; i++) {
      const item = objects[i]
      if (!item) continue
      const dynamicOffset = i * PER_OBJECT_UNIFORM_SIZE
      const offsetFloats = dynamicOffset / 4

      switch (item.type) {
        case "static-mesh":
          this.updateMeshData(item.object as Mesh, item.worldMatrix, offsetFloats)
          break
        case "skinned-mesh":
          this.boneDynamicOffsets[i] = boneSlot * BONE_MATRICES_SIZE
          this.updateSkinnedMeshData(
            item.object as SkinnedMesh,
            item.worldMatrix,
            offsetFloats,
            boneSlot++ * (BONE_MATRICES_SIZE / 4),
          )
          break
        case "instanced-skinned-mesh": {
          const mesh = item.object as InstancedSkinnedMesh
          mesh.updatePoseMatrices()
          const bytes = mesh.instanceBones.byteLength
          if (this.device && bytes > Math.min(this.device.limits.maxStorageBufferBindingSize, this.device.limits.maxBufferSize)) {
            throw new RangeError("InstancedSkinnedMesh bone palettes exceed this GPU's storage buffer limit")
          }
          this.updateInstancedMeshData(mesh, item.worldMatrix, offsetFloats)
          this.perObjectDataCPU[offsetFloats + 36] = mesh.boneCount
          break
        }
        case "instanced-mesh":
          this.updateInstancedMeshData(item.object as InstancedMesh, item.worldMatrix, offsetFloats)
          break
        case "instanced-rounded-rect":
          this.updateInstancedRoundedRectData(item.worldMatrix, offsetFloats)
          break
        case "instanced-stroked-path":
          this.updateInstancedStrokedPathData(item.worldMatrix, offsetFloats)
          break
        case "instanced-line":
          this.updateInstancedLineData(item.object as WireframeInstancedMesh, item.worldMatrix, offsetFloats)
          break
        case "line":
          this.updateLineData(item.object as LineSegments, item.worldMatrix, offsetFloats)
          break
        case "text-stencil":
        case "text-cover":
          this.updateTextData(item.object as Text, item.worldMatrix, offsetFloats, item.type === "text-stencil")
          break
      }
      this.writePresentationClipRange(item.object, offsetFloats)
    }
    return uploadPlan
  }

  private updateSkinnedMeshData(
    mesh: SkinnedMesh,
    worldMatrix: Matrix4,
    offsetFloats: number,
    boneMatricesOffsetFloats: number,
  ): void {
    this.updateMeshData(mesh, worldMatrix, offsetFloats, true)

    const boneCount = Math.min(mesh.skeleton.bones.length, mesh.skeleton.boneInverses.length, MAX_BONES)
    // The skinned shader applies modelMatrix after skinning, so uniforms stay mesh-local.
    const meshWorldInverse = this.skinnedMeshWorldInverse.copy(worldMatrix).invert()
    const boneMatrix = this.skinnedBoneMatrix

    populateBoneMatrixBlock(this.boneMatricesDataCPU!, boneMatricesOffsetFloats, boneCount, index => {
      const bone = mesh.skeleton.bones[index]!
      const boneInverse = mesh.skeleton.boneInverses[index]!
      boneMatrix
        .multiplyMatrices(meshWorldInverse, bone.matrixWorld)
        .multiply(boneInverse)

      return boneMatrix.elements
    })
  }

  private updateMeshData(
    mesh: Mesh,
    worldMatrix: Matrix4,
    offsetFloats: number,
    forceNormalMatrix = false,
  ): void {
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (!material || !material.visible) return
    const roundedBorder = material instanceof RoundedRectMaterial
      ? validateRoundedBorderUpload(material)
      : null

    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
    // These scalar shaders reserve the common normal-matrix slot but never
    // read it. Skinned and instanced meshes use separate lit shader paths.
    if (forceNormalMatrix || !(
      material instanceof MeshBasicMaterial ||
      material instanceof RoundedRectMaterial ||
      material instanceof ImageMaterial ||
      material instanceof ColorPickerMaterial ||
      isRadialBackdropMaterial(material)
    )) {
      const normalMatrix = this.meshNormalMatrix.copy(worldMatrix).invert().transpose()
      this.perObjectDataCPU!.set(normalMatrix.elements, offsetFloats + 16)
    }

    if (material instanceof MeshBasicMaterial || material instanceof MeshLambertMaterial) {
      this.writePerObjectRgba(offsetFloats + 32, material.color)
      if (material instanceof MeshBasicMaterial && material.clipBounds !== null) {
        this.perObjectDataCPU!.set(material.clipBounds, offsetFloats + 36)
      }
    } else if (material instanceof ThinFilmMaterial) {
      this.writePerObjectRgba(offsetFloats + 32, material.color)
      this.writePerObjectRgba(offsetFloats + 36, material.rimColor)
      this.writePerObjectVec4(
        offsetFloats + 40,
        material.opacity,
        material.rimStrength,
        material.iridescence,
        material.filmThickness,
      )
      this.writePerObjectVec4(
        offsetFloats + 44,
        material.highlightSize,
        0,
        0,
        0,
      )
    } else if (material instanceof HolographicMaterial) {
      this.writePerObjectRgba(offsetFloats + 32, material.color)
      this.writePerObjectVec4(
        offsetFloats + 36,
        material.opacity,
        material.rimStrength,
        material.scanDensity,
        material.scanSharpness,
      )
      this.writePerObjectVec4(
        offsetFloats + 40,
        material.irregularity,
        material.patternOffset,
        material.bandRadius,
        material.bandHalfWidth,
      )
    } else if (material instanceof ColorPickerMaterial) {
      this.writePerObjectVec4(
        offsetFloats + 32,
        material.hue,
        material.saturation,
        material.value,
        material.alpha,
      )
      this.writePerObjectVec4(
        offsetFloats + 36,
        material.width,
        material.height,
        colorPickerModeCode(material.mode),
        material.opacity,
      )
      this.writePerObjectRgba(offsetFloats + 40, material.checkerPrimary)
      this.writePerObjectRgba(offsetFloats + 44, material.checkerSecondary)
      this.writePerObjectVec4(offsetFloats + 48, material.checkerSize, 0, 0, 0)
      if (material.clipBounds !== null) {
        this.perObjectDataCPU!.set(material.clipBounds, offsetFloats + 52)
      }
    } else if (isRadialBackdropMaterial(material)) {
      this.writePerObjectRgba(offsetFloats + 32, material.base)
      this.writePerObjectRgba(offsetFloats + 36, material.glowA)
      this.writePerObjectRgba(offsetFloats + 40, material.glowB)
      this.writePerObjectVec4(offsetFloats + 44, material.width, material.height, 0, 0)
      this.perObjectDataCPU!.set(material.glowAParams, offsetFloats + 48)
      this.perObjectDataCPU!.set(material.glowBParams, offsetFloats + 52)
    } else if (material instanceof RoundedRectMaterial) {
      if (roundedBorder === null) throw new Error("RoundedRectMaterial border upload is unavailable")
      // fill rgba @ 32..35
      this.writePerObjectRgba(offsetFloats + 32, material.fill)
      // border rgba @ 36..39
      this.writePerObjectRgba(offsetFloats + 36, material.border)
      // size.xy + side-colors flag + pad @ 40..43
      this.writePerObjectVec4(offsetFloats + 40, material.width, material.height, material.borderColors === null ? 0 : 1, 0)
      if (material.borderColors !== null) {
        for (let side = 0; side < 4; side++) this.writePerObjectRgba(offsetFloats + 16 + side * 4, material.borderColors[side]!)
      }
      // radii tl/tr/br/bl @ 44..47
      // WGSL ожидает порядок (TR, BR, BL, TL) для quadrant-mapping —
      // но я переписал внутри sdRoundBox чтобы выбирать по квадранту
      // явно (см. shader). Передаём в порядке tl/tr/br/bl, в шейдере
      // комментарий описывает соответствие.
      this.perObjectDataCPU!.set(material.radii, offsetFloats + 44)
      // params: borderWidth, opacity, shadowBlur, shadowSpread @ 48..51
      this.writePerObjectVec4(
        offsetFloats + 48,
        roundedBorder.uniformWidth,
        clamp01(material.opacity),
        material.shadowBlur,
        material.shadowSpread,
      )
      // clipBounds @ 52..55 (zeros disable clip).
      if (material.clipBounds !== null) {
        this.perObjectDataCPU!.set(material.clipBounds, offsetFloats + 52)
      }
      // Canonical top/right/bottom/left widths @ 60..63.
      this.perObjectDataCPU!.set(roundedBorder.widths, offsetFloats + 60)
    } else if (material instanceof ImageMaterial) {
      this.writePerObjectRgba(offsetFloats + 32, material.tint)
      if (material.clipBounds !== null) {
        this.perObjectDataCPU!.set(material.clipBounds, offsetFloats + 36)
      }
      const vb = material.viewBox
      const textureEntry = TextureLoader.peek(material.src, this.device ?? undefined)
      const sourceAspect = textureEntry !== undefined && textureEntry.width > 0 && textureEntry.height > 0
        ? textureEntry.width / textureEntry.height
        : 0
      this.writePerObjectVec4(offsetFloats + 40, vb.x, vb.y, vb.w, vb.h)
      this.writePerObjectVec4(
        offsetFloats + 44,
        clamp01(material.opacity),
        Math.max(0.0001, material.boxAspect),
        RendererWebGpuDisplayPlane.isRasterMaterial(material) ? -1 : material.fit === "contain" ? 1 : 0,
        sourceAspect,
      )
    } else if (material instanceof GlassMaterial) {
      material.validate()
      // sRGB decode/log is per batch, not repeated for every overlapping fragment.
      this.writePerObjectVec4(offsetFloats + 32, glassAbsorptionChannel(material.tintColor.r),
        glassAbsorptionChannel(material.tintColor.g), glassAbsorptionChannel(material.tintColor.b), material.tintColor.a)
      const f0 = ((material.ior - 1) / (material.ior + 1)) ** 2
      const roughSquared = material.roughness ** 4
      const masking = (material.roughness + 1) ** 2 / 8
      this.writePerObjectVec4(offsetFloats + 36, material.thickness, f0, roughSquared, masking)
    }
  }

  private updateInstancedMeshData(mesh: InstancedMesh, worldMatrix: Matrix4, offsetFloats: number): void {
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (!material!.visible) return

    const normalMatrix = this.meshNormalMatrix.copy(worldMatrix).invert().transpose()

    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
    this.perObjectDataCPU!.set(normalMatrix.elements, offsetFloats + 16)

    if (material! instanceof MeshBasicMaterial || material! instanceof MeshLambertMaterial) {
      this.writePerObjectRgba(offsetFloats + 32, material!.color, 1.0)
    }
  }

  private updateInstancedRoundedRectData(worldMatrix: Matrix4, offsetFloats: number): void {
    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
  }

  private updateInstancedStrokedPathData(worldMatrix: Matrix4, offsetFloats: number): void {
    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
  }

  private updateInstancedLineData(lines: WireframeInstancedMesh, worldMatrix: Matrix4, offsetFloats: number): void {
    if (!lines.visible) return

    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
    this.writePerObjectVec4(offsetFloats + 16, 0, 0, 0, 0)
    this.writePerObjectVec4(offsetFloats + 20, 0, 0, 0, 0)
    this.writePerObjectVec4(offsetFloats + 24, 0, 0, 0, 0)
  }

  private updateLineData(lines: LineSegments, worldMatrix: Matrix4, offsetFloats: number): void {
    const material = lines.material
    const isLineBasic = material instanceof LineBasicMaterial
    const isLineGlow = material instanceof LineGlowMaterial

    if (!(isLineBasic || isLineGlow) || !material.visible) return

    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
    this.writePerObjectRgba(offsetFloats + 16, material.color, material.color.a * material.opacity)

    let glowIntensity = 1.0
    let luminanceBoost = 1.0
    let shimmerPhase = 0
    let shimmerAmount = 0
    let visualScale = 1
    let silhouetteAmount = 0
    let glowR = 0
    let glowG = 0
    let glowB = 0
    let glowA = 0

    if (isLineGlow) {
      glowIntensity = (material as LineGlowMaterial).glowIntensity
      luminanceBoost = (material as LineGlowMaterial).luminanceBoost
      shimmerPhase = (material as LineGlowMaterial).shimmerPhase
      shimmerAmount = (material as LineGlowMaterial).shimmerAmount
      visualScale = (material as LineGlowMaterial).visualScale
      silhouetteAmount = (material as LineGlowMaterial).silhouetteAmount
      const glowColorObj = (material as LineGlowMaterial).glowColor
      if (glowColorObj) {
        glowR = glowColorObj.r
        glowG = glowColorObj.g
        glowB = glowColorObj.b
        glowA = glowColorObj.a
      }
    }

    this.writePerObjectVec4(
      offsetFloats + 20,
      glowIntensity,
      luminanceBoost,
      shimmerPhase,
      shimmerAmount,
    )
    this.writePerObjectVec4(offsetFloats + 24, glowR, glowG, glowB, glowA)
    this.writePerObjectVec4(offsetFloats + 28, visualScale, silhouetteAmount,
      material.distanceFade === 0 ? 0 : 1 / material.distanceFade, 0)
  }

  private updateTextData(text: Text, worldMatrix: Matrix4, offsetFloats: number, isStencil: boolean): void {
    this.perObjectDataCPU!.set(worldMatrix.elements, offsetFloats)
    // clipBounds (4 floats) at 36..40 — screen-pixel scissor.
    // perObjectDataCPU обнулён в начале фрейма; пропуск = clipping off
    // (clipBounds == zeros сигнализирует шейдеру выключение).
    if (text.clipBounds !== null) {
      this.perObjectDataCPU!.set(text.clipBounds, offsetFloats + 36)
    }
    if (isStencil) return
    const material = text.material as TextMaterial
    this.writePerObjectRgba(offsetFloats + 32, material.color, material.color.a * material.opacity)
  }

  private writePresentationClipRange(object: Object3D, offsetFloats: number): void {
    const range = this.presentationClipRanges.get(object)
    if (range === undefined || this.perObjectDataCPU === null) return
    this.perObjectDataCPU[offsetFloats + PRESENTATION_CLIP_RANGE_FLOAT_OFFSET] = range.start
    this.perObjectDataCPU[offsetFloats + PRESENTATION_CLIP_RANGE_FLOAT_OFFSET + 1] = range.count
  }

  private renderObjectList(
    passEncoder: RenderCommandEncoder,
    objectsToRender: RenderItem[],
    renderIndexByItem: ReadonlyMap<RenderItem, number>,
    isUiLayer = false,
    sceneLinePhase?: "depth" | "color",
    globalBindGroup?: GPUBindGroup,
  ): void {
    let currentPipeline: GPURenderPipeline | null = null

    for (const item of objectsToRender) {
      if (readBackdrop(item.object)?.sigma === 0) continue
      const renderIndex = renderIndexByItem.get(item)
      if (renderIndex === undefined) continue
      if (item.object.presentationClips.length > 0 && !renderItemSupportsPresentationClips(item)) continue

      let pipeline: GPURenderPipeline | null = null

      // Определяем, какой конвейер нужен для текущего объекта
      switch (item.type) {
        case "static-mesh":
          {
            const mesh = item.object as Mesh
            const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
            pipeline =
              material instanceof ImageMaterial
                ? this.usesExternalImageTexture(material)
                  ? (isUiLayer ? this.uiExternalImagePipeline : this.externalImagePipeline)
                  : (isUiLayer ? this.uiImagePipeline : this.imagePipeline)
                : material instanceof ThinFilmMaterial
                  ? this.thinFilmMeshPipeline
                  : material instanceof HolographicMaterial
                    ? this.holographicMeshPipeline
                  : material instanceof GlassMaterial
                    ? this.glassMeshPipeline
                  : material instanceof ColorPickerMaterial
                    ? (isUiLayer ? this.uiColorPickerPipeline : this.colorPickerPipeline)
                  : isRadialBackdropMaterial(material)
                    ? (isUiLayer ? this.uiRadialBackdropPipeline : this.radialBackdropPipeline)
                    : material instanceof RoundedRectMaterial
                      ? (isUiLayer ? this.uiRoundedPipeline : this.roundedPipeline)
                      : material instanceof MeshBasicMaterial
                        ? (isUiLayer ? this.uiBasicMeshPipeline : this.basicMeshPipeline)
                        : this.staticMeshPipeline
          }
          break
        case "skinned-mesh":
          pipeline = this.skinnedMeshPipeline
          break
        case "instanced-skinned-mesh":
          pipeline = this.instancedSkinnedMeshPipeline
          break
        case "instanced-mesh":
          pipeline = this.instancedMeshPipeline
          break
        case "instanced-rounded-rect":
          pipeline = (item.object as InstancedRoundedRect).layer.hasBorderColors
            ? this.uiInstancedMulticolorRoundedRectPipeline
            : this.uiInstancedRoundedRectPipeline
          break
        case "instanced-stroked-path":
          pipeline = this.uiInstancedStrokedPathPipeline
          break
        case "instanced-line":
          pipeline = this.instancedLinePipeline
          break
        case "line":
          if (sceneLinePhase === "depth") pipeline = this.lineSceneDepthPipeline
          else if (sceneLinePhase === "color") pipeline = this.lineSceneColorPipeline
          else if ((item.object as LineSegments).material instanceof LineGlowMaterial) {
            const visibilityMode =
              ((item.object as LineSegments).material as LineGlowMaterial).visibilityMode
            pipeline = visibilityMode === "overlay"
              ? this.lineOverlayPipeline
              : visibilityMode === "silhouette"
                ? this.lineSilhouettePipeline
                : this.linePipeline
          } else {
            pipeline = this.linePipeline
          }
          break
        case "text-stencil":
          pipeline = this.textStencilPipeline
          break
        case "text-cover":
          pipeline = (item.object as Text).material.depthWrite ? this.textDepthCoverPipeline : this.textCoverPipeline
          break
        default:
          pipeline = null
          break
      }

      // External textures live for one submission. Preserve the surrounding
      // command runs, including their paint order, without retaining the video.
      if (pipeline && globalBindGroup && passEncoder instanceof RenderBundleCache && item.type === "static-mesh") {
        const mesh = item.object as Mesh
        const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
        if (material instanceof ImageMaterial && this.usesExternalImageTexture(material)) {
          const externalPipeline = pipeline
          passEncoder.transient(encoder => {
            encoder.setBindGroup(0, globalBindGroup)
            encoder.setPipeline(externalPipeline)
            this.renderMesh(encoder, mesh, item.worldMatrix, renderIndex)
          }, encoder => encoder.setBindGroup(0, globalBindGroup))
          currentPipeline = null
          continue
        }
      }

      // Меняем конвейер только если он отличается от текущего
      if (pipeline && pipeline !== currentPipeline) {
        passEncoder.setPipeline(pipeline)
        currentPipeline = pipeline
      }

      // Выполняем соответствующий вызов отрисовки
      switch (item.type) {
        case "static-mesh":
        case "skinned-mesh":
          this.renderMesh(passEncoder, item.object as Mesh, item.worldMatrix, renderIndex)
          break
        case "instanced-skinned-mesh":
          this.renderInstancedSkinnedMesh(passEncoder, item.object as InstancedSkinnedMesh, renderIndex)
          break
        case "instanced-mesh":
          this.renderInstancedMesh(passEncoder, item.object as InstancedMesh, renderIndex)
          break
        case "instanced-rounded-rect":
          this.renderInstancedRoundedRect(
            passEncoder,
            item.object as InstancedRoundedRect,
            renderIndex,
          )
          break
        case "instanced-stroked-path":
          this.renderInstancedStrokedPath(
            passEncoder,
            item.object as InstancedStrokedPath,
            renderIndex,
          )
          break
        case "instanced-line":
          this.renderInstancedLines(passEncoder, item.object as WireframeInstancedMesh, renderIndex)
          break
        case "line":
          this.renderLines(passEncoder, item.object as LineSegments, renderIndex)
          break
        case "text-stencil":
          this.renderTextPass(passEncoder, item.object as Text, renderIndex, true)
          break
        case "text-cover":
          this.renderTextPass(passEncoder, item.object as Text, renderIndex, false)
          break
      }
    }
  }

  /**
   * Очищает кэш геометрии для указанного объекта BufferGeometry.
   * Это заставляет рендерер пересоздать GPU буферы при следующем рендеринге.
   *
   * Освобождает GPUBuffer'ы перед удалением записи. Без destroy() WebGPU
   * импликация держит native-память, а Map.delete сама по себе не триггерит
   * native cleanup — приводит к утечке GPU-памяти в долгих сессиях
   * (например, interpreter UI пересобирает Text-объекты на каждый step).
   * @param geometry - Геометрия для очистки из кэша
   */
  public invalidateGeometry(geometry: BufferGeometry): void {
    this.frameInputState.invalidate()
    this.geometryEpochs.set(geometry, (this.geometryEpochs.get(geometry) ?? 0) + 1)
    const buffers = this.geometryCache.get(geometry)
    if (buffers === undefined) return
    this.destroyGeometryBuffers(buffers)
    this.geometryCache.delete(geometry)
    this.geometryAttributeSources.delete(geometry)
    this.roundedRectInstanceBindGroupCache.delete(geometry)
    this.strokedPathInstanceBindGroupCache.delete(geometry)
    this.clearRenderBundleCaches()
  }

  private destroyGeometryBuffers(buffers: GeometryBuffers): void {
    buffers.positionBuffer.destroy()
    buffers.normalBuffer?.destroy()
    buffers.uvBuffer?.destroy()
    buffers.indexBuffer?.destroy()
    buffers.colorBuffer?.destroy()
    buffers.defaultLineColorBuffer?.destroy()
    buffers.skinIndexBuffer?.destroy()
    buffers.skinWeightBuffer?.destroy()
    buffers.instanceBonesBuffer?.destroy()
    buffers.instanceMatrixBuffer?.destroy()
    buffers.instanceBuffer?.destroy()
    buffers.roundedRectRecordBuffer?.destroy()
    buffers.roundedRectOrderBuffer?.destroy()
    buffers.roundedRectBorderColorBuffer?.destroy()
    buffers.strokedPathStyleRecordBuffer?.destroy()
    buffers.strokedPathSegmentRecordBuffer?.destroy()
    buffers.strokedPathSegmentOrderBuffer?.destroy()
  }

  private createAndUploadBuffer(
    typedArray: ArrayBufferView,
    usage: GPUBufferUsageFlags,
  ): GPUBuffer {
    if (!this.device) throw new Error("Device not initialized")

    const capacity = Math.max(4, Math.ceil(typedArray.byteLength / 4) * 4)
    const buffer = this.device.createBuffer({
      size: capacity,
      usage: usage | GPUBufferUsage.COPY_DST,
    })
    if (typedArray.byteLength > 0) {
      const sourceBytes = new Uint8Array(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength)
      if (sourceBytes.byteLength === capacity) {
        this.device.queue.writeBuffer(buffer, 0, sourceBytes)
      } else {
        const padded = new Uint8Array(capacity)
        padded.set(sourceBytes)
        this.device.queue.writeBuffer(buffer, 0, padded)
      }
    }
    return buffer
  }

  private createAndUploadAttribute(
    attribute: BufferAttribute,
    usage: GPUBufferUsageFlags,
  ): GPUBuffer {
    if (!this.device) throw new Error("Device not initialized")

    const plan = planBufferAttributeUpload(attribute, 0)
    const buffer = this.device.createBuffer({
      size: plan.requiredCapacity,
      usage: usage | GPUBufferUsage.COPY_DST,
    })
    try {
      applyBufferAttributeUploadPlan(attribute, plan, (byteOffset, source) => {
        this.device!.queue.writeBuffer(buffer, byteOffset, source)
      })
      return buffer
    } catch (error) {
      buffer.destroy()
      throw error
    }
  }

  private synchronizeAttributeBuffer(
    attribute: BufferAttribute,
    previousBinding: GeometryAttributeBinding | undefined,
    buffer: GPUBuffer | undefined,
    usage: GPUBufferUsageFlags,
  ): GPUBuffer {
    if (!this.device) throw new Error("Device not initialized")
    if (!buffer) return this.createAndUploadAttribute(attribute, usage)
    if (
      previousBinding?.attribute === attribute
      && previousBinding.version === attribute.version
    ) {
      return buffer
    }

    const synchronizedVersion = previousBinding?.attribute === attribute
      ? previousBinding.version
      : undefined
    const plan = planBufferAttributeUpload(attribute, buffer.size, synchronizedVersion)
    if (plan.reallocate) {
      const replacement = this.device.createBuffer({
        size: plan.requiredCapacity,
        usage: usage | GPUBufferUsage.COPY_DST,
      })
      try {
        applyBufferAttributeUploadPlan(attribute, plan, (byteOffset, source) => {
          this.device!.queue.writeBuffer(replacement, byteOffset, source)
        })
      } catch (error) {
        replacement.destroy()
        throw error
      }
      buffer.destroy()
      return replacement
    }

    if (plan.ranges.length > 0) {
      applyBufferAttributeUploadPlan(attribute, plan, (byteOffset, source) => {
        this.device!.queue.writeBuffer(buffer, byteOffset, source)
      })
    }
    return buffer
  }

  private synchronizeOptionalGeometryAttribute(
    buffers: GeometryBuffers,
    sources: Map<string, GeometryAttributeBinding>,
    sourceKey: string,
    bufferKey: OptionalGeometryBufferKey,
    attribute: BufferAttribute | undefined,
    usage: GPUBufferUsageFlags,
  ): void {
    const previousBinding = sources.get(sourceKey)
    const currentBuffer = buffers[bufferKey]

    if (!attribute || attribute.array.length === 0) {
      if (currentBuffer) {
        currentBuffer.destroy()
        delete buffers[bufferKey]
      }
      sources.delete(sourceKey)
      return
    }

    const synchronizedBuffer = this.synchronizeAttributeBuffer(
      attribute,
      previousBinding,
      currentBuffer,
      usage,
    )
    buffers[bufferKey] = synchronizedBuffer
    if (
      previousBinding?.attribute !== attribute
      || previousBinding.version !== attribute.version
    ) {
      sources.set(sourceKey, {attribute, version: attribute.version})
    }
  }

  private synchronizeOptionalGeometryAttributes(
    geometry: BufferGeometry,
    buffers: GeometryBuffers,
    sources: Map<string, GeometryAttributeBinding>,
  ): void {
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "normal",
      "normalBuffer",
      geometry.attributes.normal,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "uv",
      "uvBuffer",
      geometry.attributes.uv,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "color",
      "colorBuffer",
      geometry.attributes.color,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "skinIndex",
      "skinIndexBuffer",
      geometry.attributes.skinIndex,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "skinWeight",
      "skinWeightBuffer",
      geometry.attributes.skinWeight,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "instanceBones",
      "instanceBonesBuffer",
      geometry.attributes.instanceBones,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "instanceMatrix",
      "instanceMatrixBuffer",
      geometry.attributes.instanceMatrix,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "instanceBuffer",
      "instanceBuffer",
      geometry.attributes.instanceBuffer,
      GPUBufferUsage.VERTEX,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "roundedRectRecords",
      "roundedRectRecordBuffer",
      geometry.attributes.roundedRectRecords,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "roundedRectOrder",
      "roundedRectOrderBuffer",
      geometry.attributes.roundedRectOrder,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "roundedRectBorderColors",
      "roundedRectBorderColorBuffer",
      geometry.attributes.roundedRectBorderColors,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "strokedPathStyleRecords",
      "strokedPathStyleRecordBuffer",
      geometry.attributes.strokedPathStyleRecords,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "strokedPathSegmentRecords",
      "strokedPathSegmentRecordBuffer",
      geometry.attributes.strokedPathSegmentRecords,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "strokedPathSegmentOrder",
      "strokedPathSegmentOrderBuffer",
      geometry.attributes.strokedPathSegmentOrder,
      GPUBufferUsage.STORAGE,
    )
    this.synchronizeOptionalGeometryAttribute(
      buffers,
      sources,
      "$index",
      "indexBuffer",
      geometry.index ?? undefined,
      GPUBufferUsage.INDEX,
    )
  }

  private updateSceneUniforms(
    sceneUniformBuffer: GPUBuffer,
    lights: LightItem[],
    viewMatrix: Matrix4,
    orthographic = false,
  ): void {
    if (!this.device) return

    const float32View = this.sceneUniformFloats
    const uint32View = this.sceneUniformUints
    float32View.fill(0)

    const viewNormalMatrix = this.sceneViewNormalMatrix.copy(viewMatrix).invert().transpose()
    float32View.set(viewMatrix.elements, 0)
    float32View.set(viewNormalMatrix.elements, 16)

    uint32View[32] = Math.min(lights.length, MAX_LIGHTS)

    // Вычисляем позицию камеры в мировых координатах из viewMatrix
    // cameraPosition = -transpose(rotationPart) * translationPart
    const te = viewMatrix.elements
    const tx = te[12]!
    const ty = te[13]!
    const tz = te[14]!
    const cameraPosition = this.sceneCameraPosition.set(
      -(te[0]! * tx + te[1]! * ty + te[2]! * tz),
      -(te[4]! * tx + te[5]! * ty + te[6]! * tz),
      -(te[8]! * tx + te[9]! * ty + te[10]! * tz),
    )
    const cameraOffset = SCENE_UNIFORM_LAYOUT.cameraFloatOffset
    float32View[cameraOffset] = cameraPosition.x
    float32View[cameraOffset + 1] = cameraPosition.y
    float32View[cameraOffset + 2] = cameraPosition.z
    float32View[cameraOffset + 3] = Number(orthographic)

    const lightsArrayOffset = SCENE_UNIFORM_LAYOUT.lightsFloatOffset
    for (let i = 0; i < uint32View[32]!; i++) {
      const lightItem = lights[i]!
      const light = lightItem.light
      const viewLightPos = this.sceneWorldLightPosition.set(
        lightItem.worldMatrix.elements[12]!,
        lightItem.worldMatrix.elements[13]!,
        lightItem.worldMatrix.elements[14]!,
      ).applyMatrix4(viewMatrix)

      const currentLightOffset = lightsArrayOffset + i * (LIGHT_STRUCT_SIZE / 4)
      float32View[currentLightOffset] = viewLightPos.x
      float32View[currentLightOffset + 1] = viewLightPos.y
      float32View[currentLightOffset + 2] = viewLightPos.z
      float32View[currentLightOffset + 3] = 1.0
      float32View[currentLightOffset + 4] = light.color.r
      float32View[currentLightOffset + 5] = light.color.g
      float32View[currentLightOffset + 6] = light.color.b
      float32View[currentLightOffset + 7] = light.intensity
    }

    let snapshot = this.sceneInputData.get(sceneUniformBuffer)
    if (!snapshot) {
      snapshot = new Float32Array(this.sceneUniformFloats.length)
      this.sceneInputData.set(sceneUniformBuffer, snapshot)
    }
    snapshot.set(this.sceneUniformFloats)
    this.device.queue.writeBuffer(sceneUniformBuffer, 0, this.sceneUniformData)
  }

  private getOrCreateGeometryBuffers(geometry: BufferGeometry): GeometryBuffers {
    if (this.geometryCache.has(geometry)) {
      const buffers = this.geometryCache.get(geometry)!
      const sources = this.geometryAttributeSources.get(geometry) ?? new Map<string, GeometryAttributeBinding>()
      const position = geometry.attributes.position
      if (!position || position.array.length === 0) {
        throw new Error("BufferGeometry requires non-empty position data")
      }
      const previousPosition = sources.get("position")
      buffers.positionBuffer = this.synchronizeAttributeBuffer(
        position,
        previousPosition,
        buffers.positionBuffer,
        GPUBufferUsage.VERTEX,
      )
      if (
        previousPosition?.attribute !== position
        || previousPosition.version !== position.version
      ) {
        sources.set("position", {attribute: position, version: position.version})
      }
      this.synchronizeOptionalGeometryAttributes(geometry, buffers, sources)
      this.geometryAttributeSources.set(geometry, sources)

      return buffers
    }

    if (!this.device) throw new Error("Device not initialized")

    const position = geometry.attributes.position
    if (!position || position.array.length === 0) {
      throw new Error("BufferGeometry requires non-empty position data")
    }
    const sources = new Map<string, GeometryAttributeBinding>()
    const buffers: GeometryBuffers = {
      positionBuffer: this.createAndUploadAttribute(position, GPUBufferUsage.VERTEX),
    }
    sources.set("position", {attribute: position, version: position.version})
    try {
      this.synchronizeOptionalGeometryAttributes(geometry, buffers, sources)
    } catch (error) {
      this.destroyGeometryBuffers(buffers)
      throw error
    }

    this.geometryCache.set(geometry, buffers)
    this.geometryAttributeSources.set(geometry, sources)
    return buffers
  }

  private getOrCreateDefaultLineColorBuffer(geometry: BufferGeometry, buffers: GeometryBuffers): GPUBuffer {
    if (buffers.colorBuffer) return buffers.colorBuffer

    const vertexCount = geometry.attributes.position!.count
    // Запасной цвет не принадлежит geometry.attributes.color: синхронизация
    // отсутствующего атрибута не должна уничтожать буфер предыдущего draw.
    if (buffers.defaultLineColorBuffer && buffers.defaultLineColorBuffer.size >= vertexCount * 12) {
      return buffers.defaultLineColorBuffer
    }
    const defaultColors = new Float32Array(vertexCount * 3)
    defaultColors.fill(1)
    const colorBuffer = this.createAndUploadBuffer(defaultColors, GPUBufferUsage.VERTEX)
    buffers.defaultLineColorBuffer?.destroy()
    buffers.defaultLineColorBuffer = colorBuffer
    return colorBuffer
  }

  private getRoundedRectInstanceBindGroup(
    geometry: BufferGeometry,
    buffers: GeometryBuffers,
  ): GPUBindGroup {
    if (
      !this.device
      || !this.roundedRectInstanceBindGroupLayout
      || !buffers.roundedRectRecordBuffer
      || !buffers.roundedRectOrderBuffer
    ) {
      throw new Error("InstancedRoundedRect bind group is unavailable")
    }

    const borderColorBuffer = buffers.roundedRectBorderColorBuffer ?? buffers.roundedRectRecordBuffer
    const cached = this.roundedRectInstanceBindGroupCache.get(geometry)
    if (
      cached?.recordBuffer === buffers.roundedRectRecordBuffer
      && cached.orderBuffer === buffers.roundedRectOrderBuffer
      && cached.borderColorBuffer === borderColorBuffer
    ) return cached.bindGroup

    const bindGroup = this.device.createBindGroup({
      layout: this.roundedRectInstanceBindGroupLayout,
      entries: [
        {binding: 0, resource: {buffer: buffers.roundedRectRecordBuffer}},
        {binding: 1, resource: {buffer: buffers.roundedRectOrderBuffer}},
        {binding: 2, resource: {buffer: borderColorBuffer}},
      ],
    })
    this.roundedRectInstanceBindGroupCache.set(geometry, {
      borderColorBuffer,
      recordBuffer: buffers.roundedRectRecordBuffer,
      orderBuffer: buffers.roundedRectOrderBuffer,
      bindGroup,
    })
    return bindGroup
  }

  private getStrokedPathInstanceBindGroup(
    geometry: BufferGeometry,
    buffers: GeometryBuffers,
  ): GPUBindGroup {
    if (
      !this.device
      || !this.strokedPathInstanceBindGroupLayout
      || !buffers.strokedPathStyleRecordBuffer
      || !buffers.strokedPathSegmentRecordBuffer
      || !buffers.strokedPathSegmentOrderBuffer
    ) {
      throw new Error("InstancedStrokedPath bind group is unavailable")
    }

    const cached = this.strokedPathInstanceBindGroupCache.get(geometry)
    if (
      cached?.styleRecordBuffer === buffers.strokedPathStyleRecordBuffer
      && cached.segmentRecordBuffer === buffers.strokedPathSegmentRecordBuffer
      && cached.segmentOrderBuffer === buffers.strokedPathSegmentOrderBuffer
    ) return cached.bindGroup

    const bindGroup = this.device.createBindGroup({
      layout: this.strokedPathInstanceBindGroupLayout,
      entries: [
        {binding: 0, resource: {buffer: buffers.strokedPathStyleRecordBuffer}},
        {binding: 1, resource: {buffer: buffers.strokedPathSegmentRecordBuffer}},
        {binding: 2, resource: {buffer: buffers.strokedPathSegmentOrderBuffer}},
      ],
    })
    this.strokedPathInstanceBindGroupCache.set(geometry, {
      styleRecordBuffer: buffers.strokedPathStyleRecordBuffer,
      segmentRecordBuffer: buffers.strokedPathSegmentRecordBuffer,
      segmentOrderBuffer: buffers.strokedPathSegmentOrderBuffer,
      bindGroup,
    })
    return bindGroup
  }

  /** Releases a removed display's derived attachments; the semantic owner is managed by Browser. */
  public releaseDisplay(plane: RendererWebGpuDisplayPlane): void {
    const target = this.displayRasterTargets.get(plane)
    if (target) this.backdropFilter?.release(target.texture)
    target?.texture.destroy()
    target?.multisample.destroy()
    target?.depth.destroy()
    destroyGlassTargets(target?.glassTargets)
    this.displayRasterTargets.delete(plane)
    const surface = plane.rasterSurface
    if (surface) {
      this.displayRasterImages.delete(surface.material as ImageMaterial)
      this.invalidateGeometry(surface.geometry)
    }
  }

  private ensureDisplayRasterTarget(plane: RendererWebGpuDisplayPlane): DisplayRasterTarget {
    const {width, height} = plane.rasterSize
    const device = this.device!
    if (Math.max(width, height) > device.limits.maxTextureDimension2D) throw new RangeError("Display matrix exceeds GPU maxTextureDimension2D")
    const current = this.displayRasterTargets.get(plane)
    if (current?.width === width && current.height === height) return current
    const created: GPUTexture[] = []
    const allocate = (descriptor: GPUTextureDescriptor): GPUTexture => {
      const texture = device.createTexture(descriptor)
      created.push(texture)
      return texture
    }
    let texture: GPUTexture
    let multisample: GPUTexture
    let depth: GPUTexture
    try {
      texture = allocate({label: "display-matrix", size: [width, height], format: this.presentationFormat!, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC})
      multisample = allocate({label: "display-matrix-msaa", size: [width, height], format: this.presentationFormat!, sampleCount: this.sampleCount, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING})
      depth = allocate({label: "display-matrix-depth", size: [width, height], format: "depth24plus-stencil8", sampleCount: this.sampleCount, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING})
    } catch (error) {
      for (const texture of created) texture.destroy()
      throw error
    }
    if (current) this.backdropFilter?.release(current.texture)
    current?.texture.destroy()
    current?.multisample.destroy()
    current?.depth.destroy()
    destroyGlassTargets(current?.glassTargets)
    const next = {texture, multisample, depth, width, height}
    this.displayRasterTargets.set(plane, next)
    this.displayRasterImages.set(plane.rasterMaterial, texture)
    return next
  }

  private getImageBindGroup(material: ImageMaterial): GPUBindGroup {
    if (!this.device || !this.imageBindGroupLayout || !this.imageSampler) {
      throw new Error("Image pipeline is not initialized")
    }
    const raster = this.displayRasterImages.get(material)
    if (RendererWebGpuDisplayPlane.isRasterMaterial(material) && !raster) throw new Error("Display raster is not allocated")
    const entry = raster ? undefined : this.imageEntry(material)
    const texture = raster ?? (entry?.status === "ready" && entry.texture ? entry.texture : TextureLoader.fallback(this.device))
    const cached = this.imageBindGroupCache.get(texture)
    if (cached) return cached
    const bindGroup = this.device.createBindGroup({
      layout: this.imageBindGroupLayout,
      entries: [
        { binding: 0, resource: raster ? (this.displaySampler ??= this.device.createSampler({magFilter: "nearest", minFilter: "nearest"})) : this.imageSampler },
        { binding: 1, resource: texture.createView() },
      ],
    })
    this.imageBindGroupCache.set(texture, bindGroup)
    return bindGroup
  }

  private usesExternalImageTexture(material: ImageMaterial): boolean {
    const source = TextureLoader.peek(material.src, this.device ?? undefined)?.externalTextureSource
    if (source === undefined) return false
    if (typeof HTMLVideoElement !== "undefined" && source instanceof HTMLVideoElement) {
      return source.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && source.videoWidth > 0 && source.videoHeight > 0
    }
    return true
  }

  private getExternalImageBindGroup(material: ImageMaterial): GPUBindGroup {
    if (!this.device || !this.externalImageBindGroupLayout || !this.imageSampler) {
      throw new Error("External image pipeline is not initialized")
    }
    const entry = this.imageEntry(material)
    const source = entry.externalTextureSource
    if (source === undefined) throw new Error(`External texture source is missing for ${material.src}`)
    const externalTexture = this.device.importExternalTexture({source})
    return this.device.createBindGroup({
      layout: this.externalImageBindGroupLayout,
      entries: [
        { binding: 0, resource: this.imageSampler },
        { binding: 1, resource: externalTexture },
      ],
    })
  }

  private renderMesh(
    passEncoder: RenderCommandEncoder | null,
    mesh: Mesh | SkinnedMesh,
    worldMatrix: Matrix4,
    renderIndex: number,
  ): void {
    if (!this.device || !this.perObjectUniformBuffer || !this.perObjectBindGroup) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (!material!.visible) return

    const isSkinned = (mesh as SkinnedMesh).isSkinnedMesh
    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE
    const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0

    if (passEncoder) {
      passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])
      const {positionBuffer, normalBuffer, uvBuffer, indexBuffer, skinIndexBuffer, skinWeightBuffer} =
        this.getOrCreateGeometryBuffers(mesh.geometry)

      passEncoder.setVertexBuffer(0, positionBuffer)
      if (material instanceof ImageMaterial) {
        if (!uvBuffer) return
        passEncoder.setVertexBuffer(1, uvBuffer)
        passEncoder.setBindGroup(2, this.usesExternalImageTexture(material)
          ? this.getExternalImageBindGroup(material)
          : this.getImageBindGroup(material))
      } else if (normalBuffer) {
        passEncoder.setVertexBuffer(1, normalBuffer)
      }

      if (isSkinned && skinIndexBuffer && skinWeightBuffer) {
        passEncoder.setVertexBuffer(2, skinIndexBuffer)
        passEncoder.setVertexBuffer(3, skinWeightBuffer)
      }

      if (indexBuffer) {
        const indexFormat = mesh.geometry.index!.array instanceof Uint32Array ? "uint32" : "uint16"
        passEncoder.setIndexBuffer(indexBuffer, indexFormat)
        passEncoder.drawIndexed(mesh.geometry.index!.count)
      } else {
        passEncoder.draw(mesh.geometry.attributes.position!.count)
      }
    }
  }

  private renderInstancedSkinnedMesh(
    encoder: RenderCommandEncoder,
    mesh: InstancedSkinnedMesh,
    renderIndex: number,
  ): void {
    if (!this.device || !this.perObjectBindGroup || !this.instanceBonesBindGroupLayout || mesh.count === 0) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (!material?.visible) return
    const buffers = this.getOrCreateGeometryBuffers(mesh.geometry)
    const {positionBuffer, normalBuffer, skinIndexBuffer, skinWeightBuffer, instanceMatrixBuffer, instanceBonesBuffer, indexBuffer} = buffers
    if (!normalBuffer || !skinIndexBuffer || !skinWeightBuffer || !instanceMatrixBuffer || !instanceBonesBuffer) {
      throw new Error("InstancedSkinnedMesh GPU buffers are incomplete")
    }
    let group = this.instanceBonesBindGroups.get(instanceBonesBuffer)
    if (!group) {
      group = this.device.createBindGroup({
        layout: this.instanceBonesBindGroupLayout,
        entries: [{binding: 0, resource: {buffer: instanceBonesBuffer}}],
      })
      this.instanceBonesBindGroups.set(instanceBonesBuffer, group)
    }
    encoder.setBindGroup(1, this.perObjectBindGroup, [renderIndex * PER_OBJECT_UNIFORM_SIZE, 0])
    encoder.setBindGroup(2, group)
    encoder.setVertexBuffer(0, positionBuffer)
    encoder.setVertexBuffer(1, normalBuffer)
    encoder.setVertexBuffer(2, skinIndexBuffer)
    encoder.setVertexBuffer(3, skinWeightBuffer)
    encoder.setVertexBuffer(4, instanceMatrixBuffer)
    if (indexBuffer) {
      encoder.setIndexBuffer(indexBuffer, mesh.geometry.index!.array instanceof Uint32Array ? "uint32" : "uint16")
      encoder.drawIndexed(mesh.geometry.index!.count, mesh.count)
    } else encoder.draw(mesh.geometry.attributes.position!.count, mesh.count)
  }

  private renderInstancedMesh(
    passEncoder: RenderCommandEncoder | null,
    mesh: InstancedMesh,
    renderIndex: number,
  ): void {
    if (!this.device || !this.perObjectUniformBuffer || !this.perObjectBindGroup) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (!material!.visible) return

    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE

    if (passEncoder) {
      const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0
      passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])

      const {positionBuffer, normalBuffer, indexBuffer, instanceMatrixBuffer} = this.getOrCreateGeometryBuffers(
        mesh.geometry,
      )

      passEncoder.setVertexBuffer(0, positionBuffer)
      if (normalBuffer) {
        passEncoder.setVertexBuffer(1, normalBuffer)
      }

      // Устанавливаем буфер матриц инстансов
      if (instanceMatrixBuffer) {
        passEncoder.setVertexBuffer(2, instanceMatrixBuffer)
      }

      if (indexBuffer) {
        const indexFormat = mesh.geometry.index!.array instanceof Uint32Array ? "uint32" : "uint16"
        passEncoder.setIndexBuffer(indexBuffer, indexFormat)
        passEncoder.drawIndexed(mesh.geometry.index!.count, mesh.count)
      } else {
        passEncoder.draw(mesh.geometry.attributes.position!.count, mesh.count)
      }
    }
  }

  private renderInstancedRoundedRect(
    passEncoder: RenderCommandEncoder | null,
    batch: InstancedRoundedRect,
    renderIndex: number,
  ): void {
    if (
      !passEncoder
      || !this.device
      || !this.perObjectUniformBuffer
      || !this.perObjectBindGroup
      || batch.count === 0
    ) return

    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE
    const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0
    passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])

    const buffers = this.getOrCreateGeometryBuffers(batch.geometry)
    if (!buffers.indexBuffer || !buffers.roundedRectRecordBuffer || !buffers.roundedRectOrderBuffer) {
      throw new Error("InstancedRoundedRect GPU buffers are incomplete")
    }
    passEncoder.setBindGroup(2, this.getRoundedRectInstanceBindGroup(batch.geometry, buffers))
    passEncoder.setVertexBuffer(0, buffers.positionBuffer)
    const index = batch.geometry.index
    if (index === null) throw new Error("InstancedRoundedRect unit quad requires an index")
    passEncoder.setIndexBuffer(
      buffers.indexBuffer,
      index.array instanceof Uint32Array ? "uint32" : "uint16",
    )
    passEncoder.drawIndexed(index.count, batch.count, 0, 0, batch.firstInstance)
  }

  private renderInstancedStrokedPath(
    passEncoder: RenderCommandEncoder | null,
    batch: InstancedStrokedPath,
    renderIndex: number,
  ): void {
    if (
      !passEncoder
      || !this.device
      || !this.perObjectUniformBuffer
      || !this.perObjectBindGroup
      || batch.count === 0
    ) return
    if (batch.firstInstance + batch.count > batch.layer.segments.count) {
      throw new RangeError(
        `InstancedStrokedPath draw range [${batch.firstInstance}, ${batch.firstInstance + batch.count}) exceeds segment count ${batch.layer.segments.count}`,
      )
    }
    if (batch.layer.styles.count === 0) {
      throw new Error("InstancedStrokedPath requires at least one live style")
    }
    batch.layer.validatePackedRecords()
    this.validateStrokedPathStorageLimits(batch)

    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE
    const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0
    passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])

    const buffers = this.getOrCreateGeometryBuffers(batch.geometry)
    if (
      !buffers.indexBuffer
      || !buffers.strokedPathStyleRecordBuffer
      || !buffers.strokedPathSegmentRecordBuffer
      || !buffers.strokedPathSegmentOrderBuffer
    ) {
      throw new Error("InstancedStrokedPath GPU buffers are incomplete")
    }
    passEncoder.setBindGroup(2, this.getStrokedPathInstanceBindGroup(batch.geometry, buffers))
    passEncoder.setVertexBuffer(0, buffers.positionBuffer)
    const index = batch.geometry.index
    if (index === null) throw new Error("InstancedStrokedPath unit quad requires an index")
    passEncoder.setIndexBuffer(
      buffers.indexBuffer,
      index.array instanceof Uint32Array ? "uint32" : "uint16",
    )
    passEncoder.drawIndexed(index.count, batch.count, 0, 0, batch.firstInstance)
  }

  private validateStrokedPathStorageLimits(batch: InstancedStrokedPath): void {
    const limits = this.device?.limits
    if (limits === undefined) return
    const styleBytes = batch.layer.styles.recordAttribute.array.byteLength
    const segmentBytes = batch.layer.segments.recordAttribute.array.byteLength
    const orderBytes = batch.layer.segments.orderAttribute.array.byteLength
    const cached = this.strokedPathStorageValidationCache.get(batch.layer)
    if (
      cached?.styleBytes === styleBytes
      && cached.segmentBytes === segmentBytes
      && cached.orderBytes === orderBytes
    ) return
    const maxStorageBytes = Math.min(limits.maxStorageBufferBindingSize, limits.maxBufferSize)
    this.validateStrokedPathStorageResource("style records", styleBytes, maxStorageBytes)
    this.validateStrokedPathStorageResource("segment records", segmentBytes, maxStorageBytes)
    this.validateStrokedPathStorageResource("segment order", orderBytes, maxStorageBytes)
    this.strokedPathStorageValidationCache.set(batch.layer, {
      styleBytes,
      segmentBytes,
      orderBytes,
    })
  }

  private validateStrokedPathStorageResource(
    label: string,
    byteLength: number,
    maxStorageBytes: number,
  ): void {
    if (byteLength > maxStorageBytes) {
      throw new RangeError(
        `InstancedStrokedPath ${label} require ${byteLength} bytes, device limit is ${maxStorageBytes}`,
      )
    }
  }

  private renderLines(
    passEncoder: RenderCommandEncoder | null,
    lines: LineSegments,
    renderIndex: number,
  ): void {
    if (!this.device || !this.perObjectUniformBuffer || !this.perObjectBindGroup) return

    const material = lines.material
    const isLineBasic = material instanceof LineBasicMaterial
    const isLineGlow = material instanceof LineGlowMaterial

    if (!(isLineBasic || isLineGlow) || !material.visible) return

    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE

    if (passEncoder) {
      const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0
      passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])
      const buffers = this.getOrCreateGeometryBuffers(lines.geometry)
      const colorBuffer = this.getOrCreateDefaultLineColorBuffer(lines.geometry, buffers)

      passEncoder.setVertexBuffer(0, buffers.positionBuffer)
      passEncoder.setVertexBuffer(1, colorBuffer)
      passEncoder.draw(lines.geometry.attributes.position!.count)
    }
  }

  private renderInstancedLines(
    passEncoder: RenderCommandEncoder | null,
    lines: WireframeInstancedMesh,
    renderIndex: number,
  ): void {
    if (!this.device || !this.perObjectUniformBuffer || !this.perObjectBindGroup) return

    // Проверяем видимость
    if (!lines.visible) return

    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE

    if (passEncoder) {
      const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0
      passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])
      const buffers = this.getOrCreateGeometryBuffers(lines.geometry)
      const colorBuffer = this.getOrCreateDefaultLineColorBuffer(lines.geometry, buffers)

      passEncoder.setVertexBuffer(0, buffers.positionBuffer)
      passEncoder.setVertexBuffer(1, colorBuffer)
      if (buffers.instanceBuffer) {
        passEncoder.setVertexBuffer(2, buffers.instanceBuffer)
      }
      passEncoder.draw(lines.geometry.attributes.position!.count, lines.count)
    }
  }

  private renderTextPass(
    passEncoder: RenderCommandEncoder | null,
    text: Text,
    renderIndex: number,
    isStencil: boolean,
  ): void {
    if (!this.device || !this.perObjectUniformBuffer || !this.perObjectBindGroup) return
    const geometry = isStencil ? text.stencilGeometry : text.coverGeometry
    if (!geometry.index) return

    const dynamicOffset = renderIndex * PER_OBJECT_UNIFORM_SIZE

    if (passEncoder) {
      const boneMatricesOffset = this.boneDynamicOffsets[renderIndex] ?? 0
      passEncoder.setBindGroup(1, this.perObjectBindGroup, [dynamicOffset, boneMatricesOffset])
      const {positionBuffer, indexBuffer} = this.getOrCreateGeometryBuffers(geometry)

      passEncoder.setVertexBuffer(0, positionBuffer)
      const indexFormat = geometry.index.array instanceof Uint32Array ? "uint32" : "uint16"
      passEncoder.setIndexBuffer(indexBuffer!, indexFormat)
      passEncoder.drawIndexed(geometry.index.count)
    }
  }

  /**
   * Окончательно освобождает принадлежащие Renderer ресурсы. Same-Experience render/HMR
   * этот метод не вызывает. Borrowed device не уничтожается; owned device создаётся init.
   */
  public dispose(): void {
    this.frameInputState.invalidate(true)
    this.backdropInputStates.length = 0
    this.backdropFrame = undefined
    this.disposed = true
    if (this.capacityTrimTimer !== null) clearTimeout(this.capacityTrimTimer)
    this.capacityTrimTimer = null
    this.unsubscribeTextEviction?.()
    this.unsubscribeTextEviction = null
    for (const scope of this.imageSizeScopes.values()) scope.release()
    this.imageSizeScopes.clear()
    for (const pending of this.transientImageSizes.values()) {
      pending.lease.release()
      pending.callbacks.clear()
    }
    this.transientImageSizes.clear()
    for (const current of this.imageMaterialLeases.values()) current.lease.release()
    this.imageMaterialLeases.clear()
    this.clearRenderBundleCaches()
    const buffers = new Set<GPUBuffer>()
    for (const value of [this.perObjectUniformBuffer, this.boneMatricesBuffer, this.presentationClipBuffer]) if (value !== null) buffers.add(value)
    for (const geometry of this.geometryCache.values()) for (const buffer of Object.values(geometry)) if (buffer !== undefined) buffers.add(buffer)
    for (const view of this.viewUniformResources) {
      buffers.add(view.globalUniformBuffer)
      buffers.add(view.sceneUniformBuffer)
      buffers.add(view.backgroundUniformBuffer)
    }
    for (const buffer of buffers) buffer.destroy()
    this.geometryCache.clear()
    this.geometryAttributeSources = new WeakMap()
    this.roundedRectInstanceBindGroupCache.clear()
    this.strokedPathInstanceBindGroupCache.clear()
    this.viewUniformResources.length = 0
    this.viewProjectionMatrices.length = 0
    this.compositionFrustums.length = 0
    this.backdropFilter?.dispose()
    this.backdropFilter = null
    this.backdropPipeline = null
    this.backdropAlphaPipeline = null
    destroyGlassTargets(this.glassTargets)
    this.glassTargets = null
    const textures = new Set<GPUTexture>()
    for (const value of [this.depthTexture, this.multisampleTexture, this.presentedFrameTexture]) if (value !== null) textures.add(value)
    for (const target of this.displayRasterTargets.values()) {
      destroyGlassTargets(target.glassTargets)
      textures.add(target.texture)
      textures.add(target.multisample)
      textures.add(target.depth)
    }
    for (const texture of textures) texture.destroy()
    this.displayRasterTargets.clear()
    const context = this.context
    const device = this.ownedDevice
    if (context !== null && device !== null) {
      const configuration = typeof context.getConfiguration === "function" ? context.getConfiguration() : undefined
      if (configuration?.device === device || configuration === undefined && canvasConfigurationOwners.get(context) === device) context.unconfigure()
      if (canvasConfigurationOwners.get(context) === device) canvasConfigurationOwners.delete(context)
    }
    this.ownedDevice = null
    if (device !== null) TextureLoader.disposeDevice(device)
    device?.destroy()
    this.device = null
    this.context = null
    this.canvas = null
    this.presentationFormat = null
    this.perObjectUniformBuffer = null
    this.boneMatricesBuffer = null
    this.presentationClipBuffer = null
    this.perObjectBindGroup = null
    this.perObjectDataCPU = null
    this.boneMatricesDataCPU = null
    this.boneDynamicOffsets = new Uint32Array(0)
    this.perObjectCapacity = 0
    this.boneMatricesCapacity = 0
    this.presentationClipCapacity = 0
    this.presentationClipRanges = new Map()
    this.depthTexture = null
    this.depthTextureView = null
    this.multisampleTexture = null
    this.multisampleTextureView = null
    this.presentedFrameTexture = null
    this.hasPresentedFrame = false
    this.globalBindGroupLayout = null
    this.backgroundBindGroupLayout = null
    this.backgroundPipeline = null
    this.basicMeshPipeline = null
    this.glassMeshPipeline = null
    this.glassCompositePipeline = null
    this.glassCompositeLayout = null
    this.glassDepthLayout = null
    this.thinFilmMeshPipeline = null
    this.holographicMeshPipeline = null
    this.staticMeshPipeline = null
    this.instancedMeshPipeline = null
    this.skinnedMeshPipeline = null
    this.instancedSkinnedMeshPipeline = null
    this.instanceBonesBindGroupLayout = null
    this.instanceBonesBindGroups = new WeakMap()
    this.linePipeline = null
    this.lineOverlayPipeline = null
    this.lineSilhouettePipeline = null
    this.lineSceneDepthPipeline = null
    this.lineSceneColorPipeline = null
    this.instancedLinePipeline = null
    this.textStencilPipeline = null
    this.textCoverPipeline = null
    this.textDepthCoverPipeline = null
    this.imagePipeline = null
    this.externalImagePipeline = null
    this.roundedPipeline = null
    this.uiBasicMeshPipeline = null
    this.uiImagePipeline = null
    this.uiExternalImagePipeline = null
    this.uiRoundedPipeline = null
    this.uiInstancedRoundedRectPipeline = null
    this.uiInstancedMulticolorRoundedRectPipeline = null
    this.uiInstancedStrokedPathPipeline = null
    this.radialBackdropPipeline = null
    this.uiRadialBackdropPipeline = null
    this.colorPickerPipeline = null
    this.uiColorPickerPipeline = null
    this.imageBindGroupLayout = null
    this.externalImageBindGroupLayout = null
    this.roundedRectInstanceBindGroupLayout = null
    this.strokedPathInstanceBindGroupLayout = null
    this.perObjectBindGroupLayout = null
    this.imageSampler = null
    this.displaySampler = null
    this.imageBindGroupCache = new WeakMap()
  }

  private updateTextures(): void {
    if (!this.device || !this.canvas || !this.presentationFormat) return

    const needsResize =
      !this.depthTexture ||
      this.depthTexture.width !== this.canvas.width ||
      this.depthTexture.height !== this.canvas.height

    if (needsResize) {
      this.frameInputState.invalidate()
      for (const cache of this.glassRenderBundleCaches.values()) cache.clear()
      this.glassRenderBundleCaches.clear()
      destroyGlassTargets(this.glassTargets)
      this.glassTargets = null
      this.depthTextureView = null
      this.multisampleTextureView = null
      if (this.depthTexture) this.depthTexture.destroy()
      if (this.multisampleTexture) this.multisampleTexture.destroy()
      if (this.presentedFrameTexture) this.presentedFrameTexture.destroy()
      this.hasPresentedFrame = false

      const size = {width: this.canvas.width, height: this.canvas.height}

      this.depthTexture = this.device.createTexture({
        size,
        format: "depth24plus-stencil8",
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        sampleCount: this.sampleCount,
      })

      this.multisampleTexture = this.device.createTexture({
        size,
        format: this.presentationFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        sampleCount: this.sampleCount,
      })
      // These attachments outlive a frame. Reusing their views avoids two
      // short-lived WebGPU wrappers per presentation and prevents external
      // inspectors from accumulating them in long animated sessions.
      this.depthTextureView = this.depthTexture.createView()
      this.multisampleTextureView = this.multisampleTexture.createView()

      this.presentedFrameTexture = this.device.createTexture({
        size,
        format: this.presentationFormat,
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
      })
    }
  }
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(1, Math.max(0, value))
}

function validateRoundedBorderUpload(material: RoundedRectMaterial): Readonly<{
  widths: readonly [number, number, number, number]
  uniformWidth: number
}> {
  const widths = material.borderWidths
  if (!Array.isArray(widths) || widths.length !== 4) {
    throw new TypeError("RoundedRectMaterial.borderWidths must contain top/right/bottom/left")
  }
  const [top, right, bottom, left] = widths
  if ([top, right, bottom, left].some(width => !Number.isFinite(width) || width < 0)) {
    throw new RangeError("RoundedRectMaterial.borderWidths must be finite and non-negative")
  }
  const uniform = top === right && top === bottom && top === left
  return Object.freeze({
    widths: Object.freeze([top, right, bottom, left] as const),
    uniformWidth: uniform ? top : 0,
  })
}

function colorPickerModeCode(mode: ColorPickerMaterial["mode"]): number {
  if (mode === "value") return 1
  if (mode === "alpha") return 2
  if (mode === "swatch") return 3
  return 0
}

async function withWebGpuInitTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | null = null
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error(`${label} init timed out after ${WEBGPU_INIT_TIMEOUT_MS}ms`)), WEBGPU_INIT_TIMEOUT_MS)
      }),
    ])
  } finally {
    if (timeout !== null) clearTimeout(timeout)
  }
}

function isRadialBackdropMaterial(material: unknown): material is RadialBackdropMaterial {
  return (material as RadialBackdropMaterial | undefined)?.isRadialBackdropMaterial === true
}
