import type { VizModule } from './types'

const modules = new Map<string, VizModule>()

/** Registers a module. Re-registering an id replaces it (needed for hot reload). */
export function registerModule(module: VizModule): void {
  modules.set(module.id, module)
}

export function getModule(id: string): VizModule {
  const m = modules.get(id)
  if (!m) throw new Error(`no VizModule registered with id "${id}"`)
  return m
}

export function listModules(): VizModule[] {
  return [...modules.values()]
}

/** Child links that point at unregistered modules; the app treats these as dead ends. */
export function danglingChildren(): { parent: string; child: string }[] {
  return listModules().flatMap((m) => m.children.filter((c) => !modules.has(c)).map((child) => ({ parent: m.id, child })))
}
