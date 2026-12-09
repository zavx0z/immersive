import type {FunctionComponent} from "@zavx0z/immersive-component/authoring"
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {ImmersiveNodesMarkerGeometry} from "@zavx0z/immersive-nodes-marker-geometry"

/** Положение, единичное направление и текущее состояние конца связи. */
type MarkerContext = ImmersiveNodesMarkerGeometry.Input[0] & Readonly<{
  ownerId: string
  side: "start" | "end"
  color: string
  strokeWidth: number
  selected: boolean
  disabled: boolean
  hidden: boolean
}>
type MarkerProps = Readonly<{context: MarkerContext}>

/** Размещение компонента маркера на одном конце готового маршрута. */
export declare namespace ImmersiveNodesMarkerSlot {
  /**
  Компонент маркера и контекст конца связи в локальных CSS-пикселях.

  @property marker - Представление, которое принимает readonly контекст конца связи.

  @property context - Положение, единичная ось наружу от конца, сторона и состояние связи.
  */
  type Input = Readonly<{
    marker: FunctionComponent<MarkerProps>
    context: MarkerContext
  }>

  /** Авторское JSX-представление переданного маркера в том же Document. */
  type Output = JSX.Element
}
