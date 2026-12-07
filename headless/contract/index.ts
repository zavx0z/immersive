import type {DOMConstruction, DOMComponentConstructor, Element} from "@zavx0z/immersive-dom"
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"

/**
Пиксели и PNG одной области одного нативного кадра.

@property width - Ширина снимка в физических пикселях.

@property height - Высота снимка в физических пикселях.

@property rgba - RGBA8 в порядке строк сверху вниз, по четыре байта на пиксель.

@property png - PNG, закодированный из тех же пикселей.
*/
type CapturedFrame = Readonly<{
  width: number
  height: number
  rgba: Uint8Array
  png: Buffer
}>

/** Нативная среда отрисовки компонентов без окна браузера. */
export declare namespace ImmersiveHeadless {
  /**
  Размер рабочей области и ресурсы одного тестового окружения.

  @property [projectRoot] - Корень исходников для регистрации JSX compiler. По умолчанию ближайший Git-корень от текущего рабочего каталога. Без Git используется сам рабочий каталог.

  @property [width=1024] - Положительная целая ширина Canvas в физических пикселях.

  @property [height=768] - Положительная целая высота Canvas в физических пикселях.

  @property [fontSource] - TTF для измерения и отрисовки текста. По умолчанию Inter из Engine.

  @property [styleSheetSources] - Файлы CSS в порядке применения к Document. По умолчанию используется таблица темы UI.
  */
  interface Input {
    readonly projectRoot?: string | undefined
    readonly width?: number | undefined
    readonly height?: number | undefined
    readonly fontSource?: string | URL | undefined
    readonly styleSheetSources?: readonly (string | URL)[] | undefined
  }

  /**
  Один живой host, который владеет DOM, layout и ресурсами отрисовки до dispose.
  GPU-операции сериализуются. После dispose новые операции завершаются ошибкой.

  @property render - Монтирует готовый JSX construction и ожидает текстуры актуального кадра. Возвращает единственный корневой Element, в том числе внутри фрагмента. Для нескольких корней, отдельного текста или пустого результата возвращает существующую рабочую область Canvas.

  @property renderComponent - Монтирует готовый DOM constructor с отдельно переданными props.
  При неизменном типе компонента и одном сохраняемом корневом элементе обновление возвращает тот же Element.

  @property capture - Применяет изменения, ожидает ресурсы и возвращает RGBA8 и PNG одного кадра смонтированного Element этого host.
  Границы округляются наружу до физических пикселей. Снимок отклоняется, если область имеет неположительный размер или выходит за Canvas.

  @property screenshot - Возвращает PNG той же области. По умолчанию возвращает Buffer, формат image создаёт Bun.Image.

  @property dispose - Прерывает ожидание ресурсов и освобождает DOM root, layout, Canvas и GPU. Повторный вызов безопасен.
  */
  interface Output {
    render(value: JSX.Element | DOMConstruction<any>): Promise<Element>
    renderComponent<Props>(type: ((props: Props) => JSX.Element) | DOMComponentConstructor<Props>, props: Props): Promise<Element>
    capture(element: Element): Promise<CapturedFrame>
    screenshot(element: Element): Promise<Buffer>
    screenshot(element: Element, format: "image"): Promise<Bun.Image>
    dispose(): Promise<void>
  }
}
