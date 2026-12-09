/**
Положительная отдельная проверка GPU-кадра заполненного {@link Arrow} с готовым
{@link createHeadless}. Ожидается завершённый кадр и точный семантический путь.

Ресурсы Headless освобождаются после проверки, включая отказ. Известная ошибка
vertex buffer slot 1 в изолированном GPU-кадре передаётся наружу.
Порядок запуска и ограничение записаны в [README владельца](../../README.md).

@packageDocumentation
*/
import assert from "node:assert/strict"
import {realpathSync} from "node:fs"
import {pathToFileURL} from "node:url"

/**
Загружает готовый JavaScript публичного владельца по физическому пути.

@param owner - Scoped-имя готового модуля в текущей установке Bun.

@returns Promise пространства имён готового модуля. Вызывающий код сам выбирает его default.

@throws Ошибка разрешения или импорта модуля. AssertionError, если разрешённый
вход не является JavaScript из каталога `dist`.
*/
async function ready(owner) {
  const path = realpathSync(Bun.resolveSync(owner, import.meta.dir))
  assert.ok(path.includes("/dist/") && path.endsWith(".js"), `Ожидался готовый вход ${owner}`)
  return import(pathToFileURL(path).href)
}

const {default: createHeadless} = await ready("@zavx0z/immersive-headless")
const {default: Arrow} = await ready("@zavx0z/immersive-nodes-marker-arrow")
const headless = createHeadless({width: 240, height: 128})
try {
  const marker = await headless.renderComponent(Arrow, {
    context: {
      position: {x: 40, y: 20},
      direction: {x: 0, y: 1},
      ownerId: "filled-edge",
      side: "end",
      color: "#2d6880",
      strokeWidth: 2,
      selected: false,
      disabled: false,
      hidden: false,
    },
    variant: "filled",
    offset: 2,
  })
  const observed = {
    tag: marker.localName,
    variant: marker.getAttribute("data-marker-variant"),
    path: marker.getAttribute("d"),
  }
  assert.deepEqual(observed, {
    tag: "vector-path",
    variant: "filled",
    path: "M 40 18 L 34 8 L 46 8 L 40 18",
  })
  console.log(JSON.stringify(observed))
} finally {
  await headless.dispose()
}
