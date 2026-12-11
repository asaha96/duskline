import { readFile } from 'node:fs/promises'

// The single-file build substitutes an embedded asset map for this filesystem reader.
export function asset(path) {
  const root = ['/three.module.js', '/three.core.js'].includes(path) ? 'node_modules/three/build' : 'public'
  return readFile(new URL(root + path, import.meta.url))
}
