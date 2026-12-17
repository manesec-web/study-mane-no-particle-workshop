// Pure practice question extraction, distractor generation, selection, and summary helpers.
import { APP_CONFIG } from '../config/app.js'
import { levelTone } from './particles.js'

export const PRACTICE_STORAGE_KEY = `${APP_CONFIG.storagePrefix}-practice`

const EXCLUDED_ANSWERS_BY_PARTICLE = {
  ni: new Set(['なり']),
  ka: new Set(['ますか']),
  'vs-bakari-forms': new Set(['たばかりの']),
}
const KANA_PATTERN = /[\u3040-\u309F\u30A0-\u30FF]/
const GRAMMAR_HINT_PATTERN =
  /(?:不可寫|不可說|不能用|不能說|改用|強調用|連濁|口語|敬語|名詞|動詞|形容詞|接續|自動詞|他動詞|助詞)/

const bankCache = new WeakMap()

export function createDefaultPracticeStats() {
  return {
    totalAnswered: 0,
    totalCorrect: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: [],
  }
}

export function parseCompareOptions(particleTitle) {
  const clean = String(particleTitle ?? '')
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .trim()
  if (!clean) return []
  const seen = new Set()
  const options = []
  for (const part of clean.split(/\s+vs\s+/i)) {
    const trimmed = part.trim()
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed)
      options.push(trimmed)
    }
  }
  return options
}

function tokensPlainText(tokens) {
  return (tokens ?? []).map((t) => t.text ?? '').join('')
}

function cloneTokens(tokens) {
  return (tokens ?? []).map((t) => ({ ...t }))
}

function stripLeadingAndTrailingAnnotations(rawTokens) {
  const tokens = cloneTokens(rawTokens)
  let scenario = ''
  let inlineNote = ''

  if (tokens.length > 0 && tokens[0].type === 'text') {
    const leadMatch = /^（([^）]+)）\s*/.exec(tokens[0].text)
    if (leadMatch) {
      const inner = leadMatch[1].trim()
      if (inner !== '自然') {
        scenario = inner
      }
      tokens[0].text = tokens[0].text.slice(leadMatch[0].length)
    }
  }

  const lastIdx = tokens.length - 1
  if (lastIdx >= 0 && tokens[lastIdx].type === 'text') {
    const trailMatch = /（([^）]+)）\s*$/.exec(tokens[lastIdx].text)
    if (trailMatch) {
      inlineNote = trailMatch[1].trim()
      tokens[lastIdx].text = tokens[lastIdx].text.slice(0, trailMatch.index)
    }
  }

  const cleaned = tokens.filter((t) => t.text !== '')
  return { tokens: cleaned, scenario, inlineNote }
}

function hasParentheticalText(tokens) {
  return tokens.some((t) => t.text.includes('（') || t.text.includes('('))
}

function buildSegments(tokens, answer) {
  const segments = []
  for (const token of tokens) {
    if (token.type === 'mark') {
      segments.push({ type: 'blank', answer })
    } else {
      const prev = segments[segments.length - 1]
      if (prev && prev.type === 'text') {
        prev.text += token.text
      } else {
        segments.push({ type: 'text', text: token.text })
      }
    }
  }
  return segments
}

function computeBlankKey(segments) {
  return segments
    .map((seg) => (seg.type === 'blank' ? '____' : seg.text))
    .join('')
    .trim()
}

export function stripSpoilerNotes(rawTranslation, answer) {
  const text = String(rawTranslation ?? '').trim()
  if (!text) return ''

  const stripped = text.replace(/（([^）]*)）/g, (full, inner) => {
    const content = inner.trim()
    if (!content) return ''
    if (KANA_PATTERN.test(content)) return ''
    if (answer && content.includes(answer)) return ''
    if (GRAMMAR_HINT_PATTERN.test(content)) return ''
    return full
  })

  return stripped
    .replace(/\s+/g, ' ')
    .replace(/\s+([。，、！？])/g, '$1')
    .trim()
}

function buildExplanation(rawTranslation, inlineNote) {
  const base = String(rawTranslation ?? '').trim()
  const note = String(inlineNote ?? '').trim()
  if (!note) return base
  if (!base) return note
  if (base.includes(note)) return base
  return `${base}（${note}）`
}

