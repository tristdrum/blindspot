import { expect, type Page, type Request } from '@playwright/test'
import { mock, supabase, test, userId } from './fixtures'

const email = 'sam@example.test'
const checkEmail = '/rest/v1/rpc/check_email_exists'

test('the landing page reveals the sign-up path with a mouse or touch', async ({ page, isMobile, baseURL, activity }) => {
  const lookups = await mock(page, checkEmail, false)
  const links = await mock(page, '/auth/v1/otp', {})
  const sdk: string[] = []
  page.on('request', request => {
    if (/\/assets\/supabase-[\w-]+\.js$/.test(request.url())) sdk.push(request.url())
  })
  await page.goto('/?via=wa-08')
  const action = page.getByRole('button', { name: 'find your blindspots' })
  await expect(action).toBeInViewport()
  // Playwright's default visibility check treats zero opacity as visible.
  const revealed = () => action.evaluate(link => link.checkVisibility({ checkOpacity: true }))
  expect(await revealed()).toBe(false)
  if (isMobile) await page.touchscreen.tap(60, 250)
  else await page.mouse.move(60, 250)
  await expect.poll(revealed).toBe(true)
  expect(sdk).toHaveLength(0)
  await action.click()
  await expect(page).toHaveURL('/auth')

  await page.locator('input[type=email]').fill(email)
  const nickname = page.getByPlaceholder('enter your nickname')
  await nickname.fill('Sam')
  await expect(nickname).toHaveValue('sam')
  expect(lookups[0].postDataJSON()).toEqual({ user_email: email })
  await page.getByRole('button', { name: 'send magic link' }).click()
  await expect(page.getByRole('heading', { name: 'magic link sent' })).toBeVisible()
  await expect(page.getByText(email)).toBeVisible()
  expect(links).toHaveLength(1)
  expect(links[0].postDataJSON()).toMatchObject({ email, data: { nickname: 'sam', is_first_time: true } })
  expect(new URL(links[0].url()).searchParams.get('redirect_to')).toBe(`${baseURL}/auth`)
  await page.getByRole('button', { name: 'back' }).click()
  await page.getByRole('button', { name: 'send magic link' }).click()
  await expect(page.getByRole('heading', { name: 'magic link sent' })).toBeVisible()
  expect(links).toHaveLength(2)
  const visitor = activity[0].postDataJSON().visitor
  await expect.poll(() => activity.map(request => request.postDataJSON())).toEqual([
    { event: 'page', source: 'wa-08', route: 'home', visitor },
    { event: 'page', source: 'wa-08', route: 'auth', visitor },
    { event: 'signup_requested', source: 'wa-08', route: 'auth', visitor },
  ])
})

async function openSignIn(page: Page) {
  await mock(page, checkEmail, true)
  await page.goto('/truth')
  await expect(page).toHaveURL('/auth')
  await page.locator('input[type=email]').fill(email)
  await expect(page.getByRole('button', { name: 'forgot password?' })).toBeVisible()
}

