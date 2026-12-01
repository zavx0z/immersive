import {expect, test} from "bun:test"
import {mkdtemp, rm} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import createTypeDocSession from "@zavx0z/immersive-typedoc-session"

test("снимок учитывает расширение модуля и отклоняет изменившийся extends", async () => {
  const root = await mkdtemp(join(tmpdir(), "typedoc-session-"))
  const path = join(root, "public.ts")
  const base = join(root, "base.json")
  try {
    await Bun.write(base, JSON.stringify({compilerOptions: {strict: true, noEmit: true, types: []}}))
    await Bun.write(join(root, "tsconfig.json"), JSON.stringify({extends: "./base.json", include: ["*.ts"]}))
    await Bun.write(join(root, "state.ts"), "export interface State { title: string }")
    await Bun.write(join(root, "augment.ts"), 'import "./state.ts"\ndeclare module "./state.ts" { interface State { level?: number } }\nthrow new Error("Не исполнять исходник")')
    await Bun.write(path, 'import "./augment.ts"\nimport type {State} from "./state.ts"\nexport type Input = Readonly<{state: State}>')
    const session = await createTypeDocSession({root, paths: [path]})
    try {
      const result = await session.analyze(path)
      expect(result.document.declarations[0]?.schema?.properties?.state?.properties?.level?.type).toBe("number")
      expect(result.sources.some(source => source.path === base)).toBe(true)
      await session.verify()
      await Bun.write(base, JSON.stringify({compilerOptions: {strict: false, noEmit: true, types: []}}))
      await expect(session.verify()).rejects.toThrow(`TypeDoc: конфигурация изменилась во время анализа: ${base}`)
    } finally {
      await session.close()
    }
  } finally {
    await rm(root, {recursive: true, force: true})
  }
})
