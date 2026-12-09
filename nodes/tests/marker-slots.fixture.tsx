import {Arrow} from "@zavx0z/immersive-nodes/marker/arrow"
import type {ImmersiveNodesMarkerSlot} from "@zavx0z/immersive-nodes-marker-slot"

type MarkerProps = Parameters<ImmersiveNodesMarkerSlot.Input["marker"]>[0]

export function FilledMarker(props: MarkerProps) {
  return <Arrow
    context={props.context}
    variant="filled"
  />
}
