import { describe, expect, it } from 'vitest'
import { createGtm, GTAG_SCRIPT_URL, GTM_SCRIPT_URL } from './gtm.js'

function fakeDom(
  href = 'https://example.com/study-mane-no-particle-workshop/',
  { hostname, protocol, withGtag = true } = {},
) {
  const scripts = []
  const gtagCalls = []
  const doc = {
    head: {
      appendChild(node) {
        scripts.push(node)
      },
    },
    createElement(tag) {
      return {
        tag,
        attributes: {},
        setAttribute(name, value) {
          this.attributes[name] = value
        },
      }
    },
  }
  const location = { href }
  if (hostname !== undefined) location.hostname = hostname
  if (protocol !== undefined) location.protocol = protocol
  const win = { location }
  if (withGtag) {
    win.gtag = (...args) => {
      gtagCalls.push(args)
    }
  }
  return { win, doc, scripts, gtagCalls }
}

describe('GTM container', () => {
  it('creates the dataLayer, pushes gtm.start and appends the async script', () => {
    const { win, doc, scripts } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.load('GTM-W5ZPTNPM')).toBe(true)

    expect(win.dataLayer).toHaveLength(1)
    expect(win.dataLayer[0]).toMatchObject({ event: 'gtm.js' })
    expect(typeof win.dataLayer[0]['gtm.start']).toBe('number')

    expect(scripts).toHaveLength(1)
    expect(scripts[0].async).toBe(true)
    expect(scripts[0].src).toBe(`${GTM_SCRIPT_URL}GTM-W5ZPTNPM`)
    expect(scripts[0].attributes['data-gtm-id']).toBe('GTM-W5ZPTNPM')
  })

  it('never loads the same container twice', () => {
    const { win, doc, scripts } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    gtm.load('GTM-W5ZPTNPM')
    expect(gtm.load('GTM-W5ZPTNPM')).toBe(false)
    expect(scripts).toHaveLength(1)
  })

  it('keeps entries already queued on window.dataLayer', () => {
    const { win, doc } = fakeDom()
    win.dataLayer = [{ event: 'early' }]
    const gtm = createGtm({ window: win, document: doc })
    gtm.load('GTM-W5ZPTNPM')
    expect(win.dataLayer.map((entry) => entry.event)).toEqual(['early', 'gtm.js'])
  })

  it('loads nothing for an invalid or empty ID', () => {
    const { win, doc, scripts } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.load('nope')).toBe(false)
    expect(gtm.load('')).toBe(false)
    expect(scripts).toHaveLength(0)
    expect(win.dataLayer).toBeUndefined()
  })
})

describe('gtag.js measurement', () => {
  it('queues js and config with send_page_view off, then loads the script once', () => {
    const { win, doc, scripts, gtagCalls } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.loadTag('G-LG83KEBPT2')).toBe(true)
    expect(gtagCalls[0][0]).toBe('js')
    expect(gtagCalls[1]).toEqual([
      'config',
      'G-LG83KEBPT2',
      { send_page_view: false },
    ])
    expect(scripts).toHaveLength(1)
    expect(scripts[0].async).toBe(true)
    expect(scripts[0].src).toBe(`${GTAG_SCRIPT_URL}G-LG83KEBPT2`)
    expect(scripts[0].attributes['data-gtag-id']).toBe('G-LG83KEBPT2')
    expect(gtm.loadTag('G-LG83KEBPT2')).toBe(false)
    expect(scripts).toHaveLength(1)
  })

  it('creates window.gtag pushing arguments into dataLayer when gtag is absent', () => {
    const { win, doc, scripts } = fakeDom(undefined, { withGtag: false })
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.loadTag('G-LG83KEBPT2')).toBe(true)
    expect(typeof win.gtag).toBe('function')
    expect(win.dataLayer).toHaveLength(2)
    expect(Array.from(win.dataLayer[0])[0]).toBe('js')
    expect(Array.from(win.dataLayer[1])).toEqual([
      'config',
      'G-LG83KEBPT2',
      { send_page_view: false },
    ])
    expect(scripts).toHaveLength(1)
  })

  it('loads nothing for an invalid or empty measurement ID', () => {
    const { win, doc, scripts, gtagCalls } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.loadTag('GTM-W5ZPTNPM')).toBe(false)
    expect(gtm.loadTag('')).toBe(false)
    expect(scripts).toHaveLength(0)
    expect(gtagCalls).toHaveLength(0)
  })
})

