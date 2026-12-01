/**
Общая identity контекста медиа для Markdown и хоста документа.
Хост задаёт поведение ссылок, загрузку, открытие и опциональный inline-компонент.

@packageDocumentation
*/
import {createContext} from "@zavx0z/immersive-component/authoring"
import type {ImmersiveMarkdownMedia} from "./contract"
export type {ImmersiveMarkdownMedia} from "./contract"

/** Единственный контекст доставки вложений, читаемый внутри Markdown. */
const MarkdownMediaContext: ImmersiveMarkdownMedia.Output = createContext<ImmersiveMarkdownMedia.Output["defaultValue"]>(null)
export default MarkdownMediaContext
