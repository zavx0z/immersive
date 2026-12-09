export type NodeTreeProjectionRequest<TContext> = Readonly<{
  cacheKey: string
  context: TContext
}>

export type PriorNodeTreeProjection<TProjection> = Readonly<{
  revision: number
  topologyRevision: number
  projection: TProjection
}>

export type NodeTreeProjectionInput<TGeneration, TSnapshot, TContext, TProjection> = Readonly<{
  tree: TGeneration
  snapshot: TSnapshot
  context: TContext
  previous?: PriorNodeTreeProjection<TProjection>
}>

export type NodeTreeProjector<TGeneration, TSnapshot, TContext, TProjection> = Readonly<{
  project: (
    input: NodeTreeProjectionInput<TGeneration, TSnapshot, TContext, TProjection>,
  ) => TProjection | Promise<TProjection>
}>
