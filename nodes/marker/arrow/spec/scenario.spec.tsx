/**
Сопоставляет открытый и заполненный {@link Arrow} с готовыми концами маршрута.
Варианты проверяют контур, сторону, владельца и декоративные атрибуты через
публичный {@link createDomRoot}. Каждый вариант монтируется в собственный
тестовый Document и освобождает корень после проверок.

[Проверка CPU-отрисовки](../tests/paint.test.ts) дополняет семантические наблюдения.
[Отдельная GPU-проба](../tests/fixture/isolated-filled-gpu.mjs) описывает проверку готового кадра.

@packageDocumentation
*/
import {afterAll, describe, expect, test} from "bun:test"
import {createDocument, createDomRoot} from "@zavx0z/immersive-dom"
import Arrow, {type ImmersiveNodesMarkerArrow} from "@zavx0z/immersive-nodes-marker-arrow"

describe.each([
  {
    name: "Открытый наконечник",
    props: {context: {
      position: {x: 20, y: 10},
      direction: {x: 1, y: 0},
      ownerId: "open-edge",
      side: "end",
      color: "#45689a",
      strokeWidth: 2,
      selected: true,
      disabled: false,
      hidden: false,
    }},
    expected: {path: "M 11 14 L 20 10 L 11 6", variant: "open"},
  },
  {
    name: "Заполненный наконечник со смещением",
    props: {
      context: {
        position: {x: 40, y: 20},
        direction: {x: 0, y: 1},
        ownerId: "filled-edge",
        side: "end",
        color: "#2d6880",
        strokeWidth: 2,
        selected: false,
        disabled: false,
        hidden: false,
      },
      variant: "filled",
      offset: 2,
    },
    expected: {path: "M 40 18 L 34 8 L 46 8 L 40 18", variant: "filled"},
  },
] as const)("$name", ({props, expected}: Readonly<{
  props: ImmersiveNodesMarkerArrow.Input
  expected: Readonly<{path: string, variant: "open" | "filled"}>
}>) => {
  const document = createDocument()
  const host = document.createElement("div")
  document.append(host)
  const root = createDomRoot(host)
  afterAll(() => {
    try { root.unmount() } finally { host.remove() }
  })
  root.render(
    <Arrow
      context={props.context}
      variant={props.variant}
      offset={props.offset}
    />,
  )
  root.flush()
  const marker = host.querySelector("vector-path")
  if (!marker) throw new Error("Ожидался vector-path наконечника")

  test("Контур наконечника", () => {
    expect(marker.localName, "Наконечник представлен одним семантическим vector-path").toBe("vector-path")
    expect(marker.getAttribute("d"), "Путь сохраняет ориентацию конца, размеры по умолчанию и заданный отступ").toBe(expected.path)
  })

  test("Принадлежность концу связи", () => {
    expect({
      owner: marker.getAttribute("data-link-owner"),
      side: marker.getAttribute("data-link-arrow"),
      kind: marker.getAttribute("data-marker-kind"),
      variant: marker.getAttribute("data-marker-variant"),
      ariaHidden: marker.getAttribute("aria-hidden"),
      hidden: marker.hasAttribute("hidden"),
    }, "Семантические атрибуты отражают вариант и назначенный конец, сохраняя декоративную роль").toEqual({
      owner: props.context.ownerId,
      side: props.context.side,
      kind: "arrow",
      variant: expected.variant,
      ariaHidden: "true",
      hidden: false,
    })
  })
})
