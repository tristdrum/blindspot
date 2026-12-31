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
  await expect(page.getByText('approved for sharing')).toBeVisible()
  await expect(page.getByText('using the rewrite. it’s ready to share.')).toBeVisible()
  await expect(page.getByText('needs improvement')).toHaveCount(0)
  await expect(page.getByText('try a question')).toHaveCount(0)
  await expect(accept).toHaveCount(0)
  await expect(share).toBeVisible()

  await page.getByRole('button', { name: 'undo' }).click()
  await expect(input).toHaveValue(draft)
  await expect(page.getByText('needs improvement')).toBeVisible()
  await expect(page.getByText('try a question')).toBeVisible()
  await expect(page.getByText('approved for sharing')).toHaveCount(0)
  await expect(accept).toBeVisible()
  await expect(share).toHaveCount(0)
  expect(submissions).toHaveLength(0)

  await accept.click()
  await expect(page.getByText('approved for sharing')).toBeVisible()
  await expect(page.getByText('needs improvement')).toHaveCount(0)
  await share.click()
  await expect(input).toHaveValue('')
  expect(submissions).toHaveLength(1)
  expect(submissions[0].postDataJSON()).toEqual({
    userId, content: rewrite, delay: 'immediate', isAiRewritten: true, approval: 'test-rewrite-proof',
  })
})

test('an elaborate rewrite clears stale suggestion copy and undo restores original sharing', async ({ page }) => {
  const compliment = 'you are really funny and kind'
  const rewrite = 'you are really funny and kind, and you lift the room.'
  await mock(page, reviewPath, {
    approved: true, category: 'elaborate',
    feedback: 'that’s kind feedback. a specific example would help them see what you see.',
    suggestedContent: rewrite, approval: 'orig-proof', rewriteApproval: 'rewrite-proof',
  })
  const submissions = await mock(page, feedbackPath, { ok: true })
  const input = await openForm(page)
  await input.fill(compliment)
  await page.getByRole('button', { name: 'review' }).click()
  await expect(page.getByText('suggestion', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'use rewrite' }).click()
  await expect(input).toHaveValue(rewrite)
  await expect(page.getByText('approved for sharing')).toBeVisible()
  await expect(page.getByText('using the rewrite. it’s ready to share.')).toBeVisible()
  await expect(page.getByText('suggestion', { exact: true })).toHaveCount(0)
  await expect(page.getByText('a specific example')).toHaveCount(0)

  // Manually restoring the cached original draft restores the original elaborate review and clears undo.
  await input.fill(compliment)
  await expect(page.getByText('suggestion', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'undo' })).toHaveCount(0)

  // Accepting again then undoing restores the original review and submits the original proof.
  await page.getByRole('button', { name: 'use rewrite' }).click()
  await page.getByRole('button', { name: 'undo' }).click()
  await expect(input).toHaveValue(compliment)
  await expect(page.getByText('suggestion', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'use rewrite' })).toBeVisible()
  await page.getByRole('button', { name: 'share feedback' }).click()
  await expect(input).toHaveValue('')
  expect(submissions).toHaveLength(1)
  expect(submissions[0].postDataJSON()).toEqual({
    userId, content: compliment, delay: 'immediate', isAiRewritten: false, approval: 'orig-proof',
  })
})

test('editing an accepted rewrite requires fresh review and clears stale undo', async ({ page }) => {
  const rewrite = 'could you leave a little more room for others to speak?'
  const edited = 'could you leave a little more room for others to speak in standups?'
  await mock(page, reviewPath, {
    approved: false, category: 'reject', feedback: 'try a question',
    suggestedContent: rewrite, rewriteApproval: 'test-rewrite-proof',
  })
  const input = await openForm(page)
  await input.fill(draft)
  const review = page.getByRole('button', { name: 'review' })
  const share = page.getByRole('button', { name: 'share feedback' })
  const undo = page.getByRole('button', { name: 'undo' })

  await review.click()
  await page.getByRole('button', { name: 'use rewrite' }).click()
  await expect(page.getByText('approved for sharing')).toBeVisible()

  // Editing clears approval and shows review again while undo still recovers the original draft.
  await input.fill(edited)
  await expect(page.getByText('approved for sharing')).toHaveCount(0)
  await expect(share).toHaveCount(0)
  await expect(review).toBeVisible()
  await undo.click()
  await expect(input).toHaveValue(draft)
  await expect(page.getByText('needs improvement')).toBeVisible()

  // Re-accepting, editing, and completing a new review clears undo and submits as non-rewritten.
  await page.getByRole('button', { name: 'use rewrite' }).click()
  await input.fill(edited)
  await mock(page, reviewPath, approval)
  const submissions = await mock(page, feedbackPath, { ok: true })
  await review.click()
  await expect(page.getByText('approved for sharing')).toBeVisible()
  await expect(page.getByText('kind and specific')).toBeVisible()
  await expect(undo).toHaveCount(0)

  await share.click()
  await expect(input).toHaveValue('')
  expect(submissions[0].postDataJSON()).toEqual({
    userId, content: edited, delay: 'immediate', isAiRewritten: false, approval: approval.approval,
  })
})

