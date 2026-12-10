import {describe, test} from "bun:test"
import {join} from "node:path"
import {assertRequirement} from "../assert.ts"
import {readUiWorkspaces, readWorkspaceDirectories} from "./ui-workspaces"

const root = join(import.meta.dir, "../..")

const basePackages = Object.freeze([
  ["engine", "@zavx0z/immersive-engine", "Объекты сцены, геометрия, материалы, математика и анимация без WebGPU"],
  ["dom", "@zavx0z/immersive-dom", "Семантический документ, элементы, атрибуты, события, фокус и состояние полей"],
  ["dom/html/syntax", "@zavx0z/immersive-dom-html-syntax", "Неизменяемый синтаксис HTML-фрагментов в заданном контексте и правила допуска HTML-тегов"],
  ["template", "@zavx0z/immersive-template", "HTML, CSS и общий формат готового шаблона"],
  ["component", "@zavx0z/immersive-component", "Авторские JSX hooks и композиция, компилируемые в конкретные DOM компоненты"],
  ["renderer/html", "@zavx0z/immersive-renderer-html", "CSS, размеры, раскладка, прокрутка, список рисования и проверка попаданий без GPU"],
  ["renderer/document-plane", "@zavx0z/immersive-renderer-document-plane", "Мировая плоскость логической области документа"],
  ["renderer/display-plane", "@zavx0z/immersive-renderer-display-plane", "Пространственная плоскость дисплея с ленивой растровой поверхностью"],
  ["renderer/screen-overlay", "@zavx0z/immersive-renderer-screen-overlay", "Экранная проекция корня HUD относительно общего ViewPoint"],
  ["markdown/view", "@zavx0z/immersive-markdown-view", "Показывает Markdown и его вложения в одном документе через готовые компоненты"],
  ["markdown/parser", "@zavx0z/immersive-markdown-parser", "Нормализует CommonMark и допустимую HTML-проекцию в неизменяемую модель документа"],
  ["markdown/mermaid", "@zavx0z/immersive-markdown-mermaid", "Разбирает и показывает поддерживаемые flowchart Mermaid через общий граф нод"],
  ["markdown/destination", "@zavx0z/immersive-markdown-destination", "Собирает ссылки и изображения из нормализованной модели Markdown"],
  ["markdown/media", "@zavx0z/immersive-markdown-media", "Общий авторский контекст доставки и отображения вложений в документе Markdown"],
  ["typedoc/view", "@zavx0z/immersive-typedoc-view", "Представление готового справочника TypeScript с навигацией внутри Document"],
  ["typedoc/parser", "@zavx0z/immersive-typedoc-parser", "Разовый разбор экспортируемых контрактов TypeScript"],
  ["typedoc/batch", "@zavx0z/immersive-typedoc-batch", "Чтение набора исходников TypeScript через один аттестованный снимок"],
  ["typedoc/session", "@zavx0z/immersive-typedoc-session", "Один аттестованный снимок TypeScript и общий разбор его файлов"],
  ["webgpu", "@zavx0z/immersive-webgpu", "Шейдеры, буферы, текстуры, загрузка данных и рисование"],
  ["browser", "@zavx0z/immersive-browser", "Компонентное приложение с единым Browser Root в нативном Canvas"],
  ["browser/document", "@zavx0z/immersive-browser-document", "Жизненный цикл подключения одного semantic Document к нативному Canvas"],
  ["browser/document/environment", "@zavx0z/immersive-browser-document-environment", "Состояние и цикл кадров подключённого Browser Document"],
  ["browser/document/environment/clipboard", "@zavx0z/immersive-browser-document-environment-clipboard", "Команды и состояние буфера обмена одного semantic Document"],
  ["audio", "@zavx0z/immersive-audio", "Воспроизведение аудиофайла в нативном документе приложения"],
  ["space", "@zavx0z/immersive-space", "Объекты сцены, ресурсы, группы, сетки, линии, текст, свет, анимация, геометрия и материалы"],
  ["nodes", "@zavx0z/immersive-nodes", "Общее представление GraphView, GraphEditor, Frame и Link"],
  ["nodes/geometry/graph/fit", "@zavx0z/immersive-nodes-geometry-graph-fit", "Вычисляет масштаб и смещение для вписывания графа в viewport"],
  ["nodes/geometry/graph/intersection", "@zavx0z/immersive-nodes-geometry-graph-intersection", "Проверяет пересечение прямоугольника графа с областью viewport"],
  ["nodes/marker/arrow", "@zavx0z/immersive-nodes-marker-arrow", "Рисует открытый или заполненный наконечник в контексте конца связи"],
  ["nodes/marker/geometry", "@zavx0z/immersive-nodes-marker-geometry", "Вычисляет точки и контур наконечника готового маршрута"],
  ["nodes/marker/slot", "@zavx0z/immersive-nodes-marker-slot", "Размещает переданный маркер на конце готового маршрута"],
  ["nodes/routing/link/path", "@zavx0z/immersive-nodes-routing-link-path", "Проецирует маршрут связи и сохраняет касательные её концов"],
  ["nodes/routing/cubic/trim", "@zavx0z/immersive-nodes-routing-cubic-trim", "Обрезает кубическую цепочку на заданную длину с обоих концов"],
  ["nodes/link", "@zavx0z/immersive-nodes-link", "Показывает маршрут связи и её маркеры по текущему снимку"],
  ["nodes/frame", "@zavx0z/immersive-nodes-frame", "Показывает рамку группы по готовой геометрии Layout"],
  ["nodes/tree", "@zavx0z/immersive-nodes-tree", "Живая модель NodeTree, хранилища параметров, снимки и сохранение"],
  ["nodes/model/parameter/store", "@zavx0z/immersive-nodes-model-parameter-store", "Хранит значение параметра, выпускает снимки и уведомляет подписчиков после изменения"],
  ["nodes/model/parameter/validated", "@zavx0z/immersive-nodes-model-parameter-validated", "Создаёт параметр с проверкой значения перед записью"],
  ["nodes/model/tree/external-store", "@zavx0z/immersive-nodes-model-tree-external-store", "Предоставляет снимки и подписки заимствованного NodeTree"],
  ["nodes/model/tree/document/hydrate", "@zavx0z/immersive-nodes-model-tree-document-hydrate", "Восстанавливает живое дерево из переносимого документа"],
  ["nodes/model/tree/document/serialize", "@zavx0z/immersive-nodes-model-tree-document-serialize", "Записывает канонический переносимый документ дерева"],
  ["nodes/model/tree/document/shape", "@zavx0z/immersive-nodes-model-tree-document-shape", "Определяет требуемую версию по форме документа дерева"],
  ["nodes/model/tree/template/node", "@zavx0z/immersive-nodes-model-tree-template-node", "Привязывает шаблон к готовой ноде и сохраняет переданные параметры"],
  ["nodes/model/tree/template/scope", "@zavx0z/immersive-nodes-model-tree-template-scope", "Привязывает шаблон графа к готовой вложенной области"],
  ["nodes/model/tree/template/instance", "@zavx0z/immersive-nodes-model-tree-template-instance", "Проверяет идентичность экземпляра шаблона и создаёт неизменяемую ссылку"],
  ["nodes/model/tree/identifier", "@zavx0z/immersive-nodes-model-tree-identifier", "Проверяет непустой идентификатор сущности дерева и сохраняет контекст ошибки"],
  ["nodes/model/tree/error/revision-conflict", "@zavx0z/immersive-nodes-model-tree-error-revision-conflict", "Сообщает о несовпадении ожидаемой и текущей ревизий дерева"],
  ["nodes/model/tree/error/stale-projection", "@zavx0z/immersive-nodes-model-tree-error-stale-projection", "Сообщает о завершении проекции устаревшей ревизии дерева"],
  ["nodes/layout", "@zavx0z/immersive-nodes-layout", "Алгоритмы расположения нод и Worker"],
  ["nodes/layout/prism-tree", "@zavx0z/immersive-nodes-layout-prism-tree", "Послойная 3D-раскладка измеренных дисплеев и непересекающихся прямоугольных ветвей"],
  ["nodes/layout/algorithm/compound", "@zavx0z/immersive-nodes-layout-algorithm-compound", "Числовая упаковка измеренных карточек и вложенных контейнеров"],
  ["nodes/layout/algorithm/compound/error", "@zavx0z/immersive-nodes-layout-algorithm-compound-error", "Причина отказа упаковки карточек с исходным свидетельством"],
  ["nodes/parameter", "@zavx0z/immersive-nodes-parameter", "Самостоятельные параметры с общим адресом, подписью, сокетами и внешним состоянием"],
  ["nodes/socket", "@zavx0z/immersive-nodes-socket", "Адресуемый визуальный сокет с внешним состоянием и обработчиком активации"],
  ["nodes/node", "@zavx0z/immersive-nodes-node", "Представления нод с общим протоколом адреса, выбора, видимости и активации"],
  ["tech/json/pointer/token", "@zavx0z/immersive-tech-json-pointer-token", "Кодирует одну часть JSON Pointer без ведущего разделителя"],
  ["headless", "@zavx0z/immersive-headless", "Без браузера: нативная отрисовка компонентов в живой DOM и PNG"],
  ["devtool", "@zavx0z/immersive-devtool", "Диагностика Document, состояния элементов и результатов Renderer"],
  ["jsx", "@zavx0z/immersive-jsx", "Авторский JSX, автоматический protocol, слоты и компиляция"],
  ["jsx/runtime", "@zavx0z/immersive-jsx-runtime", "Автоматический JSX protocol и identity фрагментов"],
  ["jsx/runtime/fragment", "@zavx0z/immersive-jsx-runtime-fragment", "Единая identity группы соседних JSX-значений"],
  ["jsx/runtime/create", "@zavx0z/immersive-jsx-runtime-create", "Типовой automatic JSX protocol и диагностика пропущенной компиляции"],
  ["jsx/development", "@zavx0z/immersive-jsx-development", "Отладочный automatic JSX protocol"],
  ["jsx/development/create", "@zavx0z/immersive-jsx-development-create", "Development protocol JSX с общей Fragment identity"],
  ["jsx/slot/plan", "@zavx0z/immersive-jsx-slot-plan", "Распределение JSX содержимого по точкам вставки"],
  ["jsx/event", "@zavx0z/immersive-jsx-event", "Соответствие JSX event props и нативных DOM событий"],
  ["jsx/compiler/authoring", "@zavx0z/immersive-jsx-compiler-authoring", "Профиль авторских компонентов, hooks и импортов JSX-модуля"],
  ["jsx/compiler/filesystem", "@zavx0z/immersive-jsx-compiler-filesystem", "Файловое представление проекта для отдельной компиляции TypeScript"],
  ["jsx/compiler/session", "@zavx0z/immersive-jsx-compiler-session", "Семантическая компиляция JSX в самостоятельные DOM constructors"],
  ["jsx/compiler/bun", "@zavx0z/immersive-jsx-compiler-bun", "Интеграция компилятора JSX со сборкой Bun"],
  ["jsx/slot/contract", "@zavx0z/immersive-jsx-slot-contract", "Статическая проверка типов, наличия и количества содержимого слотов"],
  ["jsx/slot/authoring", "@zavx0z/immersive-jsx-slot-authoring", "Синтаксис точек вставки и назначений JSX-слотов"],
  ["jsx/compiler/error", "@zavx0z/immersive-jsx-compiler-error", "Ошибки компиляции JSX с исходным файлом"],
  ["jsx/slot/child", "@zavx0z/immersive-jsx-slot-child", "Статическое назначение условной позиции и keyed JSX expression"],
] as const)

