/** The pages that open after the journey (see journey/), and their URLs. Block numbers in URLs are 1-based for people. */
export type PageId = 'overview' | 'words' | 'attention' | 'neurons' | 'prediction' | 'write'

export interface PageInfo {
  id: PageId
  /** Label in the top navigation. */
  tab: string
  path: string
  /** What it's for, in a few words. */
  blurb: string
  /** The hue of the light behind it: the same as its chapter in the journey. */
  hue: number
}

export const PAGES: readonly PageInfo[] = [
  { id: 'overview', tab: 'Overview', path: '/overview', blurb: 'The whole model on one page', hue: 85 },
  { id: 'words', tab: 'Words', path: '/words', blurb: 'Look up any word’s numbers', hue: -60 },
  { id: 'attention', tab: 'Attention', path: '/attention', blurb: 'Arrows for your own sentence', hue: -160 },
  { id: 'neurons', tab: 'Neurons', path: '/neurons', blurb: 'See what each one reacts to', hue: 35 },
  { id: 'prediction', tab: 'Prediction', path: '/prediction', blurb: 'Watch a guess take shape', hue: 150 },
  { id: 'write', tab: 'Write', path: '/write', blurb: 'Let the model write with you', hue: 110 },
]

export const pageOf = (id: PageId): PageInfo => PAGES.find((p) => p.id === id)!

/** Attention and neurons exist once per block; `block` is 0-based like the trace. */
export const blockPath = (id: 'attention' | 'neurons', block: number) => `${pageOf(id).path}/${block + 1}`

export interface Resolved {
  page: PageInfo
  /** 0-based block, for the pages that have one. */
  block: number
}

export function resolve(pathname: string, nLayer: number): Resolved | null {
  const clean = pathname.replace(/\/+$/, '') || '/'
  const exact = PAGES.find((p) => p.path === clean)
  if (exact) return { page: exact, block: 0 }
  const m = /^\/(attention|neurons)\/(\d+)$/.exec(clean)
  if (!m) return null
  const block = Number(m[2]) - 1
  return block >= 0 && block < nLayer ? { page: pageOf(m[1] as PageId), block } : null
}

/** Where a link from the site's earlier, more detailed version leads now, or null. */
export function movedTo(pathname: string): string | null {
  const m = /^\/block\/([12])(?:\/(attention|mlp|norm))?(?:\/|$)/.exec(pathname)
  if (m) return blockPath(m[2] === 'mlp' ? 'neurons' : 'attention', Number(m[1]) - 1)
  if (/^\/embed(\/|$)/.test(pathname)) return '/words'
  if (/^\/(output|token|final-norm)(\/|$)/.test(pathname)) return '/prediction'
  if (/^\/challenge(\/|$)/.test(pathname)) return '/journey'
  if (/^\/generate(\/|$)/.test(pathname)) return '/write'
  return null
}

/** How far into the site a screen lies: the introduction, then the journey, then the open pages in order. Going deeper zooms in. */
export function depthOf(pathname: string): number {
  if (pathname === '/') return 0
  const at = resolve(pathname, Infinity)
  return at ? 2 + PAGES.indexOf(at.page) : 1
}
