import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const source = process.argv[2]
if (!source) throw new Error('Pass a permitted, side-on sit-up Y4M camera fixture.')
const base = process.env.KRID_BASE_URL ?? 'http://127.0.0.1:4173'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${resolve(source)}`],
})
const url = `${base}/#/assessments/situps`
const button = (page, name) => page.getByRole('button', { name, exact: true })

try {
  const denied = await browser.newContext()
  const first = await denied.newPage()
  const protocol = await denied.newCDPSession(first)
  await protocol.send('Browser.setPermission', {
    permission: { name: 'camera' },
    setting: 'denied',
    origin: base,
  })
  await first.goto(url)
  await first.getByRole('checkbox', { name: /I have permission/ }).check()
  await button(first, 'Open camera').click()
  await first.getByRole('alert').filter({ hasText: 'Camera access was denied' }).waitFor()
  await denied.close()

  const granted = await browser.newContext({ permissions: ['camera'] })
  const actual = await granted.newPage()
  await actual.goto(url)
  await actual.getByRole('checkbox', { name: /I have permission/ }).check()
  await button(actual, 'Open camera').click()
  await button(actual, 'Start test').click({ timeout: 25000 })
  await actual.waitForFunction(() =>
    document.querySelector('.pose-metrics div:nth-child(3) strong')?.textContent.includes('°'),
  )
  await button(actual, 'Pause').click()
  assert.equal(await actual.getByText('Paused', { exact: true }).isVisible(), true)
  await button(actual, 'Resume').click()
  await button(actual, 'Reset').click()
  assert.match(await actual.locator('.pose-metrics').innerText(), /Repetitions\n0/)
  await button(actual, 'Start test').click()
  const measured = actual.getByRole('heading', { name: 'Review this measurement' })
  await measured.waitFor({ timeout: 52000 })
  assert.match(await measured.locator('..').innerText(), /45\.0 seconds analysed/)
  assert.ok(parseInt(await actual.locator('.big-measure').innerText(), 10) > 0)
  assert.equal(
    await actual
      .locator('video')
      .evaluate((video) => video.srcObject.getTracks().every((track) => track.readyState === 'ended')),
    true,
  )
  console.log(
    'Camera test passed: browser denial, permission granted with prerecorded camera fixture, pause/resume, reset, 45.0-second real inference, automatic completion and stream release.',
  )
  console.log((await measured.locator('..').innerText()).replace(/\n+/g, ' | '))
} finally {
  await browser.close()
}
