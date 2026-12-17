import { describe, expect, it } from 'vitest'
import { loadParticles } from './particles-source.js'
import {
  buildOptions,
  buildQuestionBank,
  countForParticle,
  extractPracticeMetadata,
  parseCompareOptions,
  selectPracticeQuestions,
  stripSpoilerNotes,
  summarizePractice,
} from './practice.js'

describe('practice engine', () => {
  const particles = loadParticles()
  const bank = buildQuestionBank(particles)

  it('extracts clean questions covering all 163 particle and compare markdown files', () => {
    const covered = new Set(bank.questions.map((q) => q.particleId))
    expect(covered.size).toBe(163)
    expect(bank.questions.length).toBeGreaterThan(700)

    const meta = extractPracticeMetadata(particles)
    expect(meta.fillCount).toBeGreaterThan(580)
    expect(meta.compareCount).toBeGreaterThan(120)
    expect(meta.compareTopics).toHaveLength(23)
    expect(meta.levels.map((l) => l.level)).toEqual(['N5', 'N4', 'N3', 'N2', 'N1'])
    expect(meta.categories).toHaveLength(6)
  })

  it('keeps every question spoiler-free and excludes non-particle marks', () => {
    for (const q of bank.questions) {
      expect(q.answer.length).toBeGreaterThan(0)
      expect(q.answer).not.toContain('／')
      expect(q.answer).not.toContain('/')
      expect(q.promptTranslation.length).toBeGreaterThan(0)
      expect(q.promptTranslation).not.toContain(q.answer)
      expect(q.segments.some((s) => s.type === 'blank')).toBe(true)
      expect(q.segments.some((s) => s.type === 'text')).toBe(true)

      if (q.particleId === 'ni') expect(q.answer).not.toBe('なり')
      if (q.particleId === 'ka') expect(q.answer).not.toBe('ますか')
      if (q.particleId === 'vs-bakari-forms') expect(q.answer).not.toBe('たばかりの')
    }

    // Strips kana/grammar hints in parentheses while preserving Chinese nuance cues
    expect(stripSpoilerNotes('今天是特別忙碌的日子呢。（名詞／な形容詞＋なの）', 'の')).toBe(
      '今天是特別忙碌的日子呢。',
    )
    expect(stripSpoilerNotes('想喝冰水（聚焦在「喝」這個動作本身）。', 'を')).toBe(
      '想喝冰水（聚焦在「喝」這個動作本身）。',
    )
  })

  it('builds unique, non-ambiguous options for fill and compare modes', () => {
    for (const q of bank.questions) {
      const options = buildOptions(q, bank)
      expect(options).toContain(q.answer)
      expect(new Set(options).size).toBe(options.length)

      if (q.mode === 'fill') {
        expect(options).toHaveLength(4)
        const ambiguous = bank.ambiguousByBlank.get(q.blankKey)
        for (const opt of options) {
          if (opt !== q.answer) {
            expect(ambiguous?.has(opt)).toBe(false)
          }
        }
      } else {
        expect(options.length).toBeGreaterThanOrEqual(2)
      }
    }

    expect(parseCompareOptions('に vs と（變化與判斷）')).toEqual(['に', 'と'])
    expect(parseCompareOptions('だけ vs しか vs ばかり')).toEqual(['だけ', 'しか', 'ばかり'])
  })

  it('selects questions by mode, level, category, particleId, and mistakes', () => {
    const n5 = selectPracticeQuestions(particles, { mode: 'fill', scope: 'N5', count: 10 })
    expect(n5).toHaveLength(10)
    expect(n5.every((q) => q.level === 'N5' && q.mode === 'fill')).toBe(true)

    const cat = selectPracticeQuestions(particles, {
      mode: 'fill',
      scope: '終助詞與語氣助詞',
      count: 15,
    })
    expect(cat).toHaveLength(15)
    expect(cat.every((q) => q.category === '終助詞與語氣助詞')).toBe(true)

    const single = selectPracticeQuestions(particles, {
      mode: 'fill',
      scope: 'wa',
      count: 'all',
    })
    expect(single.length).toBe(countForParticle(particles, 'wa'))
    expect(single.every((q) => q.particleId === 'wa')).toBe(true)

    const cmp = selectPracticeQuestions(particles, {
      mode: 'compare',
      scope: 'vs-wa-ga',
      count: 'all',
    })
    expect(cmp.length).toBeGreaterThan(0)
    expect(cmp.every((q) => q.particleId === 'vs-wa-ga' && q.mode === 'compare')).toBe(true)

    const n1 = selectPracticeQuestions(particles, { mode: 'fill', scope: 'N1', count: 10 })
    expect(n1).toHaveLength(10)
    expect(n1.every((q) => q.level === 'N1' && q.mode === 'fill')).toBe(true)

    const advCat = selectPracticeQuestions(particles, {
      mode: 'fill',
      scope: '高級與文語助詞',
      count: 10,
    })
    expect(advCat).toHaveLength(10)
    expect(advCat.every((q) => q.category === '高級與文語助詞')).toBe(true)

    const sampleKeys = [n5[0].key, cmp[0].key]
    const mistakes = selectPracticeQuestions(particles, {
      mode: 'mistakes',
      mistakes: sampleKeys,
      count: 'all',
    })
    expect(mistakes.map((q) => q.key).sort()).toEqual([...sampleKeys].sort())
  })

  it('summarizes completed quiz sessions accurately', () => {
    const questions = selectPracticeQuestions(particles, { mode: 'fill', scope: 'N5', count: 2 })
    const summary = summarizePractice({
      questions,
      answers: [
        { key: questions[0].key, choice: questions[0].answer, answer: questions[0].answer, correct: true },
        { key: questions[1].key, choice: 'wrong', answer: questions[1].answer, correct: false },
      ],
    })
    expect(summary.total).toBe(2)
    expect(summary.correct).toBe(1)
    expect(summary.wrong).toBe(1)
    expect(summary.accuracy).toBe(50)
    expect(summary.results).toHaveLength(2)
  })
})
