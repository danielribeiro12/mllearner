import { attentionModule } from './attention'
import { blockModule } from './block'
import { embedModule } from './embed'
import { generateModule } from './generate'
import { layerNormModule } from './layernorm'
import { mlpModule } from './mlp'
import { modelModule } from './model'
import { opModule } from './op'
import { outputModule } from './output'
import { registerModule } from './registry'
import { tokenModule } from './token'

/** Every module the app ships. Add new modules here and a route in routes.ts. */
export const ALL_MODULES = [modelModule, embedModule, blockModule, attentionModule, mlpModule, layerNormModule, outputModule, opModule, generateModule, tokenModule]

ALL_MODULES.forEach(registerModule)

export { getModule, listModules, danglingChildren } from './registry'
export { ModuleHost } from './ModuleHost'
export type { VizModule, VizProps } from './types'
