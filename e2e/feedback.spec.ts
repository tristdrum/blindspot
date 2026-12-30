import { expect, type Page } from '@playwright/test'
import { mock, supabase, test, userId } from './fixtures'

const reviewPath = '/functions/v1/review-feedback'
const feedbackPath = '/functions/v1/submit-feedback'
const draft = 'please pause to let others finish speaking.'
const approval = { approved: true, category: 'approve', feedback: 'kind and specific', approval: 'test-proof' }

async function openForm(page: Page) {
  const lookups = await mock(page, '/rest/v1/rpc/get_user_nickname', 'sam')
  await page.goto(`/love/${userId}`)
  await expect(page.getByRole('heading', { name: 'show truth in love to sam' })).toBeVisible()
  expect(lookups[0].postDataJSON()).toEqual({ user_id: userId })
  return page.getByRole('textbox')
}

test('review precedes sharing and each keyboard shortcut sends one request', async ({ page }) => {
  const reviews = await mock(page, reviewPath, approval)
  const submissions = await mock(page, feedbackPath, { ok: true })
  const input = await openForm(page)
  await input.fill('too short')
  await expect(page.getByRole('button', { name: 'review' })).toHaveCount(0)

  await input.fill(draft)
  await input.press('Control+Enter')
  await expect(page.getByText('approved for sharing')).toBeVisible()
  expect(reviews.map(request => request.postDataJSON())).toEqual([{ userId, content: draft }])
  expect(submissions).toHaveLength(0)

  await page.getByText('~ 1 week').click()
  await input.press('Control+Enter')
  await expect(page.getByText('shared', { exact: true })).toBeVisible()
  await expect(input).toHaveValue('')
  await expect(page.getByText('delivery timing')).toHaveCount(0)
  expect(reviews).toHaveLength(1)
  expect(submissions).toHaveLength(1)
  expect(submissions[0].method()).toBe('POST')
  expect(submissions[0].postDataJSON()).toEqual({
    userId, content: draft, delay: '1week', isAiRewritten: false, approval: 'test-proof',
  })
})

test('a rejected draft cannot be shared until a rewrite is accepted', async ({ page }) => {
  const rewrite = 'could you leave a little more room for others to speak?'
  await mock(page, reviewPath, {
    approved: false, category: 'reject', feedback: 'try a question', suggestedContent: rewrite,
    rewriteApproval: 'test-rewrite-proof',
  })
  const submissions = await mock(page, feedbackPath, { ok: true })
  const input = await openForm(page)
  await input.fill(draft)
  await page.getByRole('button', { name: 'review' }).click()
  await expect(page.getByText('needs improvement')).toBeVisible()
  const share = page.getByRole('button', { name: 'share feedback' })
  await expect(share).toHaveCount(0)

  const accept = page.getByRole('button', { name: 'use rewrite' })
  await accept.click()
  await expect(input).toHaveValue(rewrite)
  await page.getByRole('button', { name: 'undo' }).click()
  await expect(input).toHaveValue(draft)
  await expect(share).toHaveCount(0)
  expect(submissions).toHaveLength(0)
  await accept.click()
  await share.click()
  await expect(input).toHaveValue('')
  expect(submissions).toHaveLength(1)
  expect(submissions[0].postDataJSON()).toEqual({
    userId, content: rewrite, delay: 'immediate', isAiRewritten: true, approval: 'test-rewrite-proof',
  })
})

test('review failure preserves the draft and requires a successful retry', async ({ page }) => {
  await mock(page, reviewPath, { error: 'unavailable' }, 503)
  const input = await openForm(page)
  await input.fill(draft)
  const review = page.getByRole('button', { name: 'review' })
  await review.click()
  await expect(page.getByText('an error occurred')).toBeVisible()
  await expect(input).toHaveValue(draft)
  const share = page.getByRole('button', { name: 'share feedback' })
  await expect(share).toHaveCount(0)

  await mock(page, reviewPath, approval)
  await review.click()
  await expect(share).toBeVisible()
  await input.fill(draft + ' thanks!')
  await expect(share).toHaveCount(0)
  await expect(review).toBeVisible()
})

test('a late review cannot approve an edited draft', async ({ page }) => {
  const input = await openForm(page)
  const review = page.getByRole('button', { name: 'review' })
  const edited = 'please make more room for questions.'
  const nextReviews = await mock(page, reviewPath, approval)
  await page.route(supabase + reviewPath, async route => {
    // Change the text while the first request is still in flight.
    await input.fill(edited)
    await route.fulfill({ json: approval })
  }, { times: 1 })

  await input.fill(draft)
  await review.click()
  await expect(input).toHaveValue(edited)
  await expect(review).toBeEnabled()
  const share = page.getByRole('button', { name: 'share feedback' })
  await expect(share).toHaveCount(0)
  await review.click()
  await expect(share).toBeVisible()
  expect(nextReviews.map(request => request.postDataJSON())).toEqual([{ userId, content: edited }])
})

test('a missing recipient returns to the landing page', async ({ page }) => {
  await mock(page, '/rest/v1/rpc/get_user_nickname', null)
  await page.goto(`/love/${userId}`)
  await expect(page).toHaveURL('/')
  await expect(page.getByText('user not found')).toBeVisible()
})

test('an interrupted share retries with the same approval', async ({ page, activity }) => {
  const reviews = await mock(page, reviewPath, approval)
  const first = await mock(page, feedbackPath, { error: 'unavailable' }, 503)
  const input = await openForm(page)
  await input.fill(draft)
  await page.getByRole('button', { name: 'review' }).click()
  const share = page.getByRole('button', { name: 'share feedback' })
  await share.click()
  await expect(page.getByText('an error occurred')).toBeVisible()
  await expect(input).toHaveValue(draft)
  const next = await mock(page, feedbackPath, { ok: true })
  await share.click()
  await expect(input).toHaveValue('')
  expect(reviews).toHaveLength(1)
  expect(first[0].postDataJSON()).toEqual(next[0].postDataJSON())
  const visitor = activity[0].postDataJSON().visitor
  await expect.poll(() => activity.map(request => request.postDataJSON())).toEqual([
    { event: 'page', source: 'direct', route: 'love', visitor },
    { event: 'feedback_sent', source: 'direct', route: 'love', visitor },
  ])
})

test('an expired rewrite can be reviewed again as a new draft', async ({ page }) => {
  const rewrite = 'could you leave more room for others to speak?'
  await mock(page, reviewPath, {
    approved: false, category: 'reject', feedback: 'try a question',
    suggestedContent: rewrite, rewriteApproval: 'old-proof',
  })
  await mock(page, feedbackPath, { error: 'Review required' }, 400)
  const input = await openForm(page)
  await input.fill(draft)
  const review = page.getByRole('button', { name: 'review' })
  await review.click()
  await page.getByRole('button', { name: 'use rewrite' }).click()
  const share = page.getByRole('button', { name: 'share feedback' })
  await share.click()
  await expect(review).toBeVisible()
  await expect(input).toHaveValue(rewrite)
  await mock(page, reviewPath, approval)
  const sent = await mock(page, feedbackPath, { ok: true })
  await review.click()
  await share.click()
  await expect(input).toHaveValue('')
  expect(sent[0].postDataJSON()).toMatchObject({
    content: rewrite, isAiRewritten: false, approval: approval.approval,
  })
})
