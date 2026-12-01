import type {TypeDocDocument, TypeDocSource} from "./model.ts"

/**
Результат одной записи снимка целиком сериализуется в JSON.

@property document - Справочник с исходными сигнатурами, эффективными полями,
TSDoc и JSON Schema. Не представимые в JSON формы получают запрещающую схему.

@property sources - SHA-256 посещённых источников и конфигураций.
Потребитель сверяет их перед публикацией документа или при изменении зависимости.
*/
export type Analysis = Readonly<{
  document: TypeDocDocument
  sources: readonly TypeDocSource[]
}>
