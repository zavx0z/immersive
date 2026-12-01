/**
Анализирует несколько TypeScript-документов одной API session и одним snapshot.
Ошибки документов изолированы в строках результата; исходные модули не исполняются.

@packageDocumentation
*/
import {resolve} from "node:path"
import {stat} from "node:fs/promises"
import createSession from "@zavx0z/immersive-typedoc-session"
import {usingBatchSession} from "./src/session.ts"
import type {ImmersiveTypedocBatch as Contract} from "./contract"
import type {Result} from "./contract/result.ts"

export type {ImmersiveTypedocBatch} from "./contract"

/**
Извлекает документы нескольких файлов через одну TypeScript API session.
Экспортированные ambient namespace раскрываются тем же parser с сохранением
публичных квалифицированных имён их типов.

Все пути открываются одним snapshot. Затем каждый документ анализируется независимо:
локальная ошибка записывается в result, а следующие пути продолжают использовать session.

@param input - Project root, непустой ordered набор путей и optional отмена.

@returns Результаты после закрытия session, включая локальные ошибки отдельных путей.

@throws При пустом/повторном пути, отмене либо невозможности создать общий snapshot.

@example
```ts
const batch = await analyzeTypeDocs({
  root: projectRoot,
  paths: ["contract/input.ts", "contract/output.ts"],
})
```
*/
export default async function analyzeTypeDocs(input: Contract.Input): Promise<Contract.Output> {
  const root = resolve(input.root)
  if (!Array.isArray(input.paths) || input.paths.length === 0) throw new Error("TypeDoc batch: paths должен быть непустым массивом")
  const paths = input.paths.map(path => resolve(root, path))
  if (new Set(paths).size !== paths.length) throw new Error("TypeDoc batch: paths не должен содержать повторные пути")
  input.signal?.throwIfAborted()
  const missing = new Set<string>()
  for (const path of paths) {
    if (!(await stat(path).catch(() => undefined))?.isFile()) missing.add(path)
  }
  input.signal?.throwIfAborted()
  const existing = paths.filter(path => !missing.has(path))
  if (existing.length === 0) return {results: paths.map(path => ({ok: false, path, error: `TypeDoc batch: исходник не найден: ${path}`}))}
  return usingBatchSession(
    () => createSession({root, paths: existing}),
    async session => {
      const results: Result[] = []
      for (const path of paths) {
        input.signal?.throwIfAborted()
        if (missing.has(path)) {
          results.push({ok: false, path, error: `TypeDoc batch: исходник не найден: ${path}`})
          continue
        }
        try {
          results.push({ok: true, path, analysis: await session.analyze(path)})
        } catch (error) {
          if (input.signal?.aborted) throw input.signal.reason
          results.push({ok: false, path, error: error instanceof Error ? error.message : String(error)})
        }
      }
      await session.verify()
      return {results}
    },
  )
}
