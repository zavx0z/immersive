import equalNodeJsonValue from "@zavx0z/immersive-tech-json-value-equal"
import ownNodeJsonValue from "@zavx0z/immersive-tech-json-value-own"
import ownNodeValueType from "@zavx0z/immersive-nodes-model-parameter-value-type"
import requireIdentifier from "@zavx0z/immersive-nodes-model-tree-identifier"
import type {InternalNodeTreePolicy} from "./policy"
import type {
  Frame,
  GraphScope,
  Link,
  Node,
  NodeGroup,
  NodeInstanceReference,
  NodeJsonValue,
  NodeTemplate,
  NodeTreeDefinition,
  NodeTreeDocument,
  NodeTreeGenerationParameter,
  NodeTreeGenerationView,
  NodeTreeParameterDocument,
  NodeTreeParameterSnapshot,
  NodeTreeSnapshot,
  NodeTreeTopologyDelta,
  Ordered,
  ParameterReference,
  Socket,
  SocketEndpoint,
} from "../contract/model"

const freeze = Object.freeze

export function captureGenerationParameter<TParameter extends ParameterReference>(
  parameter: TParameter,
  nodeId: string,
): NodeTreeGenerationParameter<TParameter> {
  const snapshot = parameter.snapshot()
  if (snapshot.id !== parameter.id) {
    throw new Error(`Parameter snapshot identity differs: ${nodeId}/${parameter.id}/${snapshot.id}`)
  }
  return freeze({
    id: parameter.id,
    revision: snapshot.revision,
    value: ownNodeJsonValue(snapshot.value, `Parameter generation value: ${nodeId}/${parameter.id}`),
    presentation: ownNodeJsonValue(
      snapshot.presentation,
      `Parameter generation presentation: ${nodeId}/${parameter.id}`,
    ),
    ...(snapshot.valueType === undefined ? {} : {valueType: snapshot.valueType}),
    store: parameter,
  }) as NodeTreeGenerationParameter<TParameter>
}

export function snapshotFromGeneration<
  TParameter extends ParameterReference,
  TFrameMetadata extends NodeJsonValue,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
  TLinkMetadata extends NodeJsonValue,
>(
  generation: NodeTreeGenerationView<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  >,
): NodeTreeSnapshot<
  TParameter,
  TFrameMetadata,
  TNodeMetadata,
  TSocketMetadata,
  TLinkMetadata
> {
  return freeze({
    revision: generation.revision,
    topologyRevision: generation.topologyRevision,
    ...(generation.scopes === undefined ? {} : {scopes: generation.scopes}),
    ...(generation.groups === undefined ? {} : {groups: generation.groups}),
    ...(generation.templates === undefined ? {} : {templates: generation.templates}),
    frames: generation.frames,
    nodes: freeze(generation.nodes.map((node) => freeze({
      id: node.id,
      ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
      ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
      ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
      ...(node.instance === undefined ? {} : {instance: node.instance}),
      parameters: freeze(node.parameters.map((parameter) => freeze({
        id: parameter.id,
        revision: parameter.revision,
        value: parameter.value,
        presentation: parameter.presentation,
        ...(parameter.valueType === undefined ? {} : {valueType: parameter.valueType}),
      }))) as readonly NodeTreeParameterSnapshot<TParameter>[],
      sockets: node.sockets,
      ...(node.metadata === undefined ? {} : {metadata: node.metadata}),
    }))),
    links: generation.links,
  })
}

export function documentFromDefinition<
  TParameter extends ParameterReference,
  TFrameMetadata extends NodeJsonValue,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
  TLinkMetadata extends NodeJsonValue,
>(
  definition: NodeTreeDefinition<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  >,
): NodeTreeDocument<
  TParameter,
  TFrameMetadata,
  TNodeMetadata,
  TSocketMetadata,
  TLinkMetadata
