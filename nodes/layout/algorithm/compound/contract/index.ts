import type {ImmersiveNodesLayout} from "@zavx0z/immersive-nodes-layout/contract"
import type {LayoutNode} from "@zavx0z/immersive-nodes-layout/types"

/**
Числовые настройки упаковки семейства карточек.

@property [spacing] - Зазор между соседями, по умолчанию 24.

@property [padding] - Отступ детей от рамки контейнера и собственного содержимого, по умолчанию 24.

@property [outerPadding] - Отступ корней от общих bounds, по умолчанию 0.

@property [aspectRatio] - Желаемое отношение ширины к высоте группы, по умолчанию 1.5.
*/
type Options = Readonly<{
  spacing?: number
  padding?: number
  outerPadding?: number
  aspectRatio?: number
}>

/** Числовая упаковка измеренных карточек и вложенных контейнеров. */
export declare namespace ImmersiveNodesLayoutAlgorithmCompound {
  /**
  Измеренные прямоугольники и настройки размещения одного набора карточек.

  @property nodes - Карточки с размерами. `parentId` связывает ребёнка с контейнером, а `contentHeight` резервирует его собственное содержимое. Размеры листьев сохраняются.

  @property [options] - Горизонтальные и вертикальные зазоры, отступы контейнеров и желаемая пропорция упаковки.
  */
  interface Input {
    readonly nodes: readonly LayoutNode[]
    readonly options?: Options
  }

  /**
  Абсолютные прямоугольники карточек и контейнеров.

  @property direction - Строки размещаются сверху вниз.

  @property bounds - Границы всей раскладки с внешним отступом, начальный левый верхний угол равен нулю.

  @property nodes - Прямоугольники в порядке входных карточек. Размеры контейнера могут увеличиться для детей и отступов.
  */
  interface Output extends ImmersiveNodesLayout.Output {
    readonly direction: "DOWN"
  }
}
