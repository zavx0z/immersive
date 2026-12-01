/**
Создаёт структурированную документацию экспортируемых type/interface,
включая объявления внутри ambient namespace, через API TypeScript 7.
Импорты разрешает компилятор; исходные модули не исполняются.
Каждая декларация содержит также JSON Schema с описаниями полей из TSDoc.

@packageDocumentation
*/
import {resolve} from "node:path"
import createSession from "@zavx0z/immersive-typedoc-session"
import type {ImmersiveTypedocParser as Contract} from "./contract"
import {resolveTypeDocSource} from "./src/resolve-source.ts"

export type {ImmersiveTypedocParser} from "./contract"

/**
Извлекает документацию экспортируемых type/interface и типов внутри
экспортированных ambient namespace через отдельную сессию TypeScript.
Имена вложенных типов сохраняют публичный путь namespace после реэкспорта.
Разрешает поля {@link Readonly}, {@link Partial}, наследование и tuple; исходные модули не исполняет.
Сессия закрывается перед завершением Promise, в том числе при ошибке.

@param input - {@link Contract.Input}: рабочий root и путь к документируемому файлу.

@returns {@link Contract.Output} с моделью справочника и digest посещённых источников.

@throws Promise отклоняется при отсутствии файла или экспортируемых type/interface,
включая типы внутри namespace,
ошибках TypeScript в анализируемом источнике и посещённых объявлениях.

@example
```ts
const result = await analyzeTypeDoc({root: projectRoot, path: "contract/input.ts"})
```
*/
export default async function analyzeTypeDoc(input: Contract.Input): Promise<Contract.Output> {
  const {root, path} = input
  const absolutePath = await resolveTypeDocSource(root, path)
  const session = await createSession({root: resolve(root), paths: [absolutePath]})
  try {
    const result = await session.analyze(absolutePath)
    await session.verify()
    return result
  } finally {
    await session.close()
  }
}
