import type {} from "@zavx0z/immersive-space"
import mountBrowser from "@zavx0z/immersive-browser"
import {useFrame, useSpace} from "@zavx0z/immersive/XReact"
import {useDocument, useLayoutEffect, useRef, useState} from "@zavx0z/immersive-component"

function Container() {
  return (
    <div>
      <slot />
    </div>
  )
}

function Counter(props: {label: string}) {
  const document = useDocument()
  const [count, setCount] = useState(0)
  const button = useRef<HTMLButtonElement | null>(null)
  useLayoutEffect(() => {
    button.current?.setAttribute("data-ref-connected", String(button.current.isConnected))
  }, [])
  return <button
    ref={button}
    data-document-type={document.nodeType}
    onClick={() => setCount(count + 1)}
  >
    {props.label}: {count}
  </button>
}

export function TestApp(props: {label: string}) {
  return <Container>
    <Counter label={props.label} />
    <Counter label="Второй" />
  </Container>
}

export function connect(canvas: HTMLCanvasElement) {
  const root = mountBrowser(canvas)
  root.render(<TestApp label="Первый" />)
  return root
}

export function BrowserHooks() {
  const size = useSpace(state => state.size)
  useFrame((_state, _delta) => {})
  return <div>{size.width}</div>
}

export function ResourcesApp(props: {href: string; frameloop: "demand" | "always"}) {
  return (
    <>
      <link
        rel="stylesheet"
        href={props.href}
      />
      <space frameloop={props.frameloop}>
        <viewpoint />
      </space>
    </>
  )
}

export function connectHost(canvas: HTMLCanvasElement) {
  mountBrowser(canvas, {borrowed: {stylesheets: []}}).render(<TestApp label="Host" />)
}

export function connectShadowed(canvas: HTMLCanvasElement, mountBrowser: (canvas: HTMLCanvasElement) => {render(value: unknown): void}) {
  mountBrowser(canvas).render(<TestApp label="Местный host" />)
}
