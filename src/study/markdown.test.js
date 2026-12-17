import { describe, expect, it } from 'vitest'
import {
  parseFrontmatter,
  parseInline,
  parseMarkdown,
  parseParticleMarkdown,
} from './markdown.js'
import { loadParticles } from './particles-source.js'

describe('markdown parser', () => {
  it('parses frontmatter metadata and body', () => {
    const raw = `---
id: ga
particle: が
romaji: ga
category: 初級基礎助詞
level: N5
order: 2
summary: 標示主語
---

## 核心印象

這是測試。`
    const { meta, body } = parseFrontmatter(raw)
    expect(meta).toEqual({
      id: 'ga',
      particle: 'が',
      romaji: 'ga',
      category: '初級基礎助詞',
      level: 'N5',
      order: 2,
      summary: '標示主語',
    })
    expect(body).toContain('## 核心印象')

    const parsed = parseParticleMarkdown(raw)
    expect(parsed.level).toBe('N5')
    expect(parsed.kind).toBe('particle')
  })

  it('parses inline highlights, bold, code, and emphasis safely', () => {
    const tokens = parseInline('東京==から==大阪==まで== **強調** `code` *斜體*')
    expect(tokens).toEqual([
      { type: 'text', text: '東京' },
      { type: 'mark', text: 'から' },
      { type: 'text', text: '大阪' },
      { type: 'mark', text: 'まで' },
      { type: 'text', text: ' ' },
      { type: 'strong', text: '強調' },
      { type: 'text', text: ' ' },
      { type: 'code', text: 'code' },
      { type: 'text', text: ' ' },
      { type: 'em', text: '斜體' },
    ])
  })

  it('keeps unclosed inline markers as literal text', () => {
    expect(parseInline('a * b == c')).toEqual([{ type: 'text', text: 'a * b == c' }])
  })

  it('parses headings, lists with continuation lines, tables, and blockquotes', () => {
    const md = `## 核心印象

一般段落內容。

### 1. 用法一

- 桜==が==咲きました。
  櫻花開了。

| 助詞 | 重點 |
|---|---|
| が | 新資訊 |

> 小提醒：這是提示。`
    const blocks = parseMarkdown(md)
    expect(blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'heading',
      'list',
      'table',
      'blockquote',
    ])
    expect(blocks[3].items[0]).toHaveLength(2)
    expect(blocks[4].headers).toHaveLength(2)
    expect(blocks[4].rows).toHaveLength(1)
    expect(blocks[5].lines).toHaveLength(1)
  })

  it('loads all 163 real particle markdown files in order without duplicate IDs or nested delimiters', () => {
    const particles = loadParticles()
    expect(particles).toHaveLength(163)
    expect(particles.map((p) => p.order)).toEqual(
      Array.from({ length: 163 }, (_, idx) => idx + 1),
    )

    const ids = particles.map((p) => p.id)
    expect(new Set(ids).size).toBe(163)

    for (const legacyId of ['ga', 'wo', 'ni', 'he', 'de', 'to', 'kara', 'made', 'yori']) {
      expect(ids).toContain(legacyId)
    }

    const allowedLevels = new Set(['N5', 'N4', 'N3', 'N2', 'N1', '比較'])
    const categoryCounts = new Map()
    for (const entry of particles) {
      expect(entry.id.length).toBeGreaterThan(0)
      expect(entry.particle.length).toBeGreaterThan(0)
      expect(entry.category.length).toBeGreaterThan(0)
      expect(allowedLevels.has(entry.level)).toBe(true)
      expect(entry.summary.length).toBeGreaterThan(0)
      expect(entry.blocks.length).toBeGreaterThan(0)
      expect(entry.rawBody).not.toMatch(/\*\*==|==\*\*/)
      expect(entry.rawBody).not.toMatch(/^#\s+/m)
      categoryCounts.set(entry.category, (categoryCounts.get(entry.category) ?? 0) + 1)
    }

    expect(Object.fromEntries(categoryCounts)).toEqual({
      初級基礎助詞: 15,
      進階副助詞與複合助詞: 24,
      接續與並列助詞: 27,
      終助詞與語氣助詞: 17,
      中級文型助詞: 36,
      高級與文語助詞: 21,
      易混淆助詞精講: 23,
    })
  })

  it('falls back to fallbackId and default kind when omitted in frontmatter', () => {
    const parsed = parseParticleMarkdown('## 標題\n\n內容', 'demo')
    expect(parsed.id).toBe('demo')
    expect(parsed.particle).toBe('demo')
    expect(parsed.kind).toBe('particle')
    expect(parsed.level).toBe('')
  })
})
