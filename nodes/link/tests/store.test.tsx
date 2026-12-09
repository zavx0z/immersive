/** Подписка изменяет геометрию уже смонтированного пути и освобождается при снятии Link. */
import {expect, test} from "bun:test"
import {createDocument, createDomRoot, MouseEvent} from "@zavx0z/immersive-dom"
import Link, {type ImmersiveNodesLink} from "@zavx0z/immersive-nodes-link"

test("Внешний снимок обновляет тот же путь и его наконечник после активации", () => {
  const document = createDocument()
  const host = document.createElement("div")
  document.append(host)
  const root = createDomRoot(host)
  const listeners = new Set<() => void>()
  let snapshot: ReturnType<NonNullable<ImmersiveNodesLink.Input["store"]>["getSnapshot"]> = {
    id: "bound",
    title: "Исходная связь",
    route: {kind: "orthogonal", points: [{x: 10, y: 20}, {x: 90, y: 20}]},
    endArrow: true,
  }
  const store = {
    getSnapshot: () => snapshot,
    /**
    Подключает наблюдателя к контролируемому снимку теста.

    @param listener - Запрашивает обновлённый снимок после активации.
    @returns Функция удаления этого наблюдателя.
    */
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
  /** Перемещает маршрут и сообщает подписчикам о выборе связи. */
  const activate = () => {
    snapshot = {
      ...snapshot,
      selected: true,
      title: "Перемещённая связь",
      route: {kind: "orthogonal", points: [{x: 10, y: 55}, {x: 90, y: 55}]},
    }
    for (const listener of listeners) listener()
  }
  const replacementListeners = new Set<() => void>()
  const replacement = {
    ...snapshot,
    id: "replacement",
    title: "Заменивший Store",
    route: {kind: "orthogonal", points: [{x: 10, y: 80}, {x: 90, y: 80}]} as const,
  }
  const replacementStore = {
    getSnapshot: () => replacement,
    subscribe: (listener: () => void) => {
      replacementListeners.add(listener)
      return () => { replacementListeners.delete(listener) }
    },
  }
  const fallbackRoute = {kind: "orthogonal", points: [{x: 5, y: 8}, {x: 80, y: 8}]} as const
  let replacementClicks = 0
  /** Учитывает активацию через обработчик новых прямых полей. */
  const countClick = () => { replacementClicks += 1 }
  /**
  Передаёт обновлённые поля одному экземпляру компонента.

  @param source - Текущее заимствованное хранилище либо возврат к прямым полям.
  @param onActivate - Обработчик актуальной версии прямых полей.
  */
  const render = (source: ImmersiveNodesLink.Input["store"], onActivate: () => void) => {
    root.render(
      <Link
        id="fallback"
        title="Прямые поля"
        route={fallbackRoute}
        store={source}
        onActivate={onActivate}
      />,
    )
    root.flush()
  }
  try {
    render(store, activate)
    const path = host.querySelector('[data-link-id="bound"]')
    const marker = host.querySelector('[data-link-arrow="end"]')
    if (!path || !marker) throw new Error("Ожидались путь Store и его наконечник")
    expect(listeners.size).toBe(1)
    expect(path.getAttribute("d")).toBe("M 10 20 L 90 20")
    const firstArrow = marker.getAttribute("d")
    path.dispatchEvent(new MouseEvent("click", {bubbles: true}))
    root.flush()
    expect(host.querySelector("[data-link-id]")).toBe(path)
    expect(host.querySelector("[data-link-arrow]")).toBe(marker)
    expect(path.getAttribute("d")).toBe("M 10 55 L 90 55")
    expect(path.getAttribute("aria-label")).toBe("Перемещённая связь")
    expect(path.getAttribute("aria-selected")).toBe("true")
    expect(marker.getAttribute("d")).not.toBe(firstArrow)

    render(replacementStore, countClick)
    expect(listeners.size).toBe(0)
    expect(replacementListeners.size).toBe(1)
    expect(host.querySelector('[data-link-id="replacement"]')).toBe(path)
    expect(path.getAttribute("d")).toBe("M 10 80 L 90 80")
    path.dispatchEvent(new MouseEvent("click", {bubbles: true}))
    expect(replacementClicks).toBe(1)

    render(undefined, countClick)
    expect(replacementListeners.size).toBe(0)
    expect(host.querySelector('[data-link-id="fallback"]')).toBe(path)
    expect(path.getAttribute("aria-label")).toBe("Прямые поля")
    expect(path.getAttribute("d")).toBe("M 5 8 L 80 8")
    expect(host.querySelector("[data-link-arrow]")).toBeNull()

    render(replacementStore, countClick)
    expect(replacementListeners.size).toBe(1)
  } finally {
    try { root.unmount() } finally { host.remove() }
  }
  expect(listeners.size).toBe(0)
  expect(replacementListeners.size).toBe(0)
})
