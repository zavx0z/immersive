/**
Форма документа определяет версию, необходимую для представленных сущностей.
Проверка формы позволяет редактору выбрать версию документа до его восстановления.

@packageDocumentation
*/
import type {ImmersiveNodesModelTreeDocumentShape as Contract} from "./contract"

type NodeJsonValue = Contract.Input[0]
type NodeJsonObject = Extract<NodeJsonValue, Readonly<Record<string, NodeJsonValue>>>

export type {ImmersiveNodesModelTreeDocumentShape} from "./contract"

/**
Проверяет форму документа редактора и определяет версию по его полям.

@param value - JSON-данные документа.
@returns Номер версии, необходимой для представленных сущностей.
@throws {TypeError} Документ имеет недопустимую форму.
*/
export default function requireNodeTreeDocumentShape(value: Contract.Input[0]): Contract.Output {
  if (!isObject(value) || (value["formatVersion"] !== 1 && value["formatVersion"] !== 2)) shapeError()
  shapeObject(value, 4, ["formatVersion", "frames", "nodes", "links", "scopes", "groups", "templates"])
  let requiredVersion: 1 | 2 = 1
  if (value["scopes"] !== undefined) {
    if (shapeOrdered(value["scopes"], (entry) => {
      const scope = shapeObject(entry, 1, ["kind", "parentScopeId", "instance", "metadata"])
      if (scope["instance"] !== undefined) shapeInstance(scope["instance"])
    }) > 0) requiredVersion = 2
  }
  if (value["groups"] !== undefined) {
    if (shapeOrdered(value["groups"], (entry) => {
      shapeObject(entry, 0, ["scopeId", "parentGroupId", "metadata"])
    }) > 0) requiredVersion = 2
  }
  if (value["templates"] !== undefined) {
    if (shapeOrdered(value["templates"], (entry) => {
      shapeObject(entry, 2, ["version", "kind", "metadata"])
    }) > 0) requiredVersion = 2
  }
  shapeOrdered(value["frames"], (entry) => {
    const frame = shapeObject(entry, 0, ["parentFrameId", "scopeId", "groupId", "metadata"])
    if (frame["scopeId"] !== undefined || frame["groupId"] !== undefined) requiredVersion = 2
  })
  shapeOrdered(value["nodes"], (entry) => {
    const node = shapeObject(entry, 2,
      ["parameters", "sockets", "frameId", "scopeId", "groupId", "instance", "metadata"])
    if (node["scopeId"] !== undefined || node["groupId"] !== undefined || node["instance"] !== undefined) {
      requiredVersion = 2
    }
    if (node["instance"] !== undefined) shapeInstance(node["instance"])
    shapeOrdered(node["parameters"], (parameter) => {
      const record = shapeObject(parameter, 2, ["value", "presentation", "valueType"])
      if (record["valueType"] !== undefined) {
        requiredVersion = 2
        shapeObject(record["valueType"]!, 2, ["id", "version"])
      }
    })
    shapeOrdered(node["sockets"], (socket) => {
      const record = shapeObject(socket, 1, ["direction", "parameterId", "side", "valueType", "metadata"])
      if (record["valueType"] !== undefined) {
        requiredVersion = 2
        shapeObject(record["valueType"]!, 2, ["id", "version"])
      }
    })
  })
  shapeOrdered(value["links"], (entry) => {
    const link = shapeObject(entry, 2, ["from", "to", "metadata"])
    shapeObject(link["from"]!, 2, ["nodeId", "socketId"])
    shapeObject(link["to"]!, 2, ["nodeId", "socketId"])
  })
  return requiredVersion
}

function shapeInstance(value: NodeJsonValue): void {
  shapeObject(value, 4, ["id", "templateId", "templateVersion", "localId"])
}

function shapeOrdered(value: NodeJsonValue | undefined, entry: (value: NodeJsonValue) => void): number {
  const collection = shapeObject(value, 2, ["order", "byId"])
  const order = collection["order"]
  const byId = collection["byId"]
  if (!Array.isArray(order) || !isObject(byId)) shapeError()
  if (Object.keys(order).length !== order.length || order.length !== Object.keys(byId).length ||
    new Set(order).size !== order.length ||
    order.some((id) => typeof id !== "string" || !Object.hasOwn(byId, id))) shapeError()
  for (const id of order) entry(byId[id as string]!)
  return order.length
}

function shapeObject(
  value: NodeJsonValue | undefined,
  required: number,
  members: readonly string[],
): NodeJsonObject {
  if (!isObject(value)) shapeError()
  if (Object.keys(value).some((key) => !members.includes(key)) ||
    members.slice(0, required).some((key) => !Object.hasOwn(value, key))) shapeError()
  return value
}

function shapeError(): never {
  throw new TypeError("Malformed NodeTree document")
}

function isObject(value: NodeJsonValue | undefined): value is NodeJsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