test('password recovery sends the correct return address', async ({ page, baseURL }) => {
  const resets = await mock(page, '/auth/v1/recover', {})
  await openSignIn(page)
  await page.getByRole('button', { name: 'forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'password reset email sent' })).toBeVisible()
  expect(resets).toHaveLength(1)
  expect(resets[0].postDataJSON()).toMatchObject({ email })
  expect(new URL(resets[0].url()).searchParams.get('redirect_to')).toBe(`${baseURL}/reset-password`)
  await page.getByRole('button', { name: 'back' }).click()
  await expect(page.locator('input[type=email]')).toHaveValue(email)
})

test('theme choice survives direct visits to about and reset password', async ({ page }) => {
  await page.goto('/about')
  await expect(page.getByRole('heading', { name: 'about blindspot' })).toBeVisible()
  await page.getByTitle('switch to light mode').click()
  await expect(page.locator('html')).toHaveClass(/\blight\b/)
  await page.goto('/reset-password')
  await expect(page.getByRole('heading', { name: 'reset password' })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/\blight\b/)
  await page.locator('input[type=password]').fill('short')
  await page.getByRole('button', { name: 'update password' }).click()
  await expect(page.getByText('password must be at least 6 characters')).toBeVisible()
})

const listPath = '/functions/v1/list-feedback'
const current = {
  id: 'ce259933-8466-48fe-a272-a602f967dc52',
  user_id: userId, content: 'thanks for listening', is_read: false, deliver_at: '2025-01-01T12:00:00Z',
  archived_at: null, deleted_at: null, is_favorite: false, is_ai_rewritten: false, email_sent: 'pending',
}
const archived = {
  ...current, id: '205fe838-abd7-4158-98ac-1106c774fe64',
  content: 'keep asking questions', is_read: true, archived_at: '2025-02-01T12:00:00Z',
}

async function signIn(page: Page) {
  const user = { id: userId, email, user_metadata: { nickname: 'sam', is_first_time: false } }
  const logins = await mock(page, '/auth/v1/token', {
    access_token: 'mock-access', refresh_token: 'mock-refresh', expires_in: 3600, token_type: 'bearer', user,
  })
  const logouts = await mock(page, '/auth/v1/logout', {})
  await mock(page, '/rest/v1/rpc/get_user_nickname', 'sam')
  await mock(page, '/rest/v1/user_preferences', {
    timezone: 'Africa/Johannesburg', email_notifications_enabled: true, notification_time: '07:00:00',
  })
  await mock(page, '/rest/v1/user_share_history', [])
  await openSignIn(page)
  await page.locator('input[type=password]').fill('offline-test-only')
  await page.getByRole('button', { name: 'sign in' }).click()
  await expect(page).toHaveURL('/truth')
  return { logins, logouts }
}

function expectSignedLists(requests: Request[], activeCount: number, archivedCount: number) {
  expect(requests).toHaveLength(activeCount + archivedCount)
  for (const request of requests) {
    expect(request.method()).toBe('POST')
    expect(request.headers().authorization === 'Bearer mock-access').toBe(true)
    expect(request.headers().apikey === 'blindspot-test-anon').toBe(true)
    expect(request.postDataJSON()).toEqual({ archived: expect.any(Boolean) })
  }
  expect(requests.filter(request => request.postDataJSON().archived)).toHaveLength(archivedCount)
}

test('sign in, view the personal link, manage feedback and sign out', async ({ page, baseURL, activity }) => {
  const reads: Request[] = []
  await page.route(supabase + listPath, route => {
    const request = route.request()
    reads.push(request)
    return route.fulfill({ json: { feedback: [request.postDataJSON().archived ? archived : current] } })
  })
  const { logins, logouts } = await signIn(page)
  const dashboard = page.getByRole('heading', { name: "sam's dashboard" })
  await expect(dashboard).toBeVisible()
  await page.goto('/auth')
  await expect(page).toHaveURL('/truth')
  await expect(dashboard).toBeVisible()
  expectSignedLists(reads, 2, 2)
  expect(logins).toHaveLength(1)
  expect(logins[0].postDataJSON()).toMatchObject({ email })
  await expect(page.locator('input[readonly]')).toHaveValue(`${baseURL}/love/${userId}`)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true })
  })
  await page.getByTitle('copy link', { exact: true }).click()
  await page.getByTitle('copy message', { exact: true }).click()
  await expect(page.getByText('message copied!')).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
    document.execCommand = () => false
  })
  await page.getByTitle('copy link', { exact: true }).click()
  await expect(page.getByText('failed to copy')).toBeVisible()
  const visitor = activity[0].postDataJSON().visitor
  const actions = activity.map(request => request.postDataJSON()).filter(data => data.event !== 'page')
  expect(actions).toEqual(['dashboard', 'dashboard', 'link_copied', 'link_copied'].map(event => ({
    event, source: 'direct', route: 'truth', visitor,
  })))
  expect(activity.every(request => !request.headers().authorization)).toBe(true)
  await expect(page.getByText(current.content)).toBeVisible()
  const updates = await mock(page, '/rest/v1/feedback', null, 204)
  const markRead = page.getByRole('button', { name: 'mark as read' })
  await markRead.click()
  await expect(markRead).toHaveCount(0)
  expect(updates).toHaveLength(1)
  expect(updates[0].method()).toBe('PATCH')
  expect(updates[0].postDataJSON()).toEqual({ is_read: true })
  expect(new URL(updates[0].url()).searchParams.get('id')).toBe(`eq.${current.id}`)

  const favorites = await mock(page, '/rest/v1/rpc/toggle_favorite', null, 204)
  await page.getByTitle('add to faves').first().click()
  await expect(page.getByTitle('remove from faves')).toBeVisible()
  await page.getByTitle('faves only').click()
  await expect(page.getByText(archived.content)).toHaveCount(0)
  await expect(page.getByText(current.content)).toBeVisible()
  expect(favorites[0].postDataJSON()).toEqual({ feedback_id: current.id })
  await page.getByTitle('faves only').click()
  await page.getByRole('button', { name: 'show archive (1)' }).click()
  await expect(page.getByRole('button', { name: 'hide archive' })).toBeVisible()
  await page.getByTitle('search', { exact: true }).click()
  await page.getByPlaceholder('search').fill('questions')
  await expect(page.getByText(current.content)).toHaveCount(0)
  await expect(page.getByText(archived.content)).toBeVisible()
  await page.getByRole('button').filter({ hasText: 'settings' }).click()
  await page.getByRole('button', { name: 'sign out' }).click()
  await expect(page).toHaveURL('/')
  expect(logouts).toHaveLength(1)
  await page.goto('/truth')
  await expect(page).toHaveURL('/auth')
})

