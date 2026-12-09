import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {ImmersiveNodesLayout} from "@zavx0z/immersive-nodes-layout/contract"
import type {CssSourceValue as CssStyle} from "@zavx0z/immersive-template"

/** Договор рамки группы в общей проекции графа. */
export declare namespace ImmersiveNodesFrame {
  /**
  Рамка получает готовую геометрию Layout. Вызывающая сторона владеет состоянием выбора и иерархией.

  @property id - Непустой идентификатор рамки.

  @property label - Непустая видимая подпись и доступное имя.

  @property rect - Готовые координаты и размеры в CSS-пикселях графа.

  @property [parentFrameId] - Отношение к другой рамке в модели.

  @property [title] - Подсказка на видимом заголовке рамки.

  @property [color] - Цвет границы рамки и разделителя заголовка.

  @property [selected] - Текущее состояние выбора, отображаемое через aria-selected.

  @property [hidden] - Скрывает рамку вместе с содержимым.

  @property [style] - Дополнительное оформление внешней секции.

  @property [onActivate] - Получает событие click внешней секции.
  */
  interface Input {
    readonly id: string
    readonly label: string
    readonly rect: ImmersiveNodesLayout.Output["bounds"]
    readonly parentFrameId?: string | undefined
    readonly title?: string | undefined
    readonly color?: string | undefined
    readonly selected?: boolean | undefined
    readonly hidden?: boolean | undefined
    readonly style?: CssStyle | undefined
    readonly onActivate?: ((event: Event) => void) | undefined
  }

  /**
  Содержимое вызывающей стороны размещается в той же семантической секции.

  @property [default] - Необязательное содержимое после заголовка.
  */
  interface Slots {
    readonly default?: readonly (JSX.Element | string | number | bigint | null | undefined)[]
  }

  /** Авторское JSX-представление рамки с безымянной областью содержимого. */
  type Output = JSX.Element<Slots>
}
