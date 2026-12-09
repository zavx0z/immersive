/**
Link отображает маршрут владельца Layout через семантический vector-path.
Подписка на переданный Store сохраняет идентичность элемента пути; преобразование маршрута разделяется со всеми проекциями.

@packageDocumentation
*/

import MarkerSlot, {type ImmersiveNodesMarkerSlot} from "@zavx0z/immersive-nodes-marker-slot"
import Arrow from "@zavx0z/immersive-nodes-marker-arrow"
import {
  useMemo,
  useSyncExternalStore,
} from "@zavx0z/immersive-component/authoring"
import projectLinkRoute from "@zavx0z/immersive-nodes-routing-link-path"
import socketPreset from "@zavx0z/immersive-nodes-model-socket-preset"
import type {ImmersiveNodesLink as Contract} from "./contract"

export type {ImmersiveNodesLink} from "./contract"

/** Координаты, направление, стиль и состояние для одного конца связи. */
type MarkerContext = ImmersiveNodesMarkerSlot.Input["context"]

/** Цвет связи без типа сокета и явного цвета. */
const DEFAULT_LINK_COLOR = "#9e9e9e"

/**
Отображает маршрут и оба его конца в существующем документе графа.

@param props - Прямые поля связи, необязательный внешний Store, стиль и обработчик активации.
@returns JSX-представление пути и маркеров из текущего снимка.
@throws TypeError при пустом идентификаторе, пустой подписи или недопустимом маршруте. RangeError при превышении лимита сегментов.
*/
export default function Link(props: Contract.Input): Contract.Output {
  const direct = useMemo(() => Object.freeze({
    id: props.id,
    title: props.title,
    route: props.route,
    kind: props.kind,
    color: props.color,
    strokeWidth: props.strokeWidth,
    markers: props.markers,
    from: props.from,
    to: props.to,
    startMarker: props.startMarker,
    endMarker: props.endMarker,
    startArrow: props.startArrow,
    endArrow: props.endArrow,
    selected: props.selected,
    disabled: props.disabled,
    hidden: props.hidden,
  }), [
    props.id,
    props.title,
    props.route,
    props.kind,
    props.color,
    props.strokeWidth,
    props.markers,
    props.from,
    props.to,
    props.startMarker,
    props.endMarker,
    props.startArrow,
    props.endArrow,
    props.selected,
    props.disabled,
    props.hidden,
  ])
  const fallbackStore = useMemo(() => Object.freeze({
    subscribe: (_listener: () => void) => () => {},
    getSnapshot: () => direct,
  }), [direct])
  const store = props.store ?? fallbackStore
  const definition = useSyncExternalStore(store.subscribe, store.getSnapshot)
  validateLinkProps(definition)
  const projection = projectLinkRoute(definition.route)
  const color = definition.color ?? (definition.kind === undefined ? DEFAULT_LINK_COLOR : socketPreset(definition.kind).color)
  const endpoints = projectLinkRoute.projectLinkEndpoints(definition.route)
  const Start = definition.startMarker === undefined ? definition.startArrow ? Arrow : null : definition.startMarker
  const End = definition.endMarker === undefined ? definition.endArrow ? Arrow : null : definition.endMarker
  /**
  Подготавливает состояние маркера на одном конце текущего маршрута.

  @param side - Начало или конец пути.
  @returns Положение, направление, стиль и состояние для размещения маркера.
  */
  const context = (side: "start" | "end"): MarkerContext => ({
    ...endpoints[side], ownerId: definition.id, side, color,
    strokeWidth: definition.strokeWidth ?? 2.2,
    selected: definition.selected === true,
    disabled: definition.disabled === true,
    hidden: definition.hidden === true,
  })
  const arrowheads = definition.markers ?? []
  return <>
    <vector-path
      role="option"
      tabIndex={0}
      aria-label={definition.title}
      aria-selected={String(definition.selected === true)}
      aria-disabled={String(definition.disabled === true)}
      data-link-id={definition.id}
      data-socket-kind={definition.kind}
      data-path-segments={projection.segmentCount}
      data-link-start-arrow={definition.markers ? definition.markers.some(marker => marker.side === "start") ? "true" : undefined : Start ? "true" : undefined}
      data-link-end-arrow={definition.markers ? definition.markers.some(marker => marker.side === "end") ? "true" : undefined : End ? "true" : undefined}
      hidden={definition.hidden === true}
      d={projection.d}
      onClick={props.onActivate}
      style={css`
        box-sizing: border-box;
        position: absolute;
        z-index: 1;
        display: block;
        left: 0;
        top: 0;
        width: 0;
        height: 0;
        color: ${color};
        stroke: ${color};
        fill: none;
        stroke-width: ${definition.strokeWidth ?? 2.2}px;
        pointer-hit-width: 16px;

        &[aria-selected="true"] {
          z-index: 2;
          stroke-width: 3.4px;
        }

        &[aria-disabled="true"] {
          opacity: .45;
        }

        &[hidden] {
          display: none;
        }

        ${props.style}
      `}
    ></vector-path>
    {definition.markers === undefined && Start ? <MarkerSlot
      marker={Start}
      context={context("start")}
    /> : null}
    {definition.markers === undefined && End ? <MarkerSlot
      marker={End}
      context={context("end")}
    /> : null}
    {arrowheads.map(arrow => <LinkArrow
      key={arrow.side}
      id={definition.id}
      side={arrow.side}
      d={arrow.d}
      filled={true}
      color={color}
      strokeWidth={definition.strokeWidth}
      selected={definition.selected}
      disabled={definition.disabled}
      hidden={definition.hidden}
    />)}
  </>
}

/**
Рисует переданный заполненный контур без повторного расчёта формы или направления.

@param props - Владелец и конец связи, готовый контур, оформление и состояния.
@returns Декоративный путь с отключённой обработкой указателя.
*/
function LinkArrow(props: Readonly<{
  id: string
  side: string
  d: string
  filled: boolean
  color: string
  strokeWidth?: number | undefined
  selected?: boolean | undefined
  disabled?: boolean | undefined
  hidden?: boolean | undefined
}>) {
  return <vector-path
    aria-hidden="true"
    data-link-owner={props.id}
    data-link-arrow={props.side}
    d={props.d}
    hidden={props.hidden === true}
    style={css`
      position: absolute;
      display: block;
      left: 0;
      top: 0;
      width: 0;
      height: 0;
      overflow: visible;
      z-index: 2;
      stroke: ${props.color};
      color: ${props.color};
      fill: ${props.filled ? "currentColor" : "none"};
      stroke-width: ${props.filled ? 0 : props.selected ? 3.4 : props.strokeWidth ?? 2.2}px;
      opacity: ${props.disabled ? .45 : 1};
      pointer-events: none;

      &[hidden] {
        display: none;
      }
    `}
  />
}

/**
Проверяет идентичность связи и маршрутизируемость текущего снимка.

@param props - Снимок прямых полей либо внешнего Store.
@throws TypeError при пустом идентификаторе, пустой подписи или некорректном маршруте. RangeError при превышении лимита сегментов.
*/
function validateLinkProps(props: ReturnType<NonNullable<Contract.Input["store"]>["getSnapshot"]>): void {
  if (props.id.trim().length === 0) throw new TypeError("Link id must be non-empty")
  if (props.title.trim().length === 0) throw new TypeError(`Link ${props.id} title must be non-empty`)
  projectLinkRoute(props.route)
}
