/**
Живая модель нодовой системы без графических зависимостей.

`model` хранит топологию, ссылки на живые параметры и договор проекций.
Живое дерево предоставляет развёрнутый документ для сохранения.
Общая foundation-механика связывает существующие публичные операции,
не материализуя будущие NodeType.

@packageDocumentation
*/
export * from "./model/node-tree/src/index.ts"
export * from "./model/projection/src/index.ts"
export * from "./shared/foundation.ts"