> {
  const scopes = definition.scopes === undefined ? undefined : ordered(definition.scopes.map((scope) => [
    scope.id,
    freeze({
      kind: scope.kind,
      ...(scope.parentScopeId === undefined ? {} : {parentScopeId: scope.parentScopeId}),
      ...(scope.instance === undefined ? {} : {instance: scope.instance}),
      ...(scope.metadata === undefined ? {} : {metadata: scope.metadata}),
    }),
  ] as const))
  const groups = definition.groups === undefined ? undefined : ordered(definition.groups.map((group) => [
    group.id,
    freeze({
      ...(group.scopeId === undefined ? {} : {scopeId: group.scopeId}),
      ...(group.parentGroupId === undefined ? {} : {parentGroupId: group.parentGroupId}),
      ...(group.metadata === undefined ? {} : {metadata: group.metadata}),
    }),
  ] as const))
  const templates = definition.templates === undefined ? undefined : ordered(definition.templates.map((template) => [
    template.id,
    freeze({
      version: template.version,
      kind: template.kind,
      ...(template.metadata === undefined ? {} : {metadata: template.metadata}),
    }),
  ] as const))
  const frames = ordered((definition.frames ?? []).map((frame) => [
    frame.id,
    freeze({
      ...(frame.parentFrameId === undefined ? {} : {parentFrameId: frame.parentFrameId}),
      ...(frame.scopeId === undefined ? {} : {scopeId: frame.scopeId}),
      ...(frame.groupId === undefined ? {} : {groupId: frame.groupId}),
      ...(frame.metadata === undefined ? {} : {metadata: frame.metadata}),
    }),
  ] as const))
  const nodes = ordered(definition.nodes.map((node) => [
    node.id,
    freeze({
      ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
      ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
      ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
      ...(node.instance === undefined ? {} : {instance: node.instance}),
      parameters: ordered((node.parameters ?? []).map((parameter) => {
        const snapshot = parameter.snapshot()
        return [parameter.id, freeze({
          value: ownNodeJsonValue(snapshot.value, `Parameter document value: ${node.id}/${parameter.id}`),
          presentation: ownNodeJsonValue(
            snapshot.presentation,
            `Parameter document presentation: ${node.id}/${parameter.id}`,
          ),
          ...(snapshot.valueType === undefined ? {} : {valueType: snapshot.valueType}),
        })] as const
      })) as Ordered<NodeTreeParameterDocument<TParameter>>,
      sockets: ordered((node.sockets ?? []).map((socket) => [
        socket.id,
        freeze({
          direction: socket.direction,
          ...(socket.parameterId === undefined ? {} : {parameterId: socket.parameterId}),
          ...(socket.side === undefined ? {} : {side: socket.side}),
          ...(socket.valueType === undefined ? {} : {valueType: socket.valueType}),
          ...(socket.metadata === undefined ? {} : {metadata: socket.metadata}),
        }),
      ] as const)),
      ...(node.metadata === undefined ? {} : {metadata: node.metadata}),
    }),
  ] as const))
  const links = ordered((definition.links ?? []).map((link) => [
    link.id,
    freeze({
      from: freeze({...link.from}),
      to: freeze({...link.to}),
      ...(link.metadata === undefined ? {} : {metadata: link.metadata}),
    }),
  ] as const))
  const formatVersion = hasFoundationDocumentFeatures(definition) ? 2 : 1
  return freeze({
    formatVersion,
    ...(scopes === undefined ? {} : {scopes}),
    ...(groups === undefined ? {} : {groups}),
    ...(templates === undefined ? {} : {templates}),
    frames,
    nodes,
    links,
  }) as unknown as NodeTreeDocument<
    TParameter,
    TFrameMetadata,
    TNodeMetadata,
    TSocketMetadata,
    TLinkMetadata
  >
}

function hasFoundationDocumentFeatures(definition: NodeTreeDefinition): boolean {
  if (definition.scopes !== undefined || definition.groups !== undefined || definition.templates !== undefined) return true
  if ((definition.frames ?? []).some((frame) => frame.scopeId !== undefined || frame.groupId !== undefined)) return true
  return definition.nodes.some((node) => node.scopeId !== undefined || node.groupId !== undefined ||
    node.instance !== undefined || (node.parameters ?? []).some((parameter) => parameter.valueType !== undefined) ||
    (node.sockets ?? []).some((socket) => socket.valueType !== undefined))
}

function hasFoundationDefinitionFeatures(definition: NodeTreeDefinition): boolean {
  return hasFoundationDocumentFeatures(definition)
}

function ordered<T>(entries: readonly (readonly [string, T])[]): Ordered<T> {
  return freeze({
    order: freeze(entries.map(([id]) => id)),
    byId: freeze(Object.fromEntries(entries)) as Readonly<Record<string, T>>,
  })
}

