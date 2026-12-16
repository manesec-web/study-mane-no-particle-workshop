// Pure Markdown + frontmatter parser for particle study documents.
// Zero external dependencies; designed to run offline in Node (Vitest) and browser.

export function parseFrontmatter(raw) {
  const source = String(raw ?? '').replace(/\r\n/g, '\n')
  if (!source.startsWith('---\n')) {
    return { meta: {}, body: source.trim() }
  }
  const end = source.indexOf('\n---\n', 4)
  if (end === -1) {
    return { meta: {}, body: source.trim() }
  }
  const header = source.slice(4, end)
  const body = source.slice(end + 5).trim()
  const meta = {}

  for (const line of header.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const sep = trimmed.indexOf(':')
    if (sep === -1) continue
    const key = trimmed.slice(0, sep).trim()
    let val = trimmed.slice(sep + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (key === 'order' && /^\d+$/.test(val)) {
      meta[key] = Number(val)
    } else {
      meta[key] = val
    }
  }

  return { meta, body }
}

const INLINE_DELIMITERS = [
  { open: '**', close: '**', type: 'strong' },
  { open: '==', close: '==', type: 'mark' },
  { open: '`', close: '`', type: 'code' },
  { open: '*', close: '*', type: 'em' },
]

function pushText(tokens, text) {
  if (!text) return
  const prev = tokens[tokens.length - 1]
  if (prev && prev.type === 'text') {
    prev.text += text
  } else {
    tokens.push({ type: 'text', text })
  }
}

export function parseInline(text) {
  const input = String(text ?? '')
  if (!input) return []
  const tokens = []
  let i = 0

  while (i < input.length) {
    let matched = false
    for (const delim of INLINE_DELIMITERS) {
      if (!input.startsWith(delim.open, i)) continue
      const contentStart = i + delim.open.length
      const closeIdx = input.indexOf(delim.close, contentStart)
      if (closeIdx > contentStart) {
        tokens.push({
          type: delim.type,
          text: input.slice(contentStart, closeIdx),
        })
        i = closeIdx + delim.close.length
        matched = true
        break
      }
    }
    if (!matched) {
      pushText(tokens, input[i])
      i += 1
    }
  }

  return tokens
}

function splitTableCells(line) {
  const trimmed = line.trim()
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  return inner.split('|').map((cell) => cell.trim())
}

function isTableSeparator(line) {
  const trimmed = line.trim()
  if (!trimmed.includes('|')) return false
  const cells = splitTableCells(trimmed)
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell))
}

function isTableRow(line) {
  const trimmed = line.trim()
  return trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length >= 3
}

function isHeading(line) {
  return /^(#{2,4})\s+(.+)$/.exec(line)
}

function isUnorderedItem(line) {
  return /^[-*]\s+(.+)$/.exec(line)
}

function isOrderedItem(line) {
  return /^\d+\.\s+(.+)$/.exec(line)
}

function isBlockquote(line) {
  return /^>\s?(.*)$/.exec(line)
}

function isHr(line) {
  return /^(?:-{3,}|\*{3,})$/.test(line.trim())
}

function isSpecialLine(line) {
  return (
    line.trim() === '' ||
    Boolean(isHeading(line)) ||
    isHr(line) ||
    Boolean(isBlockquote(line)) ||
    Boolean(isUnorderedItem(line)) ||
    Boolean(isOrderedItem(line)) ||
    isTableRow(line)
  )
}

export function parseMarkdown(body) {
  const lines = String(body ?? '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') {
      i += 1
      continue
    }

    const heading = isHeading(line)
    if (heading) {
      blocks.push({
        type: 'heading',
        level: heading[1].length,
        tokens: parseInline(heading[2].trim()),
      })
      i += 1
      continue
    }

    if (isHr(line)) {
      blocks.push({ type: 'hr' })
      i += 1
      continue
    }

    if (isBlockquote(line)) {
      const quoteLines = []
      while (i < lines.length) {
        const qm = isBlockquote(lines[i])
        if (!qm) break
        quoteLines.push(parseInline(qm[1].trim()))
        i += 1
      }
      blocks.push({ type: 'blockquote', lines: quoteLines })
      continue
    }

    if (
      isTableRow(line) &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableCells(line).map((cell) => parseInline(cell))
      i += 2
      const rows = []
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(splitTableCells(lines[i]).map((cell) => parseInline(cell)))
        i += 1
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }

    const ulMatch = isUnorderedItem(line)
    const olMatch = isOrderedItem(line)
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch)
      const matcher = ordered ? isOrderedItem : isUnorderedItem
      const items = []

      while (i < lines.length) {
        const itemMatch = matcher(lines[i])
        if (!itemMatch) break
        const itemLines = [parseInline(itemMatch[1].trim())]
        i += 1
        while (
          i < lines.length &&
          lines[i].trim() !== '' &&
          /^\s{2,}\S/.test(lines[i]) &&
          !isUnorderedItem(lines[i].trim()) &&
          !isOrderedItem(lines[i].trim())
        ) {
          itemLines.push(parseInline(lines[i].trim()))
          i += 1
        }
        items.push(itemLines)
      }

      blocks.push({ type: 'list', ordered, items })
      continue
    }

    const paraLines = []
    while (i < lines.length && !isSpecialLine(lines[i])) {
      paraLines.push(lines[i].trim())
      i += 1
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        tokens: parseInline(paraLines.join(' ')),
      })
    } else {
      i += 1
    }
  }

  return blocks
}

export function parseParticleMarkdown(raw, fallbackId = '') {
  const { meta, body } = parseFrontmatter(raw)
  const id = String(meta.id || fallbackId).trim()
  const particle = String(meta.particle || id).trim()
  const romaji = String(meta.romaji || id).trim()
  const category = String(meta.category || '助詞').trim()
  const level = String(meta.level || '').trim()
  const kind = String(meta.kind || 'particle').trim()
  const order = Number.isFinite(meta.order) ? meta.order : 999
  const summary = String(meta.summary || '').trim()

  return {
    id,
    particle,
    romaji,
    category,
    level,
    kind,
    order,
    summary,
    blocks: parseMarkdown(body),
    rawBody: body,
  }
}