const packages = Object.freeze([...basePackages, ...await readUiWorkspaces(root)])

describe("Конечный состав пакетов", () => {
  test("[PKG-000] корневое рабочее пространство называется @zavx0z/immersive", async () => {
    const manifest = await Bun.file(join(root, "package.json")).json() as Record<string, unknown>
    assertRequirement(
      manifest.name === "@zavx0z/immersive",
      "PKG-000",
      "корневой package.json должен объявлять имя @zavx0z/immersive",
    )
    const engines = manifest.engines as {bun?: string} | undefined
    assertRequirement(
      manifest.packageManager === undefined && typeof engines?.bun === "string"
        && /^\d+\.\d+\.x$/u.test(engines.bun)
        && Bun.semver.satisfies(Bun.version, engines.bun),
      "PKG-000",
      "Repo объявляет совместимую линию Bun в engines без фиксации патча и повторного packageManager",
    )
  })

  for (const [directory, name, description] of packages) {
    test(`[PKG-001] ${name} находится в корневом каталоге ${directory}`, async () => {
      const manifestPath = join(root, directory, "package.json")
      const manifest = await Bun.file(manifestPath).json() as Record<string, unknown>

      assertRequirement(
        manifest.name === name,
        "PKG-001",
        `${directory}/package.json должен объявлять имя ${name}`,
      )
      assertRequirement(
        manifest.version === "0.0.0",
        "PKG-001",
        `${name} до первого принятого выпуска должен иметь версию 0.0.0`,
      )
      assertRequirement(
        manifest.private === true,
        "PKG-001",
        `${name} не должен публиковаться до завершения архитектурной приёмки`,
      )
      assertRequirement(
        manifest.type === "module",
        "PKG-001",
        `${name} должен быть модулем ESM`,
      )
      assertRequirement(
        manifest.packageManager === undefined && manifest.engines === undefined,
        "PKG-001",
        `${name} использует среду своего Repo без повторного объявления менеджера и engines`,
      )
      assertRequirement(
        manifest.description === description,
        "PKG-001",
        `${name} должен иметь принятое описание: ${description}`,
      )
    })
  }

  test("[PKG-002] состав пакетов совпадает с принятыми владельцами без ограничения их числа", async () => {
    const actual: string[] = []
    for (const pattern of ["*", "dom/html/syntax", "browser/document", "browser/document/environment", "browser/document/environment/clipboard", "markdown/*", "typedoc/*", "nodes/*", "nodes/geometry/graph/fit", "nodes/geometry/graph/intersection", "nodes/marker/arrow", "nodes/marker/geometry", "nodes/marker/slot", "nodes/routing/cubic/trim", "nodes/routing/link/path", "nodes/model/parameter/store", "nodes/model/parameter/validated", "nodes/model/tree/external-store", "nodes/model/tree/document/hydrate", "nodes/model/tree/document/serialize", "nodes/model/tree/document/shape", "nodes/model/tree/template/node", "nodes/model/tree/template/scope", "nodes/model/tree/template/instance", "nodes/model/tree/identifier", "nodes/model/tree/error/revision-conflict", "nodes/model/tree/error/stale-projection", "nodes/layout/prism-tree", "nodes/layout/algorithm/compound", "nodes/layout/algorithm/compound/error", "tech/json/pointer/token", "renderer/*", "jsx/*", "jsx/*/*", "ui/**"]) for await (const entry of new Bun.Glob(pattern).scan({cwd: root, onlyFiles: false})) {
      if (entry === "projects" || entry === "tests" || /(?:^|\/)(?:node_modules|spec|test|tests|fixture|fixtures)(?:\/|$)/u.test(entry)) continue
      if (await Bun.file(join(root, entry, "package.json")).exists()) actual.push(entry)
    }

    const expected = packages.map(([directory]) => directory).sort()
    actual.sort()
    assertRequirement(
      JSON.stringify(actual) === JSON.stringify(expected),
      "PKG-002",
      `ожидались только пакеты ${expected.join(", ")}, получены ${actual.join(", ")}`,
    )
  })

  test("[PKG-003] корневые glob охватывают каждый пакет один раз", async () => {
    const rootManifest = await Bun.file(join(root, "package.json")).json() as {workspaces: string[]}
    const include = rootManifest.workspaces.filter(pattern => !pattern.startsWith("!"))
    const exclude = rootManifest.workspaces.filter(pattern => pattern.startsWith("!")).map(pattern => new Bun.Glob(pattern.slice(1)))
    assertRequirement(include.length > 0 && include.every(pattern => pattern.includes("*")),
      "PKG-003", "Repo объявляет glob вместо перечня пакетов")
    for (const [directory] of packages) {
      const selected = include.filter(pattern => new Bun.Glob(pattern).match(directory))
      assertRequirement(selected.length === 1 && !exclude.some(pattern => pattern.match(directory) || pattern.match(`${directory}/`)),
        "PKG-003", `${directory} должен входить ровно в один положительный glob и не исключаться`)
      const manifest = await Bun.file(join(root, directory, "package.json")).json()
      assertRequirement(manifest.workspaces === undefined, "PKG-003", `${directory} не повторяет workspaces Repo`)
    }
  })


  test("[PKG-010] зависимости различают собственные пакеты Repo и внешних владельцев", async () => {
    const rootManifest = await Bun.file(join(root, "package.json")).json() as {name: string}
    const localNames = new Set([rootManifest.name])
    for (const directory of await readWorkspaceDirectories(root)) {
      const manifest = await Bun.file(join(root, directory, "package.json")).json() as {name: string}
      localNames.add(manifest.name)
    }
    for (const directory of ["", ...packages.map(([directory]) => directory)]) {
      const manifest = await Bun.file(join(root, directory, "package.json")).json() as {
        name: string
        dependencies?: Readonly<Record<string, string>>
        devDependencies?: Readonly<Record<string, string>>
        optionalDependencies?: Readonly<Record<string, string>>
        peerDependencies?: Readonly<Record<string, string>>
      }
      for (const [dependency, version] of Object.entries({
        ...manifest.dependencies,
        ...manifest.devDependencies,
        ...manifest.optionalDependencies,
      })) {
        const local = localNames.has(dependency)
        assertRequirement(
          local ? version === "workspace:*" : version.startsWith("^"),
          "PKG-010",
          `${manifest.name}: ${dependency} ${local ? "принадлежит Repo и подключается через workspace:*" : "имеет внешнего владельца и объявляет диапазон с ^"}, получено ${version}`,
        )
      }
      for (const [dependency, version] of Object.entries(manifest.peerDependencies ?? {})) {
        const local = localNames.has(dependency)
        assertRequirement(
          local ? version === "workspace:*" : !version.startsWith("workspace:") && !version.startsWith("link:"),
          "PKG-010",
          `${manifest.name}: peer dependency ${dependency} ${local ? "принадлежит Repo и использует workspace:*" : "выражает совместимость с внешним окружением обычным диапазоном версий"}`,
        )
      }
    }
  })
})
