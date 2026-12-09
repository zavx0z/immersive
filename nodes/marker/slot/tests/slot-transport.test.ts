/** Один слот сохраняет представление на той же стороне связи. */
import {expect, test} from "bun:test"
import {createDocument, createDomRoot, isDOMComponentConstructor} from "@zavx0z/immersive-dom"
import MarkerSlot, {type ImmersiveNodesMarkerSlot} from "@zavx0z/immersive-nodes-marker-slot"
import ProbeMarker from "../spec/fixture/probe-marker.tsx"

const start: ImmersiveNodesMarkerSlot.Input["context"] = {
  position: {x: 20, y: 30},
  direction: {x: -1, y: 0},
  ownerId: "edge",
  side: "start",
  color: "#45689a",
  strokeWidth: 2,
  selected: false,
  disabled: false,
  hidden: false,
}

test("Сторона маршрута задаёт ключ компонента маркера", () => {
  if (!isDOMComponentConstructor(MarkerSlot)) throw new TypeError("Ожидался скомпилированный MarkerSlot")
  const document = createDocument()
  const host = document.createElement("div")
  document.append(host)
  const root = createDomRoot(host)
  try {
    root.render(MarkerSlot, {marker: ProbeMarker, context: start})
    const first = host.querySelector("[data-probe-marker]")
    expect(first?.parentElement, "Маркер размещается непосредственно в контейнере вызова").toBe(host)

    const changed = {...start, ownerId: "updated-edge", position: {x: 50, y: 60}}
    root.render(MarkerSlot, {marker: ProbeMarker, context: changed})
    const updated = host.querySelector("[data-probe-marker]")
    expect(updated, "Обновление контекста той же стороны сохраняет Element").toBe(first)
    expect(updated?.textContent, "Существующее представление получает новый контекст").toBe("updated-edge · start")

    root.render(MarkerSlot, {marker: ProbeMarker, context: {...changed, side: "end"}})
    const replacement = host.querySelector("[data-probe-marker]")
    expect(replacement, "Другая сторона получает новый экземпляр маркера").not.toBe(first)
    expect(replacement?.textContent, "Сменившийся экземпляр получает контекст конца").toBe("updated-edge · end")
  } finally {
    try {
      root.unmount()
    } finally {
      host.remove()
    }
  }
})
