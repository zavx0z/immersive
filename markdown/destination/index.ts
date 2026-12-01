/**
Сбор адресов ресурсов из той же безопасной модели, которую показывает Markdown.
Разбор принадлежит parser, обход модели — частному помощнику; разрешение файлов
и загрузка ресурсов остаются у вызывающего инструмента.

@packageDocumentation
*/
import type {ImmersiveMarkdownDestination} from "./contract"
export type {ImmersiveMarkdownDestination} from "./contract"
import parseMarkdown from "@zavx0z/immersive-markdown-parser"
import {collectDestinations} from "./src/collect.ts"

/**
Собирает ссылки и изображения из исходника без загрузки и повторного разрешения адресов.

@param input - Исходный Markdown согласно {@link ImmersiveMarkdownDestination.Input}.
@returns Уникальные адреса по {@link ImmersiveMarkdownDestination.Output}, в порядке обхода модели.
@throws TypeError при нестроковом source.

@example
```ts
const {destinations} = markdownDestinations({source: "[Документ](./guide.md)"})
```
*/
export default function markdownDestinations(input: ImmersiveMarkdownDestination.Input): ImmersiveMarkdownDestination.Output {
  return Object.freeze({destinations: collectDestinations(parseMarkdown({source: input.source}).blocks)})
}
