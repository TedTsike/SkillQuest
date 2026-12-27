const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron')
const path = require('node:path')
const { openStore } = require('./store.cjs')

if (process.env.SKILLQUEST_TEST_PROFILE)
  app.setPath('userData', path.resolve(process.env.SKILLQUEST_TEST_PROFILE))
else app.setPath('userData', path.join(app.getPath('appData'), 'SkillQuest'))
app.setAppUserModelId('SkillQuest')
let store
app.whenReady().then(async () => {
  const dir = app.getPath('userData')
  try {
    store = openStore(path.join(dir, 'learning.sqlite'))
  } catch {
    dialog.showErrorBox(
      'SkillQuest • Profile unavailable',
      'Could not safely open the learning database. Close other versions, check disk space and permissions, then retry. Keep the profile folder and any backup files.\n' +
        dir,
    )
    app.quit()
    return
  }
  for (const action of ['read', 'save', 'record', 'timeout', 'batch', 'rate', 'bookmark']) {
    ipcMain.handle('quest:' + action, (_, value) => store[action](value))
  }
  Menu.setApplicationMenu(null)
  const win = new BrowserWindow({
    width: 1380,
    height: 920,
    minWidth: 1000,
    minHeight: 690,
    backgroundColor: '#0e0f17',
    show: false,
    title: 'SkillQuest',
    icon: path.join(__dirname, '../dist/skillquest.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  const inputHelper = app.isPackaged
    ? path.join(process.resourcesPath, 'Keyboard.exe')
    : path.join(__dirname, 'Keyboard.exe')
  let previous = '',
    pending = Promise.resolve()
  function layout(enable) {
    pending = pending
      .then(async () => {
        if (win.isDestroyed() || process.platform !== 'win32' || (!enable && !previous))
          return false
        if (enable && previous) return true
        const handle = win.getNativeWindowHandle().readBigUInt64LE().toString()
        const response = await new Promise((resolve) =>
          require('node:child_process').execFile(
            inputHelper,
            [handle, String(process.pid), enable ? '0' : previous],
            { windowsHide: true, timeout: 1800 },
            (err, result) => resolve(err ? '' : result.trim()),
          ),
        )
        previous = enable ? response : ''
        return !!response
      })
      .catch(() => false)
    return pending
  }
  ipcMain.handle('quest:ime', (_, enable) => layout(enable === true))
  win.on('blur', () => layout(false))
  ipcMain.handle('quest:backup', async (_, operation) => {
    const filters = [{ name: 'SkillQuest backup', extensions: ['sqlite'] }]
    try {
      if (operation === 'restore') {
        const { filePaths, canceled } = await dialog.showOpenDialog(win, {
          title: 'Restore a SkillQuest backup',
          filters,
          properties: ['openFile'],
        })
        if (canceled) return ''
        const file = filePaths[0],
          count = store.restore(file)
        const { response } = await dialog.showMessageBox(win, {
          type: 'warning',
          title: 'Restore progress?',
          message: 'Replace your current profile with ' + count + ' saved attempts?',
          detail:
            'Settings, bookmarks, scores and history will be replaced. A safety copy will be kept. Unfinished sessions will be cleared.',
          buttons: ['Cancel', 'Restore profile'],
          defaultId: 0,
          cancelId: 0,
        })
        if (response !== 1) return ''
        store.restore(file, true)
        return 'restored'
      }
      const name = 'SkillQuest-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite'
      if (operation === 'local') return store.backup(path.join(dir, name))
      const result = await dialog.showSaveDialog(win, {
        title: 'Export progress to a new file',
        defaultPath: path.join(app.getPath('documents'), name),
        filters,
      })
      return result.canceled ? '' : store.backup(result.filePath)
    } catch {
      return operation === 'restore'
        ? 'Restore failed. Choose a valid SkillQuest backup and check disk space. Current records were kept.'
        : 'Backup failed. Choose an unused file name in a writable folder with enough space.'
    }
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())
  win.once('ready-to-show', () => win.show())
  await win.loadFile(path.join(__dirname, '../dist/index.html'))
})
app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => store?.close())
