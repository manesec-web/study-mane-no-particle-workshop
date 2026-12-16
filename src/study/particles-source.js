// Eagerly bundle all markdown particle pages at build time.
import { parseParticleMarkdown } from './markdown.js'
import { sortParticles } from './particles.js'

const particleFiles = import.meta.glob('../../content/particles/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function fallbackIdFromPath(filePath) {
  const base = filePath.split('/').pop() ?? ''
  return base.replace(/\.md$/i, '').replace(/^\d+-/, '')
}

export function loadParticles() {
  const list = Object.entries(particleFiles).map(([filePath, raw]) =>
    parseParticleMarkdown(raw, fallbackIdFromPath(filePath)),
  )
  return sortParticles(list)
}
