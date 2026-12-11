// Question history: the last questions sent, newest first.
//  - a "Recent questions" dropdown fills the question box with one
//  - Up / Down in an empty question box step through past questions

const HISTORY_LIMIT = 50;

// Newest first, no duplicates, at most HISTORY_LIMIT entries.
function addToHistoryList(list, text) {
  return [text, ...list.filter((q) => q !== text)].slice(0, HISTORY_LIMIT);
}

const QuestionHistory = {
  list: [],
  questionEl: null,
  selectEl: null,
  browsing: -1, // index of the history item shown in the box, -1 when not browsing

  async init(questionEl, selectEl) {
    this.questionEl = questionEl;
    this.selectEl = selectEl;
    const { history } = await browser.storage.local.get('history');
    this.list = Array.isArray(history) ? history : [];
    this.render();

    selectEl.addEventListener('change', () => this.onPick());
    questionEl.addEventListener('keydown', (e) => this.onKey(e));
    // Typing ends browsing, so arrow keys go back to moving the cursor.
    questionEl.addEventListener('input', () => { this.browsing = -1; });
  },

  async add(text) {
    this.list = addToHistoryList(this.list, text);
    this.browsing = -1;
    await browser.storage.local.set({ history: this.list });
    this.render();
  },

  async clear() {
    this.list = [];
    await browser.storage.local.set({ history: [] });
    this.render();
  },

  render() {
    const options = [new Option(
      this.list.length ? `Recent questions (${this.list.length})…` : 'No questions yet',
      ''
    )];
    this.list.forEach((q, i) => {
      const oneLine = q.replace(/\s+/g, ' ');
      const label = oneLine.length > 110 ? oneLine.slice(0, 110) + '…' : oneLine;
      const opt = new Option(label, String(i));
      opt.title = q; // full question on hover
      options.push(opt);
    });
    if (this.list.length) options.push(new Option('— Clear history —', 'clear'));
    this.selectEl.replaceChildren(...options);
    this.selectEl.disabled = !this.list.length;
    this.selectEl.value = '';
  },

  async onPick() {
    const value = this.selectEl.value;
    this.selectEl.value = '';
    if (value === 'clear') {
      await this.clear();
    } else if (value !== '') {
      this.show(Number(value));
    }
    this.questionEl.focus();
  },

  // Put history item i in the box, cursor at the end, ready to edit or send.
  show(i) {
    this.browsing = i;
    this.questionEl.value = this.list[i];
    const end = this.questionEl.value.length;
    this.questionEl.setSelectionRange(end, end);
  },

  onKey(e) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !this.list.length) return;
    // Only when the box is empty or showing an untouched history item,
    // so arrows still move the cursor while writing a question.
    if (this.questionEl.value !== '' && this.browsing === -1) return;

    e.preventDefault();
    if (e.key === 'ArrowUp') {
      this.show(Math.min(this.browsing + 1, this.list.length - 1));
    } else if (this.browsing > 0) {
      this.show(this.browsing - 1);
    } else {
      this.browsing = -1;
      this.questionEl.value = '';
    }
  },
};
