import {expect, test} from "bun:test"
import {resolve} from "node:path"
import {planSlots, slotChild, SlotAuthoring, validateSlotContracts, jsxEventNames, JsxCompileError, JsxCompilerSession, createJsxBunPlugin} from "@zavx0z/immersive-jsx"
import runtime from "@zavx0z/immersive-jsx-runtime-create"
import fragment from "@zavx0z/immersive-jsx-runtime-fragment"
import planner from "@zavx0z/immersive-jsx-slot-plan"
import compiler from "@zavx0z/immersive-jsx-compiler-session"
import adapter from "@zavx0z/immersive-jsx-compiler-bun"
import failure from "@zavx0z/immersive-jsx-compiler-error"
import child from "@zavx0z/immersive-jsx-slot-child"
import authoring from "@zavx0z/immersive-jsx-slot-authoring"
import contract from "@zavx0z/immersive-jsx-slot-contract"
import events from "@zavx0z/immersive-jsx-event"
import {Fragment as protocolFragment, jsx as protocolJsx, jsxs} from "@zavx0z/immersive-jsx/jsx-runtime"
import {Fragment as developmentFragment} from "@zavx0z/immersive-jsx/jsx-dev-runtime"

test("серверный вход сохраняет имена и identity владельцев и обоих протоколов", () => {
  expect(planSlots).toBe(planner)
  expect(JsxCompilerSession).toBe(compiler)
  expect(createJsxBunPlugin).toBe(adapter)
  expect(JsxCompileError).toBe(failure)
  expect(slotChild).toBe(child)
  expect(SlotAuthoring).toBe(authoring)
  expect(validateSlotContracts).toBe(contract)
  expect(jsxEventNames).toBe(events)
  expect(protocolFragment).toBe(fragment)
  expect(developmentFragment).toBe(fragment)
  expect(protocolJsx).toBe(runtime)
  expect(jsxs).toBe(runtime)
})

test("native runtime для браузера исключает серверный API JSX", async () => {
  const result = await Bun.build({
    entrypoints: [resolve(import.meta.dir, "browser.fixture.ts")],
    target: "browser",
    metafile: true,
  })
  expect(result.success).toBeTrue()
  const code = await result.outputs[0]!.text()
  expect(code).not.toContain("JsxCompilerSession")
  expect(code).not.toContain("createJsxBunPlugin")
  const inputs = Object.keys(result.metafile!.inputs)
  expect(inputs.filter(path => /jsx\/(compiler|bun|authoring)\//u.test(path))).toEqual([])
  expect(inputs.filter(path => /typescript/u.test(path))).toEqual([])
})
