// Controller window: one question box that fills every chosen provider's tab.
// Each provider gets its own Firefox window, tiled below this one.

const BAR_HEIGHT = 190; // height of this controller window
const questionEl = document.getElementById('question');
const sendBtn = document.getElementById('send');
const statusEl = document.getElementById('status');
const activeEl = document.getElementById('active');

let settings;  // { selected, custom } — edited in the Settings window
let tabs = {}; // providerId -> tabId of the window Ask All opened for it

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const saveTabs = () => browser.storage.local.set({ tabs });
const active = () => window.selectedProviders(settings);

function report(lines) {
  statusEl.replaceChildren(
    ...lines.map(([text, cls]) => {
      const div = document.createElement('div');
      div.textContent = text;
      if (cls) div.className = cls;
      return div;
    })
  );
}

function showActive() {
  const names = active().map((p) => p.name);
  activeEl.textContent = names.length ? names.join(' · ') : 'No sites chosen. Open Settings.';
}

// ---- Provider windows -----------------------------------------------------

async function existingTab(provider) {
  const id = tabs[provider.id];
  if (id == null) return null;
  try {
    const tab = await browser.tabs.get(id);
    // Only reuse it if it's still on that provider's site.
    if (tab.url && new URL(tab.url).origin === new URL(provider.url).origin) return tab;
  } catch (_) { /* tab was closed */ }
  return null;
}

function waitForLoad(tabId, timeoutMs = 20000) {
  return new Promise((resolve) => {
    const done = () => {
      browser.tabs.onUpdated.removeListener(listener);
      clearTimeout(timer);
      resolve();
    };
    const listener = (id, info) => { if (id === tabId && info.status === 'complete') done(); };
    const timer = setTimeout(done, timeoutMs);
    browser.tabs.onUpdated.addListener(listener);
    browser.tabs.get(tabId).then((t) => { if (t.status === 'complete') done(); }, done);
  });
}

// Close the windows of sites that are no longer chosen.
async function closeUnselected() {
  const keep = new Set(active().map((p) => p.id));
  for (const [id, tabId] of Object.entries(tabs)) {
    if (keep.has(id)) continue;
    try { await browser.tabs.remove(tabId); } catch (_) { /* already closed */ }
    delete tabs[id];
  }
  await saveTabs();
}

// Open any missing provider windows and lay everything out in a grid.
async function arrange() {
  const left = screen.availLeft || 0;
  const top = screen.availTop || 0;
  const width = screen.availWidth;
  const height = screen.availHeight;

  const me = await browser.windows.getCurrent();
  await browser.windows.update(me.id, { left, top, width, height: BAR_HEIGHT, state: 'normal' });

  const providers = active();
  const n = Math.max(providers.length, 1);
  const rows = n <= 4 ? 1 : 2;
  const cols = Math.ceil(n / rows);
  const cellW = Math.floor(width / cols);
  const cellH = Math.floor((height - BAR_HEIGHT) / rows);
  const result = {};

  for (const [i, provider] of providers.entries()) {
    const box = {
      left: left + (i % cols) * cellW,
      top: top + BAR_HEIGHT + Math.floor(i / cols) * cellH,
      width: cellW,
      height: cellH,
    };
    let tab = await existingTab(provider);
    if (tab) {
      await browser.windows.update(tab.windowId, { ...box, state: 'normal' });
    } else {
      const win = await browser.windows.create({ url: provider.url, ...box });
      tab = win.tabs[0];
      // Some systems ignore position on create; apply it again.
      await browser.windows.update(win.id, box);
    }
    tabs[provider.id] = tab.id;
    result[provider.id] = tab;
  }
  await saveTabs();
  await browser.windows.update(me.id, { focused: true });
  questionEl.focus();
  return result;
}

// ---- Typing into a provider's page ------------------------------------------

