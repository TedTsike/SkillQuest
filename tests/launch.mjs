import { _electron } from 'playwright-core'
import { mkdtempSync, mkdirSync } from 'node:fs'
import path from 'node:path'
mkdirSync('test-output', { recursive: true })
export const profile = mkdtempSync(path.resolve('test-output', 'profile-'))
export const errors = []
export async function boot() {
  const app = await _electron.launch({
    ...(process.env.PACKAGED
      ? { executablePath: path.resolve('release-v4/SkillQuest-win32-x64/SkillQuest.exe'), args: [] }
      : { args: ['.'] }),
    env: { ...process.env, SKILLQUEST_TEST_PROFILE: profile },
  })
  const page = await app.firstWindow()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page
    .getByText('Learning paths')
    .waitFor()
    .catch(async (e) => {
      console.log(errors, await page.locator('body').innerText())
      await app.close()
      throw e
    })
  return { app, page }
}
