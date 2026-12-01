import type {SourceFile} from "typescript/unstable/ast"
import type {Project} from "typescript/unstable/async"
import type {SlotContractDiagnostic} from "./diagnostic.ts"

/** Статическая проверка типовых контрактов слотов JSX. */
export declare namespace ImmersiveJsxSlotContract {
  /**
  Подготовленный нативным TypeScript проект и принадлежащий ему JSX-исходник.

  @property sourceFile - AST проверяемого файла того же snapshot, что и project.
  Исходный текст и объявления типов не переписываются.

  @property project - Владелец checker и разрешённых им объявлений.
  Вызвавший код сохраняет snapshot до завершения проверки и освобождает его сам.
  */
  interface Input {
    readonly sourceFile: SourceFile
    readonly project: Project
  }

  /**
  Принятые отношения слотов и сведения, необходимые сценарию для сохранения результата проверки.

  @property diagnostics - По одному предупреждению на компонент со слотами без схемы.
  Отсутствие точек вставки не требует предупреждения.

  @property dependencyPaths - Исходники деклараций, повлиявших на разрешение контрактов.
  Сохранённая проверка относится к этим версиям, включая type-only зависимости.
  */
  interface Output {
    readonly diagnostics: readonly SlotContractDiagnostic[]
    readonly dependencyPaths: readonly string[]
  }
}
