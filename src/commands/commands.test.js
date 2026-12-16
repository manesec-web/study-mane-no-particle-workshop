import { describe, expect, it } from 'vitest'
import { createRegistry } from '../engine/registry.js'
import { createStore } from '../ui/store.js'
import { bootstrap } from '../ui/bootstrap.js'
import { allSpecs } from './index.js'

function createTestStore(deps = {}) {
  const reg = createRegistry()
  reg.registerAll(allSpecs(deps))
  return createStore(reg, deps)
}

describe('application commands', () => {
  it('boots particles and opens home by default', async () => {
    const store = createTestStore()
    const res = await bootstrap(store)
    expect(res.ok).toBe(true)
    expect(store.session.boot.done).toBe(true)
    expect(store.session.particles.length).toBe(95)
    expect(store.session.screen).toBe('home')
  })

  it('boots directly into a particle page when initialParticleId is valid', async () => {
    const store = createTestStore()
    const res = await bootstrap(store, { initialParticleId: 'de' })
    expect(res.ok).toBe(true)
    expect(store.session.screen).toBe('particle')
    expect(store.session.currentParticleId).toBe('de')
  })

  it('falls back to home when initialParticleId is unknown', async () => {
    const store = createTestStore()
    const res = await bootstrap(store, { initialParticleId: 'unknown' })
    expect(res.ok).toBe(true)
    expect(store.session.screen).toBe('home')
    expect(store.session.currentParticleId).toBeNull()
  })

  it('records boot failure cleanly without throwing', async () => {
    const store = createTestStore({
      loadParticlesFn: async () => {
        throw new Error('disk failure')
      },
    })
    const res = await store.send('app.boot')
    expect(res.ok).toBe(false)
    expect(res.error.code).toBe('boot-failed')
    expect(store.session.boot.done).toBe(false)
    expect(store.session.boot.error?.message).toBe('disk failure')
  })

  it('navigates between screens and rejects unknown screens', async () => {
    const store = createTestStore()
    await store.send('app.boot')

    expect(store.send('nav.go', { screen: 'learn' }).ok).toBe(true)
    expect(store.session.screen).toBe('learn')

    expect(store.send('nav.go', { screen: 'practice' }).ok).toBe(true)
    expect(store.session.screen).toBe('practice')

    const bad = store.send('nav.go', { screen: 'nonexistent' })
    expect(bad.ok).toBe(false)
    expect(bad.error.code).toBe('invalid-params')
  })

  it('opens particle page and steps prev/next within bounds', async () => {
    const store = createTestStore()
    await store.send('app.boot')

    const missing = store.send('particle.open', { id: 'nope' })
    expect(missing.ok).toBe(false)
    expect(missing.error.code).toBe('not-found')

    expect(store.send('particle.open', { id: 'wa' }).ok).toBe(true)
    expect(store.session.screen).toBe('particle')
    expect(store.send('particle.prev').error.code).toBe('command-disabled')

    expect(store.send('particle.next').ok).toBe(true)
    expect(store.session.currentParticleId).toBe('ga')

    expect(store.send('particle.prev').ok).toBe(true)
    expect(store.session.currentParticleId).toBe('wa')

    expect(store.send('particle.open', { id: 'yori' }).ok).toBe(true)
    expect(store.send('particle.next').ok).toBe(true)

    expect(store.send('particle.open', { id: 'vs-to-ni-verbs' }).ok).toBe(true)
    expect(store.send('particle.next').error.code).toBe('command-disabled')
  })

  it('toggles theme and copies shareable particle link', async () => {
    let savedTheme = null
    let copied = ''
    const store = createTestStore({
      themeStorage: {
        load: () => null,
        save: (val) => {
          savedTheme = val
        },
      },
      copyText: async (text) => {
        copied = text
      },
      getUrl: () => 'https://manesec-web.github.io/study-mane-no-particle-workshop/',
    })
    await store.send('app.boot')

    const themeRes = store.send('theme.toggle')
    expect(themeRes.ok).toBe(true)
    expect(themeRes.result.value).toBe('dark')
    expect(savedTheme).toBe('dark')

    store.send('particle.open', { id: 'kara' })
    const linkRes = await store.send('link.copy', { particleId: 'kara' })
    expect(linkRes.ok).toBe(true)
    expect(copied).toBe('https://manesec-web.github.io/study-mane-no-particle-workshop/?particle=kara')
    expect(store.session.lastCopiedUrl).toBe(copied)
  })

  it('runs practice start, answer, next, quit, mistakes clearing, and stats persistence', async () => {
    const storeMap = new Map()
    const practiceStorage = {
      load: () => (storeMap.has('p') ? JSON.parse(storeMap.get('p')) : null),
      save: (val) => {
        storeMap.set('p', JSON.stringify(val))
        return true
      },
    }

    const store = createTestStore({ practiceStorage })
    await store.send('app.boot')

    // Rejects empty mistakes and invalid mode
    expect(store.send('practice.start', { mode: 'mistakes' }).error.code).toBe('no-questions')
    expect(store.send('practice.start', { mode: 'invalid' }).error.code).toBe('invalid-params')

    // Start a 2-question fill session
    const started = store.send('practice.start', { mode: 'fill', scope: 'N5', count: 2 })
    expect(started.ok).toBe(true)
    expect(started.result.total).toBe(2)
    expect(store.session.screen).toBe('practice')

    const q0 = store.session.practice.active.questions[0]
    const wrongChoice = q0.options.find((o) => o !== q0.answer)

    // Cannot advance before answering; invalid option rejected
    expect(store.send('practice.next').error.code).toBe('command-disabled')
    expect(store.send('practice.answer', { choice: 'not-an-option' }).error.code).toBe('invalid-params')

    // Answer Q0 wrongly -> added to mistakes and persisted
    const ans0 = store.send('practice.answer', { choice: wrongChoice })
    expect(ans0.ok).toBe(true)
    expect(ans0.result.correct).toBe(false)
    expect(store.session.practice.stats.mistakes).toEqual([q0.key])
    expect(store.session.practice.stats.totalAnswered).toBe(1)
    expect(practiceStorage.load().mistakes).toEqual([q0.key])

    // Duplicate answer rejected
    expect(store.send('practice.answer', { choice: q0.answer }).error.code).toBe('command-disabled')

    // Opening note from practice preserves returnScreen and active quiz state
    expect(store.send('particle.open', { id: q0.particleId, from: 'practice' }).ok).toBe(true)
    expect(store.session.screen).toBe('particle')
    expect(store.session.returnScreen).toBe('practice')
    expect(store.session.practice.active).not.toBeNull()
    expect(store.send('nav.go', { screen: 'practice' }).ok).toBe(true)

    // Advance to Q1 and answer correctly -> finishes on next
    expect(store.send('practice.next')).toEqual({ ok: true, result: { index: 1, finished: false } })
    const q1 = store.session.practice.active.questions[1]
    const ans1 = store.send('practice.answer', { choice: q1.answer })
    expect(ans1.ok).toBe(true)
    expect(ans1.result.correct).toBe(true)
    expect(store.session.practice.stats.streak).toBe(1)
    expect(store.session.practice.stats.bestStreak).toBe(1)
    expect(store.send('practice.next')).toEqual({ ok: true, result: { index: 1, finished: true } })

    // Drill mistakes and answer correctly -> removes from mistakes
    expect(store.send('practice.start', { mode: 'mistakes', count: 'all' }).result.total).toBe(1)
    expect(store.send('practice.answer', { choice: q0.answer }).result.correct).toBe(true)
    expect(store.session.practice.stats.mistakes).toEqual([])

    // Quit and reset stats
    expect(store.send('practice.quit').ok).toBe(true)
    expect(store.session.practice.active).toBeNull()
    expect(store.send('practice.resetStats').ok).toBe(true)
    expect(store.session.practice.stats.totalAnswered).toBe(0)
  })
})