export function indexParameters<TParameter extends ParameterReference>(
  nodes: readonly Node<TParameter, NodeJsonValue, NodeJsonValue>[],
): Map<string, TParameter> {
  const parameters = new Map<string, TParameter>()
  for (const node of nodes) {
    for (const parameter of node.parameters ?? []) {
      parameters.set(parameterKey(node.id, parameter.id), parameter)
    }
  }
  return parameters
}

export function singleAppendedNode(
  current: NodeTreeDefinition,
  next: NodeTreeDefinition,
): Node | null {
  if (next.nodes.length !== current.nodes.length + 1 || next.frames !== current.frames ||
    next.links !== current.links || next.scopes !== current.scopes || next.groups !== current.groups ||
    next.templates !== current.templates) return null
  for (let index = 0; index < current.nodes.length; index += 1) {
    if (next.nodes[index] !== current.nodes[index]) return null
  }
  return next.nodes[next.nodes.length - 1] ?? null
}

export function requirePreservedParameterIdentity<TParameter extends ParameterReference>(
  current: ReadonlyMap<string, TParameter>,
  next: ReadonlyMap<string, TParameter>,
): void {
  for (const [key, parameter] of current) {
    const nextParameter = next.get(key)
    if (nextParameter !== undefined && nextParameter !== parameter) {
      const [nodeId, parameterId] = parseParameterKey(key)
      throw new Error(`Parameter identity must be preserved: ${nodeId}/${parameterId}`)
    }
  }
}

export function sameDefinition<
  TParameter extends ParameterReference,
  TFrameMetadata extends NodeJsonValue,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
  TLinkMetadata extends NodeJsonValue,
>(
  left: NodeTreeDefinition<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>,
  right: NodeTreeDefinition<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>,
  validation: InternalNodeTreePolicy | undefined,
): boolean {
  if (validation?.same(left, right) === false) return false
  const leftFrames = left.frames ?? []
  const rightFrames = right.frames ?? []
  if (leftFrames.length !== rightFrames.length) return false
  for (let index = 0; index < leftFrames.length; index += 1) {
    const leftFrame = leftFrames[index]!
    const rightFrame = rightFrames[index]!
    if (leftFrame.id !== rightFrame.id || leftFrame.parentFrameId !== rightFrame.parentFrameId ||
      !equalOptionalNodeJsonValue(leftFrame.metadata, rightFrame.metadata)) return false
  }

  if (left.nodes.length !== right.nodes.length) return false
  for (let index = 0; index < left.nodes.length; index += 1) {
    const leftNode = left.nodes[index]!
    const rightNode = right.nodes[index]!
    if (leftNode.id !== rightNode.id || leftNode.frameId !== rightNode.frameId ||
      !equalOptionalNodeJsonValue(leftNode.metadata, rightNode.metadata)) return false
    const leftParameters = leftNode.parameters ?? []
    const rightParameters = rightNode.parameters ?? []
    if (leftParameters.length !== rightParameters.length ||
      leftParameters.some((parameter, parameterIndex) => parameter !== rightParameters[parameterIndex])) return false
    const leftSockets = leftNode.sockets ?? []
    const rightSockets = rightNode.sockets ?? []
    if (leftSockets.length !== rightSockets.length) return false
    for (let socketIndex = 0; socketIndex < leftSockets.length; socketIndex += 1) {
      const leftSocket = leftSockets[socketIndex]!
      const rightSocket = rightSockets[socketIndex]!
      if (leftSocket.id !== rightSocket.id || leftSocket.direction !== rightSocket.direction ||
        leftSocket.parameterId !== rightSocket.parameterId || leftSocket.side !== rightSocket.side ||
        !equalOptionalNodeJsonValue(leftSocket.metadata, rightSocket.metadata)) return false
    }
  }

  const leftLinks = left.links ?? []
  const rightLinks = right.links ?? []
  if (leftLinks.length !== rightLinks.length) return false
  for (let index = 0; index < leftLinks.length; index += 1) {
    const leftLink = leftLinks[index]!
    const rightLink = rightLinks[index]!
    if (leftLink.id !== rightLink.id || leftLink.from.nodeId !== rightLink.from.nodeId ||
      leftLink.from.socketId !== rightLink.from.socketId || leftLink.to.nodeId !== rightLink.to.nodeId ||
      leftLink.to.socketId !== rightLink.to.socketId ||
      !equalOptionalNodeJsonValue(leftLink.metadata, rightLink.metadata)) return false
  }
  return true
}

