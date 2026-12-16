// Session state. Plain data only; commands perform all transitions.
import { createDefaultPracticeStats } from '../study/practice.js'

export const SCREENS = ['loading', 'home', 'learn', 'particle', 'practice']

export function createSession() {
  return {
    screen: 'loading',
    returnScreen: 'learn',
    boot: {
      checked: 0,
      total: 0,
      done: false,
      error: null,
      running: false,
    },
    theme: { value: 'light', source: 'system' },
    particles: [],
    currentParticleId: null,
    lastCopiedUrl: null,
    practice: {
      active: null,
      stats: createDefaultPracticeStats(),
    },
  }
}
