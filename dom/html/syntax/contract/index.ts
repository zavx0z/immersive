type SyntaxNode = Readonly<{
  type: "element"
  name: string
  attrs: readonly Readonly<{name: string; value: string}>[]
  children: readonly SyntaxNode[]
}> | Readonly<{type: "text"; value: string}> | Readonly<{type: "comment"; value: string}>

/** Синтаксические данные одного фрагмента HTML. */
export declare namespace ImmersiveDomHtmlSyntax {
  /**
  Исходник фрагмента и имя HTML-элемента, задающего контекст разбора.
  По умолчанию разбор использует контекст `body`.
  */
  type Input = readonly [source: string, contextTagName?: string]

  /** Замороженные элементы, атрибуты, текст и комментарии с декодированными значениями. */
  type Output = readonly SyntaxNode[]
}
