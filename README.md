# Ask All

Ask Claude, ChatGPT, Gemini and other AI chat sites the same question at once,
and read the answers side by side. It uses the real websites with your own
logged-in accounts, so there are no API keys and no per-question cost.

![Ask All in Firefox: one question sent to Claude and Grok, answering side by side](docs/screenshot.png)

There are two versions:

- **Firefox extension** (recommended): works with every site, including
  Google sign-in for Gemini. Each site opens in its own window, tiled
  under a question bar.
- **Desktop app** (Electron): one window with a pane per site. Google
  blocks sign-in inside embedded browsers, so Gemini only works logged out here.

## Firefox extension

### Install

1. Download or clone this repository.
2. In Firefox, go to `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and choose `firefox-extension/manifest.json`.
4. Click the **Ask All** button in the toolbar. You may need to pin it from the
   puzzle-piece menu first.

Firefox removes temporary add-ons when it restarts, so repeat steps 2–3 after a
restart. For a permanent install, sign the extension for free as an unlisted
add-on on [addons.mozilla.org](https://addons.mozilla.org/developers/), or use
Firefox Developer Edition with `xpinstall.signatures.required` set to `false`.

### Use

- Type in the question bar and press **Enter** to send to every site
  (**Shift+Enter** adds a new line).
- The first time, sign in inside each site's window. Ask All uses your normal
  Firefox logins.
- **Settings** chooses which sites to use: Claude, ChatGPT, Gemini, Grok, Qwen,
  OpenRouter Chat, DeepSeek, Mistral Le Chat, Perplexity, Microsoft Copilot,
  Meta AI and Kimi. You can also add any other chat site by URL.
- **Recent questions** (the dropdown above the box) lists your last 50
  questions. Press **Up** in an empty box to step back through them.
- **Arrange** re-tiles the windows, **New chats** starts fresh conversations,
  and **Close all** closes Ask All and every window it opened.
- The status line shows, for each site, whether the question was really sent,
  or what went wrong.

OpenRouter Chat only sends once you've picked at least one model with its
**Add Model** button.

## Desktop app

```bash
npm install
npm start
```

The first time, log in inside each pane; logins are saved between runs. Type
in the box at the top and press **Enter**. Untick a provider to hide its pane.
**New chats** starts fresh conversations, and each pane has **New** and
**↻** (reload) buttons. Use email login rather than "Continue with Google".

## When a site stops working

Sites change their page layout now and then. If a site reports "message box not
found", or the question stays in its box, right-click its message box, choose
**Inspect**, and update that site's selectors in `providers.js`
(`firefox-extension/providers.js` for the extension).

## Note

This types into the sites' own web pages on your behalf. That's fine for
personal use, but their terms don't cover automation, so don't use it for bulk
or scripted querying.
