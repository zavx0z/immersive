import nodeSocketLayoutPortId from "@zavx0z/immersive-nodes-geometry-node-port-id"
import {createDomRoot as createRoot} from "@zavx0z/immersive-dom"
import {component} from "@zavx0z/immersive-component/authoring"
import type {DOMComponentConstructor} from "@zavx0z/immersive-dom"
import type {JSX} from "@zavx0z/immersive-jsx-compiler-session"
import type {Document} from "@zavx0z/immersive-dom"
import NodeTree, {type ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"
import Parameter from "@zavx0z/immersive-nodes-model-parameter-store"
import createNodeTreeExternalStore from "@zavx0z/immersive-nodes-model-tree-external-store"
import DiagramNode from "@zavx0z/immersive-nodes-node-diagram"
import type {NodeViewProps, NodeView} from "@zavx0z/immersive-nodes/view/tree"
import {GraphEditor} from "@zavx0z/immersive-nodes/editor"
import {socketKey, type NodePresentationState} from "@zavx0z/immersive-nodes/view/tree"
import planProjectedNodeGeometry from "@zavx0z/immersive-nodes-geometry-node-project"
import type {ImmersiveNodesGeometryNodeProject} from "@zavx0z/immersive-nodes-geometry-node-project"
type NodeKind = NonNullable<NonNullable<ImmersiveNodesGeometryNodeProject.Input[4]>["kind"]>
type NodeShape = NonNullable<NonNullable<ImmersiveNodesGeometryNodeProject.Input[4]>["shape"]>
import {layoutFixed} from "@zavx0z/immersive-nodes-layout/fixed"
import {InteractiveContent} from "../../node/tests/composition.fixture.tsx"

type NodeTreeSnapshot = ReturnType<Tree.Output["getSnapshot"]>

const kinds: ReadonlyMap<string, NodeKind> = new Map([["source", "content"], ["target", "diagram"]])
const shapes: ReadonlyMap<string, NodeShape> = new Map([["target", "oval"]])

export function computeMixedLayout(snapshot: NodeTreeSnapshot, state: NodePresentationState) {
  const connected = new Set(snapshot.links.flatMap(link => [socketKey(link.from.nodeId, link.from.socketId), socketKey(link.to.nodeId, link.to.socketId)]))
  const plans = snapshot.nodes.map(node => ({node, geometry: planProjectedNodeGeometry(node, 220, connected, undefined, {
    kind: state.nodeKinds?.get(node.id),
    shape: state.nodeShapes?.get(node.id),
    collapsed: state.collapsedNodeIds?.has(node.id),
    contentVisible: state.nodeKinds?.get(node.id) === "content" && state.previewNodeIds?.has(node.id) === true,
  })}))
  return layoutFixed({
    viewport: {width: 900, height: 700},
    nodes: plans.map(({node, geometry}) => ({id: node.id, width: geometry.width, height: geometry.height})),
    ports: plans.flatMap(({node, geometry}) => geometry.sockets.map(socket => ({...socket, nodeId: node.id}))),
    edges: snapshot.links.map(link => ({id: link.id, sourcePortId: nodeSocketLayoutPortId(link.from.nodeId, link.from.socketId), targetPortId: nodeSocketLayoutPortId(link.to.nodeId, link.to.socketId)})),
  })
}

function ApplicationNode(props: NodeViewProps) {
  return <DiagramNode
    id={props.id}
    description={`Компонент приложения: ${props.snapshot.id}`}
    rect={props.rect}
    shape={props.shape}
    selected={props.selected}
    hidden={props.hidden}
    onActivate={props.onActivate}
  />
}

export function mountMixedNodes(document: Document, custom = false) {
  const value = new Parameter<number, {label: string}>("amount", 1, {label: "Число"})
  const tree = NodeTree.create({nodes: [
    {id: "source", metadata: {label: "Источник", preview: {enabled: true}}, parameters: [value], sockets: [{id: "out", direction: "output", parameterId: "amount"}]},
    {id: "target", metadata: {description: "Диаграммная нода"}, sockets: [{id: "in", direction: "input"}]},
  ], links: [{id: "connection", from: {nodeId: "source", socketId: "out"}, to: {nodeId: "target", socketId: "in"}}]})
  const store = createNodeTreeExternalStore(tree)
  const content = component(InteractiveContent as unknown as DOMComponentConstructor<{}>, {}) as unknown as JSX.Element
  const contents = new Map([["source", content]])
  const views: ReadonlyMap<string, NodeView> | undefined = custom ? new Map([["target", ApplicationNode]]) : undefined
  const owner = document.createElement("div")
  const root = createRoot(owner)
  root.render(<GraphEditor
    store={store}
    layout={computeMixedLayout}
    nodeKinds={kinds}
    nodeShapes={shapes}
    nodeContent={contents}
    nodeViews={views}
    width={900}
    height={700}
    onParameterInput={input => value.set(input.value as number)}
    onParameterChange={input => value.set(input.value as number)}
  />)
  return {owner, tree, value, dispose() {
    root.unmount()
    tree.dispose()
    owner.remove()
  }}
}
