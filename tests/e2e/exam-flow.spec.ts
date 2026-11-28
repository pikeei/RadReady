import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'

import { launchApp } from './launch-app'

// The whole study loop in the real app, from the built-in question bank: practise,
// get feedback on each answer, see results, find the attempt under Recent.

let app: ElectronApplication
let page: Page
let workDir: string

test.beforeAll(async () => {
  workDir = mkdtempSync(join(tmpdir(), 'ahral-e2e-flow-'))
  app = await launchApp(join(workDir, 'user-data'))
  page = await app.firstWindow()
})

test.afterAll(async () => {
  await app?.close()
  rmSync(workDir, { recursive: true, force: true, maxRetries: 5 })
})

test.describe.configure({ mode: 'serial' })

test('opens at Study with the built-in bank', async () => {
  await expect(page.getByText(/\d+ built-in questions/)).toBeVisible()
  await expect(page.getByTestId('area-safety')).toBeVisible()
})

test('practises an area with feedback after each answer', async () => {
  await page.getByLabel('Area', { exact: true }).selectOption('image-production')
  await page.getByRole('button', { name: 'Practise Image Production' }).click()
  await expect(page.getByTestId('exam-progress')).toHaveText('Question 1 of 20')

  for (let n = 1; n <= 20; n++) {
    const options = page.getByRole('radio')
    await options.first().click()
    await page.getByRole('button', { name: 'Check answer' }).click()
    const feedback = page.getByTestId('feedback')
    await expect(feedback).toBeVisible()
    // The pick is marked in words, and exactly one option is shown as right.
    await expect(options.first()).toContainText(/[✓✗] Your answer/)
    await expect(options.filter({ hasText: /✓/ })).toHaveCount(1)
    if ((await options.first().textContent())?.includes('✗')) {
      await expect(options.filter({ hasText: '✓ Correct answer' })).toHaveCount(1)
    }
    await page.getByRole('button', { name: n < 20 ? 'Next question' : 'See results' }).click()
  }
  await expect(page.getByTestId('score')).toHaveText(/^\d+%$/)
})

test('lists the attempt under Recent and scores the area', async () => {
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('list', { name: 'Recent attempts' }).getByRole('listitem')).toHaveCount(1)
  await expect(page.getByTestId('area-image-production')).toContainText('20 answered')
})

test('the name in the header returns to Study', async () => {
  // Study suggests the weakest area, so the button names whichever area that is.
  await page.getByRole('button', { name: /^Practise / }).click()
  await page.getByRole('button', { name: 'Quit exam' }).click()
  await page.getByRole('button', { name: 'Leave', exact: true }).click()
  await page.getByRole('button', { name: 'RadReady, go to Study' }).click()
  await expect(page.getByText('Readiness', { exact: true })).toBeVisible()
})
