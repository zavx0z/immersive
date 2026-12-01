/** Полученный файл воспроизводится в нативном окружении и освобождается при закрытии. */
import {afterAll, describe, expect, test} from "bun:test"
import {resolveObjectURL} from "node:buffer"
import createAudioPlayback, {type ImmersiveAudio} from "@zavx0z/immersive-audio"
import createNativeAudioFixture from "./fixture/native-audio"

type PlaybackState = Parameters<ImmersiveAudio.Input[1]["onChange"]>[0]

describe.each([
  {name: "Позиция в пределах длительности", props: {requested: 4, expected: 4}},
  {name: "Позиция за концом файла", props: {requested: 100, expected: 20}},
])("$name", ({props}) => {
  const native = createNativeAudioFixture(20)
  const states: PlaybackState[] = []
  const blob = new Blob([new Uint8Array([1])], {type: "audio/mpeg"})
  const player = createAudioPlayback(blob, {document: native.document, onChange: state => states.push(state)})
  afterAll(() => player.dispose())

  test("Управление и освобождение файла", async () => {
    const url = native.element.src
    expect(native.created, "Нативный документ предоставляет один audio-элемент").toEqual(["audio"])
    expect(await resolveObjectURL(url)?.arrayBuffer(), "Временный URL содержит переданный файл").toEqual(await blob.arrayBuffer())
    await player.play()
    expect(states.at(-1)?.playing, "Событие воспроизведения публикует состояние").toBe(true)
    player.seek(props.requested)
    expect(native.element.currentTime, "Позиция укладывается в длительность файла").toBe(props.expected)
    player.pause()
    expect(states.at(-1)?.playing, "Пауза публикует состояние").toBe(false)
    player.dispose()
    player.dispose()
    expect(native.listeners.size, "Подписки сняты один раз").toBe(0)
    expect(native.loads, "Очистка переключает нативный проигрыватель с прежнего источника").toBe(2)
    expect(native.sourceRemovals, "Источник сбрасывается один раз").toBe(1)
    expect(resolveObjectURL(url), "Временный URL отозван").toBeUndefined()
    await expect(player.play(), "Закрытый проигрыватель не возобновляется").rejects.toThrow("закрыто")
  })
})
