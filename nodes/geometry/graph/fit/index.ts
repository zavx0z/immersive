/**
Вписывает границы графа в viewport. Граф центрируется с одним масштабом по
обеим осям, который ограничен переданными границами.

@packageDocumentation
*/
import type {ImmersiveNodesGeometryGraphFit as Contract} from "./contract"
export type {ImmersiveNodesGeometryGraphFit} from "./contract"

/**
Выбирает меньший масштаб из горизонтального и вертикального, ограничивает
его заданными границами и центрирует исходный прямоугольник. В расчёте
масштаба доступный размер и размер границ по каждой оси составляют минимум
один CSS px. Центрирование использует исходные размеры.

@param bounds - Прямоугольник в CSS px графа.

@param width - Ширина viewport в CSS px.

@param height - Высота viewport в CSS px.

@param padding - Отступ с каждой стороны viewport в CSS px.

@param minScale - Нижняя граница безразмерного масштаба.

@param maxScale - Верхняя граница безразмерного масштаба. При обратном порядке
границ определяет итоговый масштаб для числового расчёта без NaN.

@returns Неизменяемое смещение и масштаб графа. Входные числа передаются
в арифметику без валидации, поэтому NaN может перейти в результат.
*/
export default function fitGraph(
  bounds: Contract.Input[0],
  width: Contract.Input[1],
  height: Contract.Input[2],
  padding: Contract.Input[3],
  minScale: Contract.Input[4],
  maxScale: Contract.Input[5],
): Contract.Output {
  const availableScale = Math.min(
    Math.max(1, width - padding * 2) / Math.max(1, bounds.width),
    Math.max(1, height - padding * 2) / Math.max(1, bounds.height),
  )
  const scale = Math.min(maxScale, Math.max(minScale, availableScale))
  return Object.freeze({
    x: (width - bounds.width * scale) / 2 - bounds.x * scale,
    y: (height - bounds.height * scale) / 2 - bounds.y * scale,
    scale,
  })
}
