/** Слот передаёт контекст конца маршрута выбранному маркеру. */
import {afterAll, describe, expect, test} from "bun:test"
import createHeadless from "@zavx0z/immersive-headless"
import MarkerSlot from "@zavx0z/immersive-nodes-marker-slot"
import ProbeMarker from "./fixture/probe-marker.tsx"

describe.each([
  {
    name: "Начало связи",
    props: {context: {
      position: {x: 20, y: 30},
      direction: {x: -1, y: 0},
      ownerId: "edge",
      side: "start",
      color: "#45689a",
      strokeWidth: 2,
      selected: false,
      disabled: false,
      hidden: false,
    }},
  },
  {
    name: "Конец выбранной связи",
    props: {context: {
      position: {x: 180, y: 70},
      direction: {x: 0, y: 1},
      ownerId: "selected-edge",
      side: "end",
      color: "#2d6880",
      strokeWidth: 3,
      selected: true,
      disabled: false,
      hidden: false,
    }},
  },
] as const)("$name", async ({props}) => {
  const headless = createHeadless({width: 320, height: 120})
  afterAll(() => headless.dispose())
  const marker = await headless.render(
    <MarkerSlot
      marker={ProbeMarker}
      context={props.context}
    />,
  )

  test("Представление маркера", () => {
    expect({tag: marker.localName, probe: marker.hasAttribute("data-probe-marker")},
      "Элемент переданного компонента становится корнем без дополнительной обёртки").toEqual({tag: "span", probe: true})
    expect(marker.textContent, "Представление видит владельца и выбранную сторону маршрута").toBe(`${props.context.ownerId} · ${props.context.side}`)
  })

  test("Контекст конца связи", () => {
    expect(JSON.parse(marker.getAttribute("data-marker-context") ?? "null"),
      "Маркер получает исходную позицию, направление и все состояния конца связи").toEqual(props.context)
  })
})
