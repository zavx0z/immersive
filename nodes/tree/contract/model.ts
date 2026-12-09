import type {ImmersiveTechJsonValueOwn} from "@zavx0z/immersive-tech-json-value-own"
import type {ImmersiveNodesModelParameterValueType} from "@zavx0z/immersive-nodes-model-parameter-value-type"
import type {ImmersiveNodesModelParameterStore} from "@zavx0z/immersive-nodes-model-parameter-store"

/** Неизменяемые JSON-данные графа. */
export type NodeJsonValue = ImmersiveTechJsonValueOwn.Input[0]

/** Переносимая идентичность типа параметра или сокета. */
export type NodeValueType = ImmersiveNodesModelParameterValueType.Output

/** Снимок значения и представления одного параметра. */
export type ParameterSnapshot<T extends NodeJsonValue = NodeJsonValue, TPresentation extends NodeJsonValue = NodeJsonValue> = ReturnType<ImmersiveNodesModelParameterStore.Output<T, TPresentation>["snapshot"]>

/** Заимствованная ссылка, которую дерево читает и наблюдает по подписке. */
export type ParameterReference<T extends NodeJsonValue = NodeJsonValue, TPresentation extends NodeJsonValue = NodeJsonValue> = Pick<ImmersiveNodesModelParameterStore.Output<T, TPresentation>, "id" | "revision" | "value" | "presentation" | "valueType" | "snapshot" | "subscribe">

export type Frame<TMetadata extends NodeJsonValue = NodeJsonValue> = Readonly<{
  id: string
  parentFrameId?: string
  scopeId?: string
  groupId?: string
  metadata?: TMetadata
}>

export type GraphScope<TMetadata extends NodeJsonValue = NodeJsonValue> = Readonly<{
  id: string
  kind: "graph" | "subgraph"
  parentScopeId?: string
  instance?: NodeInstanceReference
  metadata?: TMetadata
}>

export type NodeGroup<TMetadata extends NodeJsonValue = NodeJsonValue> = Readonly<{
  id: string
  scopeId?: string
  parentGroupId?: string
  metadata?: TMetadata
}>

export type NodeTemplate<TMetadata extends NodeJsonValue = NodeJsonValue> = Readonly<{
  id: string
  version: number
  kind: "node" | "graph"
  metadata?: TMetadata
}>

export type NodeInstanceReference = Readonly<{
  id: string
  templateId: string
  templateVersion: number
  localId: string
}>

export type SocketDirection = "input" | "output" | "bidirectional"
export type SocketSide = "left" | "right"

export type Socket<TMetadata extends NodeJsonValue = NodeJsonValue> = Readonly<{
  id: string
  direction: SocketDirection
  parameterId?: string
  side?: SocketSide
  valueType?: NodeValueType
  metadata?: TMetadata
}>

export type Node<
  TParameter extends ParameterReference = ParameterReference,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  id: string
  frameId?: string
  scopeId?: string
  groupId?: string
  instance?: NodeInstanceReference
  parameters?: readonly TParameter[]
  sockets?: readonly Socket<TSocketMetadata>[]
  metadata?: TNodeMetadata
}>

export type SocketEndpoint = Readonly<{
  nodeId: string
  socketId: string
}>

export type Link<TMetadata extends NodeJsonValue = NodeJsonValue> = Readonly<{
  id: string
  from: SocketEndpoint
  to: SocketEndpoint
  metadata?: TMetadata
}>

export type NodeTreeDefinition<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  scopes?: readonly GraphScope[]
  groups?: readonly NodeGroup[]
  templates?: readonly NodeTemplate[]
  frames?: readonly Frame<TFrameMetadata>[]
  nodes: readonly Node<TParameter, TNodeMetadata, TSocketMetadata>[]
  links?: readonly Link<TLinkMetadata>[]
}>

