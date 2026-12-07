/**
Серверный публичный API области JSX: компиляция, подключение Bun и контракты автора.
Имена относятся к самостоятельным владельцам без промежуточных фасадов.
Область slot содержит авторство и обработку слотов. Native automatic JSX
получает свои обязательные входы из runtime и development.

@packageDocumentation
*/
export {default as JsxCompilerSession} from "@zavx0z/immersive-jsx-compiler-session"
export type {ImmersiveJsxCompilerSession, JSX} from "@zavx0z/immersive-jsx-compiler-session"
export {default as createJsxBunPlugin} from "@zavx0z/immersive-jsx-compiler-bun"
export type {ImmersiveJsxCompilerBun} from "@zavx0z/immersive-jsx-compiler-bun"
export {default as JsxCompileError} from "@zavx0z/immersive-jsx-compiler-error"
export type {ImmersiveJsxCompilerError} from "@zavx0z/immersive-jsx-compiler-error"
export {default as jsxEventNames} from "@zavx0z/immersive-jsx-event"
export type {JsxEventName, EventNamesOutput} from "@zavx0z/immersive-jsx-event"
export {default as planSlots} from "@zavx0z/immersive-jsx-slot-plan"
export type {ImmersiveJsxSlotPlan} from "@zavx0z/immersive-jsx-slot-plan"
export {default as slotChild} from "@zavx0z/immersive-jsx-slot-child"
export type {ImmersiveJsxSlotChild} from "@zavx0z/immersive-jsx-slot-child"
export {default as SlotAuthoring} from "@zavx0z/immersive-jsx-slot-authoring"
export type {ImmersiveJsxSlotAuthoring} from "@zavx0z/immersive-jsx-slot-authoring"
export {default as validateSlotContracts} from "@zavx0z/immersive-jsx-slot-contract"
export type {ImmersiveJsxSlotContract} from "@zavx0z/immersive-jsx-slot-contract"
