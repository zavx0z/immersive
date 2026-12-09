/**
Присоединяет ссылку шаблона графа к уже заданной вложенной области.
Топологию подграфа задаёт его вызывающий владелец.

@packageDocumentation
*/
import instanceReference from "@zavx0z/immersive-nodes-model-tree-template-instance"
import ownNodeJsonValue, {type ImmersiveTechJsonValueOwn} from "@zavx0z/immersive-tech-json-value-own"
import requireIdentifier from "@zavx0z/immersive-nodes-model-tree-identifier"
import type {ImmersiveNodesModelTreeTemplateScope as Contract} from "./contract"

type NodeJsonValue = ImmersiveTechJsonValueOwn.Input[0]

export type {ImmersiveNodesModelTreeTemplateScope} from "./contract"

/**
@param template - Версия шаблона графа.
@param identity - Идентичность экземпляра и его локальный адрес.
@param scope - Вложенная область с родительским адресом и метаданными при наличии.
@returns Неизменяемая вложенная область со ссылкой на шаблон.
*/
export default function instantiateGraphTemplate<TMetadata extends NodeJsonValue>(
  template: Contract.Input<TMetadata>[0],
  identity: Contract.Input<TMetadata>[1],
  scope: Contract.Input<TMetadata>[2],
): Contract.Output<TMetadata> {
  if (template.kind !== "graph") throw new Error(`Cannot instantiate node Template as Graph Scope: ${template.id}`)
  requireIdentifier(scope.id, "Graph Scope")
  return Object.freeze({
    id: scope.id,
    kind: "subgraph",
    ...(scope.parentScopeId === undefined ? {} : {parentScopeId: scope.parentScopeId}),
    instance: instanceReference(template, identity),
    ...(scope.metadata === undefined ? {} : {
      metadata: ownNodeJsonValue(scope.metadata, `Graph Scope metadata: ${scope.id}`),
    }),
  })
}
