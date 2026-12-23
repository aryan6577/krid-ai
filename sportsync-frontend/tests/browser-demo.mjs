import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, devices } from 'playwright'

const base = process.env.KRID_BASE_URL ?? 'http://127.0.0.1:4173'
const evidence = process.env.KRID_EVIDENCE ? resolve(process.env.KRID_EVIDENCE) : null
const browser = await chromium.launch({
  channel: process.env.KRID_CHROME_CHANNEL ?? 'chrome',
  headless: true,
})
const create = async (options) => browser.newContext(options)
const errors = []
const remote = new Set()
const report = []
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).first()
const button = (page, name) => page.getByRole('button', { name, exact: true })
async function screenshot(page, name) {
  if (!evidence) return
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: resolve(evidence, `${name}.png`), fullPage: true, animations: 'disabled' })
}
function observe(page) {
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/^INFO: Created TensorFlow Lite XNNPACK delegate/.test(message.text()))
      errors.push(message.text())
  })
  page.on('request', (request) => {
    if (request.url().startsWith('http') && new URL(request.url()).origin !== new URL(base).origin)
      remote.add(request.url())
  })
}

if (evidence) await mkdir(evidence, { recursive: true })
try {
  const context = await create({
    viewport: { width: 1440, height: 980 },
    ...(process.env.KRID_RECORD && evidence
      ? { recordVideo: { dir: evidence, size: { width: 1280, height: 870 } } }
      : {}),
  })
  const page = await context.newPage()
  const film = page.video()
  observe(page)
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    return url.protocol.startsWith('http') && url.origin !== new URL(base).origin
      ? route.abort()
      : route.continue()
  })

  await page.goto(base)
  await heading(page, 'Start with an assessment').waitFor()
  await screenshot(page, 'overview')
  await page.getByRole('link', { name: 'Launch sit-up demo' }).click()
  await heading(page, 'Sit-ups in 45 seconds').waitFor()
  await button(page, 'Open camera').click()
  assert.match(await page.getByRole('alert').innerText(), /Confirm consent/)
  await button(page, 'Load demo footage').click()
  await button(page, 'Analyse footage').click({ timeout: 25000 })
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    const reps = Number(document.querySelector('.pose-metrics strong')?.textContent ?? '0')
    return (
      reps > 0 &&
      canvas &&
      canvas.width > 300 &&
      canvas
        .getContext('2d')
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.some((value) => value > 0)
    )
  })
  await screenshot(page, 'situp-tracking')
  await heading(page, 'Practice measurement ready').waitFor({ timeout: 30000 })
  const measured = await page.locator('.big-measure').innerText()
  assert.ok(parseInt(measured, 10) > 0, 'real pose inference should count at least one complete cycle')
  report.push(measured)
  await page.getByLabel('Coach notes').fill('Test observation on licensed practice footage.')
  await button(page, 'Save and open report').click()
  await heading(page, 'Recorded result').waitFor()
  assert.match(await page.locator('.report').innerText(), /Practice clip/)
  assert.match(await page.locator('.report').innerText(), /Tracked sample coverage/)
  report.push((await page.locator('.report-facts').innerText()).replace(/\n+/g, ' | '))
  const downloadReady = page.waitForEvent('download')
  await button(page, 'Download JSON').click()
  assert.equal((await downloadReady).suggestedFilename(), 'KR-001-situps-report.json')
  await page.reload()
  await heading(page, 'Recorded result').waitFor()
  await screenshot(page, 'assessment-report')
  await page.getByRole('link', { name: 'Athlete passport', exact: true }).click()
  await heading(page, 'Baseline vs follow-up').waitFor()
  assert.match(await page.locator('.comparison').innerText(), /22 reps/)
  await page.getByLabel('Coach decision').selectOption('Referred')
  await page.getByLabel('Referral destination').fill('Coach-observed athletics trial')
  await page
    .getByLabel('Observation or rationale')
    .fill('Review technique and collect a conventional reference count.')
  await button(page, 'Save coach decision').click()
  await page.getByText('Coach decision saved to this passport.').waitFor()
  await screenshot(page, 'athlete-passport')

  await page.getByRole('link', { name: 'Coach dashboard', exact: true }).first().click()
  await page.getByLabel('Coach status').selectOption('Referred')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await button(page, 'Register demo athlete').click()
  await page.getByLabel('Athlete alias').fill('Mira Test')
  await page.getByLabel('Fictional school or community centre').fill('Riverbend Public School')
  await page.getByLabel('Preferred sports').fill('Athletics')
  await button(page, 'Create athlete').click()
  await heading(page, 'Mira Test').waitFor()
  const newAthlete = page.url().split('/').at(-1)
  await page.getByRole('navigation').getByRole('link', { name: 'Campaigns' }).click()
  await button(page, 'New campaign').click()
  await page.getByLabel('Campaign name').fill('QA school campaign')
  await page.getByLabel('Baseline date').fill('2026-12-20')
  await page.getByLabel('Follow-up date').fill('2027-01-20')
  await button(page, 'Create campaign').click()
  await heading(page, 'QA school campaign').waitFor()
  await page.getByRole('combobox', { name: 'Athlete', exact: true }).selectOption(newAthlete)
  await page.getByRole('combobox', { name: 'Assessment', exact: true }).selectOption('broad')
  await page.getByRole('link', { name: 'Open assessment', exact: true }).click()
  await page.getByLabel('Result (cm)', { exact: true }).fill('151')
  await button(page, 'Save and open report').click()
  await heading(page, 'Recorded result').waitFor()
  assert.match(await page.locator('.report').innerText(), /151 cm/)
  await page.getByLabel('Quality label').selectOption('Review needed')
  await button(page, 'Save review').click()
  await page.getByText('Review saved', { exact: true }).waitFor()
  await page.getByRole('navigation').getByRole('link', { name: 'Programme impact' }).click()
  await page
    .getByRole('combobox', { name: 'Campaign', exact: true })
    .selectOption({ label: 'QA school campaign' })
  assert.match(await page.locator('.impact-kpis').innerText(), /1 starting baseline/)
  await page.getByRole('combobox', { name: 'Campaign', exact: true }).selectOption('school-term')
  await screenshot(page, 'programme-impact')
  await page.getByRole('navigation').getByRole('link', { name: 'Assessment centre' }).click()
  await page.getByRole('link', { name: 'Sprint timing lab' }).click()
  await button(page, 'Load running footage').click()
  await button(page, 'Analyse video').click({ timeout: 25000 })
  await page.getByText('Attempt ended', { exact: true }).waitFor({ timeout: 15000 })
  const sprintStats = await page.locator('.sprint-data').innerText()
  assert.match(sprintStats, /Between marked lines\n\d+\.\d+ s/)
  report.push(sprintStats.replace(/\n+/g, ' | '))
  await screenshot(page, 'sprint-lab')
  await page.getByRole('navigation').getByRole('link', { name: 'Proposed pilot' }).click()
  await heading(page, 'Validation measurements').waitFor()
  assert.equal(await page.locator('main tbody tr').count(), 8)
  await screenshot(page, 'proposed-pilot')
  await context.close()
  if (film && evidence) await film.saveAs(resolve(evidence, 'demo-walkthrough.webm'))

  const mobile = await create({ ...devices['Pixel 7'] })
  const intermediate = await mobile.newPage()
  observe(intermediate)
  await intermediate.goto(base)
  await heading(intermediate, 'Start with an assessment').waitFor()
  assert.equal(
    await intermediate.evaluate(() => document.documentElement.scrollWidth),
    devices['Pixel 7'].viewport.width,
  )
  await screenshot(intermediate, 'mobile-overview')
  await intermediate.getByRole('link', { name: 'Launch sit-up demo' }).click()
  await heading(intermediate, 'Sit-ups in 45 seconds').waitFor()
  assert.equal(
    await intermediate.evaluate(() => document.documentElement.scrollWidth),
    devices['Pixel 7'].viewport.width,
  )
  await screenshot(intermediate, 'mobile-assessment')
  await mobile.close()
  assert.deepEqual([...remote], [], 'the application should make no off-origin network requests')
  assert.deepEqual(errors, [], 'no application errors expected in Chrome')
  console.log(
    'Browser demo passed: real sample inference, report/download/reload, referral, registration, campaign, manual review, impact, pilot, mobile layout and same-origin networking.',
  )
  console.log(report.join('\n'))
} finally {
  await browser.close()
}