describe('per-screen tracking', () => {
  it('pushes the dataLayer entry and the GA4 event for a screen change', () => {
    const { win, doc, gtagCalls } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    gtm.loadTag('G-LG83KEBPT2')
    // The first home is the landing screen the container already reported.
    gtm.screen('home')
    gtm.screen('learn')
    expect(win.dataLayer.map((entry) => entry.screen_name)).toEqual(['home', 'learn'])
    expect(gtagCalls.at(-1)).toEqual([
      'event',
      'page_view',
      {
        screen_name: 'learn',
        page_title: '助詞學習 · マネの助詞工坊',
        page_location: 'https://example.com/study-mane-no-particle-workshop/#/learn',
      },
    ])
  })

  it('leaves the loading screen and the first home to the container', () => {
    const { win, doc, gtagCalls } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    gtm.loadTag('G-LG83KEBPT2')
    const before = gtagCalls.length
    gtm.screen('loading')
    gtm.screen('home')
    expect(gtagCalls).toHaveLength(before)
    expect(win.dataLayer.map((entry) => entry.screen_name)).toEqual(['loading', 'home'])
  })

  it('reports a later return to home', () => {
    const { win, doc, gtagCalls } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    gtm.loadTag('G-LG83KEBPT2')
    gtm.screen('home')
    gtm.screen('practice')
    gtm.screen('home')
    const last = gtagCalls.at(-1)
    expect(last[0]).toBe('event')
    expect(last[2]).toMatchObject({
      screen_name: 'home',
      page_location: 'https://example.com/study-mane-no-particle-workshop/#/home',
    })
  })

  it('reports a deep-linked particle screen immediately after loading', () => {
    const { win, doc, gtagCalls } = fakeDom(
      'https://example.com/study-mane-no-particle-workshop/?particle=ga',
    )
    const gtm = createGtm({ window: win, document: doc })
    gtm.load('GTM-W5ZPTNPM')
    gtm.loadTag('G-LG83KEBPT2')
    expect(gtm.screen('loading')).toBe(false)
    expect(gtm.screen('particle')).toBe(true)
    expect(gtagCalls.at(-1)).toEqual([
      'event',
      'page_view',
      {
        screen_name: 'particle',
        page_title: '助詞筆記 · マネの助詞工坊',
        page_location: 'https://example.com/study-mane-no-particle-workshop/?particle=ga#/particle',
      },
    ])
  })

  it('still pushes the dataLayer entry when no measurement ID loaded', () => {
    const { win, doc, gtagCalls } = fakeDom()
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.screen('learn')).toBe(false)
    expect(gtagCalls).toHaveLength(0)
    expect(win.dataLayer.at(-1).screen_name).toBe('learn')
  })

  it('survives a missing window', () => {
    const gtm = createGtm({ window: null, document: null })
    expect(gtm.load('GTM-W5ZPTNPM')).toBe(false)
    expect(gtm.loadTag('G-LG83KEBPT2')).toBe(false)
    expect(gtm.screen('home')).toBe(false)
  })
})

describe('local host guard', () => {
  for (const [label, href, hostname, protocol] of [
    ['localhost with hostname', 'http://localhost:5173/study-mane-no-particle-workshop/', 'localhost', 'http:'],
    ['localhost from href only', 'http://localhost:5173/study-mane-no-particle-workshop/', undefined, undefined],
    ['127.0.0.1 with hostname', 'http://127.0.0.1:5199/study-mane-no-particle-workshop/', '127.0.0.1', 'http:'],
    ['127.0.0.1 from href only', 'http://127.0.0.1:5199/study-mane-no-particle-workshop/', undefined, undefined],
    ['::1 with hostname', 'http://[::1]:5173/', '::1', 'http:'],
    ['[::1] with hostname', 'http://[::1]:5173/', '[::1]', 'http:'],
    ['[::1] from href only', 'http://[::1]:5173/', undefined, undefined],
    ['0.0.0.0 with hostname', 'http://0.0.0.0:5173/', '0.0.0.0', 'http:'],
    ['0.0.0.0 from href only', 'http://0.0.0.0:5173/', undefined, undefined],
    ['file:// with protocol', 'file:///project/dist/index.html', '', 'file:'],
    ['file:// from href only', 'file:///project/dist/index.html', undefined, undefined],
  ]) {
    it(`loads nothing and pushes nothing on ${label}`, () => {
      const { win, doc, scripts } = fakeDom(href, { hostname, protocol, withGtag: false })
      const gtm = createGtm({ window: win, document: doc })
      expect(gtm.load('GTM-W5ZPTNPM')).toBe(false)
      expect(gtm.loadTag('G-LG83KEBPT2')).toBe(false)
      expect(gtm.screen('loading')).toBe(false)
      expect(gtm.screen('home')).toBe(false)
      expect(gtm.screen('learn')).toBe(false)
      expect(scripts).toHaveLength(0)
      expect(win.dataLayer).toBeUndefined()
      expect(win.gtag).toBeUndefined()
    })
  }

  it('still skips calling a pre-existing gtag on local hosts and file://', () => {
    for (const [href, hostname, protocol] of [
      ['http://localhost:5173/study-mane-no-particle-workshop/', 'localhost', 'http:'],
      ['http://127.0.0.1:5199/study-mane-no-particle-workshop/', '127.0.0.1', 'http:'],
      ['http://[::1]:5173/', '[::1]', 'http:'],
      ['http://0.0.0.0:5173/', '0.0.0.0', 'http:'],
      ['file:///project/dist/index.html', '', 'file:'],
    ]) {
      const { win, doc, scripts, gtagCalls } = fakeDom(href, { hostname, protocol, withGtag: true })
      const gtm = createGtm({ window: win, document: doc })
      expect(gtm.load('GTM-W5ZPTNPM')).toBe(false)
      expect(gtm.loadTag('G-LG83KEBPT2')).toBe(false)
      expect(gtm.screen('home')).toBe(false)
      expect(gtm.screen('learn')).toBe(false)
      expect(scripts).toHaveLength(0)
      expect(win.dataLayer).toBeUndefined()
      expect(gtagCalls).toHaveLength(0)
    }
  })

  it('still loads on a production host whose query string mentions localhost', () => {
    const { win, doc, scripts, gtagCalls } = fakeDom(
      'https://manesec-web.github.io/study-mane-no-particle-workshop/?from=localhost',
      { hostname: 'manesec-web.github.io' },
    )
    const gtm = createGtm({ window: win, document: doc })
    expect(gtm.load('GTM-W5ZPTNPM')).toBe(true)
    expect(gtm.loadTag('G-LG83KEBPT2')).toBe(true)
    gtm.screen('home')
    expect(gtm.screen('learn')).toBe(true)
    expect(scripts).toHaveLength(2)
    expect(win.dataLayer.map((entry) => entry.screen_name).filter(Boolean)).toEqual(['home', 'learn'])
    expect(gtagCalls.at(-1)[0]).toBe('event')
  })
})
