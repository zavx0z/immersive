import type {ImmersiveTypedocSession} from "@zavx0z/immersive-typedoc-session"
import type {TypeDocNavigationHandle} from "./navigation.ts"

/** Сериализуемый справочник, который возвращает анализ TypeScript. */
type Document = Awaited<ReturnType<ImmersiveTypedocSession.Output["analyze"]>>["document"]

/** Представление готовой документации типов в общем Document. */
export declare namespace ImmersiveTypedocView {
  /**
  Данные и навигация одного справочника без состояния компилятора.

  @property document - Готовый справочник, заимствуемый без изменения.
  Обновление сохраняет корневой Element, а имена деклараций и полей служат ключами.

  @property [title] - Видимый заголовок вместо document.name.

  @property [style] - Финальный CSS override корневого article.
  Высоту и прокрутку обычно задаёт родительская область Experience.

  @property [onReady] - Получает handle перехода к декларации или полю и чтения
  видимой секции. Handle ищет текущие элементы Document, при удалении TypeDoc
  передаётся null.
  */
  type Input = Readonly<{
    document: Document
    title?: string | undefined
    style?: CssStyle | undefined
    onReady?: ((handle: TypeDocNavigationHandle | null) => void) | undefined
  }>
}
