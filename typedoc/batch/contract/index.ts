import type {Result} from "./result.ts"

/** Анализ набора исходников одной сессией TypeScript. */
export declare namespace ImmersiveTypedocBatch {
  /**
  Параметры одного снимка проекта TypeScript.

  @property root - Рабочий каталог для разрешения файлов, импорта и конфигурации.

  @property paths - Непустой набор уникальных путей. Относительные пути
  разрешаются от root, а исходный порядок определяет порядок результатов.

  @property [signal] - Отмена между документами. Общая сессия закрывается
  до отклонения Promise.
  */
  type Input = Readonly<{
    root: string
    paths: readonly string[]
    signal?: AbortSignal
  }>

  /**
  Снимки после завершения общей сессии. Ошибка создания снимка, конфигурации
  или отмена отклоняют весь Promise.

  @property results - Успешный разбор или локальная ошибка для каждого пути,
  включая отсутствующие файлы, в порядке paths.
  */
  type Output = Readonly<{
    results: readonly Result[]
  }>
}
