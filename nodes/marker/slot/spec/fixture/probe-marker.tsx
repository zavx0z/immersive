import type {ImmersiveNodesMarkerSlot} from "@zavx0z/immersive-nodes-marker-slot"

type MarkerProps = Parameters<ImmersiveNodesMarkerSlot.Input["marker"]>[0]

export default function ProbeMarker(props: MarkerProps) {
  const context = props.context
  return (
    <span
      data-probe-marker=""
      data-marker-context={JSON.stringify(context)}
    >
      {`${context.ownerId} · ${context.side}`}
    </span>
  )
}
