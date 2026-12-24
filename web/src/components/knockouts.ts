/** A knockout unit in words: "block.0.attn.head.1" → "head 2 in block 1’s attention". */
export function unitLabel(unit: string): string {
  const m = /^block\.(\d+)\.(attn|mlp)(?:\.head\.(\d+))?(\.skip)?$/.exec(unit)
  if (!m) return unit
  const [, b, part, head, skip] = m
  const block = `block ${Number(b) + 1}`
  const name = part === 'attn' ? 'attention' : 'neurons'
  if (head !== undefined) return `head ${Number(head) + 1} in ${block}’s attention`
  if (skip) return `skip around ${block}’s ${name}`
  return `${block}’s ${name}`
}
