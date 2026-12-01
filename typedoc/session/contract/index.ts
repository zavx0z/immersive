import type {Analysis} from "./result.ts"

/** Один аттестованный снимок TypeScript и общий разбор его файлов. */
export declare namespace ImmersiveTypedocSession {
  /**
  Источники целиком известны к открытию снимка.

  @property root - Абсолютный рабочий каталог TypeScript API.

  @property paths - Абсолютные пути существующих файлов, выбранных
  вызывающим владельцем для одного снимка.
  */
  type Input = Readonly<{
    root: string
    paths: readonly string[]
  }>

  /**
  Чтение снимка и завершение его жизненного цикла принадлежат одному вызову.

  @property analyze - Читает один открытый путь в его проекте снимка.
  Возвращает данные справочника и хеши входов. Ошибка исходника отклоняет чтение.

  @property verify - Проверяет неизменность активных конфигураций и extends
  после чтения всех документов до возврата общего результата.

  @property close - Закрывает TypeScript API. Вызывающий владелец завершает
  сессию один раз после чтения и проверки, включая ошибку или отмену.
  */
  type Output = Readonly<{
    analyze(path: string): Promise<Analysis>
    verify(): Promise<void>
    close(): Promise<void>
  }>
}
