/** Intrinsics авторства общего Browser подключения; compiler заменяет их прямым DOM-кодом. @packageDocumentation */
import type {ImmersiveBrowserDocumentEnvironment} from "@zavx0z/immersive-browser-document-environment"

export type RootState = ReturnType<ImmersiveBrowserDocumentEnvironment.Output["read"]>
export type RootSize = ImmersiveBrowserDocumentEnvironment.Input[1]
export type FrameLoop = ImmersiveBrowserDocumentEnvironment.Input[2]
export type FrameCallback = Parameters<ImmersiveBrowserDocumentEnvironment.Output["subscribeFrame"]>[0]
export type FrameState = Parameters<FrameCallback>[0]
const compileOnly = (): never => { throw new Error("Compile Browser hooks before executing the component") }
export const useSpace: <Selection>(selector: (state: RootState) => Selection) => Selection = compileOnly
export const useFrame: (callback: FrameCallback) => void = compileOnly
