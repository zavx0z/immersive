/**
Link показывает заданный маршрут и готовый контур конца в том же документе.
Пустой набор контуров отключает также запрошенный флагом наконечник.
@packageDocumentation
*/
import {afterAll, describe, expect, test} from "bun:test"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import {createDocument, createDomRoot, MouseEvent} from "@zavx0z/immersive-dom"
import Link, {type ImmersiveNodesLink} from "@zavx0z/immersive-nodes-link"

describe.each([
  {
    name: "Связь с готовым наконечником",
    props: {
      initial: {
        id: "edge",
        title: "Связь с наконечником",
        route: {kind: "orthogonal", points: [{x: 20, y: 30}, {x: 150, y: 30}]},
        markers: [{
          side: "end",
          d: "M 150 30 L 126 36 L 123 31 L 130 23 L 150 30",
          tip: {x: 150, y: 30},
          points: [{x: 150, y: 30}, {x: 126, y: 36}, {x: 130, y: 23}],
        }],
        endArrow: true,
      },
      next: {
        id: "edge",
        title: "Перемещённая связь",
        route: {kind: "orthogonal", points: [{x: 25, y: 58}, {x: 170, y: 58}]},
        selected: true,
        endArrow: true,
        markers: [{
          side: "end",
          d: "M 170 58 L 146 64 L 143 59 L 150 51 L 170 58",
          tip: {x: 170, y: 58},
          points: [{x: 170, y: 58}, {x: 146, y: 64}, {x: 150, y: 51}],
        }],
      },
    },
    expected: {path: "M 20 30 L 150 30", marker: "M 150 30 L 126 36 L 123 31 L 130 23 L 150 30"},
  },
  {
    name: "Связь без наконечников",
    props: {
      initial: {
        id: "edge",
        title: "Связь без наконечников",
        route: {kind: "orthogonal", points: [{x: 15, y: 30}, {x: 160, y: 30}]},
        markers: [],
        endArrow: true,
      },
      next: {
        id: "edge",
        title: "Перемещённая связь",
        route: {kind: "orthogonal", points: [{x: 25, y: 58}, {x: 170, y: 58}]},
        selected: true,
        endArrow: true,
        markers: [],
      },
    },
    expected: {path: "M 15 30 L 160 30", marker: null},
  },
] as const)("$name", ({props, expected}: Readonly<{
  props: Readonly<{initial: ImmersiveNodesLink.Input, next: ImmersiveNodesLink.Input}>
  expected: Readonly<{path: string, marker: string | null}>
}>) => {
  const selection = new Parameter<boolean>("selected", false)
  const store = {
    subscribe: (listener: () => void) => selection.subscribe(listener),
    getSnapshot: () => selection.value ? props.next : props.initial,
  }
  const document = createDocument()
  const host = document.createElement("div")
  document.append(host)
  const root = createDomRoot(host)
  afterAll(() => {
    try { root.unmount() } finally { host.remove() }
  })
  root.render(
    <section
      role="region"
      aria-label="Пример связи"
      style={css`
        position: relative;
        width: 240px;
        height: 100px;
      `}
    >
      <Link
        id={props.initial.id}
        title={props.initial.title}
        route={props.initial.route}
        store={store}
        onActivate={() => selection.set(!selection.value)}
      />
    </section>,
  )
  root.flush()
  const path = host.querySelector("[data-link-id]")
  if (!path) throw new Error("Ожидался путь связи")
  const marker = host.querySelector("[data-link-arrow]")

  test("Геометрия и название связи", () => {
    expect(path.getAttribute("d"), "Путь соединяет заданные точки").toBe(expected.path)
    expect(path.getAttribute("aria-label"), "Доступное имя соответствует связи").toBe(props.initial.title)
  })

  test("Готовый контур конца связи", () => {
    expect(marker?.getAttribute("d") ?? null, "Готовый контур имеет приоритет над стрелкой по умолчанию").toBe(expected.marker)
    expect(path.getAttribute("data-link-end-arrow"), "Флаг пути отражает наличие контура").toBe(expected.marker ? "true" : null)
  })

  test("Активация перемещает существующий путь через Store", () => {
    path.dispatchEvent(new MouseEvent("click", {bubbles: true}))
    root.flush()
    expect(host.querySelector("[data-link-id]"), "Подписка сохраняет элемент маршрута").toBe(path)
    expect(path.getAttribute("d"), "Новый снимок изменяет положение пути").toBe("M 25 58 L 170 58")
    expect(path.getAttribute("aria-label"), "Путь получил название следующего снимка").toBe(props.next.title)
    expect(path.getAttribute("aria-selected"), "Выбор отражён в существующем элементе").toBe("true")
    expect(host.querySelector("[data-link-arrow]"), "Тот же конец связи обновляется вместе с маршрутом").toBe(marker)
    expect(marker?.getAttribute("d") ?? null, "Готовый контур перемещён в координаты следующего снимка").toBe(props.next.markers?.[0]?.d ?? null)
  })
})
