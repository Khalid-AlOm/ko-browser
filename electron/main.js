const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron')
const fs = require('fs')
const path = require('path')

const APP_NAME = 'K.O'
const isMac = process.platform === 'darwin'
const isWin = process.platform === 'win32'

// Single-instance lock so launching K.O twice focuses the existing window
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
  process.exit(0)
}

let mainWindow = null

function stateFile () {
  return path.join(app.getPath('userData'), 'ko-window-state.json')
}

function loadWindowState () {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), 'utf8'))
    if (raw && typeof raw.width === 'number' && typeof raw.height === 'number') {
      return raw
    }
  } catch (e) {}
  return { width: 1280, height: 820, isMaximized: false }
}

function saveWindowState (win) {
  if (!win || win.isDestroyed()) return
  try {
    const isMaximized = win.isMaximized()
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds()
    fs.writeFileSync(
      stateFile(),
      JSON.stringify({ ...bounds, isMaximized }, null, 2),
      'utf8'
    )
  } catch (e) {}
}

function sendAction (action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ko:menu-action', action)
  }
}

function buildMenu () {
  const template = [
    ...(isMac
      ? [{
          label: APP_NAME,
          submenu: [
            { role: 'about', label: `About ${APP_NAME}` },
            { type: 'separator' },
            { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: () => sendAction('open-settings') },
            { type: 'separator' },
            { role: 'services' },
            { type: 'separator' },
            { role: 'hide', label: `Hide ${APP_NAME}` },
            { role: 'hideOthers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit', label: `Quit ${APP_NAME}` }
          ]
        }]
      : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', accelerator: 'CmdOrCtrl+T', click: () => sendAction('new-tab') },
        { label: 'Reopen Closed Tab', accelerator: 'CmdOrCtrl+Shift+T', click: () => sendAction('reopen-tab') },
        { label: 'Command Palette', accelerator: 'CmdOrCtrl+K', click: () => sendAction('open-palette') },
        { type: 'separator' },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: () => sendAction('close-tab') },
        ...(!isMac ? [{ type: 'separator' }, { role: 'quit' }] : [])
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Side Panel', accelerator: 'CmdOrCtrl+.', click: () => sendAction('toggle-side-panel') },
        { label: 'Tab Overview', accelerator: 'CmdOrCtrl+Shift+E', click: () => sendAction('tab-overview') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [{ type: 'separator' }, { role: 'front' }]
          : [{ role: 'close' }])
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: `About ${APP_NAME}`,
          click: () => {
            const { dialog } = require('electron')
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: `About ${APP_NAME}`,
              message: `${APP_NAME} Browser v${app.getVersion()}`,
              detail: `Chromium ${process.versions.chrome} · Electron ${process.versions.electron}`,
              buttons: ['OK']
            })
          }
        }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function createWindow () {
  const state = loadWindowState()
  const iconFile = isWin ? 'icon256.ico' : 'icon256.png'

  mainWindow = new BrowserWindow({
    title: APP_NAME,
    width: Math.max(820, state.width),
    height: Math.max(540, state.height),
    x: state.x,
    y: state.y,
    minWidth: isWin ? 460 : 380,
    minHeight: 420,
    backgroundColor: '#090b0e',
    show: false,
    icon: path.join(__dirname, '..', 'icons', iconFile),
    frame: isMac ? true : false,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    trafficLightPosition: isMac ? { x: 14, y: 14 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  })

  if (!isMac) {
    mainWindow.setMenuBarVisibility(false)
  }

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'))

  mainWindow.once('ready-to-show', () => {
    if (state.isMaximized) mainWindow.maximize()
    mainWindow.show()
  })

  // Send window maximize state updates to renderer (for Windows caption button icon)
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('ko:window-state', { maximized: true })
    saveWindowState(mainWindow)
  })
  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('ko:window-state', { maximized: false })
    saveWindowState(mainWindow)
  })
  mainWindow.on('enter-full-screen', () => {
    mainWindow.webContents.send('ko:window-state', { fullscreen: true })
  })
  mainWindow.on('leave-full-screen', () => {
    mainWindow.webContents.send('ko:window-state', { fullscreen: false })
  })
  mainWindow.on('resize', () => saveWindowState(mainWindow))
  mainWindow.on('move', () => saveWindowState(mainWindow))
  mainWindow.on('close', () => saveWindowState(mainWindow))
  mainWindow.on('closed', () => { mainWindow = null })

  // Open window.open / target=_blank HTTP(S) links cleanly in the system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {})
    }
    return { action: 'deny' }
  })
}

/* Persistent renderer storage fallback for sandboxed file:// pages */
function rendererStorageFile () {
  return path.join(app.getPath('userData'), 'ko-storage.json')
}

function loadRendererStorage () {
  try {
    const raw = JSON.parse(fs.readFileSync(rendererStorageFile(), 'utf8'))
    return raw && typeof raw === 'object' ? raw : {}
  } catch (e) {
    return {}
  }
}

function saveRendererStorage (data) {
  try {
    fs.writeFileSync(rendererStorageFile(), JSON.stringify(data), 'utf8')
  } catch (e) {}
}

ipcMain.on('ko:storage-get', (event, key) => {
  const data = loadRendererStorage()
  event.returnValue = Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
})
ipcMain.on('ko:storage-set', (_event, key, value) => {
  const data = loadRendererStorage()
  data[key] = value
  saveRendererStorage(data)
})
ipcMain.on('ko:storage-remove', (_event, key) => {
  const data = loadRendererStorage()
  delete data[key]
  saveRendererStorage(data)
})

/* Native window control IPC (Windows / Linux frameless controls) */
ipcMain.handle('ko:win-minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize()
})
ipcMain.handle('ko:win-toggle-maximize', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false
  if (mainWindow.isMaximized()) mainWindow.unmaximize()
  else mainWindow.maximize()
  return mainWindow.isMaximized()
})
ipcMain.handle('ko:win-close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close()
})
ipcMain.handle('ko:open-external', (_event, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    return shell.openExternal(url)
  }
})
ipcMain.handle('ko:get-info', () => ({
  name: APP_NAME,
  version: app.getVersion(),
  platform: process.platform,
  arch: process.arch
}))

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

app.whenReady().then(() => {
  app.setName(APP_NAME)
  buildMenu()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (!isMac) app.quit()
})
