import { boot, errors } from './launch.mjs'
const { app, page } = await boot()
try {
  for (const [width, height] of [
    [1380, 874],
    [1000, 650],
    [1280, 720],
  ]) {
    await app.evaluate(
      ({ BrowserWindow }, wh) => BrowserWindow.getAllWindows()[0].setContentSize(...wh),
      [width, height],
    )
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'test-output/home' + width + '.png' })
  }
  console.log(errors)
} finally {
  await app.close()
}
