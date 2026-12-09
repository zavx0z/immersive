import type {FunctionComponent} from "@zavx0z/immersive-component/authoring"
import type {ImmersiveNodesMarkerGeometry} from "@zavx0z/immersive-nodes-marker-geometry"

/** Локальные CSS-пиксели готового маршрута; direction — единичная ось наружу от конца пути. */
export type MarkerPlacement = ImmersiveNodesMarkerGeometry.Input[0]

/** Link владеет привязкой к пути. Маркер выбирает собственный вид, размер и отступ. */
export type MarkerContext = MarkerPlacement & Readonly<{
  ownerId: string
  side: "start" | "end"
  color: string
  strokeWidth: number
  selected: boolean
  disabled: boolean
  hidden: boolean
}>
export type MarkerProps = Readonly<{context: MarkerContext}>
export type MarkerComponent = FunctionComponent<MarkerProps>