export function emptyTopologyDelta(revision: number, topologyRevision: number): NodeTreeTopologyDelta {
  return freeze({
    kind: "topology",
    revision,
    topologyRevision,
    added: freeze([]),
    removed: freeze([]),
    updated: freeze([]),
  })
}

function equalOptionalNodeJsonValue(
  left: NodeJsonValue | undefined,
  right: NodeJsonValue | undefined,
): boolean {
  if (left === undefined || right === undefined) return left === right
  return equalNodeJsonValue(left, right)
}

export function requireRevision(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError("Invalid NodeTree expectedRevision")
  }
}

export function ownAndValidateDefinition<
  TParameter extends ParameterReference,
  TFrameMetadata extends NodeJsonValue,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
  TLinkMetadata extends NodeJsonValue,
>(
  definition: NodeTreeDefinition<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>,
  policy: InternalNodeTreePolicy | undefined,
): Readonly<{
  scopes: readonly GraphScope[]
  groups: readonly NodeGroup[]
  templates: readonly NodeTemplate[]
  frames: readonly Frame<TFrameMetadata>[]
  nodes: readonly Node<TParameter, TNodeMetadata, TSocketMetadata>[]
  links: readonly Link<TLinkMetadata>[]
}> {
  if (hasFoundationDefinitionFeatures(definition) && policy === undefined) {
    throw new Error("Use NodeTree.create()")
  }
  policy?.validate(definition as NodeTreeDefinition)
  const templates = ownTemplateData(definition.templates ?? [])
  const scopes = ownScopeData(definition.scopes ?? [])
  const groups = ownGroupData(definition.groups ?? [])
  const frameIds = new Set<string>()
  const frames = freeze((definition.frames ?? []).map((frame): Frame<TFrameMetadata> => {
    requireIdentifier(frame.id, "Frame")
    if (frameIds.has(frame.id)) throw new Error(`Duplicate Frame id: ${frame.id}`)
    frameIds.add(frame.id)
    return freeze({
      id: frame.id,
      ...(frame.parentFrameId === undefined ? {} : {parentFrameId: frame.parentFrameId}),
      ...(frame.scopeId === undefined ? {} : {scopeId: frame.scopeId}),
      ...(frame.groupId === undefined ? {} : {groupId: frame.groupId}),
      ...(frame.metadata === undefined ? {} : {
        metadata: ownNodeJsonValue(frame.metadata, `Frame metadata: ${frame.id}`),
      }),
    })
  }))
  const frameById = new Map(frames.map((frame) => [frame.id, frame]))
  for (const frame of frames) {
    if (frame.parentFrameId === undefined) continue
    requireIdentifier(frame.parentFrameId, `Parent Frame on ${frame.id}`)
    const parent = frameById.get(frame.parentFrameId)
    if (parent === undefined) {
      throw new Error(`Unknown parent Frame: ${frame.id}/${frame.parentFrameId}`)
    }
    if (parent.scopeId !== frame.scopeId) throw new Error(`Frame parent must share scope: ${frame.id}`)
  }
  validateFrameAncestry(frameById)

  const nodeIds = new Set<string>()
  const socketsByNode = new Map<string, ReadonlyMap<string, Socket<TSocketMetadata>>>()
  const ownedParameters = new Set<ParameterReference>()
  const nodes = freeze(definition.nodes.map((node): Node<TParameter, TNodeMetadata, TSocketMetadata> => {
    requireIdentifier(node.id, "Node")
    if (nodeIds.has(node.id)) throw new Error(`Duplicate Node id: ${node.id}`)
    if (frameIds.has(node.id)) throw new Error(`Frame and Node ids must be distinct: ${node.id}`)
    nodeIds.add(node.id)
    if (node.frameId !== undefined && !frameIds.has(node.frameId)) {
      throw new Error(`Unknown Node Frame: ${node.id}/${node.frameId}`)
    }
    const instance = node.instance === undefined
      ? undefined
      : ownInstanceData(node.instance)

    const parameterIds = new Set<string>()
    const parameters = freeze((node.parameters ?? []).map((parameter) => {
      requireParameterReference(parameter, node.id)
      if (parameterIds.has(parameter.id)) throw new Error(`Duplicate Parameter id: ${node.id}/${parameter.id}`)
      if (ownedParameters.has(parameter)) throw new Error(`Parameter is shared by multiple Nodes: ${parameter.id}`)
      parameterIds.add(parameter.id)
      ownedParameters.add(parameter)
      return parameter
    }))

    const socketIds = new Set<string>()
    const explicitParameterSides = new Set<string>()
    const sockets = freeze((node.sockets ?? []).map((socket): Socket<TSocketMetadata> => {
      requireIdentifier(socket.id, `Socket on ${node.id}`)
      if (socketIds.has(socket.id)) throw new Error(`Duplicate Socket id: ${node.id}/${socket.id}`)
      socketIds.add(socket.id)
      if (socket.direction !== "input" && socket.direction !== "output" && socket.direction !== "bidirectional") {
        throw new Error(`Invalid Socket direction: ${node.id}/${socket.id}`)
      }
      if (socket.side !== undefined && socket.side !== "left" && socket.side !== "right") {
        throw new Error(`Invalid Socket side: ${node.id}/${socket.id}`)
      }
      if (socket.parameterId !== undefined) {
        if (!parameterIds.has(socket.parameterId)) {
          throw new Error(`Unknown Socket Parameter: ${node.id}/${socket.id}/${socket.parameterId}`)
        }
        if (socket.side !== undefined) {
          const sideKey = `${socket.parameterId}:${socket.side}`
          if (explicitParameterSides.has(sideKey)) {
            throw new Error(`Duplicate Parameter Socket side: ${node.id}/${sideKey}`)
          }
          explicitParameterSides.add(sideKey)
        }
      }
      const valueType = socket.valueType === undefined
        ? undefined
        : ownNodeValueType(socket.valueType, `Socket type: ${node.id}/${socket.id}`)
      return freeze({
        id: socket.id,
        direction: socket.direction,
        ...(socket.parameterId === undefined ? {} : {parameterId: socket.parameterId}),
        ...(socket.side === undefined ? {} : {side: socket.side}),
        ...(valueType === undefined ? {} : {valueType}),
        ...(socket.metadata === undefined ? {} : {
          metadata: ownNodeJsonValue(socket.metadata, `Socket metadata: ${node.id}/${socket.id}`),
        }),
      })
    }))
    socketsByNode.set(node.id, new Map(sockets.map((socket) => [socket.id, socket])))
    return freeze({
      id: node.id,
      ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
      ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
      ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
      ...(instance === undefined ? {} : {instance}),
      parameters,
      sockets,
      ...(node.metadata === undefined ? {} : {
        metadata: ownNodeJsonValue(node.metadata, `Node metadata: ${node.id}`),
      }),
    })
  }))

  const linkIds = new Set<string>()
  const links = freeze((definition.links ?? []).map((link): Link<TLinkMetadata> => {
    requireIdentifier(link.id, "Link")
    if (linkIds.has(link.id)) throw new Error(`Duplicate Link id: ${link.id}`)
    linkIds.add(link.id)
    const from = validateEndpoint(link.from, "from", link.id, nodeIds, socketsByNode)
    const to = validateEndpoint(link.to, "to", link.id, nodeIds, socketsByNode)
    if (from.direction === "input") {
      throw new Error(`Input Socket cannot be a Link source: ${link.id}/${link.from.nodeId}/${link.from.socketId}`)
    }
    if (to.direction === "output") {
      throw new Error(`Output Socket cannot be a Link target: ${link.id}/${link.to.nodeId}/${link.to.socketId}`)
    }
    return freeze({
      id: link.id,
      from: freeze({...link.from}),
      to: freeze({...link.to}),
      ...(link.metadata === undefined ? {} : {
        metadata: ownNodeJsonValue(link.metadata, `Link metadata: ${link.id}`),
      }),
    })
  }))
  return freeze({scopes, groups, templates, frames, nodes, links})
}

