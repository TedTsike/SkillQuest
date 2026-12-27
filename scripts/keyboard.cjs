const { execFileSync } = require('node:child_process')
const path = require('node:path')
execFileSync(
  path.join(process.env.SystemRoot, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),
  [
    '/nologo',
    '/target:exe',
    '/out:' + path.resolve('electron/Keyboard.exe'),
    path.resolve('scripts/Keyboard.cs'),
  ],
  { windowsHide: true, stdio: 'inherit' },
)
