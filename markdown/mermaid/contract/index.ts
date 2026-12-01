export declare namespace ImmersiveMarkdownMermaid {
  /**
  Исходник Mermaid для общего
  {@link @zavx0z/immersive-nodes/view#GraphView | GraphView}.

  @property source - Mermaid-код без Markdown-ограждения.
  Изменение запускает асинхронный разбор; диаграмма показывается после измерения
  нод и готовности раскладки. Ошибка разбора отображается рядом с исходным кодом.

  @example
  ```ts
  const input: ImmersiveMarkdownMermaid.Input = {source: "flowchart LR\nA --> B"}
  ```
  */
  type Input = Readonly<{
    source: string
  }>
}
