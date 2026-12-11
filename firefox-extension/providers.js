// Every chat site Ask All knows about. Pick which ones to use in Settings.
//
//   inputSelectors: CSS selectors for the message box, tried in order.
//   sendSelectors:  CSS selectors for the send button, tried in order.
// Generic fallbacks (any textarea / editable box / submit button) are tried
// after these, and if no send button is found the app presses Enter.
//
// Sites change their layout now and then. If one stops receiving questions,
// right-click its message box > Inspect, and update its selectors here.
// Adding a site here also needs its address in manifest.json "permissions"
// (or add it from the Settings window as a custom site instead).
window.PROVIDERS = [
  {
    id: 'claude', name: 'Claude', url: 'https://claude.ai/new',
    inputSelectors: ['div.ProseMirror[contenteditable="true"]'],
    sendSelectors: ['button[aria-label="Send message"]'],
  },
  {
    id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/',
    inputSelectors: ['#prompt-textarea', 'div.ProseMirror[contenteditable="true"]'],
    sendSelectors: ['button[data-testid="send-button"]', '#composer-submit-button'],
  },
  {
    id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app',
    inputSelectors: ['rich-textarea .ql-editor[contenteditable="true"]', '.ql-editor[contenteditable="true"]'],
    sendSelectors: ['button.send-button', 'button[aria-label="Send message"]'],
  },
  {
    id: 'grok', name: 'Grok', url: 'https://grok.com/',
    inputSelectors: ['div.tiptap[aria-label="Message Grok"]', 'div.tiptap[contenteditable="true"]'],
    sendSelectors: ['button[data-testid="chat-submit"]', 'button[aria-label="Send"]'],
  },
  {
    id: 'qwen', name: 'Qwen', url: 'https://chat.qwen.ai/',
    inputSelectors: ['#chat-input', 'textarea.chat-input'],
    sendSelectors: ['#send-message-button', 'button.send-button'],
  },
  {
    id: 'openrouter', name: 'OpenRouter Chat', url: 'https://openrouter.ai/chat',
    inputSelectors: ['textarea[data-testid="composer-input"]'],
    sendSelectors: ['button[data-testid="send-button"]'],
  },
  {
    id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com/',
    inputSelectors: ['textarea#chat-input', 'textarea[placeholder*="DeepSeek" i]'],
    sendSelectors: [],
  },
  {
    id: 'mistral', name: 'Mistral Le Chat', url: 'https://chat.mistral.ai/chat',
    inputSelectors: ['div.ProseMirror[contenteditable="true"]', 'textarea'],
    sendSelectors: ['button[aria-label="Send question"]', 'button[type="submit"]'],
  },
  {
    id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/',
    inputSelectors: ['#ask-input', 'textarea[placeholder*="Ask" i]'],
    sendSelectors: ['button[aria-label="Submit"]', 'button[data-testid="submit-button"]'],
  },
  {
    id: 'copilot', name: 'Microsoft Copilot', url: 'https://copilot.microsoft.com/',
    inputSelectors: ['textarea#userInput', 'textarea[placeholder*="Message" i]'],
    sendSelectors: ['button[aria-label="Submit message"]'],
  },
  {
    id: 'metaai', name: 'Meta AI', url: 'https://www.meta.ai/',
    inputSelectors: ['textarea[placeholder*="Ask" i]', 'div[contenteditable="true"][role="textbox"]'],
    sendSelectors: ['div[aria-label="Send message"][role="button"]', 'button[aria-label="Send message"]'],
  },
  {
    id: 'kimi', name: 'Kimi', url: 'https://www.kimi.com/',
    inputSelectors: ['.chat-input-editor[contenteditable="true"]'],
    sendSelectors: ['.send-button-container:not(.disabled) .send-button', '.send-button'],
  },
];

window.DEFAULT_SELECTED = ['claude', 'chatgpt', 'gemini'];

// Tried after each provider's own selectors.
window.GENERIC_INPUT = ['textarea', '[contenteditable="true"]'];
window.GENERIC_SEND = [
  'button[aria-label*="Send" i]',
  'button[aria-label*="Submit" i]',
  'button[type="submit"]',
];

// The user's choices: { selected: [ids], custom: [{id, name, url}] }.
window.loadSettings = async function () {
  const { settings } = await browser.storage.local.get('settings');
  return { selected: [...window.DEFAULT_SELECTED], custom: [], ...(settings || {}) };
};

// All providers the user picked, in catalog order, custom sites last.
window.selectedProviders = function (settings) {
  const all = [
    ...window.PROVIDERS,
    ...settings.custom.map((c) => ({ ...c, inputSelectors: [], sendSelectors: [] })),
  ];
  return all.filter((p) => settings.selected.includes(p.id));
};
