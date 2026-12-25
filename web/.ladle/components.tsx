import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import '@fontsource-variable/inter'
import '../src/index.css'
import '../src/styles/base.css'
import '../src/styles/details.css'

/** Ladle's global wrapper: a router for zoom links, and the app's styles. Typed locally: Ladle's own typings don't pass strict tsc. */
export const Provider = ({ children }: { children: ReactNode }) => (
  <MemoryRouter>
    <div style={{ padding: 16 }}>{children}</div>
  </MemoryRouter>
)
