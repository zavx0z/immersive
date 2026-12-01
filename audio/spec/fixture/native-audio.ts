/** Управляемая граница native HTMLAudioElement для проверки контроллера без звукового устройства. */
export default function createNativeAudioFixture(duration: number) {
  const listeners = new Map<string, () => void>()
  const created: string[] = []
  let loads = 0
  let sourceRemovals = 0
  const dispatch = (name: string) => listeners.get(name)?.()
  const element = {
    paused: true,
    ended: false,
    duration,
    currentTime: 0,
    src: "",
    preload: "",
    addEventListener(name: string, handler: () => void) {listeners.set(name, handler)},
    removeEventListener(name: string, handler: () => void) {
      if (listeners.get(name) === handler) listeners.delete(name)
    },
    load() {loads++},
    removeAttribute(name: string) {
      if (name === "src") {this.src = ""; sourceRemovals++}
    },
    async play() {this.paused = false; dispatch("play")},
    pause() {this.paused = true; dispatch("pause")},
  }
  const document = {createElement(name: string) {created.push(name); return element}} as unknown as Document
  return {document, element, dispatch, created, listeners,
    get loads() {return loads},
    get sourceRemovals() {return sourceRemovals},
  }
}
