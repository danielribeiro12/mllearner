import type { ReactNode } from 'react'
import '../src/index.css'

/** Ladle's global wrapper. Typed locally: Ladle's own typings don't pass strict tsc. */
export const Provider = ({ children }: { children: ReactNode }) => <div style={{ padding: 16 }}>{children}</div>
