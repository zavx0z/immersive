/**
Подключает компонентное приложение к Canvas и одному semantic Document.
Компоненты, Scene и ввод живут до освобождения того же Browser Root.

@packageDocumentation
*/
import createDocumentRoot from "@zavx0z/immersive-browser-document"
import {createComponentRoot} from "./src/create-root.ts"
import type {ImmersiveBrowser} from "./contract"
export type {ImmersiveBrowser} from "./contract"

/** Подключает приложение. Первый render подготавливает native ресурсы и общий кадр. */
export default function createRoot(
  canvas: ImmersiveBrowser.Input[0],
  options: NonNullable<ImmersiveBrowser.Input[1]> = {},
): ImmersiveBrowser.Output {
  return createComponentRoot(content => createDocumentRoot(canvas, options, {
    content,
    ...(options.borrowed === undefined ? {} : {borrowed: options.borrowed}),
  }))
}