test('accepted rewrite retries transient submit errors and disables undo while in flight', async ({ page }) => {
  const rewrite = 'could you leave a little more room for others to speak?'
  await mock(page, reviewPath, {
    approved: false, category: 'reject', feedback: 'try a question',
    suggestedContent: rewrite, rewriteApproval: 'test-rewrite-proof',
  })
  const input = await openForm(page)
  await input.fill(draft)
  await page.getByRole('button', { name: 'review' }).click()
  await page.getByRole('button', { name: 'use rewrite' }).click()

  let releaseSubmit!: () => void
  const inFlight = new Promise<void>(resolve => { releaseSubmit = resolve })
  await page.route(supabase + feedbackPath, async route => {
    await inFlight
    await route.fulfill({ status: 503, json: { error: 'unavailable' } })
  }, { times: 1 })

  const share = page.getByRole('button', { name: 'share feedback' })
  const undo = page.getByRole('button', { name: 'undo' })
  await share.click()
  await expect(undo).toBeDisabled()
  releaseSubmit()

  await expect(page.getByText('an error occurred')).toBeVisible()
  await expect(undo).toBeEnabled()
  await expect(page.getByText('approved for sharing')).toBeVisible()
  await expect(page.getByText('needs improvement')).toHaveCount(0)

  const retries = await mock(page, feedbackPath, { ok: true })
  await share.click()
  await expect(input).toHaveValue('')
  expect(retries[0].postDataJSON()).toEqual({
    userId, content: rewrite, delay: 'immediate', isAiRewritten: true, approval: 'test-rewrite-proof',
  })
})

test('elaborate disables use rewrite during share and late review cannot approve an edited rewrite', async ({ page }) => {
  const compliment = 'you are really funny and kind'
  const rewrite = 'you are really funny and kind, and you lift the room.'
  const edited = 'you are really funny and kind in meetings every week.'
  const furtherEdited = 'you are really funny and kind in meetings, which keeps everyone calm.'
  await mock(page, reviewPath, {
    approved: true, category: 'elaborate',
    feedback: 'that’s kind feedback. a specific example would help them see what you see.',
    suggestedContent: rewrite, approval: 'orig-proof', rewriteApproval: 'rewrite-proof',
  })
  const input = await openForm(page)
  await input.fill(compliment)
  const review = page.getByRole('button', { name: 'review' })
  const share = page.getByRole('button', { name: 'share feedback' })
  await review.click()
  const accept = page.getByRole('button', { name: 'use rewrite' })

  let releaseSubmit!: () => void
  const submitGate = new Promise<void>(resolve => { releaseSubmit = resolve })
  await page.route(supabase + feedbackPath, async route => {
    await submitGate
    await route.fulfill({ status: 503, json: { error: 'unavailable' } })
  }, { times: 1 })
  await share.click()
  await expect(accept).toBeDisabled()
  releaseSubmit()
  await expect(page.getByText('an error occurred')).toBeVisible()
  await expect(accept).toBeEnabled()

  await accept.click()
  await input.fill(edited)
  await page.route(supabase + reviewPath, async route => {
    await input.fill(furtherEdited)
    await route.fulfill({ json: approval })
  }, { times: 1 })
  await review.click()
  await expect(input).toHaveValue(furtherEdited)
  await expect(review).toBeEnabled()
  await expect(share).toHaveCount(0)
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
  expect(activity).toHaveLength(0)
  expect(await page.evaluate(() => [
    'vaq' in window, 'siq' in window, 'blindspot-visitor' in localStorage,
  ])).toEqual([false, false, false])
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
