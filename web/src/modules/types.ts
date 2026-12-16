import type { ComponentType } from 'react'
import type { Trace } from '../engine'

export interface VizProps {
  trace: Trace
  /** The trace scope this instance shows, e.g. "block.1.attn". */
  scope: string
}

export interface TimelineContext extends VizProps {
  /** The element the module's Component rendered into; select targets inside it only. */
  root: HTMLElement
}

/**
 * A self-contained visualization of one box in the zoom graph. It only reads
 * the trace; it never computes model values.
 */
export interface VizModule {
  /** "embed", "block", "attention", "op.matmul", ... */
  id: string
  title: string
  /** Module ids this one can zoom into. The graph is a DAG: op modules have many parents. */
  children: string[]
  /** Scope patterns read, relative to the instance scope; "*" matches one segment. Documentation and tests. */
  scopes: string[]
  Component: ComponentType<VizProps>
  /** A paused timeline with one label per step; each label marks the state after that step. */
  timeline(ctx: TimelineContext): gsap.core.Timeline
  /**
   * Replay the timeline when the trace changes (new text, a knockout), so the
   * learner sees the new data flow through. Default true. Off for views whose
   * own interaction changes the trace on every step (generate).
   */
  replayOnChange?: boolean
  /** MDX lesson id. */
  lesson?: string
}
