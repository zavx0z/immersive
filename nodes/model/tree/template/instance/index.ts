/**
Проверяет идентичность шаблона и экземпляра и создаёт их общую ссылку для ноды и области.

@packageDocumentation
*/
import requireIdentifier from "@zavx0z/immersive-nodes-model-tree-identifier"
import type {ImmersiveNodesModelTreeTemplateInstance as Contract} from "./contract"

export type {ImmersiveNodesModelTreeTemplateInstance} from "./contract"

/**
@param template - Описание шаблона с положительной безопасной целой версией.
@param identity - Идентичность экземпляра и его локальный адрес.
@returns Неизменяемая ссылка на точный шаблон и экземпляр.
*/
export default function instanceReference(
  template: Contract.Input[0],
  identity: Contract.Input[1],
): Contract.Output {
  requireIdentifier(template.id, "Template")
  requireIdentifier(identity.id, "Template instance")
  requireIdentifier(identity.localId, "Template local identity")
  if (!Number.isSafeInteger(template.version) || template.version < 1) {
    throw new TypeError(`Template version must be a positive safe integer: ${template.id}`)
  }
  return Object.freeze({
    id: identity.id,
    templateId: template.id,
    templateVersion: template.version,
    localId: identity.localId,
  })
}
