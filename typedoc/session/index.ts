/**
Открывает одну сессию TypeScript для анализа исходников в их собственном контексте.
Сессия сохраняет единый снимок, аттестует все найденные конфигурации и вычисляет
документы и схемы через native checker без исполнения анализируемых модулей.

@packageDocumentation
*/
import {API} from "typescript/unstable/async"
import type {ImmersiveTypedocSession as Contract} from "./contract"
import {analyzeTypeDocProject} from "./src/analyze-project.ts"
import {attestTypeScriptConfigurations} from "./src/configuration-attestation.ts"

export type {ImmersiveTypedocSession} from "./contract"

/**
Открывает snapshot после аттестации входов. При сбое открытия закрывает API.
Отработавшую сессию закрывает владелец вызова после завершения чтения и verify.
*/
export default async function createTypeDocSession({root, paths}: Contract.Input): Promise<Contract.Output> {
  const configurations = await attestTypeScriptConfigurations(paths)
  const api = new API({cwd: root})
  try {
    const snapshot = await api.updateSnapshot({openFiles: [...paths]})
    return {
      async analyze(path) {
        const project = await snapshot.getDefaultProjectForFile(path)
        if (!project) throw new Error(`TypeDoc: исходник не найден: ${path}`)
        return analyzeTypeDocProject(project, path, configurations.sources)
      },
      verify: configurations.verify,
      close: () => api.close(),
    }
  } catch (error) {
    await api.close()
    throw error
  }
}
