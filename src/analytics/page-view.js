// Analytics rules: pure functions with no DOM or storage access.
import { APP_CONFIG } from '../config/app.js'

const CONTAINER_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/
const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{6,20}$/
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', '0.0.0.0'])

export const SITE_TITLE = APP_CONFIG.title

export const SCREEN_TITLES = {
  loading: '載入中',
  home: '主頁',
  learn: '助詞學習',
  particle: '助詞筆記',
  practice: '練習',
}

export function normalizeContainerId(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim().toUpperCase()
  return CONTAINER_ID_PATTERN.test(trimmed) ? trimmed : null
}

export function isValidContainerId(value) {
  return normalizeContainerId(value) !== null
}

export function normalizeMeasurementId(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim().toUpperCase()
  return MEASUREMENT_ID_PATTERN.test(trimmed) ? trimmed : null
}

export function isValidMeasurementId(value) {
  return normalizeMeasurementId(value) !== null
}

// Extract a lowercased hostname from a URL or host string; '' when unreadable.
export function hostnameOf(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (trimmed === '') return ''
  if (trimmed.includes('://')) {
    try {
      return new URL(trimmed).hostname.toLowerCase()
    } catch {
      return ''
    }
  }
  if (trimmed.startsWith('[')) {
    const closeIdx = trimmed.indexOf(']')
    return closeIdx === -1 ? '' : trimmed.slice(0, closeIdx + 1).toLowerCase()
  }
  if (trimmed === '::1') return '::1'
  return trimmed.split('/')[0].split(':')[0].toLowerCase()
}

export function isLocalAnalyticsHost(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (trimmed === '') return false
  if (trimmed.toLowerCase().startsWith('file:')) return true
  return LOCAL_HOSTS.has(hostnameOf(trimmed))
}

export const isLocalHost = isLocalAnalyticsHost

export function pageTitle(screen) {
  if (screen === 'home') return SITE_TITLE
  const name = SCREEN_TITLES[screen]
  return name ? `${name} · ${SITE_TITLE}` : SITE_TITLE
}

export function screenPageLocation(href, screen) {
  if (typeof href !== 'string' || href === '') return ''
  const base = href.split('#')[0]
  return screen ? `${base}#/${screen}` : base
}

export function pageViewPayload(screen, href) {
  return {
    event: 'page_view',
    screen_name: screen,
    page_title: pageTitle(screen),
    page_location: screenPageLocation(href, screen),
  }
}
