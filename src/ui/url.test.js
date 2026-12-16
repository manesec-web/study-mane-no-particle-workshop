import { describe, expect, it } from 'vitest'
import { buildParticleUrl, readParticleIdFromSearch } from './url.js'

describe('particle URL helpers', () => {
  it('reads ?particle= or ?p= from search string', () => {
    expect(readParticleIdFromSearch('?particle=ga')).toBe('ga')
    expect(readParticleIdFromSearch('?p=wo')).toBe('wo')
    expect(readParticleIdFromSearch('particle=ni&foo=1')).toBe('ni')
    expect(readParticleIdFromSearch('?particle=   ')).toBeNull()
    expect(readParticleIdFromSearch('')).toBeNull()
    expect(readParticleIdFromSearch(null)).toBeNull()
  })

  it('builds and clears particle URL cleanly', () => {
    expect(buildParticleUrl('https://example.com/study/?foo=1', 'ga')).toBe(
      'https://example.com/study/?foo=1&particle=ga',
    )
    expect(buildParticleUrl('https://example.com/study/?p=ga&foo=1', 'ni')).toBe(
      'https://example.com/study/?foo=1&particle=ni',
    )
    expect(buildParticleUrl('https://example.com/study/?particle=ga', null)).toBe(
      'https://example.com/study/',
    )
    expect(buildParticleUrl('/study-mane-no-particle-workshop/?particle=ga', 'he')).toBe(
      '/study-mane-no-particle-workshop/?particle=he',
    )
    expect(buildParticleUrl('', 'ga')).toBe('')
  })
})
