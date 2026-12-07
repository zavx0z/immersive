import type {DOMComponentConstructor} from "@zavx0z/immersive-dom"
import type {DOMRenderOptions} from "@zavx0z/immersive-dom/root"
import type {ImmersiveBrowserDocument} from "@zavx0z/immersive-browser-document"

/** Браузерное приложение и единый жизненный цикл его подключённого Document. */
export declare namespace ImmersiveBrowser {
  /**
  Canvas и настройки приложения. borrowed принимает шрифты и native stylesheet
  links уже существующего host. Их владение сохраняется у него.

  @property canvas - Нативная поверхность одного приложения.

  @property [options] - Настройки Document Root и уже подготовленные ресурсы страницы.

  @property [options.borrowed] - Готовый шрифт, источники дополнительных шрифтов и ссылки таблиц стилей host.
  */
  type Input = readonly [canvas: HTMLCanvasElement, options?: NonNullable<ImmersiveBrowserDocument.Input[1]> & Readonly<{
    borrowed?: NonNullable<NonNullable<ImmersiveBrowserDocument.Input[2]>["borrowed"]>
  }>]

  /**
  Корень приложения. render обновляет прежнюю композицию по constructor/key,
  null очищает её, whenReady ожидает последнюю презентацию, unmount завершает
  подключение, подписки и принадлежащие корню ресурсы.

  @property document - Тот же semantic Document, куда монтируется приложение.

  @property render - Монтирует готовый constructor или construction; вызов с null очищает приложение.

  @property whenReady - Ожидает презентацию последнего render, отклоняется при ошибке или закрытии.

  @property unmount - Освобождает приложение и захват native Canvas.
  */
  interface Output extends ImmersiveBrowserDocument.Output {
    render(): void
    render<Props>(constructor: DOMComponentConstructor<Props> | ((props: Props) => unknown), props: Readonly<Props>, options?: DOMRenderOptions): void
    render(construction: unknown): void
  }
}