function resolveCompareChoices(particleTitle, answer) {
  const base = parseCompareOptions(particleTitle)
  const choices = [...base]

  if (answer === 'でも') {
    const idx = choices.indexOf('ても')
    if (idx !== -1) choices[idx] = 'でも'
  } else if (answer === 'ですけど') {
    const idx = choices.indexOf('けど')
    if (idx !== -1) choices[idx] = 'ですけど'
  } else if (answer === 'への') {
    if (!choices.includes('への')) choices.unshift('への')
  } else if (answer === 'ぐらい') {
    const idx = choices.indexOf('くらい')
    if (idx !== -1) choices[idx] = 'ぐらい'
  }

  if (!choices.includes(answer)) {
    choices.push(answer)
  }
  return [...new Set(choices)]
}

function extractQuestionsForParticle(particle) {
  const questions = []
  let currentH2 = ''
  let currentH3 = ''
  let localIndex = 0
  const isCompare = particle.kind === 'compare'

  for (const block of particle.blocks ?? []) {
    if (block.type === 'heading') {
      const headingText = tokensPlainText(block.tokens).trim()
      if (block.level === 2) {
        currentH2 = headingText
        currentH3 = ''
      } else if (block.level === 3) {
        currentH3 = headingText
      }
      continue
    }

    if (block.type !== 'list' || block.ordered) continue

    for (const itemLines of block.items ?? []) {
      if (!Array.isArray(itemLines) || itemLines.length < 2) continue
      const rawLine0 = itemLines[0]
      const marks = rawLine0
        .filter((t) => t.type === 'mark')
        .map((t) => String(t.text ?? '').trim())
        .filter(Boolean)
      const uniqueMarks = [...new Set(marks)]
      if (uniqueMarks.length !== 1) continue

      const answer = uniqueMarks[0]
      const excluded = EXCLUDED_ANSWERS_BY_PARTICLE[particle.id]
      if (answer.includes('／') || answer.includes('/') || excluded?.has(answer)) {
        continue
      }

      const { tokens, scenario, inlineNote } = stripLeadingAndTrailingAnnotations(rawLine0)
      if (tokens.length === 0 || hasParentheticalText(tokens)) continue

      const segments = buildSegments(tokens, answer)
      const hasBlank = segments.some((s) => s.type === 'blank')
      const hasText = segments.some((s) => s.type === 'text' && s.text.trim() !== '')
      if (!hasBlank || !hasText) continue

      const rawTranslation = itemLines
        .slice(1)
        .map((line) => tokensPlainText(line).trim())
        .filter(Boolean)
        .join(' ')
      if (!rawTranslation) continue

      const promptTranslation = stripSpoilerNotes(rawTranslation, answer)
      if (!promptTranslation) continue

      const blankKey = computeBlankKey(segments)
      const compareChoices = isCompare ? resolveCompareChoices(particle.particle, answer) : []

      questions.push({
        key: `${particle.id}#${localIndex++}`,
        mode: isCompare ? 'compare' : 'fill',
        particleId: particle.id,
        particleLabel: particle.particle,
        category: particle.category,
        level: particle.level,
        levelTone: levelTone(particle.level),
        usageHeading: currentH3 || currentH2 || '',
        scenario,
        segments,
        blankKey,
        answer,
        promptTranslation,
        explanation: buildExplanation(rawTranslation, inlineNote),
        compareChoices,
      })
    }
  }

  // Table fallback for compare articles whose list items pair alternatives on one line (e.g. vs-no-ga).
  if (isCompare && questions.length === 0) {
    const table = (particle.blocks ?? []).find((b) => b.type === 'table')
    if (table) {
      for (const row of table.rows ?? []) {
        if (row.length < 2) continue
        const exampleTokens = row[row.length - 1]
        const marks = exampleTokens
          .filter((t) => t.type === 'mark')
          .map((t) => String(t.text ?? '').trim())
          .filter(Boolean)
        const uniqueMarks = [...new Set(marks)]
        if (uniqueMarks.length !== 1) continue

        const answer = uniqueMarks[0]
        if (answer.includes('／') || answer.includes('/')) continue

        const segments = buildSegments(cloneTokens(exampleTokens), answer)
        if (!segments.some((s) => s.type === 'blank')) continue

        const middleCells = row
          .slice(1, -1)
          .map((cell) => tokensPlainText(cell).trim())
          .filter(Boolean)
        const rawDesc = middleCells.join(' · ')
        const promptTranslation = stripSpoilerNotes(rawDesc, answer)
        if (!promptTranslation) continue

        questions.push({
          key: `${particle.id}#${localIndex++}`,
          mode: 'compare',
          particleId: particle.id,
          particleLabel: particle.particle,
          category: particle.category,
          level: particle.level,
          levelTone: levelTone(particle.level),
          usageHeading: '用法對照',
          scenario: '',
          segments,
          blankKey: computeBlankKey(segments),
          answer,
          promptTranslation,
          explanation: rawDesc,
          compareChoices: resolveCompareChoices(particle.particle, answer),
        })
      }
    }
  }

  return questions
}

