import { expect, type Page, type Request } from '@playwright/test'
import { mock, supabase, test, userId } from './fixtures'

const uuid = expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
const bodies = (requests: Request[]) => requests.map(request => request.postDataJSON())

test('counts each navigation once, expires the campaign and changes visitors at SAST midnight', async ({ page, activity }) => {
  await page.clock.setFixedTime(new Date('2026-12-30T21:59:00Z'))
  await page.goto('/?via=wa-01')
  await page.locator('a[href="/about"]').click()
  await expect(page.getByRole('heading', { name: 'about blindspot' })).toBeVisible()
  await page.goBack()
  await expect.poll(() => activity.length).toBe(3)
  const first = bodies(activity)[0].visitor
  expect(first).toEqual(uuid)
  expect(bodies(activity)).toEqual(['home', 'about', 'home'].map(route => ({
    event: 'page', source: 'wa-01', route, visitor: first,
  })))

  await page.clock.setFixedTime(new Date('2026-12-30T22:00:00Z'))
  await page.goto('/auth?via=slack-marketing')
  await expect.poll(() => activity.length).toBe(4)
  const next = bodies(activity)[3].visitor
  expect(next).toEqual(uuid)
  expect(next).not.toBe(first)
  await page.clock.setFixedTime(new Date('2026-12-30T22:30:00Z'))
  await page.goto('/about')
  await expect.poll(() => bodies(activity).slice(3)).toEqual([
    { event: 'page', source: 'slack-marketing', route: 'auth', visitor: next },
    { event: 'page', source: 'direct', route: 'about', visitor: next },
  ])
})

// The offline fixture serves empty scripts. Exercise both actual queued middleware functions.
async function vercelEvents(page: Page) {
  return page.evaluate(() => {
    type Filter = (event: { type: string; url: string; route?: string }) => unknown
    const queues = window as Window & { vaq?: [string, Filter][]; siq?: [string, Filter][] }
    return [queues.vaq ?? [], queues.siq ?? []].map((queue, index) => {
      const [, filter] = queue.find(([name]) => name === 'beforeSend')!
      const type = index === 0 ? 'pageview' : 'vital'
      return [
        filter({ type, url: '/auth?code=private#private' }),
        filter({ type, url: '/unknown/private' }),
        filter({ type, url: '/love' }),
        filter({ type, url: '/love/private?via=wa-02' }),
        filter({ type, url: '/%6cOVe/private' }),
        filter({ type, url: '/', route: '/love/private' }),
      ]
    })
  })
}

test('feedback pages clear attribution, never touch a visitor ID and stop both providers', async ({ page, activity, baseURL }) => {
  await mock(page, '/rest/v1/rpc/get_user_nickname', 'sam')
  await page.addInitScript(() => {
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      const original = Storage.prototype[method]
      Storage.prototype[method] = function (this: Storage, key: string, ...args: string[]) {
        if (key === 'blindspot-visitor' && location.pathname.startsWith('/love')) {
          document.documentElement.dataset.visitorAccess = method
        }
        return Reflect.apply(original, this, [key, ...args])
      }
    }
  })
  const scripts: Request[] = []
  page.on('request', request => {
    if (request.url().includes('/_vercel/')) scripts.push(request)
  })
  await page.goto('/?via=slack-all')
  await expect.poll(() => activity.length).toBe(1)
  await expect.poll(() => scripts.length).toBe(2)
  await page.goto(`/love/${userId}?via=wa-01&other=private#private`)
  const heading = page.getByRole('heading', { name: 'show truth in love to sam' })
  await expect(heading).toBeVisible()
  expect(activity).toHaveLength(1)
  expect(scripts).toHaveLength(2)
  expect(await page.evaluate(() => [
    'vaq' in window, 'siq' in window, 'blindspot-campaign' in sessionStorage,
  ])).toEqual([false, false, false])
  await page.locator('a[href="/"]').click()
  await expect.poll(() => activity.length).toBe(2)
  await expect.poll(() => scripts.length).toBe(4)
  expect(await vercelEvents(page)).toEqual(['pageview', 'vital'].map(type => [
    { type, url: baseURL + '/auth' }, { type, url: baseURL + '/other' }, null, null, null, null,
  ]))

  // Same document, now with the scripts already loaded.
  await page.goBack()
  await expect(heading).toBeVisible()
  expect(await vercelEvents(page)).toEqual([Array(6).fill(null), Array(6).fill(null)])
  expect(await page.evaluate(() => document.documentElement.dataset.visitorAccess)).toBeUndefined()
  expect(activity).toHaveLength(2)
  await page.goForward()
  await expect.poll(() => activity.length).toBe(3)
  expect(scripts).toHaveLength(4)
  expect(scripts.every(request => !request.headers().referer)).toBe(true)

  // A bare feedback URL redirects to home. Only that destination is public.
  await page.goto('/love?via=wa-02')
  await expect(page).toHaveURL('/')
  await expect.poll(() => activity.length).toBe(4)
  expect(await page.evaluate(() => document.documentElement.dataset.visitorAccess)).toBeUndefined()
  await page.goto('/auth?code=private&via=unrecognised#private', { referer: `${baseURL}/love/${userId}` })
  await expect(page.locator('input[type=email]')).toBeVisible()
  expect(await page.evaluate(() => 'vaq' in window)).toBe(false)
  const visitor = bodies(activity)[0].visitor
  await expect.poll(() => bodies(activity)).toEqual([
    { event: 'page', source: 'slack-all', route: 'home', visitor },
    { event: 'page', source: 'direct', route: 'home', visitor },
    { event: 'page', source: 'direct', route: 'home', visitor },
    { event: 'page', source: 'direct', route: 'home', visitor },
    { event: 'page', source: 'direct', route: 'auth', visitor },
  ])
  for (const request of activity) {
    expect(request.url()).toBe(supabase + '/functions/v1/activity')
    expect(request.method()).toBe('POST')
    const headers = await request.allHeaders()
    expect(headers).toMatchObject({ apikey: 'blindspot-test-anon', 'content-type': 'application/json' })
    expect(headers).not.toHaveProperty('authorization')
    expect(headers).not.toHaveProperty('referer')
    expect(headers).not.toHaveProperty('cookie')
  }
})

