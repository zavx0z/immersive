# Headless

Пакет находится в корневом каталоге `headless` проекта Immersive и обслуживает
компоненты разных пакетов.

`@zavx0z/immersive-headless` монтирует компоненты пакетов проекта через настоящий
JSX compiler, готовые DOM constructors, HTML Renderer и нативный WebGPU/Dawn.
`render` возвращает живой элемент для чтения и снимка, `screenshot` — PNG
по его актуальному border-box без внешних полей. Округлённая область должна иметь
положительные размеры и лежать внутри Canvas. По умолчанию `screenshot`
возвращает `Buffer`; второй аргумент `"image"` возвращает `Bun.Image` того же снимка.

PNG кодирует нативный `Bun.Image`. Его API не принимает сырые RGBA-пиксели,
поэтому внутренний `imageFromRgba` передаёт их в несжатом
BMP V5 с альфа-каналом. Этот путь проверен на macOS; чтение BMP в Bun зависит
от системного декодера. Для сравнения пикселей `capture(element)` возвращает
`{width, height, rgba, png}` одного кадра, без повторного декодирования PNG.

Для статических импортов и JSX test host подключает package-owned preload до
загрузки тестовых модулей:

```sh
bun test --preload @zavx0z/immersive-headless/preload
```

Preload регистрирует JSX compiler от Git-корня текущего рабочего каталога.
`createHeadless()` повторяет регистрацию идемпотентно и создаёт живой host.

```tsx
import {afterAll, expect, test} from "bun:test"
import createHeadless from "@zavx0z/immersive-headless"
import Typography from "@zavx0z/immersive-ui-component-typography"

const headless = createHeadless({width: 320, height: 180})
afterAll(() => headless.dispose())

test("показывает переданный текст", async () => {
  const element = await headless.render(
    <Typography
      text="Пример"
    />,
  )

  expect(element.textContent).toBe("Пример")
  await Bun.write("results/typography.png", await headless.screenshot(element))
})
```

Загрузчик компилирует production TSX через `@zavx0z/immersive-jsx-compiler-session` в пределах Git-корня test host.
JSX в spec/test использует общий `@zavx0z/immersive-jsx` automatic protocol без авторской файловой
pragma и создаёт инертный `DOMConstruction`; Document, Canvas, Renderer и
DOM-элемент появляются только после `createHeadless()` и `render()`.
Headless не владеет отдельным JSX runtime. Штатный persistent plugin `@zavx0z/immersive-jsx-compiler-bun` сохраняет одну сессию компилятора на Git-корень
в пределах тестового процесса. Production-модули используют её общий кэш и
последовательную обработку; новый запуск Bun получает собственную сессию.
Для программной передачи компонента и props отдельно используется
[`renderComponent`](contract/index.ts). Параметры фабрики и пять операций host
описаны в `ImmersiveHeadless.Input` и `ImmersiveHeadless.Output`. Сценарии компонентов следуют
[правилу render](../../storybook/specs/scenarios/spec/scenario.spec.ts).

Один host сохраняет Document, DOM root, Canvas, Renderer, Space
и ViewPoint до `dispose`. Повторный render того же constructor/key обновляет props
с сохранением элемента. Снимок можно запросить и для потомка возвращённого
элемента. Для нескольких корней, отдельного текста и пустого результата используется существующий
host Headless без дополнительного корня компонента; снимаемая область —
полностью помещаться в настроенный viewport.

[Браузерный контракт Headless](meta/notes/browser-api.md) определяет единое поведение
API для компонентов и Renderer. Изображения проходят через
[createImageBitmap](image-bitmap.ts) и
[GPUQueue.copyExternalImageToTexture](external-image.ts) внутри Headless;
общий загрузчик текстур и компоненты используют обычный браузерный API.
[Проверки пикселей](tests/image-render.test.tsx) выполняют этот путь на нативном GPU.

Размеры img поступают из того же WebGPU resource через signal-bound измерение
HTML Renderer. Временный wait кадра получает собственный TextureLoader lease и
освобождает его после ready/failure/abort. Удаление либо смена src последнего img
этого source отменяет устаревшее ожидание и перестраивает текущий кадр; peer
того же source сохраняет свою подписку. Повторные кадры ожидаются итеративно,
без удержания рекурсивной цепочки прежних frames. `dispose` сразу отменяет ожидания,
а затем в общей GPU-очереди освобождает layout, backend и принадлежащий Renderer.

CPU-проверка этого временного владения: [texture-wait](tests/texture-wait.test.ts).
[Image lifecycle](../renderer/html/tests/image-lifecycle.test.ts) проверяет detach,
src change, same-Document reparent и независимых потребителей одного source.

По умолчанию используются публичная тема UI и шрифт Inter из Engine.
`styleSheetSources`, `fontSource`, `projectRoot`, `width` и `height` настраиваются
без привязки к конкретному компоненту или пакету.

GPU-операции host сериализуются, WebGPU globals восстанавливаются после каждого
вызова. Проверки render/capture выполняют GPU в процессе Bun test, поэтому
нативный сбой драйвера способен завершить этот процесс. Низкоуровневые проверки
пакета запускают FFI в отдельных дочерних процессах.

В `bun-webgpu@0.1.7` не реализован `getCompilationInfo`. Адаптер получает
настоящие ошибки через validation scopes Dawn; предупреждения и точные позиции
этот путь не предоставляет. Отдельный тест проверяет корректный и неверный WGSL.

Проверки: `bun run check`. Скрипт сам подключает preload. Нативный тест сохраняет PNG в
`results/bun-webgpu/triangle.png`.

[Проверки render/capture](tests/capture.test.ts) используют только локальные
[article и span](fixtures/elements.tsx), без DiagramNode, Typography и общей UI-темы.
Они проверяют обрезку по смещённому элементу, округление дробных границ наружу,
сохранение DOM identity при обновлении текста и изменение пикселей внутри снимка
при неизменных краях. Снимки с текстом, без текста, разница и снимок дробных
границ сохраняются в `results/capture`. Проверки конкретных props и вариантов
прикладных компонентов остаются у соответствующих пакетов.
