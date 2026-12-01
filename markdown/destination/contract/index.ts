export declare namespace ImmersiveMarkdownDestination {
  /**
  Вход markdownDestinations
  для поиска ссылок и изображений по правилам общего Markdown parser.

  @property source - Исходный Markdown; HTML не исполняется.
  Относительные адреса сохраняются без разрешения относительно базы.
  Нестроковое значение приводит к TypeError.

  @example
  ```ts
  const input: ImmersiveMarkdownDestination.Input = {source: "[Документ](./guide.md)"}
  ```
  */
  type Input = Readonly<{
    source: string
  }>

  /**
  Результат markdownDestinations.
  Объект и массив адресов заморожены; файловые и сетевые ресурсы не загружаются.

  @property destinations - Уникальные разрешённые href/src в порядке первого обнаружения.
  Содержит адреса ссылок и изображений из вложенных блоков, таблиц и оформления.
  При отсутствии адресов возвращается пустой массив.

  @example
  ```ts
  const output: ImmersiveMarkdownDestination.Output = {destinations: ["./guide.md"]}
  ```
  */
  type Output = Readonly<{
    destinations: readonly string[]
  }>
}
