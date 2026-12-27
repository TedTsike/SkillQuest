// NSIS is only used on the build machine. Remove known files only.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const cwd = 'release-v4/SkillQuest-win32-x64'
const list = fs
  .globSync('**/*', { cwd })
  .sort()
  .reverse()
  .map((file) => {
    if (!/^[a-zA-Z0-9 _./\\-]+$/.test(file)) throw Error(file)
    return (
      (fs.statSync(path.join(cwd, file)).isDirectory() ? 'RMDir' : 'Delete') +
      ' "$INSTDIR\\' +
      file.replaceAll('/', '\\') +
      '"'
    )
  })
fs.writeFileSync('scripts/remove4.nsh', list.join('\r\n') + '\r\n')
execFileSync(
  process.env.MAKENSIS || 'test-output/nsis/Bin/makensis.exe',
  ['/V2', ...(process.argv.includes('--test') ? ['/DSQ_TEST'] : []), 'scripts/installer.nsi'],
  { stdio: 'inherit' },
)
