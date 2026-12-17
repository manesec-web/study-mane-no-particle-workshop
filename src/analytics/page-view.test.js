import { describe, expect, it } from 'vitest'
import {
  SCREEN_TITLES,
  SITE_TITLE,
  hostnameOf,
  isLocalAnalyticsHost,
  isValidContainerId,
  isValidMeasurementId,
  normalizeContainerId,
  normalizeMeasurementId,
  pageTitle,
  pageViewPayload,
  screenPageLocation,
} from './page-view.js'
import { GTM_ID, GA4_ID } from '../config/analytics.js'
import { SCREENS } from '../engine/session.js'

describe('repo analytics config', () => {
  it('exports the configured GTM and GA4 IDs', () => {
    expect(GTM_ID).toBe('GTM-W5ZPTNPM')
    expect(GA4_ID).toBe('G-LG83KEBPT2')
    expect(isValidContainerId(GTM_ID)).toBe(true)
    expect(isValidMeasurementId(GA4_ID)).toBe(true)
  })
})

describe('container ID', () => {
  it('trims and uppercases a typed ID', () => {
    expect(normalizeContainerId('  gtm-w5zptnpm ')).toBe('GTM-W5ZPTNPM')
    expect(normalizeContainerId('Gtm-ABC123')).toBe('GTM-ABC123')
  })

  it('rejects anything that is not a GTM container', () => {
    expect(normalizeContainerId('')).toBeNull()
    expect(normalizeContainerId('GTM-')).toBeNull()
    expect(normalizeContainerId('GTM-W5Z')).toBeNull()
    expect(normalizeContainerId('GTM-W5ZPTNPM-EXTRA')).toBeNull()
    expect(normalizeContainerId('G-LG83KEBPT2')).toBeNull()
    expect(normalizeContainerId('UA-1234')).toBeNull()
    expect(normalizeContainerId(42)).toBeNull()
    expect(normalizeContainerId(null)).toBeNull()
  })
})

describe('measurement ID', () => {
  it('trims and uppercases a typed ID', () => {
    expect(normalizeMeasurementId('  g-lg83kebpt2 ')).toBe('G-LG83KEBPT2')
  })

  it('rejects anything that is not a GA4 measurement', () => {
    expect(normalizeMeasurementId('')).toBeNull()
    expect(normalizeMeasurementId('G-')).toBeNull()
    expect(normalizeMeasurementId('GTM-W5ZPTNPM')).toBeNull()
    expect(normalizeMeasurementId('UA-1234')).toBeNull()
    expect(normalizeMeasurementId(42)).toBeNull()
  })
})

describe('page titles', () => {
  it('names the site alone on home and the screen first elsewhere', () => {
    expect(SITE_TITLE).toBe('マネの助詞工坊')
    expect(pageTitle('home')).toBe(SITE_TITLE)
    expect(pageTitle('loading')).toBe('載入中 · マネの助詞工坊')
    expect(pageTitle('learn')).toBe('助詞學習 · マネの助詞工坊')
    expect(pageTitle('particle')).toBe('助詞筆記 · マネの助詞工坊')
    expect(pageTitle('practice')).toBe('練習 · マネの助詞工坊')
  })

  it('covers every screen id', () => {
    expect(Object.keys(SCREEN_TITLES)).toEqual(SCREENS)
  })
})

describe('screen page location', () => {
  it('names the screen in the URL fragment and replaces an old one', () => {
    expect(screenPageLocation('https://example.com/app/?particle=ga#/learn', 'particle')).toBe(
      'https://example.com/app/?particle=ga#/particle',
    )
    expect(screenPageLocation('https://example.com/app/', 'loading')).toBe(
      'https://example.com/app/#/loading',
    )
    expect(screenPageLocation('https://example.com/app/', 'home')).toBe(
      'https://example.com/app/#/home',
    )
  })

  it('survives a missing URL', () => {
    expect(screenPageLocation('', 'learn')).toBe('')
    expect(screenPageLocation(null, 'learn')).toBe('')
  })
})

describe('page view payload', () => {
  it('carries the event, screen, title and URL', () => {
    expect(pageViewPayload('practice', 'https://example.com/x/')).toEqual({
      event: 'page_view',
      screen_name: 'practice',
      page_title: '練習 · マネの助詞工坊',
      page_location: 'https://example.com/x/#/practice',
    })
  })

  it('names home in its own fragment', () => {
    expect(pageViewPayload('home', 'https://example.com/x/').page_location).toBe(
      'https://example.com/x/#/home',
    )
  })
})

describe('local analytics host', () => {
  it('recognises localhost, 127.0.0.1, ::1, 0.0.0.0 and file:// URLs', () => {
    for (const value of [
      'localhost',
      'LOCALHOST',
      '  localhost  ',
      '127.0.0.1',
      '::1',
      '[::1]',
      '[::1]:5173',
      '0.0.0.0',
      '0.0.0.0:5173',
      'localhost:5173',
      '127.0.0.1:5199',
      'http://localhost:5173/study-mane-no-particle-workshop/',
      'http://127.0.0.1:5199/study-mane-no-particle-workshop/',
      'http://[::1]:5173/',
      'http://0.0.0.0:5173/',
      'https://localhost/',
      'https://127.0.0.1/',
      'file:///project/study-mane-no-particle-workshop/dist/index.html',
      'FILE:///C:/index.html',
    ]) {
      expect(isLocalAnalyticsHost(value)).toBe(true)
    }
    expect(hostnameOf('http://LocalHost:5173/path')).toBe('localhost')
    expect(hostnameOf('127.0.0.1:5199/path')).toBe('127.0.0.1')
    expect(hostnameOf('[::1]:5173/path')).toBe('[::1]')
    expect(hostnameOf('::1')).toBe('::1')
    expect(hostnameOf('[::1')).toBe('')
  })

  it('does not disable production hosts or non-local inputs', () => {
    for (const value of [
      'https://manesec-web.github.io/study-mane-no-particle-workshop/',
      'https://example.com/',
      'https://localhost.example.com/',
      'https://example.com/?from=localhost',
      '127.0.0.2',
      '',
      null,
      undefined,
      42,
      'http://[invalid',
    ]) {
      expect(isLocalAnalyticsHost(value)).toBe(false)
    }
    expect(hostnameOf('http://[invalid')).toBe('')
  })
})
