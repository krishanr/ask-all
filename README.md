# Ask All

A small desktop app that shows Claude, ChatGPT and Gemini side by side and
sends one question to all of them at once. Each pane is the real website,
logged in with your own account, so there are no API keys and no per-question cost.

## Run

```bash
npm install
npm start
```

The first time, log in inside each pane. Logins are saved between runs.

## Use

- Type in the box at the top and press **Ctrl+Enter** (or click **Send to all**).
- Untick a provider to hide its pane and skip it when sending.
- **New chats** starts a fresh conversation in every pane. Each pane also has **New** and **↻** (reload).

## When a provider stops working

The sites change their page layout now and then. If a pane says
"message box not found", right-click inside it, choose **Inspect**, find the message box and send
button, and update that provider's selectors in `providers.js`. Add more providers there too.

## Notes

- "Continue with Google" can be refused inside embedded browsers. If that happens, use email login.
- This types into the providers' own web pages on your behalf. That's fine for personal use, but their terms don't cover automation, so don't use it for bulk or scripted querying.
