import {component} from "@zavx0z/immersive-component/authoring"
import type {DOMComponentConstructor} from "@zavx0z/immersive-dom"
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {ImmersiveNodesMarkerSlot as Contract} from "../contract"

type MarkerComponent = Contract.Input["marker"]
type MarkerContext = Contract.Input["context"]
type MarkerProps = Parameters<MarkerComponent>[0]

export type MarkerChildren = JSX.Element | readonly JSX.Element[] | null | undefined

/** Передаёт компонент и контекст в существующий transport с ключом стороны. */
export function renderMarker(marker: MarkerComponent, context: MarkerContext): MarkerChildren {
  return component(marker as unknown as DOMComponentConstructor<MarkerProps>, {context}, context.side) as unknown as JSX.Element
}
