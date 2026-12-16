import { CommandError } from '../engine/errors.js'
import { loadParticles } from '../study/particles-source.js'

export function specs({ loadParticlesFn = () => loadParticles() } = {}) {
  return [
    {
      id: 'app.boot',
      enabled: (session) => !session.boot.running,
      async run(session) {
        session.boot.running = true
        session.boot.error = null
        try {
          const particles = await loadParticlesFn()
          if (!Array.isArray(particles)) {
            throw new Error('Invalid particle dataset')
          }
          session.particles = particles
          session.boot.total = particles.length
          session.boot.checked = particles.length
          session.boot.done = true
          return { total: session.boot.total }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          session.boot.done = false
          session.boot.error = { message }
          throw new CommandError('boot-failed', message)
        } finally {
          session.boot.running = false
        }
      },
    },
  ]
}
