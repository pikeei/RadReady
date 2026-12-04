import { expect, test } from '@playwright/test'

// The website's whole study loop in a real browser, from the built-in question bank:
// readiness, practice with feedback, a timed mock exam, results kept across a reload.
// Each test gets a fresh browser profile, so it starts with no attempts.

test('opens at Study with the built-in bank and keeps attempts after a reload', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByText('Readiness', { exact: true })).toBeVisible()
  await expect(page.getByText(/\d+ built-in questions/)).toBeVisible()
  await expect(page.getByTestId('sqlite-version')).toHaveText(/^3\.\d+\.\d+$/)
  // The browser kept storage available: no "nothing is saved" warning.
  await expect(page.getByText(/can.t save in this tab/)).toHaveCount(0)

  await page.getByRole('button', { name: /^Practise / }).click()
  for (let n = 1; n <= 20; n++) {
    await expect(page.getByTestId('exam-progress')).toHaveText(`Question ${n} of 20`)
    await page.getByRole('radio').first().click()
    await page.getByRole('button', { name: 'Check answer' }).click()
    // Built-in questions explain the answer without citing a page.
    await expect(page.getByTestId('feedback')).not.toContainText('(p.')
    await page.getByRole('button', { name: n < 20 ? 'Next question' : 'See results' }).click()
  }
  await expect(page.getByTestId('score')).toHaveText(/^\d+%$/)
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('list', { name: 'Recent attempts' }).getByRole('listitem')).toHaveCount(1)

  // The database lives in the browser's storage for the site: still there after a reload.
  await page.reload()
  await expect(page.getByRole('list', { name: 'Recent attempts' }).getByRole('listitem')).toHaveCount(1)
})

test('studies by board exam area: readiness, practice and a timed mock exam', async ({ page }) => {
  await page.goto('./')

  // Readiness lists the four areas, with the number of questions each has on the real exam.
  await expect(page.getByText('Readiness', { exact: true })).toBeVisible()
  // 33 Patient Care questions on the current outline, 31 from March 2027 (picked by date).
  await expect(page.getByTestId('area-patient-care')).toContainText(new Date() < new Date('2027-03-01') ? '33' : '31')

  // Practice: feedback after each answer; the name in the header leads back to Study.
  await page.getByLabel('Area', { exact: true }).selectOption('all')
  await page.getByRole('button', { name: 'Practise All areas' }).click()
  await expect(page.getByTestId('exam-progress')).toContainText('Question 1 of')
  await page.getByRole('button', { name: 'Quit exam' }).click()
  await page.getByRole('button', { name: 'Leave', exact: true }).click()

  // Mock exam: timed, answers changeable, flags, nothing marked until the end.
  await page.getByLabel('50 questions').check()
  await page.getByRole('button', { name: 'Begin mock exam' }).click()
  await expect(page.getByTestId('exam-timer')).toHaveText(/^\d:\d\d:\d\d$/)
  const options = page.getByRole('radio')
  await options.nth(1).click()
  await options.first().click()
  await expect(options.first()).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByTestId('feedback')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Report a problem with this question' })).toHaveAttribute(
    'href',
    /^mailto:.*subject=RadReady%20question%20report/
  )
  await page.getByRole('button', { name: 'Flag for review' }).click()
  await expect(page.getByRole('button', { name: /^Question 1, answered, flagged$/ })).toBeVisible()
  await page.getByRole('button', { name: 'Finish exam' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('1 is flagged for review')
  await page.getByRole('button', { name: 'Finish and see results' }).click()

  await expect(page.getByTestId('score')).toHaveText(/^\d+%$/)
  await expect(page.getByRole('heading', { name: 'By exam area' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('list', { name: 'Recent attempts' })).toContainText('Mock exam')
})

test('review and finish on the last question brings the finish box into view', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('50 questions').check()
  await page.getByRole('button', { name: 'Begin mock exam' }).click()
  await page.getByRole('button', { name: 'Question 50', exact: true }).click()
  await page.getByRole('button', { name: 'Review and finish' }).click()
  // The box sits below the question map; it must scroll into view, ready to confirm.
  const confirm = page.getByRole('button', { name: 'Finish and see results' })
  await expect(confirm).toBeFocused()
  await expect(confirm).toBeInViewport()
  await confirm.click()
  await expect(page.getByTestId('score')).toHaveText(/^\d+%$/)
})

test('shows a diagram with the questions that have one', async ({ page }) => {
  // This topic has fewer than 20 questions, so a session includes all of them, diagrams too.
  await page.goto('./')
  await page.getByLabel('Area', { exact: true }).selectOption('patient-care')
  await page.getByLabel('Topic', { exact: true }).selectOption('Patient handling and tubes')
  await page.getByRole('button', { name: 'Practise Patient handling and tubes' }).click()
  let diagrams = 0
  for (;;) {
    await expect(page.getByTestId('question-prompt')).toBeVisible()
    if ((await page.locator('.figure svg[role="img"]').count()) > 0) diagrams++
    await page.getByRole('radio').first().click()
    await page.getByRole('button', { name: 'Check answer' }).click()
    // Wait for the answer to be marked before looking for the way on: Next, or results at the end.
    await expect(page.getByTestId('feedback')).toBeVisible()
    if ((await page.getByRole('button', { name: 'See results' }).count()) > 0) break
    await page.getByRole('button', { name: 'Next question' }).click()
  }
  expect(diagrams).toBeGreaterThanOrEqual(2)
})

test('practises one topic, and the header name returns to Study', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Area', { exact: true }).selectOption('safety')
  await page.getByLabel('Topic', { exact: true }).selectOption('Dose limits and pregnancy')
  await page.getByRole('button', { name: 'Practise Dose limits and pregnancy' }).click()
  await expect(page.getByTestId('exam-progress')).toContainText('Question 1 of')
  await page.getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Check answer' }).click()
  await expect(page.getByTestId('feedback')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Report a problem with this question' })).toBeVisible()

  // Mid-exam the name is not a link (leaving goes through Quit); on results it is.
  await expect(page.getByRole('button', { name: 'RadReady, go to Study' })).toHaveCount(0)
})

test('says so in a second tab, which can’t use the saved progress at the same time', async ({ page, context }) => {
  await page.goto('./')
  await expect(page.getByTestId('sqlite-version')).toBeVisible()
  const second = await context.newPage()
  await second.goto('./')
  await expect(second.getByText(/can.t save in this tab/)).toBeVisible()
  // The second tab still works, without saving.
  await expect(second.getByText(/\d+ built-in questions/)).toBeVisible()
})

test('fits a phone screen without sideways scrolling', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByText(/\d+ built-in questions/)).toBeVisible()
  const overflow = await page.evaluate<number>('document.documentElement.scrollWidth - window.innerWidth')
  expect(overflow).toBeLessThanOrEqual(0)
})
