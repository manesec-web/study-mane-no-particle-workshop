// Pure particle collection helpers: sorting, lookup, neighbors, and search grouping.

export function sortParticles(list) {
  return [...list].sort((a, b) => {
    const orderDiff = (a.order ?? 999) - (b.order ?? 999)
    if (orderDiff !== 0) return orderDiff
    return String(a.id).localeCompare(String(b.id))
  })
}

export function findParticle(list, id) {
  if (!id || !Array.isArray(list)) return null
  return list.find((entry) => entry.id === id) ?? null
}

export function neighborParticles(list, id) {
  if (!Array.isArray(list) || list.length === 0) {
    return { index: -1, total: 0, prev: null, next: null }
  }
  const index = list.findIndex((entry) => entry.id === id)
  if (index === -1) {
    return { index: -1, total: list.length, prev: null, next: null }
  }
  return {
    index,
    total: list.length,
    prev: index > 0 ? list[index - 1] : null,
    next: index < list.length - 1 ? list[index + 1] : null,
  }
}

export function matchParts(text, query) {
  if (!text) return [{ text: '', highlight: false }]
  if (!query) return [{ text, highlight: false }]
  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const idx = lowerText.indexOf(lowerQuery)
  if (idx === -1) return [{ text, highlight: false }]
  const parts = []
  if (idx > 0) parts.push({ text: text.slice(0, idx), highlight: false })
  parts.push({ text: text.slice(idx, idx + query.length), highlight: true })
  if (idx + query.length < text.length) {
    parts.push({ text: text.slice(idx + query.length), highlight: false })
  }
  return parts
}

const LEVEL_TONES = {
  N5: 'green',
  N4: 'blue',
  N3: 'purple',
  N2: 'red',
  N1: 'rose',
  比較: 'amber',
}

export function levelTone(level) {
  return LEVEL_TONES[String(level ?? '').trim()] ?? 'default'
}

export function extractCategories(list) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const categories = []
  for (const item of list) {
    const category = item.category || '助詞'
    if (!seen.has(category)) {
      seen.add(category)
      categories.push(category)
    }
  }
  return categories
}

export function filterParticleGroups(list, rawQuery = '', selectedCategory = '') {
  const query = String(rawQuery ?? '').trim()
  const lower = query.toLowerCase()
  const categoryFilter = String(selectedCategory ?? '').trim()
  const groups = new Map()

  for (const item of list) {
    const category = item.category || '助詞'
    if (categoryFilter && category !== categoryFilter) {
      continue
    }

    const particleMatch = lower !== '' && item.particle.toLowerCase().includes(lower)
    const romajiMatch = lower !== '' && (item.romaji ?? '').toLowerCase().includes(lower)
    const idMatch = lower !== '' && (item.id ?? '').toLowerCase().includes(lower)
    const categoryMatch = lower !== '' && category.toLowerCase().includes(lower)
    const levelMatch = lower !== '' && (item.level ?? '').toLowerCase().includes(lower)
    const summaryMatch = lower !== '' && (item.summary ?? '').toLowerCase().includes(lower)

    if (
      lower !== '' &&
      !particleMatch &&
      !romajiMatch &&
      !idMatch &&
      !categoryMatch &&
      !levelMatch &&
      !summaryMatch
    ) {
      continue
    }

    if (!groups.has(category)) {
      groups.set(category, {
        category,
        items: [],
      })
    }

    groups.get(category).items.push({
      ...item,
      levelTone: levelTone(item.level),
      titleParts: particleMatch
        ? matchParts(item.particle, query)
        : [{ text: item.particle, highlight: false }],
      summaryParts: summaryMatch
        ? matchParts(item.summary, query)
        : [{ text: item.summary, highlight: false }],
    })
  }

  return [...groups.values()]
}
