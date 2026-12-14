// Ladle bundles its own (older) Vite, which compiles TSX with esbuild. Our app config
// targets Vite 8, so Ladle gets this minimal config instead: automatic JSX runtime, no MDX.
export default {
  esbuild: { jsx: 'automatic' },
}
