// Each provider is one pane. To add another site, copy an entry.
//
//   inputSelectors: CSS selectors for the message box, tried in order.
//   sendSelectors:  CSS selectors for the send button, tried in order.
//                   If none is found, the app presses Enter instead.
//
// Sites change their page layout from time to time. If one provider stops
// receiving questions, right-click its pane > Inspect, find the message box
// and send button, and update the selectors here.
window.PROVIDERS = [
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    inputSelectors: [
      'div.ProseMirror[contenteditable="true"]',
      '[contenteditable="true"]',
      'textarea',
    ],
    sendSelectors: [
      'button[aria-label="Send message"]',
      'button[aria-label*="Send" i]',
    ],
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    inputSelectors: [
      '#prompt-textarea',
      'div.ProseMirror[contenteditable="true"]',
      'textarea',
    ],
    sendSelectors: [
      'button[data-testid="send-button"]',
      '#composer-submit-button',
      'button[aria-label*="Send" i]',
    ],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    inputSelectors: [
      'rich-textarea .ql-editor[contenteditable="true"]',
      '.ql-editor[contenteditable="true"]',
      '[contenteditable="true"]',
      'textarea',
    ],
    sendSelectors: [
      'button.send-button',
      'button[aria-label="Send message"]',
      'button[aria-label*="Send" i]',
    ],
  },
  // Example of adding another provider:
  // {
  //   id: 'perplexity',
  //   name: 'Perplexity',
  //   url: 'https://www.perplexity.ai/',
  //   inputSelectors: ['#ask-input', 'textarea', '[contenteditable="true"]'],
  //   sendSelectors: ['button[aria-label="Submit"]', 'button[aria-label*="Submit" i]'],
  // },
];
