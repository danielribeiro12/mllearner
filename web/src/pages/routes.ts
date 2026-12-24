/** The site's pages, in learning order, and their URLs. Block numbers in URLs are 1-based for people. */
export type PageId = 'challenge' | 'overview' | 'words' | 'attention' | 'neurons' | 'prediction' | 'write'

export interface PageInfo {
  id: PageId
  /** Label in the top navigation. */
  tab: string
  path: string
}

export const PAGES: readonly PageInfo[] = [
  { id: 'challenge', tab: 'Challenge', path: '/challenge' },
  { id: 'overview', tab: 'Overview', path: '/' },
  { id: 'words', tab: 'Words', path: '/words' },
  { id: 'attention', tab: 'Attention', path: '/attention' },
  { id: 'neurons', tab: 'Neurons', path: '/neurons' },
  { id: 'prediction', tab: 'Prediction', path: '/prediction' },
  { id: 'write', tab: 'Write', path: '/write' },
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
  if (/^\/generate(\/|$)/.test(pathname)) return '/write'
  return null
}
