# Дерево нодов

`@zavx0z/immersive-nodes-tree` владеет топологией графа, снимками, проекциями и
переносимым документом. Значения нод принадлежат переданным
[Parameter Store](../model/parameter/store/index.ts).
Модель работает без DOM, Layout и Renderer.
Визуальное представление модели принадлежит `@zavx0z/immersive-nodes`.
Снимки и адресные подписки для внешнего представления предоставляет
[адаптер дерева](../model/tree/external-store/README.md).

## Модель и значения

Базовый конструктор `new NodeTree(definition)` создаёт дерево без расширенных
правил. `NodeTree.create(definition, options?)` проверяет типы, шаблоны, области,
группы и связи при создании и последующих изменениях. Обе операции возвращают
экземпляр одного базового класса. Публичный [контракт](./contract/index.ts)
описывает аргумент конструктора и операции экземпляра. [Сценарий](./spec/scenario.spec.ts)
показывает смену снимка после изменения параметра.

```typescript
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import NodeTree from "@zavx0z/immersive-nodes-tree"

const value = new Parameter("value", 1)
const tree = NodeTree.create({
  nodes: [{id: "source", parameters: [value]}],
})
const unsubscribe = tree.subscribe(change => console.log(change))

value.set(2)
value.set(2) // no-op: revision и подписчики не меняются

unsubscribe()
tree.dispose()
```

Store сохраняет переданную identity Parameter. Значения и presentation metadata
копируются в deeply frozen JSON. Каждый Parameter Store принадлежит ровно одной
ноде дерева. Попытка передать один Store нескольким нодам отклоняется при создании
дерева; отдельные Stores сохраняют независимость.

`getSnapshot()` возвращает стабильный снимок текущей revision; старый снимок
сохраняет прошлые значения. `definition()` содержит живые Stores. `document()`
возвращает сериализуемые `order`/`byId` без подписок и проекций.

## Каталог исполняемых сценариев

Каждый вариант вызывает публичный API, показывает вход и фактический результат.
Кнопка «Повторить сценарий» заново выполняет последовательность. Ожидаемые ошибки
показываются как результаты реального отказа API. Исходный fixture и проверки
связаны с вариантом через ресурсы каталога.

| Категория | Предметы и сценарии |
| --- | --- |
| Модель | Топология и endpoint; вложенные Scope; группы и Frame; снимки; dispose |
| Параметры | set/revision/no-op; единственный владелец и независимые Stores; владение JSON; тип и валидация |
| Изменения | reconcile с сохранением Stores; конфликт revision; added/removed/updated и Parameter delta |
| Проекции | Кэш, previous и очистка; единственный pending на поколение; stale async-результат |
| Шаблоны и экземпляры | Ссылка готовой ноды на NodeTemplate; ссылка Scope на graph template |
| Сохранение | Typed v2 round trip; неверный формат и order/byId; add/replace/remove/test; атомарный отказ и лимиты JSON Patch |
| Валидация | Parameter/Socket equality и Link compatibility; allow/acyclic; направления, endpoints, повтор ID и неизвестная Frame |

Результаты этих случаев проверяются в [тестах модели](tests/model-cases.test.ts)
через публичный NodeTree, [восстановление документа](../model/tree/document/hydrate/README.md),
[сериализацию](../model/tree/document/serialize/README.md) и [JSON Patch](../../tech/json/patch/index.ts).
Восстановление проверяет и копирует исходный JSON вызовом JSON Patch с пустым
набором операций, затем валидирует формат дерева. [Проверка формы](../model/tree/document/shape/README.md) определяет требуемую версию для документа редактора.

## Шаблоны и NodeType

Существующий `NodeTemplate` содержит `id`, `version`, `kind`, `metadata`.
[Шаблон ноды](../model/tree/template/node/README.md) добавляет reference уже собранной ноде и сохраняет
переданные Parameter Stores. [Шаблон графа](../model/tree/template/scope/README.md) добавляет reference
Scope и не создаёт тело подграфа. Поэтому шаблон нельзя выдавать за декларацию
состава NodeType или фабрику значений из defaults.

[Договор NodeType](./node-type.md) пока является проектом. Будущая материализация типов остаётся отдельным требованием и не
выдаётся тестами нынешнего API за реализованную.

## Проверки и границы

- [Базовый контракт](./tests/contract.test.ts): identity, сохранение
  и отсутствие графических зависимостей в production.
- [Основа шаблонов](./tests/template-foundation.test.ts): typed Stores, references,
  round trip и сохранение identity при reconcile.
- [Случаи модели](./tests/model-cases.test.ts): no-op, ownership,
  reconcile, проекции, сериализация и проверки связей.