export type NodeTreeParameterSnapshot<TParameter extends ParameterReference> =
  TParameter extends ParameterReference<infer TValue, infer TPresentation>
    ? ParameterSnapshot<TValue, TPresentation>
    : ParameterSnapshot

export type NodeTreeNodeSnapshot<
  TParameter extends ParameterReference,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
> = Readonly<{
  id: string
  frameId?: string
  scopeId?: string
  groupId?: string
  instance?: NodeInstanceReference
  parameters: readonly NodeTreeParameterSnapshot<TParameter>[]
  sockets: readonly Socket<TSocketMetadata>[]
  metadata?: TNodeMetadata
}>

export type NodeTreeSnapshot<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  revision: number
  topologyRevision: number
  scopes?: readonly GraphScope[]
  groups?: readonly NodeGroup[]
  templates?: readonly NodeTemplate[]
  frames: readonly Frame<TFrameMetadata>[]
  nodes: readonly NodeTreeNodeSnapshot<TParameter, TNodeMetadata, TSocketMetadata>[]
  links: readonly Link<TLinkMetadata>[]
}>

export type Ordered<T> = Readonly<{
  order: readonly string[]
  byId: Readonly<Record<string, T>>
}>

export type NodeTreeFrameDocument<
  TMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  parentFrameId?: string
  scopeId?: string
  groupId?: string
  metadata?: TMetadata
}>

export type NodeTreeParameterDocument<TParameter extends ParameterReference> =
  TParameter extends ParameterReference<infer TValue, infer TPresentation>
    ? Readonly<{
        value: TValue
        presentation: TPresentation
        valueType?: NodeValueType
      }>
    : Readonly<{
        value: NodeJsonValue
        presentation: NodeJsonValue
        valueType?: NodeValueType
      }>

export type NodeTreeSocketDocument<
  TMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  direction: SocketDirection
  parameterId?: string
  side?: SocketSide
  valueType?: NodeValueType
  metadata?: TMetadata
}>

export type NodeTreeNodeDocument<
  TParameter extends ParameterReference = ParameterReference,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  frameId?: string
  scopeId?: string
  groupId?: string
  instance?: NodeInstanceReference
  parameters: Ordered<NodeTreeParameterDocument<TParameter>>
  sockets: Ordered<NodeTreeSocketDocument<TSocketMetadata>>
  metadata?: TNodeMetadata
}>

export type NodeTreeLinkDocument<
  TMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  from: SocketEndpoint
  to: SocketEndpoint
  metadata?: TMetadata
}>

export type LegacyNodeTreeFrameDocument<
  TMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  parentFrameId?: string
  scopeId?: never
  groupId?: never
  metadata?: TMetadata
}>

export type LegacyNodeTreeParameterDocument<TParameter extends ParameterReference> =
  Readonly<Omit<NodeTreeParameterDocument<TParameter>, "valueType"> & {valueType?: never}>

export type LegacyNodeTreeSocketDocument<
  TMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<Omit<NodeTreeSocketDocument<TMetadata>, "valueType"> & {valueType?: never}>

export type LegacyNodeTreeNodeDocument<
  TParameter extends ParameterReference = ParameterReference,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  frameId?: string
  scopeId?: never
  groupId?: never
  instance?: never
  parameters: Ordered<LegacyNodeTreeParameterDocument<TParameter>>
  sockets: Ordered<LegacyNodeTreeSocketDocument<TSocketMetadata>>
  metadata?: TNodeMetadata
}>

export type NodeTreeDocument<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  formatVersion: 1
  scopes?: never
  groups?: never
  templates?: never
  frames: Ordered<LegacyNodeTreeFrameDocument<TFrameMetadata>>
  nodes: Ordered<LegacyNodeTreeNodeDocument<TParameter, TNodeMetadata, TSocketMetadata>>
  links: Ordered<NodeTreeLinkDocument<TLinkMetadata>>
}> | Readonly<{
  formatVersion: 2
  scopes?: Ordered<GraphScopeDocument>
  groups?: Ordered<NodeGroupDocument>
  templates?: Ordered<NodeTemplateDocument>
  frames: Ordered<NodeTreeFrameDocument<TFrameMetadata>>
  nodes: Ordered<NodeTreeNodeDocument<TParameter, TNodeMetadata, TSocketMetadata>>
  links: Ordered<NodeTreeLinkDocument<TLinkMetadata>>
}>

