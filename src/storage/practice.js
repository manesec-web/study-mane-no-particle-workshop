import {
  PRACTICE_STORAGE_KEY,
  createDefaultPracticeStats,
} from '../study/practice.js'

function nonNegativeInt(value) {
  return Number.isInteger(value) && value >= 0 ? value : 0
}

function sanitizeStats(raw) {
  const defaults = createDefaultPracticeStats()
  if (!raw || typeof raw !== 'object') return defaults

  const totalAnswered = nonNegativeInt(raw.totalAnswered)
  const totalCorrect = Math.min(totalAnswered, nonNegativeInt(raw.totalCorrect))
  const streak = nonNegativeInt(raw.streak)
  const bestStreak = Math.max(streak, nonNegativeInt(raw.bestStreak))
  const mistakes = Array.isArray(raw.mistakes)
    ? [...new Set(raw.mistakes.filter((m) => typeof m === 'string' && m.trim() !== ''))]
    : []

  return {
    totalAnswered,
    totalCorrect,
    streak,
    bestStreak,
    mistakes,
  }
}

// localStorage-backed practice statistics & mistake list. Storage failures are non-fatal.
export function createPracticeStorage({ storage = globalThis.localStorage } = {}) {
  function load() {
    if (!storage) return createDefaultPracticeStats()
    try {
      const raw = storage.getItem(PRACTICE_STORAGE_KEY)
      if (!raw) return createDefaultPracticeStats()
      return sanitizeStats(JSON.parse(raw))
    } catch {
      return createDefaultPracticeStats()
    }
  }

  function save(stats) {
    if (!storage) return false
    try {
      storage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(sanitizeStats(stats)))
      return true
    } catch {
      return false
    }
  }

  function clear() {
    if (!storage) return false
    try {
      storage.removeItem(PRACTICE_STORAGE_KEY)
      return true
    } catch {
      return false
    }
  }

  return { key: PRACTICE_STORAGE_KEY, load, save, clear }
}
