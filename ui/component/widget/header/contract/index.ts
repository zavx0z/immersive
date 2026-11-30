import type {ImmersiveUiComponentWidget} from "@zavx0z/immersive-ui-component-widget/contract"
import type {ImmersiveUiComponentWidgetHeaderAction} from "@zavx0z/immersive-ui-component-widget-header-action"
import type {ImmersiveUiComponentBadge} from "@zavx0z/immersive-ui-component-badge"

import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"

/** Вход компонента и его JSX-представление. */
export declare namespace ImmersiveUiComponentWidgetHeader {
  /**
  Входные данные WidgetHeader.
  */
  interface Input {
    readonly title: string
    readonly subtitle?: string | undefined
    readonly status?: string | undefined
    readonly statusTone?: ImmersiveUiComponentBadge.Input["tone"] | undefined
    readonly actions?: readonly ImmersiveUiComponentWidgetHeaderAction.Input["action"][] | undefined
  }

  type Output = ImmersiveUiComponentWidget.Output & JSX.Element
}
