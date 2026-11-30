import type {WidgetAction} from "./action.ts"

import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"

/** Собственный вход и JSX-результат компонента. */
export declare namespace ImmersiveUiComponentWidgetHeaderAction {
  /** Действие заголовка и политика передачи события родительскому виджету. */
  interface Input {
    readonly action: WidgetAction
    readonly stopPropagation?: boolean
  }

  type Output = JSX.Element
}
