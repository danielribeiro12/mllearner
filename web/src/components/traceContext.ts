import { createContext, useContext } from 'react'
import type { Trace } from '../engine'

/** The trace on screen, so grids can look up provenance for hovered cells. */
export const TraceContext = createContext<Trace | null>(null)

export const useTraceContext = () => useContext(TraceContext)
