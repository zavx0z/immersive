/** Диагностика отклонённого JSX с точным исходным файлом.

@packageDocumentation
*/
import type {ImmersiveJsxCompilerError} from "./contract"
export type {ImmersiveJsxCompilerError} from "./contract"

/** Ошибка сохраняет причину и путь файла для диагностики компилятора и плагина сборки. */
export default class JsxCompileError extends Error implements ImmersiveJsxCompilerError.Output {
  override readonly name = "JsxCompileError"

  constructor(message: ImmersiveJsxCompilerError.Input[0], readonly sourcePath: ImmersiveJsxCompilerError.Input[1]) {
    super(`${sourcePath}: ${message}`)
  }
}
