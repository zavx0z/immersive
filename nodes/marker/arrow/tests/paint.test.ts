/**
Проверяет команды рисования {@link Arrow} через {@link createDocumentRenderer},
сохраняя тот же элемент при обновлениях выбранности, доступности и видимости.
Рендерер и тестовый DOM-корень освобождаются в конце, включая ошибку проверки.

@packageDocumentation
*/
import {expect, test} from "bun:test"
import {createDocument, createDomRoot, isDOMComponentConstructor} from "@zavx0z/immersive-dom"
import Arrow, {type ImmersiveNodesMarkerArrow} from "@zavx0z/immersive-nodes-marker-arrow"
import {createDocumentRenderer} from "@zavx0z/immersive-renderer-html"

/**
Привязка конца в CSS-пикселях видимой области для сравнения состояний.
Форма контекста принадлежит {@link ImmersiveNodesMarkerArrow.Input}.
*/
const context: ImmersiveNodesMarkerArrow.Input["context"] = {
  position: {x: 60, y: 60},
  direction: {x: 1, y: 0},
  ownerId: "edge",
  side: "end",
  color: "#45689a",
  strokeWidth: 2,
  selected: false,
  disabled: false,
  hidden: false,
}

test("Состояния связи меняют рисование того же наконечника", () => {
  if (!isDOMComponentConstructor(Arrow)) throw new TypeError("Ожидался скомпилированный Arrow")
  const document = createDocument()
  const host = document.createElement("div")
  document.append(host)
  const root = createDomRoot(host)
  const renderer = createDocumentRenderer({document, root: host, viewport: {width: 120, height: 100}})
  try {
    root.render(Arrow, {context})
    const marker = host.querySelector("vector-path")
    if (!marker) throw new Error("Ожидался vector-path наконечника")
    /**
    Обновляет CPU-кадр {@link createDocumentRenderer} после смены состояния и
    отбирает команды, принадлежащие исходному элементу наконечника.

    @returns Записи рисования этого элемента. Для скрытого наконечника список пуст.
    */
    const paint = () => renderer.flush().displayList.filter(item => item.node === marker)
    expect(paint(), "Открытый наконечник использует переданную толщину и цвет контура").toMatchObject([
      {kind: "path", key: "path", stroke: "#45689a", strokeWidth: 2, opacity: 1},
    ])

    const selected = {...context, selected: true, disabled: true}
    root.render(Arrow, {context: selected})
    expect(host.querySelector("vector-path"), "Выбор и отключение связи сохраняют Element").toBe(marker)
    expect(paint(), "Выбранный контур имеет приоритет толщины и остаётся полупрозрачным при отключении связи").toMatchObject([
      {key: "path", strokeWidth: 3.4, opacity: .45},
    ])

    root.render(Arrow, {context: selected, variant: "filled", offset: 2})
    expect(paint(), "Заполненный вариант использует цвет связи без дополнительного контура").toMatchObject([
      {key: "path-fill", fill: "#45689a", strokeWidth: 0, opacity: .45},
    ])
    root.render(Arrow, {context: {...selected, hidden: true}, variant: "filled"})
    expect(marker.hasAttribute("hidden"), "Постоянный семантический элемент принимает состояние скрытия").toBe(true)
    expect(paint(), "Скрытый контекст исключает наконечник из списка рисования").toEqual([])
  } finally {
    try { root.unmount() } finally {
      try { renderer.dispose() } finally { host.remove() }
    }
  }
})