test('archive, unarchive and delete refresh the signed lists and keep prior results on an outage', async ({ page }) => {
  let state: 'active' | 'archived' | 'deleted' = 'active'
  let unavailable = true
  const reads: Request[] = []
  await page.route(supabase + listPath, route => {
    const request = route.request()
    reads.push(request)
    const { archived: showArchive } = request.postDataJSON()
    if (unavailable && state === 'archived' && showArchive) {
      return route.fulfill({ status: 503, json: { error: 'unavailable' } })
    }
    const row = showArchive ? { ...current, archived_at: archived.archived_at } : current
    const matches = state === (showArchive ? 'archived' : 'active')
    return route.fulfill({ json: { feedback: matches ? [row] : [] } })
  })
  for (const [rpc, next] of [
    ['archive_feedback', 'archived'], ['unarchive_feedback', 'active'], ['soft_delete_feedback', 'deleted'],
  ] as const) {
    await page.route(`${supabase}/rest/v1/rpc/${rpc}`, route => {
      expect(route.request().postDataJSON()).toEqual({ feedback_id: current.id })
      state = next
      return route.fulfill({ status: 204 })
    })
  }

  await signIn(page)
  const archive = page.getByTitle('archive', { exact: true })
  const showArchive = page.getByRole('button', { name: 'show archive (1)' })
  await archive.click()
  await expect(page.getByText('failed', { exact: true })).toBeVisible()
  await expect(page.getByText(current.content)).toBeVisible()
  await expect(page.getByText('no feedback yet')).toHaveCount(0)
  unavailable = false
  await page.reload()
  await showArchive.click()
  await page.getByTitle('unarchive', { exact: true }).click()
  await archive.click()
  await page.getByTitle('delete', { exact: true }).click()
  await page.getByText('delete', { exact: true }).click()
  await expect(page.getByText('deleted', { exact: true })).toBeVisible()
  await expect(page.getByText(current.content)).toHaveCount(0)
  expectSignedLists(reads, 5, 6)
})

test('failed or malformed reads never appear as an empty inbox or fall back to the table', async ({ page }) => {
  const reads = await mock(page, listPath, { error: 'unavailable' }, 503)
  await signIn(page)
  const failure = page.getByRole('alert')
  const empty = page.getByText('no feedback yet')
  await expect(failure).toHaveText('failed to load feedback')
  await expect(empty).toHaveCount(0)
  expectSignedLists(reads, 1, 1)

  await mock(page, listPath, { feedback: [{ ...current, content: null }] })
  await page.reload()
  await expect(failure).toHaveText('failed to load feedback')
  await expect(empty).toHaveCount(0)

  await mock(page, listPath, { feedback: [] })
  await page.reload()
  await expect(empty).toBeVisible()
  await expect(failure).toHaveCount(0)
})

test('a fresh sign-in page defers the SDK until typing starts', async ({ page }) => {
  const sdk = /\/assets\/supabase-[\w-]+\.js$/
  const requests: string[] = []
  page.on('request', request => {
    if (sdk.test(request.url())) requests.push(request.url())
  })
  await page.goto('/auth')
  const input = page.locator('input[type=email]')
  await expect(input).toBeVisible()
  expect(requests).toHaveLength(0)
  await input.fill('s')
  await expect.poll(() => requests.length).toBe(1)
})

test('a signed-in writer sends no session, referrer or visitor identity with anonymous feedback', async ({ page, activity }) => {
  const lists = await mock(page, listPath, { feedback: [] })
  await signIn(page)
  await expect.poll(() => lists.length).toBe(2)
  expectSignedLists(lists, 1, 1)
  const lookups = await mock(page, '/rest/v1/rpc/get_user_nickname', 'alex')
  const reviews = await mock(page, '/functions/v1/review-feedback', {
    approved: true, category: 'approve', feedback: 'ready', approval: 'fixture-proof',
  })
  const sends = await mock(page, '/functions/v1/submit-feedback', { ok: true })
  const recipient = 'aee01cdd-cdbb-4350-b2bf-3149c14a2730'
  await page.goto('/love/' + recipient)
  const box = page.getByRole('textbox')
  await box.fill('You gave everyone a turn. Keep that up.')
  const prior = activity.length
  await page.getByRole('button', { name: 'review' }).click()
  await page.getByRole('button', { name: 'share feedback' }).click()
  await expect(box).toHaveValue('')
  expect(activity).toHaveLength(prior)
  for (const requests of [lookups, reviews, sends]) {
    expect(requests).toHaveLength(1)
    const headers = await requests[0].allHeaders()
    expect(headers.apikey).toBe('blindspot-test-anon')
    expect(headers).not.toHaveProperty('authorization')
    expect(headers).not.toHaveProperty('cookie')
    expect(headers).not.toHaveProperty('referer')
    expect(requests[0].postData()).not.toContain(userId)
    expect(requests[0].postData()).not.toContain(email)
    expect(requests[0].postData()).not.toContain('mock-access')
  }
})
