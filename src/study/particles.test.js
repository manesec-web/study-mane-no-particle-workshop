import { describe, expect, it } from 'vitest'
import {
  extractCategories,
  filterParticleGroups,
  findParticle,
  levelTone,
  neighborParticles,
  sortParticles,
} from './particles.js'

const SAMPLE = [
  { id: 'wo', particle: 'を', romaji: 'wo', category: '初級基礎助詞', level: 'N5', order: 2, summary: '直接賓語' },
  { id: 'ga', particle: 'が', romaji: 'ga', category: '初級基礎助詞', level: 'N5', order: 1, summary: '標示主語' },
  { id: 'ni-totte', particle: 'にとって', romaji: 'ni totte', category: '進階副助詞與複合助詞', level: 'N3', order: 3, summary: '對某人來說' },
  { id: 'vs-wa-ga', particle: 'は vs が', romaji: 'wa / ga', category: '易混淆助詞精講', level: '比較', kind: 'compare', order: 4, summary: '主題與主語比較' },
]

describe('particles helpers', () => {
  it('sorts particles by order then id', () => {
    expect(sortParticles(SAMPLE).map((p) => p.id)).toEqual(['ga', 'wo', 'ni-totte', 'vs-wa-ga'])
  })

  it('extracts unique categories in order and maps level tones', () => {
    const sorted = sortParticles(SAMPLE)
    expect(extractCategories(sorted)).toEqual([
      '初級基礎助詞',
      '進階副助詞與複合助詞',
      '易混淆助詞精講',
    ])
    expect(levelTone('N5')).toBe('green')
    expect(levelTone('N4')).toBe('blue')
    expect(levelTone('N3')).toBe('purple')
    expect(levelTone('N2')).toBe('red')
    expect(levelTone('N1')).toBe('rose')
    expect(levelTone('比較')).toBe('amber')
    expect(levelTone('')).toBe('default')
  })

  it('finds particle and computes prev/next neighbors', () => {
    const sorted = sortParticles(SAMPLE)
    expect(findParticle(sorted, 'wo')?.particle).toBe('を')
    expect(findParticle(sorted, 'missing')).toBeNull()

    expect(neighborParticles(sorted, 'ga')).toEqual({
      index: 0,
      total: 4,
      prev: null,
      next: sorted[1],
    })
    expect(neighborParticles(sorted, 'wo')).toEqual({
      index: 1,
      total: 4,
      prev: sorted[0],
      next: sorted[2],
    })
    expect(neighborParticles(sorted, 'vs-wa-ga')).toEqual({
      index: 3,
      total: 4,
      prev: sorted[2],
      next: null,
    })
  })

  it('groups by category, filters by selectedCategory/level, and highlights matches', () => {
    const sorted = sortParticles(SAMPLE)
    const all = filterParticleGroups(sorted, '')
    expect(all).toHaveLength(3)

    const onlyAdvanced = filterParticleGroups(sorted, '', '進階副助詞與複合助詞')
    expect(onlyAdvanced).toHaveLength(1)
    expect(onlyAdvanced[0].items.map((i) => i.id)).toEqual(['ni-totte'])

    const byLevel = filterParticleGroups(sorted, 'N3')
    expect(byLevel).toHaveLength(1)
    expect(byLevel[0].items[0].id).toBe('ni-totte')
    expect(byLevel[0].items[0].levelTone).toBe('purple')

    const byCompare = filterParticleGroups(sorted, '比較')
    expect(byCompare).toHaveLength(1)
    expect(byCompare[0].items[0].id).toBe('vs-wa-ga')
    expect(byCompare[0].items[0].levelTone).toBe('amber')

    const byRomaji = filterParticleGroups(sorted, 'WO')
    expect(byRomaji[0].items.map((i) => i.id)).toEqual(['wo'])

    const bySummary = filterParticleGroups(sorted, '主語')
    expect(bySummary).toHaveLength(2)
    expect(bySummary[0].items.map((i) => i.id)).toEqual(['ga'])
    expect(bySummary[1].items.map((i) => i.id)).toEqual(['vs-wa-ga'])
    expect(bySummary[0].items[0].summaryParts).toEqual([
      { text: '標示', highlight: false },
      { text: '主語', highlight: true },
    ])
  })
})
