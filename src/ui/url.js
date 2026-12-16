// Pure URL query helpers for deep-linking individual particle pages.

export function readParticleIdFromSearch(search) {
  if (typeof search !== 'string' || search.trim() === '') return null
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  const raw = params.get('particle') ?? params.get('p')
  if (!raw) return null
  const trimmed = raw.trim()
  return trimmed === '' ? null : trimmed
}

export function buildParticleUrl(currentHref, particleId) {
  if (typeof currentHref !== 'string' || currentHref === '') return ''
  try {
    const url = new URL(currentHref, 'https://example.invalid')
    url.searchParams.delete('p')
    if (particleId) {
      url.searchParams.set('particle', String(particleId))
    } else {
      url.searchParams.delete('particle')
    }
    if (currentHref.startsWith('http://') || currentHref.startsWith('https://')) {
      return url.toString()
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    const base = currentHref.split('?')[0].split('#')[0]
    return particleId ? `${base}?particle=${encodeURIComponent(particleId)}` : base
  }
}