function buildBankUncached(particles) {
  const list = Array.isArray(particles) ? particles : []
  const questions = []
  const byKey = new Map()
  const ambiguousByBlank = new Map()
  const confusablePartners = new Map()
  const particleVariants = new Map()
  const canonicalAnswerByParticle = new Map()

  for (const particle of list) {
    if (particle.kind === 'compare') {
      const opts = parseCompareOptions(particle.particle)
      for (const opt of opts) {
        if (!confusablePartners.has(opt)) confusablePartners.set(opt, new Set())
        for (const other of opts) {
          if (other !== opt) confusablePartners.get(opt).add(other)
        }
      }
    } else {
      canonicalAnswerByParticle.set(particle.id, particle.particle)
    }

    const extracted = extractQuestionsForParticle(particle)
    for (const q of extracted) {
      questions.push(q)
      byKey.set(q.key, q)

      if (!ambiguousByBlank.has(q.blankKey)) {
        ambiguousByBlank.set(q.blankKey, new Set())
      }
      ambiguousByBlank.get(q.blankKey).add(q.answer)

      if (!particleVariants.has(q.particleId)) {
        particleVariants.set(q.particleId, new Set())
      }
      particleVariants.get(q.particleId).add(q.answer)
    }
  }

  // Record each particle's primary heading token as part of its variant set so e.g. くらい/ぐらい never collide.
  for (const [particleId, canonical] of canonicalAnswerByParticle) {
    if (!particleVariants.has(particleId)) {
      particleVariants.set(particleId, new Set())
    }
    particleVariants.get(particleId).add(canonical)
  }

  return {
    questions,
    byKey,
    ambiguousByBlank,
    confusablePartners,
    particleVariants,
  }
}

export function buildQuestionBank(particles) {
  if (!Array.isArray(particles)) {
    return buildBankUncached([])
  }
  if (bankCache.has(particles)) {
    return bankCache.get(particles)
  }
  const bank = buildBankUncached(particles)
  bankCache.set(particles, bank)
  return bank
}

function shuffleWith(list, rng = Math.random) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function buildOptions(question, bank, rng = Math.random) {
  if (question.mode === 'compare') {
    const base = [...new Set(question.compareChoices)]
    if (!base.includes(question.answer)) base.push(question.answer)
    return shuffleWith(base, rng)
  }

  const forbidden = new Set([question.answer])
  for (const ans of bank.ambiguousByBlank.get(question.blankKey) ?? []) {
    forbidden.add(ans)
  }
  for (const variant of bank.particleVariants.get(question.particleId) ?? []) {
    forbidden.add(variant)
  }

  const fillQuestions = bank.questions.filter((q) => q.mode === 'fill')
  const validFillAnswers = new Set(fillQuestions.map((q) => q.answer))

  const distractors = []
  const pickFrom = (pool) => {
    for (const candidate of shuffleWith(pool, rng)) {
      if (distractors.length >= 3) break
      if (forbidden.has(candidate) || distractors.includes(candidate)) continue
      distractors.push(candidate)
    }
  }

  // 1. Confusable partners from comparison guides (only known particle forms).
  const partners = [...(bank.confusablePartners.get(question.answer) ?? [])].filter((p) =>
    validFillAnswers.has(p),
  )
  pickFrom(partners)

  // 2. Distinct answers in the same category.
  if (distractors.length < 3) {
    const sameCategory = [
      ...new Set(
        fillQuestions
          .filter((q) => q.category === question.category)
          .map((q) => q.answer),
      ),
    ]
    pickFrom(sameCategory)
  }

  // 3. Distinct answers at the same JLPT level.
  if (distractors.length < 3) {
    const sameLevel = [
      ...new Set(
        fillQuestions.filter((q) => q.level === question.level).map((q) => q.answer),
      ),
    ]
    pickFrom(sameLevel)
  }

  // 4. Fallback across the entire fill pool.
  if (distractors.length < 3) {
    const allFill = [...new Set(fillQuestions.map((q) => q.answer))]
    pickFrom(allFill)
  }

  return shuffleWith([question.answer, ...distractors], rng)
}

