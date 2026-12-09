/**
Живое дерево владеет топологией и ревизиями, наблюдает за переданными параметрами
и сохраняет неизменяемые снимки. Проектор получает согласованное поколение дерева.

@packageDocumentation
*/
import NodeTreeRevisionConflictError from "@zavx0z/immersive-nodes-model-tree-error-revision-conflict"
import StaleNodeTreeProjectionError from "@zavx0z/immersive-nodes-model-tree-error-stale-projection"
import type {ImmersiveNodesTree as Contract} from "./contract"
import type {
  Frame,
  GraphScope,
  Link,
  Node,
  NodeGroup,
  NodeJsonValue,
  NodeTemplate,
  NodeTreeChange,
  NodeTreeDefinition,
  NodeTreeDelta,
  NodeTreeDocument,
  NodeTreeGenerationNode,
  NodeTreeGenerationParameter,
  NodeTreeGenerationView,
  NodeTreeParameterChange,
  NodeTreeReconcileRequest,
  NodeTreeReconcileResult,
  NodeTreeSnapshot,
  NodeTreeTopologyChange,
  NodeTreeTopologyDelta,
  NodeValueType,
  ParameterReference,
} from "./contract/model"
import type {
  NodeTreeProjectionRequest,
  NodeTreeProjector,
  PriorNodeTreeProjection,
} from "./contract/projection"
import {
  cancelNodeTreePolicy,
  consumeNodeTreePolicy,
  stageNodeTreePolicy,
  type InternalNodeTreePolicy,
} from "./src/policy"
import {
  createFoundationAppendPolicy,
  diffNodeTreeDefinitions,
  sameFoundationDefinitions,
  validateFoundationDefinition,
} from "./src/foundation"
import {
  captureGenerationParameter,
  documentFromDefinition,
  emptyTopologyDelta,
  indexParameters,
  isLaterProjection,
  ownAndValidateDefinition,
  parameterKey,
  parseParameterKey,
  requirePreservedParameterIdentity,
  requireRevision,
  sameDefinition,
  singleAppendedNode,
  snapshotFromGeneration,
} from "./src/topology"

export type {ImmersiveNodesTree} from "./contract"

const freeze = Object.freeze
const MAX_GENERATION_CAPTURE_ATTEMPTS = 25

type CompletedProjection = Readonly<{
  revision: number
  topologyRevision: number
  projection: unknown
}>

type ProjectionCacheEntry = {
  completed?: CompletedProjection
  pending: Map<string, Promise<unknown>>
}

type ParameterSubscription<TParameter extends ParameterReference> = Readonly<{
  key: string
  parameter: TParameter
  unsubscribe: () => void
}>

type NodeTreePublication = Readonly<{
  change: NodeTreeChange
  delta: NodeTreeDelta
}>

/** Хранит топологию, живые параметры, ревизии и кэш проекций одного дерева. */
export default class NodeTree<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> implements Contract.Output<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata> {
  #scopes: readonly GraphScope[]
  #groups: readonly NodeGroup[]
  #templates: readonly NodeTemplate[]
  #frames: readonly Frame<TFrameMetadata>[]
  #nodes: readonly Node<TParameter, TNodeMetadata, TSocketMetadata>[]
  #links: readonly Link<TLinkMetadata>[]
  #parameters: Map<string, TParameter>
  #parameterSubscriptions: Map<string, ParameterSubscription<TParameter>>
  readonly #orphanedParameterSubscriptions = new Set<ParameterSubscription<TParameter>>()
  readonly #listeners = new Set<(change: NodeTreeChange) => void>()
  readonly #deltaListeners = new Set<(delta: NodeTreeDelta) => void>()
  readonly #publicationQueue: NodeTreePublication[] = []
  #deliveringPublications = false
  #projectionCache = new WeakMap<object, Map<string, ProjectionCacheEntry>>()
  #revision = 0
  #topologyRevision = 0
  #externalSnapshot: NodeTreeSnapshot<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > | null = null
  #disposed = false
  readonly #policy: InternalNodeTreePolicy | undefined

