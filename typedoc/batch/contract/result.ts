import type {ImmersiveTypedocSession} from "@zavx0z/immersive-typedoc-session"

/** Сериализуемый результат анализа внутри общей сессии. */
type Analysis = Awaited<ReturnType<ImmersiveTypedocSession.Output["analyze"]>>

/** Успешный результат одного пути без объектов TypeScript compiler. */
export interface AnalyzeTypeDocsSuccess {
  readonly ok: true
  readonly path: string
  readonly analysis: Analysis
}

/** Локальная ошибка одного пути, не отменяющая анализ соседних документов. */
export interface AnalyzeTypeDocsFailure {
  readonly ok: false
  readonly path: string
  readonly error: string
}

/** Результат одного пути в общей TypeScript API session. */
export type Result = AnalyzeTypeDocsSuccess | AnalyzeTypeDocsFailure
