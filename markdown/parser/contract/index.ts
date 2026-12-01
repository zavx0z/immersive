import type {MarkdownBlock} from "./model.ts"

export declare namespace ImmersiveMarkdownParser {
  /**
  Вход parseMarkdown для CommonMark
  с таблицами и инертной HTML-проекцией.

  @property source - Исходный текст; нестроковое значение приводит к TypeError.
  HTML разбирается без исполнения и проецируется в разрешённые блоки и фрагменты.

  @property [baseUrl] - База для разрешения относительных href/src: абсолютный URL или путь сайта.
  Без неё относительные адреса сохраняются. Разрешаются только http/https;
  недопустимая ссылка теряет оболочку, недопустимое изображение пропускается.

  @example
  ```ts
  const input: ImmersiveMarkdownParser.Input = {source: "# Заголовок", baseUrl: "/docs/"}
  ```
  */
  type Input = Readonly<{
    source: string
    baseUrl?: string
  }>

  /**
  Результат parseMarkdown для отображения
  документа и поиска его ресурсов. Корневой объект заморожен; модель не содержит живых HTML-узлов.

  @property blocks - Корневые {@link MarkdownBlock} в порядке документа.
  Пустой исходник даёт пустой массив. Позиционные ключи сохраняют структуру разбора,
  но не являются смещениями в исходном тексте.

  @example
  ```ts
  const output: ImmersiveMarkdownParser.Output = {blocks: []}
  ```
  */
  type Output = Readonly<{
    blocks: readonly MarkdownBlock[]
  }>
}
