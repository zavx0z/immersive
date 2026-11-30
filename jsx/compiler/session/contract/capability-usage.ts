export type CapabilityUsagePosition = Readonly<{
  column: number
  line: number
  offset: number
}>

export type CapabilityUsageSource = Readonly<{
  end: CapabilityUsagePosition
  path: string
  start: CapabilityUsagePosition
}>

type CapabilityUsageBase = Readonly<{
  source: CapabilityUsageSource
}>

export type CapabilityUsageValue =
  | Readonly<{kind: "dynamic"}>
  | Readonly<{
    kind: "static"
    value: boolean | number | string
  }>

export type IntrinsicElementCapabilityUsage = CapabilityUsageBase & Readonly<{
  kind: "intrinsic-element"
  profile: "html" | "template-extension"
  tagName: string
}>

export type IntrinsicAttributeCapabilityUsage = CapabilityUsageBase & Readonly<{
  kind: "intrinsic-attribute"
  name: string
  operation: "binding" | "mount" | "style"
  tagName: string
  transport: "content-attribute" | "property" | "style"
  value: CapabilityUsageValue
}>

export type EventCapabilityUsage = CapabilityUsageBase & Readonly<{
  capture: boolean
  eventType: string
  kind: "event"
  propName: string
  tagName: string
}>

export type RefCapabilityUsage = CapabilityUsageBase & Readonly<{
  kind: "ref"
  mode: "callback"
  tagName: string
}>

export type CssPropertyCapabilityUsage = CapabilityUsageBase & Readonly<{
  kind: "css-property"
  name: string
  value: CapabilityUsageValue
}>

export type CssAttributeSelectorCapabilityUsage = CapabilityUsageBase & Readonly<{
  kind: "css-attribute-selector"
  name: string
  value: string | null
}>

export type CssPseudoCapabilityUsage = CapabilityUsageBase & Readonly<{
  kind: "css-pseudo"
  name: string
}>

export type DomMemberCapabilityUsage = CapabilityUsageBase & Readonly<{
  interfaceName: string
  kind: "dom-member"
  memberName: string
  operation: "call" | "read" | "write"
  standardLibrary: "lib.dom"
}>

export type CapabilityUsage =
  | IntrinsicElementCapabilityUsage
  | IntrinsicAttributeCapabilityUsage
  | EventCapabilityUsage
  | RefCapabilityUsage
  | CssPropertyCapabilityUsage
  | CssAttributeSelectorCapabilityUsage
  | CssPseudoCapabilityUsage
  | DomMemberCapabilityUsage