for (const signal of ['globalPrivacyControl', 'doNotTrack']) {
  test(`${signal} disables both providers before storage or network activity`, async ({ page, activity }) => {
    await page.addInitScript(name => {
      Object.defineProperty(navigator, name, { value: name === 'doNotTrack' ? '1' : true })
    }, signal)
    await page.goto('/?via=wa-01')
    await page.locator('a[href="/about"]').click()
    await expect(page.getByRole('heading', { name: 'about blindspot' })).toBeVisible()
    expect(activity).toHaveLength(0)
    expect(await page.evaluate(() => [
      'vaq' in window, 'siq' in window, 'blindspot-visitor' in localStorage, 'blindspot-campaign' in sessionStorage,
    ])).toEqual([false, false, false, false])
  })
}

test.describe('automation outside the mock origin', () => {
  // The same offline route fixture serves dist even for this URL.
  test.use({ baseURL: 'https://www.blindspot.ltd' })
  test('a browser controlled by Playwright produces no activity', async ({ page, activity }) => {
    await page.goto('/?via=slack-all')
    await page.locator('a[href="/about"]').click()
    await expect(page.getByRole('heading', { name: 'about blindspot' })).toBeVisible()
    expect(activity).toHaveLength(0)
    expect(await page.evaluate(() => 'vaq' in window || 'siq' in window)).toBe(false)
  })
})

test('blocked scripts, storage restrictions and a failed activity request leave navigation usable', async ({ page, activity }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'va', { value: () => { throw new Error('blocked') } })
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'blindspot-visitor' || key === 'blindspot-campaign') throw new Error('blocked')
      set.call(this, key, value)
    }
  })
  await page.route(supabase + '/functions/v1/activity', route => route.abort(), { times: 1 })
  await page.goto('/?via=wa-04')
  await page.locator('a[href="/about"]').click()
  await expect(page.getByRole('heading', { name: 'about blindspot' })).toBeVisible()
  await page.locator('a[href="/"]').click()
  await expect.poll(() => activity.length).toBe(2)
  const visitor = bodies(activity)[0].visitor
  expect(visitor).toEqual(uuid)
  expect(bodies(activity)).toEqual(['about', 'home'].map(route => ({
    event: 'page', source: 'wa-04', route, visitor,
  })))
})

test('only a successful new signup request counts, excluding sign-in and unknown addresses', async ({ page, activity }) => {
  const lookup = '/rest/v1/rpc/check_email_exists'
  await mock(page, lookup, true)
  await mock(page, '/auth/v1/otp', {})
  await page.goto('/auth')
  const email = page.locator('input[type=email]')
  const magic = page.getByRole('button', { name: 'send magic link' })
  const back = page.getByRole('button', { name: 'back' })
  await email.fill('existing@example.test')
  await magic.click()
  await back.click()

  await mock(page, lookup, {}, 503)
  await email.fill('unknown@example.test')
  await page.getByPlaceholder('enter your nickname').fill('sam')
  await magic.click()
  await back.click()

  await mock(page, lookup, false)
  await mock(page, '/auth/v1/signup', { message: 'try again' }, 400)
  await email.fill('new@example.test')
  await page.getByPlaceholder('enter your nickname').fill('sam')
  await page.locator('input[type=password]').fill('offline-test-only')
  const create = page.getByRole('button', { name: 'create account' })
  await create.click()
  await expect(page.getByText('try again')).toBeVisible()
  expect(activity).toHaveLength(1)
  await mock(page, '/auth/v1/signup', { id: userId, identities: [{}] })
  await create.click()
  await expect.poll(() => bodies(activity)).toEqual([
    { event: 'page', route: 'auth', source: 'direct', visitor: uuid },
    { event: 'signup_requested', route: 'auth', source: 'direct', visitor: uuid },
  ])
})
