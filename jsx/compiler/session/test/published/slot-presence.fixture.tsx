import {hasSlot as present, type JSX} from "@zavx0z/immersive/XReact"

export function SlotPresence(): JSX.Element<{header: JSX.Element, default: JSX.Element}> {
  const state = JSON.stringify({body: present(), header: present("header")})
  return (
    <article>
      {state}
      <slot>Резерв</slot>
      <slot
        name="header"
      />
    </article>
  )
}
