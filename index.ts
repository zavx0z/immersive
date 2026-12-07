/**
Документ, элементы и подключение одного приложения Immersive.

Императивный JavaScript, JS Template с CSS и готовые JSX-компоненты используют
одни узлы, состояние свойств, события и жизненный цикл Document. Browser
подключает этот Document к Canvas, общему вводу и циклу кадров.
XReact предоставляет авторские JSX, hooks и compiler в отдельном входе
`@zavx0z/immersive/XReact`; готовому компоненту этот модуль не требуется.

Компонент с одним intrinsic root создаёт сам этот Element. Для тегов,
предоставленных фабрикой Document, сохраняются её объект и prototype.
Фрагмент сохраняет область настоящих Nodes через DOMGroup; дополнительный
host Element не создаётся. Методы update/dispose исполняют код конкретного
компонента, а изменение дерева и lifecycle принадлежат DOM.

Содержимое слотов передаётся готовыми узлами. createDomRoot хранит фактический
результат в current; этот же Element или DOMGroup можно переносить обычным
append между областями одного Document. Выбранный для измерения внутренний
Element не заменяет весь DOMGroup при переносе.

Точные публичные пути принадлежат package.json#exports. UI, Nodes, Markdown
и пространственные компоненты загружаются отдельными готовыми ESM-модулями.
Компоненты не требуют MetaFor или Storybook.

@example
```ts
import {createDocument, createDomRoot} from "@zavx0z/immersive"

const {Pane} = await import("@zavx0z/immersive/ui")
const document = createDocument()
const host = document.createElement("main")
document.append(host)
const content = document.createElement("p")
content.textContent = "Обычный DOM внутри готового компонента"
const root = createDomRoot(host)
root.render(Pane, {variant: "outlined"}, {content: {"": content}})
```

@packageDocumentation
*/
export * from "@zavx0z/immersive-dom"
export * from "@zavx0z/immersive-dom/space"
export * from "@zavx0z/immersive-dom/viewpoint"
export * from "@zavx0z/immersive-dom/display"
export * from "@zavx0z/immersive-dom/hud"
export {default as createRoot, type ImmersiveBrowser} from "@zavx0z/immersive-browser"
import type {ImmersiveBrowser} from "@zavx0z/immersive-browser"
import DocumentEnvironment, {type ImmersiveBrowserDocumentEnvironment} from "@zavx0z/immersive-browser-document-environment"

/** Существующий Browser hook transport готовых приложений. */
export const documentEnvironment = DocumentEnvironment.forDocument
export type Root = ImmersiveBrowser.Output
export type RootOptions = NonNullable<ImmersiveBrowser.Input[1]>
export type RootSize = ImmersiveBrowserDocumentEnvironment.Input[1]
export type FrameLoop = ImmersiveBrowserDocumentEnvironment.Input[2]
export type RootState = ReturnType<ImmersiveBrowserDocumentEnvironment.Output["read"]>
export type FrameCallback = Parameters<ImmersiveBrowserDocumentEnvironment.Output["subscribeFrame"]>[0]
export type FrameState = Parameters<FrameCallback>[0]
export type Presentation = Awaited<ReturnType<Root["whenReady"]>>
export type RootDocumentProjection = ReturnType<Presentation["getProjection"]>
export type RootSpaceProjection = Presentation["getProjection"] extends {
  (owner: Presentation["space"]): infer SpaceProjection
  (owner: Parameters<Presentation["getProjection"]>[0]): RootDocumentProjection
} ? SpaceProjection : never
export type RootProjection = RootDocumentProjection | RootSpaceProjection
export type RootWorldRay = NonNullable<ReturnType<RootSpaceProjection["rayForPoint"]>>
export type RootInput = Presentation["input"]
export type RootPointerInput = Parameters<RootInput["pointerDown"]>[0]
export type RootWheelInput = Parameters<RootInput["wheel"]>[0]
export type RootKeyInput = Parameters<Presentation["dispatchKey"]>[2]
type BorrowedResources = NonNullable<RootOptions["borrowed"]>
export type BrowserFontFaceSource = NonNullable<BorrowedResources["fontSources"]>[number]
export type RootLinkedAuthorStyleSheet = NonNullable<BorrowedResources["stylesheets"]>[number]
export type DocumentClipboardController = RootState["clipboard"]
export type ClipboardMenuState = ReturnType<DocumentClipboardController["getSnapshot"]>
export type ClipboardResult = Awaited<ReturnType<DocumentClipboardController["copy"]>>
export type ClipboardAccess = NonNullable<NonNullable<import("@zavx0z/immersive-browser-document-environment-clipboard").ImmersiveBrowserDocumentEnvironmentClipboard.Input[1]>["access"]>
export {createSpaceElementFactories} from "@zavx0z/immersive-space"
