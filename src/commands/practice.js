import { CommandError } from '../engine/errors.js'
import {
  createDefaultPracticeStats,
  selectPracticeQuestions,
} from '../study/practice.js'

const VALID_MODES = new Set(['fill', 'compare', 'mistakes'])

export function specs({ practiceStorage, rng } = {}) {
  return [
    {
      id: 'practice.start',
      run(session, params = {}) {
        const mode = params?.mode ?? 'fill'
        const scope = params?.scope ?? 'all'
        const count = params?.count ?? 10

        if (!VALID_MODES.has(mode)) {
          throw new CommandError('invalid-params', `Unknown practice mode: ${mode}`)
        }

        const questions = selectPracticeQuestions(session.particles, {
          mode,
          scope,
          count,
          mistakes: session.practice.stats.mistakes,
          rng,
        })

        if (questions.length === 0) {
          throw new CommandError('no-questions', '找不到符合條件的練習題目')
        }

        session.practice.active = {
          mode,
          scope,
          count,
          questions,
          index: 0,
          selectedOption: null,
          answered: false,
          finished: false,
          answers: [],
        }
        session.screen = 'practice'

        return { mode, scope, total: questions.length }
      },
    },
    {
      id: 'practice.answer',
      params: ['choice'],
      enabled: (session) =>
        Boolean(
          session.practice.active &&
            !session.practice.active.finished &&
            !session.practice.active.answered,
        ),
      run(session, { choice }) {
        const active = session.practice.active
        const current = active.questions[active.index]
        if (!current || !current.options.includes(choice)) {
          throw new CommandError('invalid-params', `Invalid practice option: ${choice}`)
        }

        const correct = choice === current.answer
        active.selectedOption = choice
        active.answered = true
        active.answers.push({
          key: current.key,
          choice,
          answer: current.answer,
          correct,
        })

        const stats = session.practice.stats
        stats.totalAnswered += 1
        if (correct) {
          stats.totalCorrect += 1
          stats.streak += 1
          stats.bestStreak = Math.max(stats.bestStreak, stats.streak)
          stats.mistakes = stats.mistakes.filter((k) => k !== current.key)
        } else {
          stats.streak = 0
          if (!stats.mistakes.includes(current.key)) {
            stats.mistakes = [...stats.mistakes, current.key]
          }
        }

        practiceStorage?.save(stats)
        return { correct, answer: current.answer, choice }
      },
    },
    {
      id: 'practice.next',
      enabled: (session) =>
        Boolean(
          session.practice.active &&
            session.practice.active.answered &&
            !session.practice.active.finished,
        ),
      run(session) {
        const active = session.practice.active
        if (active.index + 1 < active.questions.length) {
          active.index += 1
          active.selectedOption = null
          active.answered = false
        } else {
          active.finished = true
        }
        return { index: active.index, finished: active.finished }
      },
    },
    {
      id: 'practice.quit',
      run(session) {
        session.practice.active = null
        return { cleared: true }
      },
    },
    {
      id: 'practice.resetStats',
      run(session) {
        session.practice.stats = createDefaultPracticeStats()
        practiceStorage?.save(session.practice.stats)
        return { reset: true }
      },
    },
  ]
}