// Runs inside the provider's page. Returns a short status string.
function injectedCode(text, provider) {
  const inputSels = [...provider.inputSelectors, ...window.GENERIC_INPUT];
  const sendSels = [...provider.sendSelectors, ...window.GENERIC_SEND];
  return `(async () => {
    const text = ${JSON.stringify(text)};
    const inputSels = ${JSON.stringify(inputSels)};
    const sendSels = ${JSON.stringify(sendSels)};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const visible = (el) => el && el.offsetParent !== null;
    const find = (sels, ok = () => true) => {
      for (const s of sels) {
        const el = [...document.querySelectorAll(s)].find((e) => visible(e) && ok(e));
        if (el) return el;
      }
      return null;
    };

    // The page may still be starting up: wait up to 8s for the message box.
    let input = null;
    for (let i = 0; i < 40 && !input; i++) {
      input = find(inputSels);
      if (!input) await sleep(200);
    }
    if (!input) return 'ERR message box not found (logged in? see providers.js)';

    input.focus();
    if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') {
      input.select();
    } else {
      const range = document.createRange();
      range.selectNodeContents(input);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    // insertText behaves like typing, so the site's editor notices it.
    const typed = document.execCommand('insertText', false, text);
    if (!typed && 'value' in input) {
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set;
      setter.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Wait for the site to enable its send button, then click it.
    const current = () => ('value' in input ? input.value : input.innerText) || '';
    if (!current().includes(text.slice(0, 20))) {
      return 'ERR typed into the message box, but the text did not appear';
    }

    // Wait for the site to enable its send button, then click it.
    const enabled = (b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true';
    let how = null;
    for (let i = 0; i < 15 && !how; i++) {
      await sleep(200);
      const btn = find(sendSels, enabled);
      if (btn) {
        btn.click();
        how = 'clicked "' + (btn.getAttribute('aria-label') || btn.innerText.trim().slice(0, 20) || 'send') + '"';
      }
    }
    if (!how) {
      const enter = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
      input.dispatchEvent(new KeyboardEvent('keydown', enter));
      input.dispatchEvent(new KeyboardEvent('keypress', enter));
      input.dispatchEvent(new KeyboardEvent('keyup', enter));
      how = 'pressed Enter (no send button found)';
    }

    // Sites empty the message box once a question is sent.
    await sleep(1500);
    const box = find(inputSels);
    if (box && (('value' in box ? box.value : box.innerText) || '').includes(text.slice(0, 20))) {
      return 'ERR ' + how + ', but the question is still in the box (not sent)';
    }
    return 'sent: ' + how;
  })()`;
}

async function sendToAll() {
  const text = questionEl.value.trim();
  if (!text || sendBtn.disabled) return;
  sendBtn.disabled = true;
  await QuestionHistory.add(text);
  report([['Sending…']]);
  try {
    const opened = await arrange();
    const providers = active();
    // One live status line per site, updated as each step happens.
    const lines = providers.map((p) => [`${p.name}: starting…`]);
    const update = (i, text, cls) => {
      lines[i] = [`${providers[i].name}: ${text}`, cls];
      report(lines);
    };
    const withTimeout = (promise, ms, what) =>
      Promise.race([
        promise,
        sleep(ms).then(() => { throw new Error(`${what} did not respond after ${ms / 1000}s`); }),
      ]);

    await Promise.all(
      providers.map(async (provider, i) => {
        const tab = opened[provider.id];
        try {
          update(i, 'waiting for page to load…');
          await waitForLoad(tab.id);
          update(i, 'typing…');
          const [result] = await withTimeout(
            browser.tabs.executeScript(tab.id, { code: injectedCode(text, provider) }),
            30000,
            'the page'
          );
          const failed = String(result).startsWith('ERR');
          update(i, String(result).replace(/^ERR /, ''), failed ? 'err' : 'ok');
        } catch (err) {
          update(i, `error: ${err.message}`, 'err');
        }
      })
    );
  } finally {
    sendBtn.disabled = false;
    questionEl.focus();
    questionEl.select();
  }
}

async function newChats() {
  for (const provider of active()) {
    const tab = await existingTab(provider);
    if (tab) await browser.tabs.update(tab.id, { url: provider.url });
  }
  report([['Started new chats.']]);
}

async function findSettingsTabs() {
  const url = browser.runtime.getURL('settings.html');
  return (await browser.tabs.query({})).filter((t) => t.url && t.url.startsWith(url));
}

// Close every chat tab Ask All opened (a window closes with its last tab),
// the Settings window, and finally this controller window.
async function closeAll() {
  for (const tabId of Object.values(tabs)) {
    try { await browser.tabs.remove(tabId); } catch (_) { /* already closed */ }
  }
  tabs = {};
  await saveTabs();
  const settingsTabs = await findSettingsTabs();
  for (const t of settingsTabs) {
    try { await browser.tabs.remove(t.id); } catch (_) { /* already closed */ }
  }
  const me = await browser.windows.getCurrent();
  await browser.windows.remove(me.id);
}

async function openSettings() {
  const url = browser.runtime.getURL('settings.html');
  const [open] = await findSettingsTabs();
  if (open) {
    await browser.windows.update(open.windowId, { focused: true });
    return;
  }
  await browser.windows.create({ url, type: 'popup', width: 760, height: 640 });
}

// ---- Start up ---------------------------------------------------------------

(async () => {
  settings = await window.loadSettings();
  ({ tabs = {} } = await browser.storage.local.get('tabs'));
  showActive();

  await QuestionHistory.init(questionEl, document.getElementById('history'));
  sendBtn.onclick = sendToAll;
  document.getElementById('arrange').onclick = arrange;
  document.getElementById('new-chats').onclick = newChats;
  document.getElementById('settings').onclick = openSettings;
  document.getElementById('close-all').onclick = closeAll;

  // Enter sends to all; Shift+Enter adds a new line.
  questionEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendToAll();
    }
  });

  // When sites are ticked or unticked in Settings, update the windows.
  browser.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !changes.settings) return;
    settings = await window.loadSettings();
    showActive();
    await closeUnselected();
    await arrange();
  });

  await arrange();
  report([['Ready. Log in to each site if needed.']]);
})();
