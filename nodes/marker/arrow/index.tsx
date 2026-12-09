/**
Открытый или заполненный наконечник в готовом контексте конца связи.

Конечную точку и направление вычисляет связь или другая вызывающая сторона.
Передача готового контекста описана в [документации связи](/immersive/nodes/link),
а расчёт контура — в [документации геометрии маркера](/immersive/nodes/marker/geometry).
Наконечник выводит контур одним семантическим `vector-path`. Вход и результат
описаны в [контракте Arrow](/immersive/nodes/marker/arrow?view=contract).

@packageDocumentation
*/
import arrowGeometry from "@zavx0z/immersive-nodes-marker-geometry"
import type {ImmersiveNodesMarkerArrow as Contract} from "./contract"

export type {ImmersiveNodesMarkerArrow} from "./contract"

/**
Применяет открытый контур или заливку к готовой геометрии конца связи.
Контекст задаёт положение, направление и состояние и остаётся у вызывающей стороны.

@param props - Контекст и необязательные размеры в локальных CSS-пикселях по {@link Contract.Input}.
При `undefined` размеры выбираются по варианту, а отступ равен нулю.

@returns Авторское представление семантического `vector-path` того же Document по {@link Contract.Output}.
Выбранность меняет толщину открытой линии, отключение уменьшает непрозрачность,
а скрытие убирает элемент из рисования.

@throws TypeError из {@link arrowGeometry}, если длина или ширина неположительна,
отступ отрицателен, сумма размеров не конечна либо привязка недопустима.
Координаты и компоненты направления должны быть конечными, длина направления
должна отличаться от единицы не более чем на `1e-6`.
*/
export default function Arrow(props: Contract.Input): Contract.Output {
  const filled = props.variant === "filled"
  const context = props.context
  const geometry = arrowGeometry(context, {
    length: props.length ?? (filled ? 10 : 9),
    width: props.width ?? (filled ? 12 : 8),
    offset: props.offset ?? 0,
  }, filled)
  return <vector-path
    aria-hidden="true"
    data-link-owner={context.ownerId}
    data-link-arrow={context.side}
    data-marker-kind="arrow"
    data-marker-variant={props.variant ?? "open"}
    d={geometry.d}
    hidden={context.hidden}
    style={css`
      position: absolute;
      display: block;
      left: 0;
      top: 0;
      width: 0;
      height: 0;
      overflow: visible;
      z-index: 2;
      color: ${context.color};
      stroke: ${context.color};
      fill: ${filled ? "currentColor" : "none"};
      stroke-width: ${filled ? 0 : context.selected ? 3.4 : context.strokeWidth}px;
      opacity: ${context.disabled ? .45 : 1};
      pointer-events: none;

      &[hidden] {
        display: none;
      }
    `}
  />
}
