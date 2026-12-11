// Clicking the toolbar button opens the Ask All controller (or brings it back).
let controllerWindowId = null;

browser.browserAction.onClicked.addListener(async () => {
  if (controllerWindowId !== null) {
    try {
      await browser.windows.update(controllerWindowId, { focused: true });
      return;
    } catch (_) {
      controllerWindowId = null; // it was closed
    }
  }
  const win = await browser.windows.create({
    url: browser.runtime.getURL('controller.html'),
    type: 'popup',
    width: 900,
    height: 200,
  });
  controllerWindowId = win.id;
});

browser.windows.onRemoved.addListener((id) => {
  if (id === controllerWindowId) controllerWindowId = null;
});
