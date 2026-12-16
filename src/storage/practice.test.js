import { describe, expect, it } from 'vitest'
import { createPracticeStorage } from './practice.js'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('practice storage', () => {
  it('returns default stats on missing or malformed JSON and persists valid stats', () => {
    const storage = memoryStorage()
    const adapter = createPracticeStorage({ storage })

    expect(adapter.load()).toEqual({
      totalAnswered: 0,
      totalCorrect: 0,
      streak: 0,
      bestStreak: 0,
      mistakes: [],
    })

    storage.setItem(adapter.key, '{not-valid-json')
    expect(adapter.load().totalAnswered).toBe(0)

    const saved = adapter.save({
      totalAnswered: 5,
      totalCorrect: 4,
      streak: 2,
      bestStreak: 3,
      mistakes: ['wa#0', 'wa#0', 'ga#1'],
    })
    expect(saved).toBe(true)
    expect(adapter.load()).toEqual({
      totalAnswered: 5,
      totalCorrect: 4,
      streak: 2,
      bestStreak: 3,
      mistakes: ['wa#0', 'ga#1'],
    })

    expect(adapter.clear()).toBe(true)
    expect(adapter.load().totalAnswered).toBe(0)
  })

  it('handles storage exceptions gracefully without throwing', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => {
        throw new Error('denied')
      },
    }
    const adapter = createPracticeStorage({ storage: broken })
    expect(adapter.load().totalAnswered).toBe(0)
    expect(adapter.save({ totalAnswered: 1 })).toBe(false)
    expect(adapter.clear()).toBe(false)
  })
})
