/** Разные представления сохраняют адрес и внешнее состояние ноды в общем Document. */
import {afterAll, describe, expect, test} from "bun:test"
import createHeadless from "@zavx0z/immersive-headless"
import {DiagramNode, ParameterNode, ContentNode} from "@zavx0z/immersive-nodes-node"
import Typography from "@zavx0z/immersive-ui-component-typography"

describe.each([
  {name: "Ноды", props: {selected: false, hidden: false}},
  {name: "Выбранные ноды", props: {selected: true, hidden: false}},
  {name: "Скрытые ноды", props: {selected: false, hidden: true}},
])("$name", async ({props}) => {
  const headless = createHeadless({width: 320, height: 600})
  afterAll(() => headless.dispose())
  const element = await headless.render(
    <section
      style={css`
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        padding: 8px;
      `}
    >
      <DiagramNode
        id="diagram"
        description="Описание диаграммы"
        selected={props.selected}
        hidden={props.hidden}
        intrinsic
        style={css`
          position: relative;
          max-width: 100%;
        `}
      />
      <ParameterNode
        id="parameter"
        label="Параметры"
        selected={props.selected}
        hidden={props.hidden}
        parameters={[]}
        sockets={[]}
        style={css`
          position: relative;
          max-width: 100%;
        `}
      />
      <ContentNode
        id="content"
        label="Содержимое"
        selected={props.selected}
        hidden={props.hidden}
        parameters={[]}
        sockets={[]}
        style={css`
          position: relative;
          max-width: 100%;
        `}
      >
        <Typography
          text="Авторское содержимое"
        />
      </ContentNode>
    </section>
  )
  test("Общий протокол ноды", () => {
    const nodes = [...element.querySelectorAll("[data-node-id]")]
    expect(nodes.map(node => node.getAttribute("data-node-id")), "Каждый участник сохраняет один собственный адрес").toEqual(["diagram", "parameter", "content"])
    expect(nodes.map(node => node.getAttribute("aria-selected")), "Выбор остаётся у вызывающего владельца").toEqual(Array(3).fill(String(props.selected)))
    expect(nodes.map(node => node.hasAttribute("hidden")), "Скрытие не удаляет элементы").toEqual(Array(3).fill(props.hidden))
    expect(nodes.every(node => node.ownerDocument === element.ownerDocument), "Представления принадлежат одному Document").toBeTrue()
    expect(element.querySelectorAll("canvas"), "Ноды не создают собственный Canvas").toHaveLength(0)
  })

  test("Геометрия нод соответствует видимости", () => {
    const bounds = [...element.querySelectorAll("[data-node-id]")].map(node => node.getBoundingClientRect())
    if (props.hidden) {
      expect(bounds.every(box => box.width === 0 && box.height === 0), "Скрытые узлы не занимают места в раскладке").toBeTrue()
      return
    }

    const area = element.getBoundingClientRect()
    expect(bounds.every(box =>
      box.width > 0 && box.height > 0 &&
      box.left >= area.left && box.right <= area.right &&
      box.top >= area.top && box.bottom <= area.bottom
    ), "Видимые ноды целиком помещаются в узкую область показа").toBeTrue()
    expect(bounds.every((box, index) => index === 0 || bounds[index - 1]!.bottom < box.top),
      "Ноды располагаются сверху вниз с промежутком").toBeTrue()
  })
})
