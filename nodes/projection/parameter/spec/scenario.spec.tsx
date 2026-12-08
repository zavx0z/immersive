/** Проекция использует настоящий внешний Store и сохраняет Element при обновлении значения. */
import {afterAll, describe, expect, test} from "bun:test"
import createHeadless from "@zavx0z/immersive-headless"
import type {HTMLButtonElement, HTMLInputElement} from "@zavx0z/immersive-dom"
import ParameterProjection from "@zavx0z/immersive-nodes-projection-parameter"
import ParameterStore from "@zavx0z/immersive-nodes-model-parameter-store"
import {createNodeTree} from "@zavx0z/immersive-nodes-tree"
import createNodeTreeExternalStore from "@zavx0z/immersive-nodes-model-tree-external-store"
import Button from "@zavx0z/immersive-ui-component-button-basic"

describe.each([
  {name: "Числовое значение", props: {value: 2, next: 3}},
  {name: "Отрицательное значение", props: {value: -2, next: -1}},
])("$name", async ({props}) => {
  const parameter = new ParameterStore<number, {label: string}>("value", props.value, {label: "Число"}, {id: "float", version: 1})
  const tree = createNodeTree({nodes: [{id: "source", parameters: [parameter]}]})
  const store = createNodeTreeExternalStore(tree).parameter("source", "value")
  const headless = createHeadless({width: 400, height: 180})
  afterAll(async () => {
    await headless.dispose()
    tree.dispose()
  })
  const element = await headless.render(
    <section>
      <ParameterProjection
        nodeId="source"
        snapshot={parameter.snapshot()}
        sockets={[]}
        store={store}
      />
      <Button
        label="Обновить параметр"
        onClick={() => parameter.set(props.next)}
      />
    </section>
  )
  test("Один Store и устойчивая строка", async () => {
    const input = element.querySelector("input") as HTMLInputElement
    const button = element.lastElementChild as HTMLButtonElement
    expect(input.value, "Первое значение происходит из Store").toBe(String(props.value))
    button.click()
    await Promise.resolve()
    expect(element.querySelector("input"), "Обновление Store не заменяет поле").toBe(input)
    expect(input.value, "Изменение отображается из того же Store").toBe(String(props.next))
    expect(tree.parameter("source", "value"), "Проекция не создаёт второй Store").toBe(parameter)
  })
})