  constructor(
    definition: Contract.Input<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>[0],
  ) {
    this.#policy = consumeNodeTreePolicy(definition)
    const owned = ownAndValidateDefinition(definition, this.#policy)
    this.#scopes = owned.scopes
    this.#groups = owned.groups
    this.#templates = owned.templates
    this.#frames = owned.frames
    this.#nodes = owned.nodes
    this.#links = owned.links
    this.#parameters = indexParameters(owned.nodes)
    this.#parameterSubscriptions = this.#prepareParameterSubscriptions(this.#parameters)
  }

  /** Создаёт дерево с проверкой типов, связей, шаблонов и последующих изменений. */
  static create<
    TParameter extends ParameterReference = ParameterReference,
    TFrameMetadata extends NodeJsonValue = NodeJsonValue,
    TNodeMetadata extends NodeJsonValue = NodeJsonValue,
    TSocketMetadata extends NodeJsonValue = NodeJsonValue,
    TLinkMetadata extends NodeJsonValue = NodeJsonValue,
  >(
    definition: Contract.Input<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>[0],
    options: Readonly<{
      cyclePolicy?: "allow" | "acyclic"
      compatibleSocketTypes?(source: NodeValueType, target: NodeValueType): boolean
      validateParameterValue?(valueType: NodeValueType, value: NodeJsonValue): boolean
    }> = {},
  ): NodeTree<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata> {
    const cyclePolicy = options.cyclePolicy ?? "allow"
    if (cyclePolicy !== "allow" && cyclePolicy !== "acyclic") {
      throw new TypeError(`Unknown NodeTree cycle policy: ${cyclePolicy}`)
    }
    const policy = Object.freeze({
      cyclePolicy,
      ...(options.compatibleSocketTypes === undefined ? {} : {
        compatibleSocketTypes: options.compatibleSocketTypes,
      }),
      ...(options.validateParameterValue === undefined ? {} : {
        validateParameterValue: options.validateParameterValue,
      }),
    }) satisfies typeof options
    const validation = Object.freeze({
      validate(candidate: NodeTreeDefinition): void {
        validateFoundationDefinition(candidate, policy)
      },
      delta: diffNodeTreeDefinitions,
      same: sameFoundationDefinitions,
      ...createFoundationAppendPolicy(),
      ...(policy.validateParameterValue === undefined ? {} : {
        validateParameterValue: policy.validateParameterValue,
      }),
    }) satisfies InternalNodeTreePolicy
    stageNodeTreePolicy(definition, validation)
    try {
      const tree = new FoundationNodeTree(definition, validation)
      validation.reconciled?.(tree.definition())
      return tree
    } finally {
      cancelNodeTreePolicy(definition)
    }
  }

  get revision(): number {
    return this.#revision
  }

  get topologyRevision(): number {
    return this.#topologyRevision
  }

  get frames(): readonly Frame<TFrameMetadata>[] {
    return this.#frames
  }

  get scopes(): readonly GraphScope[] {
    return this.#scopes
  }

  get groups(): readonly NodeGroup[] {
    return this.#groups
  }

  get templates(): readonly NodeTemplate[] {
    return this.#templates
  }

  get nodes(): readonly Node<TParameter, TNodeMetadata, TSocketMetadata>[] {
    return this.#nodes
  }

  get links(): readonly Link<TLinkMetadata>[] {
    return this.#links
  }

  /** Возвращает неизменяемую топологию с исходными экземплярами параметров. */
  definition(): NodeTreeDefinition<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    return freeze({
      ...(this.#scopes.length === 0 ? {} : {scopes: this.#scopes}),
      ...(this.#groups.length === 0 ? {} : {groups: this.#groups}),
      ...(this.#templates.length === 0 ? {} : {templates: this.#templates}),
      frames: this.#frames,
      nodes: this.#nodes,
      links: this.#links,
    })
  }

  /** Возвращает переносимый документ без методов и ревизий. */
  document(): NodeTreeDocument<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    return this.#readRevisionFenced(() => documentFromDefinition(this.definition()))
  }

  parameter(nodeId: string, parameterId: string): TParameter {
    const parameter = this.#parameters.get(parameterKey(nodeId, parameterId))
    if (parameter === undefined) throw new Error(`Unknown Parameter: ${nodeId}/${parameterId}`)
    return parameter
  }

  subscribe(listener: (change: NodeTreeChange) => void): () => void {
    this.#listeners.add(listener)
    let subscribed = true
    return () => {
      if (!subscribed) return
      subscribed = false
      this.#listeners.delete(listener)
    }
  }

  /** Подписывает на адресные изменения дерева. */
  subscribeDelta(listener: (delta: NodeTreeDelta) => void): () => void {
    this.#deltaListeners.add(listener)
    let subscribed = true
    return () => {
      if (!subscribed) return
      subscribed = false
      this.#deltaListeners.delete(listener)
    }
  }

  reconcile(
    request: NodeTreeReconcileRequest<
      TParameter,
      TFrameMetadata,
      TNodeMetadata,
      TSocketMetadata,
      TLinkMetadata
    >,
  ): NodeTreeReconcileResult {
    this.#requireReconcileRevision(request.expectedRevision)

    const owned = ownAndValidateDefinition(request.definition, this.#policy)
    const nextParameters = indexParameters(owned.nodes)
    requirePreservedParameterIdentity(this.#parameters, nextParameters)
    if (sameDefinition(this.definition(), owned, this.#policy)) {
      return freeze({
        changed: false,
        revision: this.#revision,
        topologyRevision: this.#topologyRevision,
      })
    }
    const delta = this.#policy?.delta(
      this.definition(),
      owned,
      this.#revision + 1,
      this.#topologyRevision + 1,
    ) ?? emptyTopologyDelta(this.#revision + 1, this.#topologyRevision + 1)

    const preparedSubscriptions = new Map<string, ParameterSubscription<TParameter>>()
    try {
      for (const [key, parameter] of nextParameters) {
        const current = this.#parameterSubscriptions.get(key)
        if (current?.parameter === parameter) {
          preparedSubscriptions.set(key, current)
          continue
        }
        preparedSubscriptions.set(key, this.#subscribeParameter(key, parameter))
      }
    } catch (error) {
      throw this.#rollbackPreparedSubscriptions(
        preparedSubscriptions,
        this.#parameterSubscriptions,
        error,
      )
    }

    try {
      this.#requireExpectedRevision(request.expectedRevision)
    } catch (error) {
      throw this.#rollbackPreparedSubscriptions(
        preparedSubscriptions,
        this.#parameterSubscriptions,
        error,
      )
    }

    const removedSubscriptions = [...this.#parameterSubscriptions]
      .filter(([key, subscription]) => preparedSubscriptions.get(key) !== subscription)
      .map(([, subscription]) => subscription)

    this.#scopes = owned.scopes
    this.#groups = owned.groups
    this.#templates = owned.templates
    this.#frames = owned.frames
    this.#nodes = owned.nodes
    this.#links = owned.links
    this.#parameters = nextParameters
    this.#parameterSubscriptions = preparedSubscriptions
    this.#policy?.reconciled?.(this.definition())
    return this.#finishTopologyCommit(delta, removedSubscriptions)
  }

  protected commitAppend(
    expectedRevision: number,
    node: Node<TParameter, TNodeMetadata, TSocketMetadata>,
    delta: NodeTreeTopologyDelta,
    committed: () => void,
  ): NodeTreeReconcileResult {
    this.#requireReconcileRevision(expectedRevision)
    const subscriptions = new Map<string, ParameterSubscription<TParameter>>()
    try {
      for (const parameter of node.parameters ?? []) {
        const key = parameterKey(node.id, parameter.id)
        subscriptions.set(key, this.#subscribeParameter(key, parameter))
      }
      this.#requireExpectedRevision(expectedRevision)
    } catch (error) {
      throw this.#rollbackPreparedSubscriptions(subscriptions, this.#parameterSubscriptions, error)
    }
    this.#nodes = freeze(this.#nodes.concat(node))
    for (const parameter of node.parameters ?? []) {
      const key = parameterKey(node.id, parameter.id)
      this.#parameters.set(key, parameter)
      this.#parameterSubscriptions.set(key, subscriptions.get(key)!)
    }
    committed()
    return this.#finishTopologyCommit(delta, [])
  }

  #finishTopologyCommit(
    delta: NodeTreeTopologyDelta,
    removedSubscriptions: readonly ParameterSubscription<TParameter>[],
  ): NodeTreeReconcileResult {
    this.#revision = delta.revision
    this.#topologyRevision = delta.topologyRevision
    this.#externalSnapshot = null
    const result = freeze({
      changed: true,
      revision: this.#revision,
      topologyRevision: this.#topologyRevision,
    })
    const errors: unknown[] = []
    for (const subscription of removedSubscriptions) {
      try { subscription.unsubscribe() } catch (error) {
        this.#orphanedParameterSubscriptions.add(subscription)
        errors.push(error)
      }
    }
    const change: NodeTreeTopologyChange = freeze({
      kind: "topology",
      revision: result.revision,
      topologyRevision: result.topologyRevision,
    })
    errors.push(...this.#publish(change, delta))
    if (errors.length > 0) throw new AggregateError(errors, "NodeTree topology listener failure")
    return result
  }

  snapshot(): NodeTreeSnapshot<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    return snapshotFromGeneration(this.#captureGeneration())
  }

  /** Сохраняет ссылку на снимок до следующей зафиксированной ревизии. */
  getSnapshot(): NodeTreeSnapshot<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    this.#externalSnapshot ??= this.snapshot()
    return this.#externalSnapshot
  }

  toJSON(): NodeTreeSnapshot<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    return this.snapshot()
  }

  project<TContext, TProjection>(
    projector: NodeTreeProjector<
      NodeTreeGenerationView<
        TParameter,
        TFrameMetadata,
        TNodeMetadata,
        TSocketMetadata,
        TLinkMetadata
      >,
      NodeTreeSnapshot<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>,
      TContext,
      TProjection
    >,
    request: NodeTreeProjectionRequest<TContext>,
  ): Promise<TProjection> {
    if (typeof projector !== "object" || projector === null || typeof projector.project !== "function") {
      return Promise.reject(new TypeError("NodeTree projector must provide project()"))
    }
    if (request.cacheKey.trim().length === 0) {
      return Promise.reject(new Error("NodeTree projection cacheKey must be non-empty"))
    }

    let contexts = this.#projectionCache.get(projector)
    if (contexts === undefined) {
      contexts = new Map()
      this.#projectionCache.set(projector, contexts)
    }
    let cache = contexts.get(request.cacheKey)
    if (cache === undefined) {
      cache = {pending: new Map()}
      contexts.set(request.cacheKey, cache)
    }
    if (cache.completed?.revision === this.#revision &&
      cache.completed.topologyRevision === this.#topologyRevision) {
      return Promise.resolve(cache.completed.projection as TProjection)
    }

    const generation = this.#captureGeneration()
    const sourceRevision = generation.revision
    const sourceTopologyRevision = generation.topologyRevision
    const generationKey = `${sourceTopologyRevision}:${sourceRevision}`
    const pending = cache.pending.get(generationKey)
    if (pending !== undefined) return pending as Promise<TProjection>

    const previous = cache.completed === undefined ? undefined : freeze({
      revision: cache.completed.revision,
      topologyRevision: cache.completed.topologyRevision,
      projection: cache.completed.projection as TProjection,
    }) satisfies PriorNodeTreeProjection<TProjection>
    const snapshot = snapshotFromGeneration(generation)
    const promise = Promise.resolve().then(() => projector.project({
      tree: generation,
      snapshot,
      context: request.context,
      ...(previous === undefined ? {} : {previous}),
    })).then((projection) => {
      cache!.pending.delete(generationKey)
      if (this.#revision !== sourceRevision || this.#topologyRevision !== sourceTopologyRevision) {
        throw new StaleNodeTreeProjectionError(sourceRevision, this.#revision)
      }
      const completed = cache!.completed
      if (completed === undefined || isLaterProjection(
        sourceRevision,
        sourceTopologyRevision,
        completed.revision,
        completed.topologyRevision,
      )) {
        cache!.completed = freeze({
          revision: sourceRevision,
          topologyRevision: sourceTopologyRevision,
          projection,
        })
      }
      return projection
    }, (error: unknown) => {
      cache!.pending.delete(generationKey)
      throw error
    })
    cache.pending.set(generationKey, promise)
    return promise
  }

  clearProjectionCache(): void {
    this.#projectionCache = new WeakMap()
  }

  dispose(): void {
    this.#disposed = true
    this.#listeners.clear()
    this.#deltaListeners.clear()
    this.clearProjectionCache()
    const errors: unknown[] = []
    for (const [key, subscription] of [...this.#parameterSubscriptions]) {
      try {
        subscription.unsubscribe()
        if (this.#parameterSubscriptions.get(key) === subscription) {
          this.#parameterSubscriptions.delete(key)
        }
      } catch (error) {
        errors.push(error)
      }
    }
    for (const subscription of [...this.#orphanedParameterSubscriptions]) {
      try {
        subscription.unsubscribe()
        this.#orphanedParameterSubscriptions.delete(subscription)
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, "NodeTree disposal cleanup failure")
    }
  }

  #captureGeneration(): NodeTreeGenerationView<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    return this.#readRevisionFenced((revision, topologyRevision) =>
      this.#captureGenerationAttempt(revision, topologyRevision))
  }

  #captureGenerationAttempt(
    revision: number,
    topologyRevision: number,
  ): NodeTreeGenerationView<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  > {
    const parameters = new Map<string, NodeTreeGenerationParameter<TParameter>>()
    const nodes = freeze(this.#nodes.map((node): NodeTreeGenerationNode<
      TParameter,
      TNodeMetadata,
      TSocketMetadata
    > => {
      const generationParameters = freeze((node.parameters ?? []).map((parameter) => {
        const captured = captureGenerationParameter(parameter, node.id)
        parameters.set(parameterKey(node.id, parameter.id), captured)
        return captured
      }))
      return freeze({
        id: node.id,
        ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
        ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
        ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
        ...(node.instance === undefined ? {} : {instance: node.instance}),
        parameters: generationParameters,
        sockets: node.sockets ?? freeze([]),
        ...(node.metadata === undefined ? {} : {metadata: node.metadata}),
      })
    }))
    return freeze({
      revision,
      topologyRevision,
      ...(this.#scopes.length === 0 ? {} : {scopes: this.#scopes}),
      ...(this.#groups.length === 0 ? {} : {groups: this.#groups}),
      ...(this.#templates.length === 0 ? {} : {templates: this.#templates}),
      frames: this.#frames,
      nodes,
      links: this.#links,
      parameter(nodeId: string, parameterId: string): NodeTreeGenerationParameter<TParameter> {
        const parameter = parameters.get(parameterKey(nodeId, parameterId))
        if (parameter === undefined) throw new Error(`Unknown Parameter: ${nodeId}/${parameterId}`)
        return parameter
      },
    })
  }

  #readRevisionFenced<Result>(
    read: (revision: number, topologyRevision: number) => Result,
  ): Result {
    for (let attempt = 0; attempt < MAX_GENERATION_CAPTURE_ATTEMPTS; attempt += 1) {
      const revision = this.#revision
      const topologyRevision = this.#topologyRevision
      const result = read(revision, topologyRevision)
      if (revision === this.#revision && topologyRevision === this.#topologyRevision) return result
    }
    throw new Error("Unstable NodeTree read")
  }

  #prepareParameterSubscriptions(
    parameters: ReadonlyMap<string, TParameter>,
  ): Map<string, ParameterSubscription<TParameter>> {
    const subscriptions = new Map<string, ParameterSubscription<TParameter>>()
    try {
      for (const [key, parameter] of parameters) {
        subscriptions.set(key, this.#subscribeParameter(key, parameter))
      }
      return subscriptions
    } catch (error) {
      throw this.#rollbackPreparedSubscriptions(subscriptions, new Map(), error)
    }
  }

  #subscribeParameter(
    key: string,
    parameter: TParameter,
  ): ParameterSubscription<TParameter> {
    const [nodeId, parameterId] = parseParameterKey(key)
    let subscription: ParameterSubscription<TParameter> | undefined
    const unsubscribe = parameter.subscribe(() => {
      if (this.#disposed || subscription === undefined ||
        this.#parameterSubscriptions.get(key) !== subscription) return
      this.#revision += 1
      this.#externalSnapshot = null
      const change: NodeTreeParameterChange = freeze({
        kind: "parameter",
        revision: this.#revision,
        topologyRevision: this.#topologyRevision,
        nodeId,
        parameterId,
        parameterRevision: parameter.revision,
      })
      const errors = this.#publish(change, change)
      if (errors.length > 0) {
        throw new AggregateError(errors, `NodeTree Parameter listener failure: ${nodeId}/${parameterId}`)
      }
    })
    subscription = freeze({key, parameter, unsubscribe})
    return subscription
  }

  #publish(change: NodeTreeChange, delta: NodeTreeDelta): unknown[] {
    this.#publicationQueue.push({change, delta})
    if (this.#deliveringPublications) return []
    this.#deliveringPublications = true
    const errors: unknown[] = []
    try {
      for (let index = 0; index < this.#publicationQueue.length; index += 1) {
        const publication = this.#publicationQueue[index]!
        for (const listener of [...this.#deltaListeners]) {
          try {
            listener(publication.delta)
          } catch (error) {
            errors.push(error)
          }
        }
        for (const listener of [...this.#listeners]) {
          try {
            listener(publication.change)
          } catch (error) {
            errors.push(error)
          }
        }
      }
    } finally {
      this.#publicationQueue.length = 0
      this.#deliveringPublications = false
    }
    return errors
  }

  #rollbackPreparedSubscriptions(
    prepared: ReadonlyMap<string, ParameterSubscription<TParameter>>,
    retained: ReadonlyMap<string, ParameterSubscription<TParameter>>,
    cause: unknown,
  ): unknown {
    const errors: unknown[] = [cause]
    for (const [key, subscription] of prepared) {
      if (retained.get(key) === subscription) continue
      try {
        subscription.unsubscribe()
      } catch (error) {
        this.#orphanedParameterSubscriptions.add(subscription)
        errors.push(error)
      }
    }
    return errors.length === 1
      ? cause
      : new AggregateError(errors, "NodeTree subscription rollback failure")
  }

  #requireExpectedRevision(expectedRevision: number): void {
    if (this.#revision !== expectedRevision) {
      throw new NodeTreeRevisionConflictError(expectedRevision, this.#revision)
    }
  }

  #requireReconcileRevision(expectedRevision: number): void {
    if (this.#disposed) throw new Error("NodeTree is disposed")
    requireRevision(expectedRevision)
    this.#requireExpectedRevision(expectedRevision)
  }
}

/** Строгое дерево сохраняет политику проверки и быстрого добавления ноды. */
class FoundationNodeTree<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> extends NodeTree<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata> {
  readonly #foundationPolicy: InternalNodeTreePolicy

  constructor(
    definition: NodeTreeDefinition<
      TParameter,
      TFrameMetadata,
      TNodeMetadata,
      TSocketMetadata,
      TLinkMetadata
    >,
    policy: InternalNodeTreePolicy,
  ) {
    super(definition)
    this.#foundationPolicy = policy
  }

  override reconcile(
    request: NodeTreeReconcileRequest<
      TParameter,
      TFrameMetadata,
      TNodeMetadata,
      TSocketMetadata,
      TLinkMetadata
    >,
  ): NodeTreeReconcileResult {
    const current = this.definition()
    const source = singleAppendedNode(current, request.definition)
    if (source === null || this.#foundationPolicy.append === undefined) return super.reconcile(request)
    const candidate = ownAndValidateDefinition({
      ...(current.scopes === undefined ? {} : {scopes: current.scopes}),
      ...(current.groups === undefined ? {} : {groups: current.groups}),
      ...(current.templates === undefined ? {} : {templates: current.templates}),
      frames: current.frames ?? [],
      nodes: [source],
      links: [],
    }, this.#foundationPolicy)
    const node = candidate.nodes[0] as Node<TParameter, TNodeMetadata, TSocketMetadata>
    const plan = this.#foundationPolicy.append(
      current,
      node,
      this.revision + 1,
      this.topologyRevision + 1,
    )
    return this.commitAppend(request.expectedRevision, node, plan.delta, plan.committed)
  }
}
