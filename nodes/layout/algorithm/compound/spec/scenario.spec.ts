/** Измеренные карточки размещаются внутри рамки либо получают точный отказ. */
import {describe, expect, test} from "bun:test"
import layoutCompound, {type ImmersiveNodesLayoutAlgorithmCompound as Compound} from "@zavx0z/immersive-nodes-layout-algorithm-compound"
import CompoundLayoutError, {type ImmersiveNodesLayoutAlgorithmCompoundError as ErrorContract} from "@zavx0z/immersive-nodes-layout-algorithm-compound-error"

type Outcome = {layout: Compound.Output} | {code: ErrorContract.Output["code"], witness: ErrorContract.Output["witness"]}

describe.each([
  {
    name: "Карточка внутри рамки",
    props: {nodes: [{id: "frame", width: 20, height: 8}, {id: "card", parentId: "frame", width: 10, height: 4}], options: {padding: 2}},
    expected: {layout: {
      direction: "DOWN",
      bounds: {x: 0, y: 0, width: 20, height: 16},
      nodes: [{id: "frame", x: 0, y: 0, width: 20, height: 16}, {id: "card", x: 2, y: 10, width: 10, height: 4}],
    }},
  },
  {
    name: "Карточка с неизвестным родителем",
    props: {nodes: [{id: "card", parentId: "missing", width: 10, height: 4}]},
    expected: {code: "UNKNOWN_PARENT", witness: {nodeIds: ["card", "missing"]}},
  },
] satisfies {name: string, props: Compound.Input, expected: Outcome}[])("$name", ({props, expected}) => {
  let outcome: Outcome
  try {
    outcome = {layout: layoutCompound(props)}
  } catch (error) {
    if (!(error instanceof CompoundLayoutError)) throw error
    outcome = {code: error.code, witness: error.witness}
  }

  test("Публикует геометрию или точное свидетельство отказа", () => {
    expect(outcome, "Геометрия сохраняет исходный порядок, а отказ сообщает идентификаторы нарушения").toEqual(expected)
  })
})
