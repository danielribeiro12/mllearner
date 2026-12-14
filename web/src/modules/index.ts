import { embedModule } from './embed'
import { registerModule } from './registry'

/** Every module the app ships. Add new modules here. */
export const ALL_MODULES = [embedModule]

ALL_MODULES.forEach(registerModule)

export { getModule, listModules, danglingChildren } from './registry'
export { ModuleHost } from './ModuleHost'
export type { VizModule, VizProps } from './types'
