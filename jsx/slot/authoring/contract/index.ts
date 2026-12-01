import type {Expression, FunctionDeclaration, JsxChild, JsxElement, JsxSelfClosingElement, SourceFile} from "typescript/unstable/ast"
import type {Project} from "typescript/unstable/async"
import type {JsxOrigin} from "./origin.ts"

/** Синтаксический анализ слотов в одном исходном файле JSX. */
export declare namespace ImmersiveJsxSlotAuthoring {
  /** AST исходного файла в снимке TypeScript. */
  type Input = SourceFile

  /**
  Операции над объявлениями точек вставки и назначениями непосредственных детей.

  @property validate - Проверяет допустимость объявлений и назначений в исходном файле.

  @property outlets - Возвращает объявленные компонентом точки вставки в порядке исходника.

  @property childName - Определяет имя слота для одного непосредственного ребёнка.

  @property origins - Находит исходные JSX-узлы выражения через объявления проекта или возвращает null.

  @property originName - Читает общее назначение найденных узлов. Разные назначения условных ветвей отклоняются.

  @property attribute - Читает статический атрибут name или slot у JSX-элемента.

  @property prepare - Подготавливает передачу назначений в указанный модуль. Без него возвращает исходный текст.
  */
  interface Output {
    validate(): void
    outlets(declaration: FunctionDeclaration): readonly string[]
    childName(child: JsxChild): string
    origins(expression: Expression, project: Project): Promise<readonly JsxOrigin[] | null>
    originName(origins: readonly JsxOrigin[]): string
    attribute(element: JsxElement | JsxSelfClosingElement, name: "name" | "slot"): string | undefined
    prepare(transportModule?: string): string
  }
}
