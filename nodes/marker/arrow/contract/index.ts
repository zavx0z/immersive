import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {ImmersiveNodesMarkerSlot} from "@zavx0z/immersive-nodes-marker-slot"

/**
Договор отображения одного наконечника по готовому концу маршрута.
{@link ImmersiveNodesMarkerArrow.Input} связывает состояние конца с геометрией
наконечника, а {@link ImmersiveNodesMarkerArrow.Output} завершает описание JSX.
*/
export declare namespace ImmersiveNodesMarkerArrow {
  /**
  Геометрия и оформление наконечника в локальных CSS-пикселях маршрута.
  Наконечник направлен наружу от конца связи по единичной оси из контекста.

  @property context - Положение конца связи, единичное направление наружу и состояние,
  переданные по [контракту слота маркера](/immersive/nodes/marker/slot?view=contract).

  @property [variant=open] - Открытая линия либо заполненный наконечник.

  @property [length] - Положительная длина в CSS-пикселях. По умолчанию 9 для открытого и 10 для заполненного.

  @property [width] - Положительная полная ширина в CSS-пикселях. По умолчанию 8 для открытого и 12 для заполненного.

  @property [offset=0] - Неотрицательный отступ кончика от исходной точки внутрь маршрута в CSS-пикселях.
  */
  type Input = Readonly<{
    context: ImmersiveNodesMarkerSlot.Input["context"]
    variant?: "open" | "filled" | undefined
    length?: number | undefined
    width?: number | undefined
    offset?: number | undefined
  }>

  /**
  Декларация одного семантического `vector-path` с геометрией конца связи
  в том же документе вызывающей стороны. Форма JSX описана в
  [документации JSX Compiler Session](/immersive/jsx/compiler/session).
  */
  type Output = JSX.Element
}
