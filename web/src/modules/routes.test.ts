import { describe, expect, it } from 'vitest'
import { breadcrumbs, paths, resolve } from './routes'

const N = 2

describe('zoom routes', () => {
  it.each([
    [paths.model, 'model', ''],
    [paths.embed, 'embed', 'embed'],
    [paths.block(0), 'block', 'block.0'],
    [paths.attention(1), 'attention', 'block.1.attn'],
    [paths.mlp(0), 'mlp', 'block.0.mlp'],
    [paths.norm(1, 'attn'), 'layernorm', 'block.1.attn.norm'],
    [paths.norm(0, 'mlp'), 'layernorm', 'block.0.mlp.norm'],
    [paths.finalNorm, 'layernorm', 'final.norm'],
    [paths.output, 'output', ''],
  ])('%s → %s at scope "%s"', (path, module, scope) => {
    expect(resolve(path, N)).toMatchObject({ route: { module }, scope })
  })

  it('uses 1-based block numbers in URLs', () => {
    expect(resolve('/block/1', N)?.title).toBe('Transformer block 1')
    expect(resolve('/block/0', N)).toBeNull()
    expect(resolve('/block/3', N)).toBeNull()
    expect(resolve('/block/x/attention', N)).toBeNull()
    expect(resolve('/block/1/norm/nope', N)).toBeNull()
  })

  it('ignores a trailing slash', () => {
    expect(resolve('/block/2/', N)?.scope).toBe('block.1')
  })

  it('resolves op views relative to the view they hang off', () => {
    expect(resolve('/block/1/attention/op/head.0.scores', N)).toMatchObject({ route: { module: 'op' }, scope: 'block.0.attn.head.0.scores' })
    expect(resolve('/output/op/unembed.matmul', N)?.scope).toBe('unembed.matmul')
    expect(resolve(paths.op('/', 'embed.out'), N)?.scope).toBe('embed.out')
    expect(resolve('/block/9/op/x', N)).toBeNull()
    expect(resolve('/output/op/a/op/b', N)).toBeNull()
    expect(breadcrumbs('/block/1/mlp/op/up.matmul', N).map((c) => c.path)).toEqual(['/', '/block/1', '/block/1/mlp', '/block/1/mlp/op/up.matmul'])
  })

  it('builds breadcrumbs from resolvable prefixes', () => {
    expect(breadcrumbs('/block/2/norm/attn', N).map((c) => c.path)).toEqual(['/', '/block/2', '/block/2/norm/attn'])
    expect(breadcrumbs('/', N).map((c) => c.title)).toEqual(['GPT model'])
  })
})
