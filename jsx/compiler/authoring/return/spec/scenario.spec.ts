/** Прямой JSX return сохраняет идентичность исходного AST. */
import {describe, expect, test} from "bun:test"
import {API} from "typescript/unstable/async"
import {resolve} from "node:path"
import {isFunctionDeclaration, isReturnStatement} from "typescript/unstable/ast/is"
import readReturn, {type ImmersiveJsxCompilerAuthoringReturn} from "@zavx0z/immersive-jsx-compiler-authoring-return"

describe.each([
  {name: "Возврат JSX", props: {file: "fixture/components.tsx", functionName: "Example", jsx: true}},
  {name: "Скалярный возврат", props: {file: "fixture/components.tsx", functionName: "useExample", jsx: false}},
])("$name", async ({props}) => {
  const path = resolve(import.meta.dir, props.file)
  const api = new API({cwd: resolve(import.meta.dir, "../../../../..")})
  let snapshot: Awaited<ReturnType<API["updateSnapshot"]>> | undefined
  let result: ImmersiveJsxCompilerAuthoringReturn.Output
  let expected: ImmersiveJsxCompilerAuthoringReturn.Output
  try {
    snapshot = await api.updateSnapshot({openFiles: [path]})
    const project = await snapshot.getDefaultProjectForFile(path)
    const source = await project?.program.getSourceFile(path)
    const declaration = source?.statements.filter(isFunctionDeclaration).find(node => node.name?.text === props.functionName)
    if (declaration === undefined) throw new Error(`В фикстуре отсутствует функция ${props.functionName}`)
    const statement = declaration.body?.statements[0]
    if (statement === undefined || !isReturnStatement(statement)) {
      throw new Error(`Функция ${props.functionName} не начинается с return`)
    }
    expected = props.jsx ? statement : null
    result = readReturn(declaration)
  } finally {
    try {
      await snapshot?.dispose()
    } finally {
      await api.close()
    }
  }

  test("Выбор return", () => {
    expect(result, "JSX сохраняет исходный узел return, а скалярный результат даёт null").toBe(expected)
  })
})
