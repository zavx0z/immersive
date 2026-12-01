import {expect, test} from "bun:test"
import {resolveObjectURL} from "node:buffer"
import createAudioPlayback, {type ImmersiveAudio} from "@zavx0z/immersive-audio"
import createNativeAudioFixture from "../spec/fixture/native-audio"

type PlaybackState = Parameters<ImmersiveAudio.Input[1]["onChange"]>[0]

test("ошибка нативного запуска сохраняет причину и разрешает следующую попытку", async () => {
  const native = createNativeAudioFixture(20)
  const normalPlay = native.element.play
  const failure = new Error("Устройство недоступно")
  native.element.play = async () => {throw failure}
  const states: PlaybackState[] = []
  const player = createAudioPlayback(new Blob(["Audio"]), {document: native.document, onChange: state => states.push(state)})
  try {
    await expect(player.play()).rejects.toBe(failure)
    expect(states.at(-1)).toMatchObject({playing: false, error: failure.message})
    native.dispatch("error")
    expect(states.at(-1)?.error).toBe("Не удалось воспроизвести этот аудиофайл")
    native.element.play = normalPlay
    await player.play()
    expect(states.at(-1)).toMatchObject({playing: true, error: null})
  } finally {player.dispose()}
})

test("завершение ожидающего play после закрытия не восстанавливает подписки или URL", async () => {
  const native = createNativeAudioFixture(20)
  const gate = Promise.withResolvers<void>()
  native.element.play = () => gate.promise
  const states: PlaybackState[] = []
  const player = createAudioPlayback(new Blob(["Audio"]), {document: native.document, onChange: state => states.push(state)})
  const url = native.element.src
  const pending = player.play()
  player.dispose()
  gate.resolve()
  await pending
  expect(states).toEqual([])
  expect(native.listeners.size).toBe(0)
  expect(resolveObjectURL(url)).toBeUndefined()
})
