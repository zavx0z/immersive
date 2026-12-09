import type {default as NodeTree, ImmersiveNodesTree as Tree} from "@zavx0z/immersive-nodes-tree"

type NodeJsonValue = ReturnType<Tree.Output["parameter"]>["value"]
type NodeTreeTopologyDelta = Extract<Parameters<Parameters<Tree.Output["subscribeDelta"]>[0]>[0], {kind: "topology"}>
type ParameterReference = NonNullable<Tree.Input[0]["nodes"][number]["parameters"]>[number]

/** Подписка на изменения снимка и синхронное чтение последней сохранённой версии. */
type SnapshotStore<TSnapshot> = Readonly<{
  /**
  Подписывает на обновления представленного дерева или параметра.

  @param listener - Вызывается после изменения дерева или обновления снимка параметра.
  @returns Функция отписки от представленного дерева или параметра.
  */
  subscribe(listener: () => void): () => void

  /**
  Читает текущий снимок дерева или последнее сохранённое состояние параметра.
  Для параметра начальный снимок сохраняется при получении адресной пары.
  Дальше снимок обновляется в её подписке перед уведомлением клиента.
  */
  getSnapshot(): TSnapshot
}>

/** Начальный снимок или очередное изменение топологии с дельтой дерева. */
type TopologyUpdate<TSnapshot> =
  | Readonly<{
      /** Начальное состояние до первого изменения топологии. */
      mode: "initial"
      /** Снимок дерева при создании адаптера. */
      snapshot: TSnapshot
      /** До первого изменения дельта отсутствует. */
      delta: null
    }>
  | Readonly<{
      /** Одиночное добавление узла с сохранением прежних частей снимка или полный снимок дерева. */
      mode: "append-node" | "full"
      /** Снимок, подготовленный топологическим каналом при этом изменении. */
      snapshot: TSnapshot
      /** Дельта топологии, которую выпустил NodeTree для этого обновления. */
      delta: NodeTreeTopologyDelta
    }>

/** Снимки и подписки заимствованного дерева и его адресуемых параметров. */
export declare namespace ImmersiveNodesModelTreeExternalStore {
  /** Живое дерево, которым продолжает владеть вызывающий код. */
  type Input<
    TParameter extends ParameterReference,
    TFrameMetadata extends NodeJsonValue,
    TNodeMetadata extends NodeJsonValue,
    TSocketMetadata extends NodeJsonValue,
    TLinkMetadata extends NodeJsonValue,
  > = NodeTree<TParameter, TFrameMetadata, TNodeMetadata, TSocketMetadata, TLinkMetadata>

  /** Общий снимок, канал топологии и адресные подписки на параметры. */
  type Output<TSnapshot, TParameterSnapshot = never> = SnapshotStore<TSnapshot> & Readonly<{
    /**
    Подписывает на изменения топологии дерева. Запись только значения параметра
    не вызывает эту подписку.

    @param listener - Вызывается после сохранения очередного обновления топологии.
    @returns Идемпотентная функция отписки.
    */
    subscribeTopology(listener: () => void): () => void

    /** Возвращает снимок топологического канала. Запись только значения его не заменяет. */
    getTopologySnapshot(): TSnapshot

    /** Возвращает начальное или последнее топологическое обновление с режимом, снимком и дельтой. */
    getTopologyUpdate(): TopologyUpdate<TSnapshot>

    /**
    Даёт пару чтения и подписки из Parameter по адресу. Повторный запрос
    возвращает ту же пару, пока дерево хранит по адресу тот же экземпляр.

    @param nodeId - Идентификатор узла в дереве.
    @param parameterId - Идентификатор параметра этого узла.
    @returns Пара снимка и подписки на конкретный экземпляр Parameter.
    @throws Ошибка NodeTree при запросе отсутствующего адреса.
    */
    parameter(nodeId: string, parameterId: string): SnapshotStore<TParameterSnapshot>
  }>
}
