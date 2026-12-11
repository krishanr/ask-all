const PARTITION = 'persist:ask-all';
const panesEl = document.getElementById('panes');
const togglesEl = document.getElementById('toggles');
const questionEl = document.getElementById('question');
const sendBtn = document.getElementById('send');

const enabled = JSON.parse(localStorage.getItem('enabled') || '{}');
const panes = []; // { provider, wrap, webview, status }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function setStatus(pane, text, cls = '') {
  pane.status.textContent = text;
  pane.status.className = 'status ' + cls;
}

// ---- Build the UI -------------------------------------------------------

for (const provider of window.PROVIDERS) {
  const isOn = enabled[provider.id] !== false;

  const wrap = document.createElement('section');
  wrap.className = 'pane' + (isOn ? '' : ' hidden');
  wrap.innerHTML = `
    <div class="pane-head">
      <span class="name"></span>
      <span class="status"></span>
      <button data-act="home" title="New chat">New</button>
      <button data-act="reload" title="Reload">↻</button>
    </div>`;
  wrap.querySelector('.name').textContent = provider.name;

  const webview = document.createElement('webview');
  webview.setAttribute('partition', PARTITION);
  webview.setAttribute('allowpopups', '');
  webview.setAttribute('src', provider.url);
  wrap.appendChild(webview);
  panesEl.appendChild(wrap);

  const pane = { provider, wrap, webview, status: wrap.querySelector('.status') };
  panes.push(pane);

  wrap.querySelector('[data-act="home"]').onclick = () => webview.loadURL(provider.url);
  wrap.querySelector('[data-act="reload"]').onclick = () => webview.reload();
  webview.addEventListener('did-start-loading', () => {
    // Sites navigate after a question is sent; keep the "sent" status visible.
    if (!pane.status.classList.contains('ok')) setStatus(pane, 'loading…');
  });
  webview.addEventListener('did-stop-loading', () => {
    if (pane.status.textContent === 'loading…') setStatus(pane, '');
  });
  webview.addEventListener('did-fail-load', (e) => {
    if (e.errorCode !== -3) setStatus(pane, `failed to load (${e.errorDescription})`, 'err');
  });

  const label = document.createElement('label');
  label.innerHTML = `<input type="checkbox"> `;
  label.append(provider.name);
  const box = label.querySelector('input');
  box.checked = isOn;
  box.onchange = () => {
    enabled[provider.id] = box.checked;
    localStorage.setItem('enabled', JSON.stringify(enabled));
    wrap.classList.toggle('hidden', !box.checked);
  };
  togglesEl.appendChild(label);
}

// ---- Scripts run inside each provider's page ------------------------------

// Find the message box, focus it and clear anything already typed.
function focusInputScript(selectors) {
  return `(() => {
    const sels = ${JSON.stringify(selectors)};
    const visible = (el) => el && el.offsetParent !== null;
    let el = null;
    for (const s of sels) {
      el = [...document.querySelectorAll(s)].find(visible);
      if (el) break;
    }
    if (!el) return false;
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      el.select();
    } else {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    document.execCommand('delete');
    return true;
  })()`;
}

// Click the send button if it exists and is enabled.
function clickSendScript(selectors) {
  return `(() => {
    const sels = ${JSON.stringify(selectors)};
    for (const s of sels) {
      const btn = [...document.querySelectorAll(s)]
        .find((b) => b.offsetParent !== null && !b.disabled && b.getAttribute('aria-disabled') !== 'true');
      if (btn) { btn.click(); return true; }
    }
    return false;
  })()`;
}

// ---- Sending ---------------------------------------------------------------

async function sendToPane(pane, text) {
  const { webview, provider } = pane;
  try {
    setStatus(pane, 'sending…');
    webview.focus();
    const found = await webview.executeJavaScript(focusInputScript(provider.inputSelectors));
    if (!found) {
      setStatus(pane, 'message box not found — logged in? (see providers.js)', 'err');
      return;
    }
    // Type the text as real keyboard input, so the site's editor sees it.
    await webview.insertText(text);

    // Wait for the site to enable its send button, then click it.
    for (let i = 0; i < 15; i++) {
      await sleep(200);
      if (await webview.executeJavaScript(clickSendScript(provider.sendSelectors))) {
        setStatus(pane, 'sent', 'ok');
        return;
      }
    }
    // No send button found: press Enter instead.
    webview.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' });
    webview.sendInputEvent({ type: 'char', keyCode: '\r' });
    webview.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' });
    setStatus(pane, 'sent (pressed Enter)', 'ok');
  } catch (err) {
    setStatus(pane, 'error: ' + err.message, 'err');
  }
}

async function sendToAll() {
  const text = questionEl.value.trim();
  if (!text) return;
  sendBtn.disabled = true;
  // One pane at a time: typing needs keyboard focus inside each pane.
  for (const pane of panes) {
    if (!pane.wrap.classList.contains('hidden')) await sendToPane(pane, text);
  }
  sendBtn.disabled = false;
  questionEl.focus();
  questionEl.select();
}

sendBtn.onclick = sendToAll;
questionEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    sendToAll();
  }
});
document.getElementById('new-chats').onclick = () => {
  for (const p of panes) p.webview.loadURL(p.provider.url);
};
questionEl.focus();
