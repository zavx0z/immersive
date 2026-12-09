import type {LinkPathProjection, LinkRoute} from "./shapes.ts"

/** Контракт числовой геометрии маршрута связи. */
export declare namespace ImmersiveNodesRoutingLinkPath {
  /**
  Ортогональные точки пути либо кубический маршрут, подготовленный фабрикой владельца.
  Ортогональные точки идут в порядке обхода, каждый участок лежит на одной оси.
  */
  type Input = LinkRoute

  /**
  Контур в локальных координатах графа, его охватывающие границы и число сегментов.
  Касательные исходной линии доступны отдельной операцией пути.
  */
  type Output = LinkPathProjection
}
