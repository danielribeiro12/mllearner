/**
 * The experiment on screen as URL query parameters, so a link reopens it:
 * "?text=the+mouse+ate+the&off=block1.attn". Block and head numbers are 1-based
 * for people, like the zoom paths; knockout units are 0-based like trace scopes.
 */
export interface Experiment {
  /** null means the default sentence. */
  text: string | null
  knockouts: string[]
}

/** Longer than any 16-token sentence; keeps a hand-made link from freezing the tokenizer. */
const MAX_TEXT = 300

/** The query parameter naming the open zoomed-in view, if any. */
export const DETAIL_PARAM = 'zoom'

/** `search` with the zoomed-in view opened (an id) or closed (null). */
export function withDetail(search: string, id: string | null): string {
  const params = new URLSearchParams(search)
  if (id === null) params.delete(DETAIL_PARAM)
  else params.set(DETAIL_PARAM, id)
  const s = params.toString().replaceAll('%2C', ',')
  return s ? `?${s}` : ''
}

export function unitToParam(unit: string): string {
  return unit
    .replace(/^block\.(\d+)/, (_, b) => `block${Number(b) + 1}`)
    .replace(/head\.(\d+)$/, (_, h) => `head${Number(h) + 1}`)
}

export function paramToUnit(param: string): string {
  return param
    .replace(/^block(\d+)/, (_, b) => `block.${Number(b) - 1}`)
    .replace(/head(\d+)$/, (_, h) => `head.${Number(h) - 1}`)
}

/** Reads an experiment from a query string. Parts the model doesn't have are ignored. */
export function readExperiment(search: string, units: readonly string[]): Experiment {
  const params = new URLSearchParams(search)
  const off = (params.get('off') ?? '').split(',').map(paramToUnit)
  return {
    text: params.get('text')?.slice(0, MAX_TEXT) ?? null,
    knockouts: units.filter((u) => off.includes(u)),
  }
}

/** The query string for an experiment, keeping any other parameters in `search`. */
export function writeExperiment(search: string, { text, knockouts }: Experiment): string {
  const params = new URLSearchParams(search)
  params.delete('text')
  params.delete('off')
  if (text !== null) params.set('text', text)
  if (knockouts.length) params.set('off', knockouts.map(unitToParam).join(','))
  // Commas are legal in a query string and far easier to read than %2C.
  const s = params.toString().replaceAll('%2C', ',')
  return s ? `?${s}` : ''
}
