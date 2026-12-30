import { inject } from '@vercel/analytics'
import { injectSpeedInsights } from '@vercel/speed-insights'
import { supabaseAnonKey, supabaseUrl } from './supabase-config'

const routes = {
  '/': 'home', '/auth': 'auth', '/about': 'about', '/truth': 'truth',
  '/reset-password': 'reset', '/other': 'other',
} as const
type Route = typeof routes[keyof typeof routes]
const actions = {
  signup_requested: 'auth', dashboard: 'truth', link_copied: 'truth',
} as const

// React Router accepts encoded and mixed-case paths. Never measure feedback pages.
function publicPath(pathname: string): keyof typeof routes | null {
  try {
    const path = decodeURIComponent(pathname).toLowerCase().replace(/\/+$/, '') || '/'
    if (path === '/love' || path.startsWith('/love/')) return null
    return path in routes ? path as keyof typeof routes : '/other'
  } catch {
    return null
  }
}

function enabled() {
  if (!import.meta.env.PROD || !publicPath(location.pathname) || navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)) return false
  if (location.origin === 'https://blindspot.test' && supabaseUrl === 'https://blindspot-test.supabase.co') return true
  return /^https:\/\/(www\.)?blindspot\.ltd$/.test(location.origin) &&
    !navigator.webdriver && !/headless|bot\b|crawler|spider|lighthouse/i.test(navigator.userAgent)
}

function beforeSend<T extends string>({ type, url, route }: { type: T; url: string; route?: string }) {
  if (!enabled()) return null
  // A delayed vital can refer to a feedback page even after navigating away.
  try {
    const path = publicPath(new URL(url, location.origin).pathname)
    if (!path || (route && !publicPath(new URL(route, location.origin).pathname))) return null
    return { type, url: location.origin + path }
  } catch {
    return null
  }
}

let started = false
function startInsights() {
  try {
    if (started || !enabled()) return
    started = true
    // Analytics reads document.referrer separately, outside beforeSend.
    if (!document.referrer || document.referrer === new URL(document.referrer).origin + '/') {
      inject({ beforeSend })
    }
    injectSpeedInsights({ beforeSend })
  } catch {
    // A blocked analytics script must never interrupt rendering.
  }
}

// Only ever write an allowlisted marker or a random daily ID. No auth or form data.
function storage(area: 'localStorage' | 'sessionStorage', key: string) {
  let fallback: string | undefined
  return {
    read() {
      try {
        return fallback ?? window[area].getItem(key) ?? ''
      } catch {
        return ''
      }
    },
    write(value: string) {
      try {
        if (value) window[area].setItem(key, value)
        else window[area].removeItem(key)
        fallback = undefined
      } catch {
        fallback = value
      }
    },
  }
}

const daily = storage('localStorage', 'blindspot-visitor')
const campaign = storage('sessionStorage', 'blindspot-campaign')
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const marker = /^(wa-0[1-8]|slack-all|slack-marketing)$/

function visitorId(now: number) {
  // SAST is UTC+2 year round.
  const day = String(Math.floor((now + 2 * 3600000) / 86400000))
  const [previous, id] = daily.read().split(':')
  if (previous === day && uuid.test(id)) return id
  const next = crypto.randomUUID()
  daily.write(`${day}:${next}`)
  return next
}

function attribution(route: Route, search: string, now: number) {
  const tags = new URLSearchParams(search).getAll('via')
  if (route === 'other') {
    campaign.write('')
    return 'direct'
  }
  if (tags.length) {
    const valid = tags.length === 1 && marker.test(tags[0])
    campaign.write(valid ? `${now}:${tags[0]}` : '')
    return valid ? tags[0] : 'direct'
  }
  const [start, label] = campaign.read().split(':')
  const age = now - Number(start)
  if (age >= 0 && age < 30 * 60000 && marker.test(label)) return label
  if (start) campaign.write('')
  return 'direct'
}

async function send(event: 'page' | keyof typeof actions, route: Route, search = '') {
  if (!enabled()) return
  const now = Date.now()
  const source = attribution(route, search, now)
  const visitor = visitorId(now)
  await fetch(`${supabaseUrl}/functions/v1/activity`, {
    method: 'POST', keepalive: true, referrerPolicy: 'no-referrer', credentials: 'omit',
    headers: { apikey: supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, source, route, visitor }),
  })
}

export function recordPage(pathname: string, search: string) {
  const path = publicPath(pathname)
  if (!path) {
    campaign.write('')
    return
  }
  startInsights()
  void send('page', routes[path], search).catch(() => {})
}

export function recordAction(event: keyof typeof actions) {
  void send(event, actions[event]).catch(() => {})
}
