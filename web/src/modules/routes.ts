/**
 * Zoom routes: URL path ↔ (module, trace scope). Block numbers in URLs are
 * 1-based for people ("/block/1" is the first block); trace scopes are 0-based.
 */
import { matchPath } from 'react-router'
import type { Kind } from '../components/colors'

type Params = Record<string, string | undefined>

export interface ZoomRoute {
  path: string
  module: string
  kind: Kind
  title(p: Params): string
  /** The trace scope for these params, or null when the params are out of range. */
  scope(p: Params, nLayer: number): string | null
}

function blockIndex(p: Params, nLayer: number): number | null {
  const b = Number(p.b)
  return Number.isInteger(b) && b >= 1 && b <= nLayer ? b - 1 : null
}

const inBlock = (suffix: string) => (p: Params, n: number) => {
  const b = blockIndex(p, n)
  return b === null ? null : `block.${b}${suffix}`
}

export const ROUTES: ZoomRoute[] = [
  { path: '/', module: 'model', kind: 'model', title: () => 'GPT model', scope: () => '' },
  { path: '/embed', module: 'embed', kind: 'embed', title: () => 'Embeddings', scope: () => 'embed' },
  { path: '/block/:b', module: 'block', kind: 'block', title: (p) => `Transformer block ${p.b}`, scope: inBlock('') },
  { path: '/block/:b/attention', module: 'attention', kind: 'attn', title: () => 'Multi-head attention', scope: inBlock('.attn') },
  { path: '/block/:b/mlp', module: 'mlp', kind: 'ffn', title: () => 'Feed-forward network', scope: inBlock('.mlp') },
  {
    path: '/block/:b/norm/:which',
    module: 'layernorm',
    kind: 'norm',
    title: (p) => (p.which === 'attn' ? 'LayerNorm before attention' : 'LayerNorm before feed-forward'),
    scope: (p, n) => (p.which === 'attn' || p.which === 'mlp' ? inBlock(`.${p.which}.norm`)(p, n) : null),
  },
  { path: '/final-norm', module: 'layernorm', kind: 'norm', title: () => 'Final LayerNorm', scope: () => 'final.norm' },
  { path: '/output', module: 'output', kind: 'out', title: () => 'Output layer', scope: () => '' },
  { path: '/token', module: 'token', kind: 'embed', title: () => 'Follow a token', scope: () => '' },
  { path: '/generate', module: 'generate', kind: 'out', title: () => 'Generate text', scope: () => '' },
]

/** URL builders; block indices are 0-based like trace scopes. */
export const paths = {
  /** The opening puzzle: a page of its own, not a zoom level (see app/Shell.tsx). */
  challenge: '/challenge',
  model: '/',
  embed: '/embed',
  block: (b: number) => `/block/${b + 1}`,
  attention: (b: number) => `/block/${b + 1}/attention`,
  mlp: (b: number) => `/block/${b + 1}/mlp`,
  norm: (b: number, which: 'attn' | 'mlp') => `/block/${b + 1}/norm/${which}`,
  finalNorm: '/final-norm',
  output: '/output',
  generate: '/generate',
  token: '/token',
  /** An op view under the current view; `event` is relative to that view's scope. */
  op: (viewPath: string, event: string) => `${viewPath.replace(/\/+$/, '')}/op/${event}`,
}

/** Op views hang off any view: "<view path>/op/<event relative to the view's scope>". */
const OP_ROUTE: ZoomRoute = {
  path: '/op/:event',
  module: 'op',
  kind: 'op',
  title: (p) => p.event ?? 'op',
  scope: () => null,
}

export interface Resolved {
  route: ZoomRoute
  path: string
  title: string
  scope: string
}

export function resolve(pathname: string, nLayer: number): Resolved | null {
  const clean = pathname.replace(/\/+$/, '') || '/'
  const op = /^(.*)\/op\/([\w.]+)$/.exec(clean)
  if (op) {
    const parent = resolve(op[1] || '/', nLayer)
    if (!parent || parent.route.module === 'op') return null
    const scope = parent.scope ? `${parent.scope}.${op[2]}` : op[2]
    return { route: OP_ROUTE, path: clean, title: op[2], scope }
  }
  for (const route of ROUTES) {
    const match = matchPath(route.path, clean)
    if (!match) continue
    const scope = route.scope(match.params, nLayer)
    if (scope !== null) return { route, path: clean, title: route.title(match.params), scope }
  }
  return null
}

/** Every resolvable prefix of the path, from the model overview down. */
export function breadcrumbs(pathname: string, nLayer: number): Resolved[] {
  const segments = pathname.split('/').filter(Boolean)
  const crumbs: Resolved[] = []
  for (let i = 0; i <= segments.length; i++) {
    const r = resolve(`/${segments.slice(0, i).join('/')}`, nLayer)
    if (r) crumbs.push(r)
  }
  return crumbs
}

/** The block index (0-based) in a scope like "block.1.attn", or 0. */
export function blockOf(scope: string): number {
  const m = /^block\.(\d+)/.exec(scope)
  return m ? Number(m[1]) : 0
}
