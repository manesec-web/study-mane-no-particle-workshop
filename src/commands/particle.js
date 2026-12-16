import { CommandError } from '../engine/errors.js'
import { findParticle, neighborParticles } from '../study/particles.js'

export function specs() {
  return [
    {
      id: 'particle.open',
      params: ['id'],
      run(session, params) {
        const { id, from } = params
        const entry = findParticle(session.particles, id)
        if (!entry) {
          throw new CommandError('not-found', `Unknown particle: ${id}`)
        }
        session.returnScreen =
          from === 'practice' || from === 'learn'
            ? from
            : session.screen === 'practice'
              ? 'practice'
              : 'learn'
        session.currentParticleId = entry.id
        session.screen = 'particle'
        return { id: entry.id, screen: session.screen }
      },
    },
    {
      id: 'particle.prev',
      enabled: (session) => Boolean(neighborParticles(session.particles, session.currentParticleId).prev),
      run(session) {
        const { prev } = neighborParticles(session.particles, session.currentParticleId)
        if (!prev) {
          throw new CommandError('command-disabled', 'Already at first particle')
        }
        session.currentParticleId = prev.id
        return { id: prev.id }
      },
    },
    {
      id: 'particle.next',
      enabled: (session) => Boolean(neighborParticles(session.particles, session.currentParticleId).next),
      run(session) {
        const { next } = neighborParticles(session.particles, session.currentParticleId)
        if (!next) {
          throw new CommandError('command-disabled', 'Already at last particle')
        }
        session.currentParticleId = next.id
        return { id: next.id }
      },
    },
  ]
}
