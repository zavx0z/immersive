import {afterAll, describe, expect, test} from "bun:test"
import validateSlotContracts from "@zavx0z/immersive-jsx-slot-contract"
import {barrelSource, childSource, contractSource, createSlotContractFixture, receiverSource} from "./fixture/index.ts"

const fixture = await createSlotContractFixture({
  "children.tsx": childSource,
  "contract.ts": contractSource,
  "barrel.ts": barrelSource,
  "receiver.tsx": receiverSource,
  "alias.tsx": `
import {Panel} from "./receiver"
import {Button, IconButton} from "./children"
export function Application() {
  return <Panel>
    <Button slot="header" />
    <IconButton />
  </Panel>
}`,
  "conditional.tsx": `
import {Panel} from "./receiver"
import {Button} from "./children"
export function Application(props: {visible: boolean}) {
  return <Panel>
    <Button slot="header" />
    {[]}
    {props.visible ? <Button slot="footer" /> : null}
  </Panel>
}`,
  "union.tsx": `
import {Panel} from "./receiver"
import {Button, IconButton} from "./children"
export function Application(props: {visible: boolean}) {
  return <Panel>
    {props.visible ? <Button slot="header" /> : <IconButton slot="header" />}
    {[]}
  </Panel>
}`,
  "optional-array.tsx": `
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {Button} from "./children"
export function OptionalPanel(): JSX.Element<{default?: readonly typeof Button[]}> {
  return <slot />
}
export function Application() {return <OptionalPanel />}
`,
  "keyed.tsx": `
import {Panel} from "./receiver"
import {Button, IconButton} from "./children"
export function Application(props: {items: readonly string[]}) {
  return <Panel>
    <IconButton slot="header" />
    {props.items.map(id => <Button key={id} label={id} />)}
  </Panel>
}`,
  "forward.tsx": `
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import {Panel} from "./receiver"
import type {Button, IconButton} from "./children"
export function Forward(): JSX.Element<{header: typeof Button, default: readonly typeof IconButton[]}> {
  return <Panel>
    <slot name="header" slot="header" />
    <slot />
  </Panel>
}`,
  "unrestricted.tsx": `
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import {TwinButton} from "./children"
export function AnyPanel(): JSX.Element<{default: JSX.Element}> {
  return <slot />
}
export function Application() {
  return <AnyPanel><TwinButton /></AnyPanel>
}`,
  "text.tsx": `
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
export function TextPanel(): JSX.Element<{default: string | number}> {
  return <slot />
}
export function Application() {
  return <TextPanel>{0}</TextPanel>
}`,
  "optional-text.tsx": `
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
export function TextPanel(): JSX.Element<{default?: string}> {return <slot />}
export function Application(props: {text: string}) {return <TextPanel>{props.text}</TextPanel>}
`,
  "memo.tsx": `
import {memo} from "@zavx0z/immersive-component"
import {Panel} from "./receiver"
import {Button} from "./children"
const RememberedPanel = memo(Panel)
export function Application() {
  return <RememberedPanel>
    <Button slot="header" />
    {[]}
  </RememberedPanel>
}`,
  "stored.tsx": `
import {Panel} from "./receiver"
import {Button, IconButton} from "./children"
const variants = ["first", "next"].map(label => ({
  slots: {arbitraryAlias: <Button slot="header" label={label} />},
  body: <IconButton label={label} />,
}))
variants.forEach(({slots, body}) => consume(<Panel>{slots.arbitraryAlias}{body}</Panel>))
export function consume(value: unknown) {}
`,
  "untyped.tsx": `
export function PlainPanel() {return <slot />}
export function Ordinary() {return <button />}
export function Application(props: {unknown: any}) {
  return <>
    <PlainPanel>{props.unknown}</PlainPanel>
    <PlainPanel>{props.unknown}</PlainPanel>
  </>
}`,
})
afterAll(() => fixture.close())

describe.each([
  {name: "Alias и type-only re-export", props: {file: "alias.tsx"}, warning: false},
  {name: "Необязательная одиночная область", props: {file: "conditional.tsx"}, warning: false},
  {name: "Разрешённый union условных ветвей", props: {file: "union.tsx"}, warning: false},
  {name: "Необязательная коллекция отсутствует", props: {file: "optional-array.tsx"}, warning: false},
  {name: "Keyed коллекция", props: {file: "keyed.tsx"}, warning: false},
  {name: "Типизированная передача слота", props: {file: "forward.tsx"}, warning: false},
  {name: "Общий JSX.Element", props: {file: "unrestricted.tsx"}, warning: false},
  {name: "Явный текстовый тип", props: {file: "text.tsx"}, warning: false},
  {name: "Необязательный динамический текст", props: {file: "optional-text.tsx"}, warning: false},
  {name: "Получатель memo", props: {file: "memo.tsx"}, warning: false},
  {name: "JSX из Storybook object variants", props: {file: "stored.tsx"}, warning: false},
  {name: "Получатель без схемы", props: {file: "untyped.tsx"}, warning: true},
])("$name", async ({name, props, warning}) => {
  const input = await fixture.input(props.file)
  const result = await validateSlotContracts(input)

  test("Неблокирующие сообщения", () => {
    expect(result.diagnostics.map(diagnostic => ({code: diagnostic.code, component: diagnostic.component})),
      "Явная схема проверяется без предупреждений; нетипизированный получатель получает одно сообщение, обычный компонент без slot не требует схемы").toEqual(warning
      ? [{code: "JSX-SLOTS-UNTYPED", component: "PlainPanel"}]
      : [])
  })
  test("Исходник остаётся авторским", () => {
    expect(input.sourceFile.text, "Проверка не превращает type-only контракт в runtime metadata").toContain("export function")
  })
  /** @remarks Импортированный контракт нужен вариантам Panel; локальные схемы не имеют этих файлов. */
  describe.skipIf(![
    "Alias и type-only re-export",
    "Необязательная одиночная область",
    "Разрешённый union условных ветвей",
    "Keyed коллекция",
    "Типизированная передача слота",
    "Получатель memo",
  ].includes(name))("Зависимости типов", () => {
    test("Декларации и промежуточный re-export", () => {
      expect(result.dependencyPaths, "Изменение любого участника type-only цепочки требует повторной проверки сценария").toEqual(expect.arrayContaining([
        `${fixture.directory}/barrel.ts`,
        `${fixture.directory}/contract.ts`,
        `${fixture.directory}/children.tsx`,
      ]))
    })
  })
})

describe.each([
  {name: "Безымянная область", field: "default", expected: ""},
  {name: "Именованная область", field: "header", expected: "header"},
  {name: "Имя с другим регистром", field: "Default", expected: "Default"},
  {name: "Имя с пробелами", field: " default ", expected: " default "},
])("$name", ({field, expected}) => {
  test("Имя поля контракта", () => {
    expect(validateSlotContracts.nameForField(field), "Только поле default обозначает безымянную область").toBe(expected)
  })
})
