/**
Композиция представления маркера на одном конце существующего маршрута.

@packageDocumentation
*/

import type {ImmersiveNodesMarkerSlot as Contract} from "./contract"
import {renderMarker} from "./src/render.ts"

export type {ImmersiveNodesMarkerSlot} from "./contract"

/** Сохраняет компонент маркера в безымянном слоте без DOM-контейнера. */
export default function MarkerSlot(props: Contract.Input): Contract.Output {
  const content = renderMarker(props.marker, props.context)
  return <MarkerContent>
    {content}
  </MarkerContent>
}

/** Принимает подготовленный компонент маркера через обычную вложенность JSX. */
function MarkerContent() {
  return <slot />
}
