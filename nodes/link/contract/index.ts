import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {ImmersiveNodesMarkerSlot} from "@zavx0z/immersive-nodes-marker-slot"
import type {ImmersiveNodesModelSocketKinds} from "@zavx0z/immersive-nodes-model-socket-kinds"
import type {ImmersiveNodesModelTreeExternalStore} from "@zavx0z/immersive-nodes-model-tree-external-store"
import type {default as projectLinkRoute, ImmersiveNodesRoutingLinkPath} from "@zavx0z/immersive-nodes-routing-link-path"
import type {CssSourceValue as CssStyle} from "@zavx0z/immersive-template"

/**
Адрес сокета на одном конце связи.

@property nodeId - Идентификатор ноды.
@property socketId - Идентификатор сокета в этой ноде.
*/
type LinkEndpoint = Readonly<{
  nodeId: string
  socketId: string
}>

/**
Данные одного снимка связи, общие для прямых полей и внешнего Store.

@property id - Непустой идентификатор связи.
@property title - Непустое доступное имя пути.
@property route - Маршрут в CSS-координатах графа.
@property [color] - Явный цвет пути и маркеров, перекрывающий цвет типа сокета.
@property [strokeWidth=2.2] - Толщина обычной линии в CSS-пикселях.
@property [markers] - Точные заполненные контуры, перекрывающие маркеры обоих концов. Пустой массив убирает оба.
@property [kind] - Тип сокета, определяющий цвет при отсутствии явного цвета.
@property [from] - Адрес исходного сокета.
@property [to] - Адрес конечного сокета.
@property [startMarker] - Компонент начального маркера. Явный null отключает маркер этого конца.
@property [endMarker] - Компонент конечного маркера. Явный null отключает маркер этого конца.
@property [startArrow] - Устаревший флаг. Включает открытую стрелку при отсутствии заданного начального маркера.
@property [endArrow] - Устаревший флаг. Включает открытую стрелку при отсутствии заданного конечного маркера.
@property [selected] - Устанавливает состояние выбора и толщину выбранного пути.
@property [disabled] - Отмечает путь как отключённый и снижает его непрозрачность.
@property [hidden] - Скрывает путь вместе с его маркерами.
*/
type LinkDefinition = Readonly<{
  id: string
  title: string
  route: ImmersiveNodesRoutingLinkPath.Input
  color?: string | undefined
  strokeWidth?: number | undefined
  markers?: readonly ReturnType<typeof projectLinkRoute.projectLinkMarkers>[number][] | undefined
  kind?: ImmersiveNodesModelSocketKinds.Output[number] | undefined
  from?: LinkEndpoint | undefined
  to?: LinkEndpoint | undefined
  startMarker?: ImmersiveNodesMarkerSlot.Input["marker"] | null | undefined
  endMarker?: ImmersiveNodesMarkerSlot.Input["marker"] | null | undefined
  startArrow?: boolean | undefined
  endArrow?: boolean | undefined
  selected?: boolean | undefined
  disabled?: boolean | undefined
  hidden?: boolean | undefined
}>

/** Публичный договор отображения одной связи в графе. */
export declare namespace ImmersiveNodesLink {
  /**
  Прямой снимок используется, пока владельцем не передан Store. Обработчик и
  дополнительный стиль принадлежат вызывающей стороне в обоих режимах.

  @property [store] - Чтение снимка и подписка на его обновления по договору внешнего Store.
  @property [style] - Дополнительное оформление пути после правил Link.
  @property [onActivate] - Обработчик события click семантического пути.
  */
  interface Input extends LinkDefinition {
    readonly store?: Pick<ImmersiveNodesModelTreeExternalStore.Output<LinkDefinition>, "subscribe" | "getSnapshot"> | undefined
    readonly style?: CssStyle | undefined
    readonly onActivate?: ((event: Event) => void) | undefined
  }

  /** Семантический путь с назначенными маркерами в документе вызывающей стороны. */
  type Output = JSX.Element
}
