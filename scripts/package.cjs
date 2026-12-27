const { packager } = require('@electron/packager')
const { globSync } = require('node:fs')
const path = require('node:path')
const electronVersion = require('electron/package.json').version
const cache =
  process.env.electron_config_cache || path.join(process.env.LOCALAPPDATA, 'electron', 'Cache')
const [zip] = globSync('*/electron-v' + electronVersion + '-win32-x64.zip', { cwd: cache })
packager({
  electronVersion,
  electronZipDir: zip ? path.dirname(path.join(cache, zip)) : undefined,
  dir: '.',
  name: 'SkillQuest',
  platform: 'win32',
  arch: 'x64',
  out: 'release-v4',
  overwrite: true,
  icon: 'public/skillquest.ico',
  prune: false,
  extraResource: ['electron/Keyboard.exe'],
  ignore: (p) =>
    /^\/(dist\/mandarin|electron\/Keyboard.exe)/.test(p) ||
    (!!p && !/^\/(dist|electron|package\.json)(\/|$)/.test(p)),
})
  .then(console.log)
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