function ownTemplateData(source: readonly NodeTemplate[]): readonly NodeTemplate[] {
  return freeze(source.map((template) => freeze({
    id: template.id,
    version: template.version,
    kind: template.kind,
    ...(template.metadata === undefined ? {} : {
      metadata: ownNodeJsonValue(template.metadata, `Template metadata: ${template.id}`),
    }),
  })))
}

function ownScopeData(source: readonly GraphScope[]): readonly GraphScope[] {
  return freeze(source.map((scope) => freeze({
    id: scope.id,
    kind: scope.kind,
    ...(scope.parentScopeId === undefined ? {} : {parentScopeId: scope.parentScopeId}),
    ...(scope.instance === undefined ? {} : {instance: ownInstanceData(scope.instance)}),
    ...(scope.metadata === undefined ? {} : {
      metadata: ownNodeJsonValue(scope.metadata, `Graph Scope metadata: ${scope.id}`),
    }),
  })))
}

function ownGroupData(source: readonly NodeGroup[]): readonly NodeGroup[] {
  return freeze(source.map((group) => freeze({
    id: group.id,
    ...(group.scopeId === undefined ? {} : {scopeId: group.scopeId}),
    ...(group.parentGroupId === undefined ? {} : {parentGroupId: group.parentGroupId}),
    ...(group.metadata === undefined ? {} : {
      metadata: ownNodeJsonValue(group.metadata, `Node Group metadata: ${group.id}`),
    }),
  })))
}

