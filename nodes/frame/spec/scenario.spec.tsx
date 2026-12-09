/** Рамка показывает подпись и готовую геометрию группы, сохраняя её содержимое. */
import {afterAll, describe, expect, mock, test} from "bun:test"
import {MouseEvent} from "@zavx0z/immersive-dom"
import createHeadless from "@zavx0z/immersive-headless"
import Frame from "@zavx0z/immersive-nodes-frame"
import Typography from "@zavx0z/immersive-ui-component-typography"

describe.each([
  {
    name: "Выбранная рамка",
    props: {
      id: "selected-frame",
      label: "Группа нодов",
      parentFrameId: "parent",
      title: "Описание группы",
      rect: {x: 40, y: 30, width: 280, height: 140},
      selected: true,
      hidden: false,
    },
    slots: {default: <Typography
      text="Содержимое группы"
    />},
    slotText: "Содержимое группы",
  },
  {
    name: "Скрытая рамка",
    props: {
      id: "hidden-frame",
      label: "Скрытая группа",
      title: "Описание скрытой группы",
      rect: {x: 40, y: 30, width: 280, height: 140},
      selected: false,
      hidden: true,
    },
    slots: {default: <Typography
      text="Скрытое содержимое"
    />},
    slotText: "Скрытое содержимое",
  },
])("$name", async ({name, props, slots, slotText}) => {
  const headless = createHeadless({width: 480, height: 320})
  afterAll(() => headless.dispose())
  const activate = mock()
  const frame = await headless.render(
    <Frame
      id={props.id}
      label={props.label}
      parentFrameId={props.parentFrameId}
      title={props.title}
      rect={props.rect}
      selected={props.selected}
      hidden={props.hidden}
      onActivate={activate}
    >
      {slots.default}
    </Frame>,
  )
  const header = frame.querySelector("header[data-frame-label]")!

  test("Адрес и состояние", () => {
    expect({
      tag: frame.localName,
      role: frame.getAttribute("role"),
      id: frame.getAttribute("data-frame-id"),
      parent: frame.getAttribute("data-parent-frame-id"),
      label: frame.getAttribute("aria-label"),
      selected: frame.getAttribute("aria-selected"),
      hidden: frame.hasAttribute("hidden"),
    }, "Рамка сохраняет адрес группы и отображает переданное состояние").toEqual({
      tag: "section",
      role: "option",
      id: props.id,
      parent: props.parentFrameId ?? null,
      label: props.label,
      selected: String(props.selected),
      hidden: props.hidden,
    })
  })

  test("Подпись и подсказка", () => {
    expect(header.textContent, "Заголовок показывает переданную подпись").toBe(props.label)
    expect(header.getAttribute("title"), "Подсказка принадлежит заголовку").toBe(props.title)
    expect(frame.hasAttribute("title"), "Подсказка не распространяется на всю рамку").toBeFalse()
  })

  test("Безымянный слот", () => {
    const [first, content] = Array.from(frame.children)
    expect({headerFirst: first === header, content: content?.textContent},
      "Вызывающая сторона размещает содержимое после заголовка").toEqual({headerFirst: true, content: slotText})
  })

  /** @remarks Геометрия и активация проверяются у видимой выбранной рамки. */
  describe.skipIf(name !== "Выбранная рамка")("Видимая рамка", () => {
    test("Готовая геометрия", () => {
      const container = frame.parentElement!.getBoundingClientRect()
      const bounds = frame.getBoundingClientRect()
      expect({x: bounds.x - container.x, y: bounds.y - container.y, width: bounds.width, height: bounds.height},
        "Внешняя секция занимает переданный прямоугольник Layout").toEqual(props.rect)
    })

    test("Активация", () => {
      const event = new MouseEvent("click", {bubbles: true})
      header.dispatchEvent(event)
      expect(activate.mock.calls, "Одна активация передаётся вызывающей стороне").toHaveLength(1)
      expect(Object.is(activate.mock.calls[0]?.[0], event), "Рамка передаёт исходное событие активации").toBeTrue()
    })
  })

  /** @remarks У скрытой рамки проверяется отсутствие видимой геометрии. */
  describe.skipIf(name !== "Скрытая рамка")("Скрытие", () => {
    test("Границы скрытой рамки", () => {
      const {width, height} = frame.getBoundingClientRect()
      expect({width, height}, "Скрытая рамка не занимает видимой области").toEqual({width: 0, height: 0})
    })
  })
})
