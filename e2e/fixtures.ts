import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test as base, type Page, type Request } from '@playwright/test'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
export const supabase = 'https://blindspot-test.supabase.co'
export const userId = 'a728ac20-1355-4951-98e8-27af2081c62c'

// Run the actual production bundle, including deep links, without a server.
// Treat every unmocked API or external request as a test failure.
export const test = base.extend<{ activity: Request[] }>({
  activity: [async ({ page }, run) => {
    await run(await mock(page, '/functions/v1/activity', null, 204))
  }, { auto: true }],
  page: async ({ page, context, baseURL }, run) => {
    if (!existsSync(join(dist, 'index.html'))) throw new Error('build dist before running browser tests')
    const errors: string[] = []
    context.on('weberror', error => errors.push(error.error().message))
    await context.route('**/*', route => {
      const request = route.request()
      const { origin, pathname } = new URL(request.url())
      if (origin === baseURL) {
        if (pathname.startsWith('/_vercel/')) {
          return route.fulfill({ contentType: 'application/javascript', body: '' })
        }
        const path = join(dist, request.isNavigationRequest() ? 'index.html' : pathname)
        if (existsSync(path)) return route.fulfill({ path })
      }
      errors.push(`unhandled request: ${request.method()} ${origin}${pathname}`)
      return route.abort()
    })
    await run(page)
    expect(errors).toEqual([])
  },
})

export async function mock(page: Page, path: string, json: unknown, status = 200) {
  const requests: Request[] = []
  await page.route(url => url.origin === supabase && url.pathname === path, route => {
    requests.push(route.request())
    return route.fulfill(status === 204 ? { status } : { status, json })
  })
  return requests
}
