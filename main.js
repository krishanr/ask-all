const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('path');

// All panes share one persistent session, so logins survive restarts.
const PARTITION = 'persist:ask-all';

// Look like a normal Chrome browser. Some sites (Google sign-in especially)
// refuse to work in anything that identifies itself as Electron.
function chromeUserAgent() {
  return app.userAgentFallback
    .replace(/\sElectron\/\S+/, '')
    .replace(new RegExp(`\\s${app.getName()}\\/\\S+`), '');
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 950,
    title: 'Ask All',
    backgroundColor: '#1e1e1e',
    webPreferences: {
      webviewTag: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  const ua = chromeUserAgent();
  app.userAgentFallback = ua;
  session.fromPartition(PARTITION).setUserAgent(ua);

  // Let sign-in popups ("Continue with Google", etc.) open in a real window
  // that shares the panes' session, so the login carries back to the pane.
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() !== 'webview') return;

    // Right-click menu inside each pane.
    contents.on('context-menu', (_e, params) => {
      Menu.buildFromTemplate([
        { role: 'cut', enabled: params.editFlags.canCut },
        { role: 'copy', enabled: params.editFlags.canCopy },
        { role: 'paste', enabled: params.editFlags.canPaste },
        { type: 'separator' },
        { label: 'Back', enabled: contents.navigationHistory.canGoBack(), click: () => contents.navigationHistory.goBack() },
        { label: 'Inspect', click: () => contents.inspectElement(params.x, params.y) },
      ]).popup();
    });

    contents.setWindowOpenHandler(() => ({
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 520,
        height: 720,
        autoHideMenuBar: true,
        webPreferences: { partition: PARTITION },
      },
    }));
  });

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
