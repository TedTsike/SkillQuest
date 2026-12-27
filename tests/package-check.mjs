import { mkdtempSync, globSync, statSync, readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import assert from 'node:assert/strict'
const dest = mkdtempSync(path.resolve('test-output', 'install-'))
const root = path.resolve('release-v4/SkillQuest-win32-x64')
const zip = process.argv.includes('--zip')
const dir = zip ? path.join(dest, 'SkillQuest-win32-x64') : dest
if (zip)
  execFileSync('tar.exe', ['-xf', 'release-v4/SkillQuest-4.0-portable.zip', '-C', dest], {
    windowsHide: true,
  })
else {
  assert.ok(dest.startsWith(path.resolve('test-output') + path.sep))
  execFileSync('test-output/Setup-test.exe', ['/S', '/D=' + dest], {
    windowsHide: true,
    timeout: 90000,
  })
  assert.ok(existsSync(path.join(dest, 'Uninstall.exe')))
}
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const files = globSync('**/*', { cwd: root }).filter((f) => statSync(path.join(root, f)).isFile())
for (const file of files)
  assert.equal(digest(path.join(root, file)), digest(path.join(dir, file)), file)
console.log(
  zip ? 'ZIP' : 'Isolated setup',
  files.length,
  'files verified against packaged build',
  dir,
)