function ownInstanceData(source: NodeInstanceReference): NodeInstanceReference {
  return freeze({...source})
}

function validateFrameAncestry<TMetadata extends NodeJsonValue>(
  frameById: ReadonlyMap<string, Frame<TMetadata>>,
): void {
  const done = new Set<string>()
  for (const frame of frameById.values()) {
    if (done.has(frame.id)) continue
    const path: string[] = []
    const inPath = new Set<string>()
    let frameId: string | undefined = frame.id
    while (frameId !== undefined && !done.has(frameId)) {
      if (inPath.has(frameId)) throw new Error(`Cyclic Frame ancestry: ${frame.id}`)
      inPath.add(frameId)
      path.push(frameId)
      frameId = frameById.get(frameId)?.parentFrameId
    }
    for (const entry of path) done.add(entry)
  }
}

function validateEndpoint<TMetadata extends NodeJsonValue>(
  endpoint: SocketEndpoint,
  role: "from" | "to",
  linkId: string,
  nodeIds: ReadonlySet<string>,
  socketsByNode: ReadonlyMap<string, ReadonlyMap<string, Socket<TMetadata>>>,
): Socket<TMetadata> {
  requireIdentifier(endpoint.nodeId, `${role} Node on Link ${linkId}`)
  requireIdentifier(endpoint.socketId, `${role} Socket on Link ${linkId}`)
  if (!nodeIds.has(endpoint.nodeId)) throw new Error(`Unknown Link Node: ${linkId}/${endpoint.nodeId}`)
  const socket = socketsByNode.get(endpoint.nodeId)?.get(endpoint.socketId)
  if (socket === undefined) {
    throw new Error(`Unknown Link Socket: ${linkId}/${endpoint.nodeId}/${endpoint.socketId}`)
  }
  return socket
}

function requireParameterReference(value: ParameterReference, nodeId: string): void {
  if (typeof value !== "object" || value === null || typeof value.subscribe !== "function" ||
    typeof value.snapshot !== "function") {
    throw new TypeError(`Invalid Parameter on Node: ${nodeId}`)
  }
  requireIdentifier(value.id, `Parameter on ${nodeId}`)
}

export function parameterKey(nodeId: string, parameterId: string): string {
  return JSON.stringify([nodeId, parameterId])
}

export function parseParameterKey(key: string): readonly [string, string] {
  const parsed = JSON.parse(key) as unknown
  if (!Array.isArray(parsed) || parsed.length !== 2 ||
    typeof parsed[0] !== "string" || typeof parsed[1] !== "string") {
    throw new Error("Invalid internal Parameter key")
  }
  return [parsed[0], parsed[1]]
}

export function isLaterProjection(
  revision: number,
  topologyRevision: number,
  previousRevision: number,
  previousTopologyRevision: number,
): boolean {
  return topologyRevision > previousTopologyRevision ||
    (topologyRevision === previousTopologyRevision && revision >= previousRevision)
}
