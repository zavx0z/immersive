/**
Присоединяет ссылку шаблона к уже собранной ноде.
Заимствует исходные Parameter Store и владеет копией формы ноды.

@packageDocumentation
*/
import type {ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"
import ownNodeValueType from "@zavx0z/immersive-nodes-model-parameter-value-type"
import instanceReference from "@zavx0z/immersive-nodes-model-tree-template-instance"
import ownNodeJsonValue, {type ImmersiveTechJsonValueOwn} from "@zavx0z/immersive-tech-json-value-own"
import requireIdentifier from "@zavx0z/immersive-nodes-model-tree-identifier"
import type {ImmersiveNodesModelTreeTemplateNode as Contract} from "./contract"

type NodeJsonValue = ImmersiveTechJsonValueOwn.Input[0]
type ParameterReference = NonNullable<Tree.Input[0]["nodes"][number]["parameters"]>[number]

export type {ImmersiveNodesModelTreeTemplateNode} from "./contract"

/**
@param template - Версия шаблона ноды.
@param identity - Идентичность экземпляра и его локальный адрес.
@param node - Нода с уже созданными Parameter Store, разъёмами и метаданными.
@returns Неизменяемая нода со ссылкой на шаблон.
*/
export default function instantiateNodeTemplate<
  TParameter extends ParameterReference,
  TNodeMetadata extends NodeJsonValue,
  TSocketMetadata extends NodeJsonValue,
>(
  template: Contract.Input<TParameter, TNodeMetadata, TSocketMetadata>[0],
  identity: Contract.Input<TParameter, TNodeMetadata, TSocketMetadata>[1],
  node: Contract.Input<TParameter, TNodeMetadata, TSocketMetadata>[2],
): Contract.Output<TParameter, TNodeMetadata, TSocketMetadata> {
  if (template.kind !== "node") throw new Error(`Cannot instantiate graph Template as Node: ${template.id}`)
  requireIdentifier(node.id, "Node")
  const parameters = node.parameters === undefined
    ? undefined
    : Object.freeze([...node.parameters])
  const sockets = node.sockets === undefined
    ? undefined
    : Object.freeze(node.sockets.map((socket) => Object.freeze({
        id: socket.id,
        direction: socket.direction,
        ...(socket.parameterId === undefined ? {} : {parameterId: socket.parameterId}),
        ...(socket.side === undefined ? {} : {side: socket.side}),
        ...(socket.valueType === undefined ? {} : {
          valueType: ownNodeValueType(socket.valueType, `Socket type: ${node.id}/${socket.id}`),
        }),
        ...(socket.metadata === undefined ? {} : {
          metadata: ownNodeJsonValue(socket.metadata, `Socket metadata: ${node.id}/${socket.id}`),
        }),
      })))
  return Object.freeze({
    id: node.id,
    ...(node.frameId === undefined ? {} : {frameId: node.frameId}),
    ...(node.scopeId === undefined ? {} : {scopeId: node.scopeId}),
    ...(node.groupId === undefined ? {} : {groupId: node.groupId}),
    ...(parameters === undefined ? {} : {parameters}),
    ...(sockets === undefined ? {} : {sockets}),
    ...(node.metadata === undefined ? {} : {
      metadata: ownNodeJsonValue(node.metadata, `Node metadata: ${node.id}`),
    }),
    instance: instanceReference(template, identity),
  })
}
