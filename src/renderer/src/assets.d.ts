// Vite handles these imports at build time; this tells TypeScript they exist.
declare module '*.css' {}

// Vite's import.meta.glob, used to bundle the question diagrams (src/content/figures/*.svg).
interface ImportMeta {
  glob<T = unknown>(pattern: string, options: { query?: string; import?: string; eager: true }): Record<string, T>
}
