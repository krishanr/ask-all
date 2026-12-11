let state;

const msg = (text, cls = '') => {
  const el = document.getElementById('msg');
  el.textContent = text;
  el.className = cls;
};
const save = () => browser.storage.local.set({ settings: state });

function item(provider, { removable = false } = {}) {
  const label = document.createElement('label');
  label.className = 'item';

  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = state.selected.includes(provider.id);
  box.onchange = async () => {
    state.selected = state.selected.filter((id) => id !== provider.id);
    if (box.checked) state.selected.push(provider.id);
    await save();
  };

  const text = document.createElement('span');
  text.textContent = provider.name;
  const url = document.createElement('span');
  url.className = 'url';
  url.textContent = new URL(provider.url).host;
  text.appendChild(url);

  label.append(box, text);

  if (removable) {
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Remove';
    remove.onclick = async (e) => {
      e.preventDefault();
      state.custom = state.custom.filter((c) => c.id !== provider.id);
      state.selected = state.selected.filter((id) => id !== provider.id);
      await save();
      render();
    };
    label.appendChild(remove);
  }
  return label;
}

function render() {
  document.getElementById('builtins').replaceChildren(...window.PROVIDERS.map((p) => item(p)));
  document.getElementById('customs').replaceChildren(
    ...state.custom.map((c) => item(c, { removable: true }))
  );
}

document.getElementById('add').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  let url;
  try {
    url = new URL(document.getElementById('url').value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
  } catch (_) {
    return msg('That doesn\'t look like a web address.', 'err');
  }

  // Ask Firefox for permission to type into this site (Firefox shows a prompt).
  const granted = await browser.permissions.request({ origins: [`${url.origin}/*`] });
  if (!granted) return msg('Firefox permission was not given, so the site was not added.', 'err');

  const id = 'custom-' + Date.now();
  state.custom.push({ id, name: name || url.host, url: url.href });
  state.selected.push(id);
  await save();
  e.target.reset();
  render();
  msg(`Added ${name || url.host}.`, 'ok');
});

(async () => {
  state = await window.loadSettings();
  render();
})();