function spreadByParticle(questions, rng) {
  const buckets = new Map()
  for (const q of shuffleWith(questions, rng)) {
    if (!buckets.has(q.particleId)) buckets.set(q.particleId, [])
    buckets.get(q.particleId).push(q)
  }
  const orderedBuckets = shuffleWith([...buckets.values()], rng)
  const result = []
  let added = true
  while (added) {
    added = false
    for (const bucket of orderedBuckets) {
      if (bucket.length > 0) {
        result.push(bucket.shift())
        added = true
      }
    }
  }
  return result
}

export function selectPracticeQuestions(
  particles,
  { mode = 'fill', scope = 'all', count = 10, mistakes = [], rng = Math.random } = {},
) {
  const bank = buildQuestionBank(particles)
  let candidates = []

  if (mode === 'mistakes') {
    const mistakeSet = new Set(Array.isArray(mistakes) ? mistakes : [])
    candidates = bank.questions.filter((q) => mistakeSet.has(q.key))
    candidates = shuffleWith(candidates, rng)
  } else if (mode === 'compare') {
    candidates = bank.questions.filter((q) => q.mode === 'compare')
    if (scope && scope !== 'all') {
      candidates = candidates.filter((q) => q.particleId === scope)
    }
    candidates =
      scope && scope !== 'all'
        ? shuffleWith(candidates, rng)
        : spreadByParticle(candidates, rng)
  } else {
    candidates = bank.questions.filter((q) => q.mode === 'fill')
    if (scope && scope !== 'all') {
      candidates = candidates.filter(
        (q) => q.particleId === scope || q.category === scope || q.level === scope,
      )
    }
    candidates =
      scope && scope !== 'all'
        ? shuffleWith(candidates, rng)
        : spreadByParticle(candidates, rng)
  }

  const limit =
    count === 'all' ? candidates.length : Math.min(Math.max(1, Number(count) || 10), candidates.length)

  return candidates.slice(0, limit).map((q) => ({
    ...q,
    options: buildOptions(q, bank, rng),
  }))
}

export function summarizePractice(active) {
  const questions = active?.questions ?? []
  const answers = active?.answers ?? []
  const answerByKey = new Map(answers.map((a) => [a.key, a]))

  const results = questions.map((q, idx) => {
    const entry = answerByKey.get(q.key) ?? answers[idx] ?? null
    return {
      key: q.key,
      particleId: q.particleId,
      particleLabel: q.particleLabel,
      segments: q.segments,
      answer: q.answer,
      choice: entry?.choice ?? null,
      correct: Boolean(entry?.correct),
      explanation: q.explanation,
    }
  })

  const total = results.length
  const correct = results.filter((r) => r.correct).length
  const wrong = total - correct
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0

  return { total, correct, wrong, accuracy, results }
}

export function countForParticle(particles, particleId) {
  if (!particleId) return 0
  const bank = buildQuestionBank(particles)
  return bank.questions.filter((q) => q.particleId === particleId).length
}

export function extractPracticeMetadata(particles) {
  const bank = buildQuestionBank(particles)
  const fillQuestions = bank.questions.filter((q) => q.mode === 'fill')
  const compareQuestions = bank.questions.filter((q) => q.mode === 'compare')

  const categoryCounts = new Map()
  for (const q of fillQuestions) {
    categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1)
  }

  const levelCounts = new Map()
  for (const q of fillQuestions) {
    levelCounts.set(q.level, (levelCounts.get(q.level) ?? 0) + 1)
  }

  const compareCountById = new Map()
  for (const q of compareQuestions) {
    compareCountById.set(q.particleId, (compareCountById.get(q.particleId) ?? 0) + 1)
  }

  const compareTopics = (Array.isArray(particles) ? particles : [])
    .filter((p) => p.kind === 'compare')
    .map((p) => ({
      id: p.id,
      title: p.particle,
      summary: p.summary,
      count: compareCountById.get(p.id) ?? 0,
    }))
    .filter((t) => t.count > 0)

  const levels = ['N5', 'N4', 'N3', 'N2', 'N1']
    .map((level) => ({ level, count: levelCounts.get(level) ?? 0 }))
    .filter((l) => l.count > 0)

  const categories = [...categoryCounts.entries()].map(([category, count]) => ({
    category,
    count,
  }))

  return {
    fillCount: fillQuestions.length,
    compareCount: compareQuestions.length,
    levels,
    categories,
    compareTopics,
  }
}