export type GraphScopeDocument = Readonly<Omit<GraphScope, "id">>
export type NodeGroupDocument = Readonly<Omit<NodeGroup, "id">>
export type NodeTemplateDocument = Readonly<Omit<NodeTemplate, "id">>

export type NodeTreeGenerationParameter<TParameter extends ParameterReference> =
  TParameter extends ParameterReference<infer TValue, infer TPresentation>
    ? Readonly<{
        id: string
        revision: number
        value: TValue
        presentation: TPresentation
        valueType?: NodeValueType
        store: TParameter
      }>
    : Readonly<{
        id: string
        revision: number
        value: NodeJsonValue
        presentation: NodeJsonValue
        valueType?: NodeValueType
        store: TParameter
      }>

export type NodeTreeGenerationNode<
  TParameter extends ParameterReference = ParameterReference,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  id: string
  frameId?: string
  scopeId?: string
  groupId?: string
  instance?: NodeInstanceReference
  parameters: readonly NodeTreeGenerationParameter<TParameter>[]
  sockets: readonly Socket<TSocketMetadata>[]
  metadata?: TNodeMetadata
}>

export type NodeTreeGenerationView<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  revision: number
  topologyRevision: number
  scopes?: readonly GraphScope[]
  groups?: readonly NodeGroup[]
  templates?: readonly NodeTemplate[]
  frames: readonly Frame<TFrameMetadata>[]
  nodes: readonly NodeTreeGenerationNode<TParameter, TNodeMetadata, TSocketMetadata>[]
  links: readonly Link<TLinkMetadata>[]
  parameter(nodeId: string, parameterId: string): NodeTreeGenerationParameter<TParameter>
}>

export type NodeTreeParameterChange = Readonly<{
  kind: "parameter"
  revision: number
  topologyRevision: number
  nodeId: string
  parameterId: string
  parameterRevision: number
}>

export type NodeTreeTopologyChange = Readonly<{
  kind: "topology"
  revision: number
  topologyRevision: number
}>

export type NodeTreeTopLevelEntityKind = "scope" | "group" | "template" | "frame" | "node" | "link"

export type NodeTreeEntityAddress =
  | Readonly<{
      kind: NodeTreeTopLevelEntityKind
      id: string
    }>
  | Readonly<{
      kind: "parameter" | "socket"
      nodeId: string
      id: string
    }>

export type NodeTreeTopologyDelta = Readonly<{
  kind: "topology"
  revision: number
  topologyRevision: number
  added: readonly NodeTreeEntityAddress[]
  removed: readonly NodeTreeEntityAddress[]
  updated: readonly NodeTreeEntityAddress[]
}>

export type NodeTreeParameterDelta = NodeTreeParameterChange
export type NodeTreeDelta = NodeTreeTopologyDelta | NodeTreeParameterDelta

export type NodeTreeChange = NodeTreeParameterChange | NodeTreeTopologyChange

export type NodeTreeReconcileRequest<
  TParameter extends ParameterReference = ParameterReference,
  TFrameMetadata extends NodeJsonValue = NodeJsonValue,
  TNodeMetadata extends NodeJsonValue = NodeJsonValue,
  TSocketMetadata extends NodeJsonValue = NodeJsonValue,
  TLinkMetadata extends NodeJsonValue = NodeJsonValue,
> = Readonly<{
  expectedRevision: number
  definition: NodeTreeDefinition<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  >
}>

export type NodeTreeReconcileResult = Readonly<{
  changed: boolean
  revision: number
  topologyRevision: number
}>
