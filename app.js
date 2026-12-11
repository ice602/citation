// 1. Common Utilities (DRY)
const esc = (str) =>
  str.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const joinParts = (parts, sep = ' ') => parts.filter(Boolean).join(sep);

// Single author name formatter: inverted ("Smith, J." or "Smith, John") vs natural ("Jane Doe")
const formatSingleName = ({ last, first }, { invert = true, initialOnly = false } = {}) => {
  if (!last && !first) return '';
  if (!first) return esc(last);
  const f = initialOnly ? `${esc(first[0])}.` : esc(first);
  return invert ? `${esc(last)}, ${f}` : `${f} ${esc(last)}`;
};

// Multi-author formatter per style rules
const formatAuthors = (authors, style) => {
  const valid = authors.filter((a) => a.last || a.first);
  if (!valid.length) return '';

  if (style === 'apa') {
    const names = valid.map((a) => formatSingleName(a, { invert: true, initialOnly: true }));
    if (names.length === 1) return names[0];
    if (names.length <= 20) return `${names.slice(0, -1).join(', ')}, & ${names.at(-1)}`;
    return `${names.slice(0, 19).join(', ')}, ... ${names.at(-1)}`;
  }

  if (style === 'mla') {
    const first = formatSingleName(valid[0], { invert: true });
    if (valid.length === 1) return first;
    if (valid.length === 2) return `${first}, and ${formatSingleName(valid[1], { invert: false })}`;
    return `${first}, et al.`;
  }

  if (style === 'chicago') {
    const list = valid.length > 10 ? valid.slice(0, 7) : valid;
    const names = list.map((a, i) => formatSingleName(a, { invert: i === 0 }));
    if (valid.length === 1) return names[0];
    if (valid.length > 10) return `${names.join(', ')}, et al.`;
    return `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
  }

  return '';
};

// Ensure trailing period without doubling (e.g., "Smith, J." stays "Smith, J.")
const withPeriod = (str) => (str ? (str.endsWith('.') ? str : `${str}.`) : '');

// 2. Style Formatters (Extension point)
const FORMATTERS = {
  APA: {
    label: 'APA (7th ed.)',
    format({ sourceType, authors, year, title, publisher, url }) {
      const author = formatAuthors(authors, 'apa');
      const date = year ? `(${esc(year)}).` : '(n.d.).';
      const formattedTitle = title ? `<i>${esc(title)}</i>.` : '';
      const pub = publisher ? `${esc(publisher)}.` : '';
      const link = sourceType === 'website' && url ? esc(url) : '';

      return author
        ? joinParts([withPeriod(author), date, formattedTitle, pub, link])
        : joinParts([formattedTitle, date, pub, link]);
    },
  },

  MLA: {
    label: 'MLA (9th ed.)',
    format({ sourceType, authors, year, title, publisher, url }) {
      const author = withPeriod(formatAuthors(authors, 'mla'));
      const formattedTitle = title
        ? sourceType === 'website'
          ? `"${esc(title)}."`
          : `<i>${esc(title)}</i>.`
        : '';
      const container = publisher
        ? sourceType === 'website'
          ? `<i>${esc(publisher)}</i>,`
          : `${esc(publisher)},`
        : '';
      const date = year ? `${esc(year)}${sourceType === 'website' && url ? ',' : '.'}` : '';
      const link = sourceType === 'website' && url ? `${esc(url)}.` : '';

      return joinParts([author, formattedTitle, container, date, link]);
    },
  },

  Chicago: {
    label: 'Chicago (17th ed.)',
    format({ sourceType, authors, year, title, publisher, url }) {
      const author = withPeriod(formatAuthors(authors, 'chicago'));
      const formattedTitle = title
        ? sourceType === 'website'
          ? `"${esc(title)}."`
          : `<i>${esc(title)}</i>.`
        : '';
      const pub = publisher ? `${esc(publisher)},` : '';
      const date = year ? `${esc(year)}.` : 'n.d.';
      const link = sourceType === 'website' && url ? `${esc(url)}.` : '';

      return joinParts([author, formattedTitle, pub, date, link]);
    },
  },
};

// 3. State & DOM Control
const PLACEHOLDER_MSG = 'Enter source details above to generate a citation.';
let currentStyle = 'APA';

const form = document.getElementById('citation-form');
const output = document.getElementById('output');
const tabsContainer = document.getElementById('style-tabs');
const sourceTypeSelect = document.getElementById('sourceType');
const authorsList = document.getElementById('authors-list');

function createAuthorRow(last = '', first = '') {
  const row = document.createElement('div');
  row.className = 'author-row';
  row.innerHTML = `
    <input type="text" name="lastName" placeholder="Last name (e.g., Smith)" value="${esc(last)}" />
    <input type="text" name="firstName" placeholder="First name (e.g., John)" value="${esc(first)}" />
    <button type="button" class="btn-remove" title="Remove author" aria-label="Remove author">×</button>
  `;
  return row;
}

function syncRemoveButtons() {
  const buttons = authorsList.querySelectorAll('.btn-remove');
  buttons.forEach((btn) => (btn.disabled = buttons.length === 1));
}

function resetAuthors() {
  authorsList.innerHTML = '';
  authorsList.appendChild(createAuthorRow());
  syncRemoveButtons();
}

function renderTabs() {
  tabsContainer.innerHTML = Object.entries(FORMATTERS)
    .map(
      ([key, { label }]) => `
        <button type="button" class="tab-btn ${key === currentStyle ? 'active' : ''}" data-style="${key}">
          ${label}
        </button>
      `
    )
    .join('');
}

function updateFormUI() {
  const isWeb = sourceTypeSelect.value === 'website';
  document.getElementById('publisher-label').textContent = isWeb ? 'Website / Publication Name' : 'Publisher';
  document.getElementById('url-field').style.display = isWeb ? 'flex' : 'none';
}

function getFormData() {
  const authors = Array.from(authorsList.querySelectorAll('.author-row')).map((row) => ({
    last: row.querySelector('[name="lastName"]').value.trim(),
    first: row.querySelector('[name="firstName"]').value.trim(),
  }));

  return {
    sourceType: sourceTypeSelect.value,
    authors,
    year: form.year.value.trim(),
    title: form.title.value.trim(),
    publisher: form.publisher.value.trim(),
    url: form.url.value.trim(),
  };
}

function renderCitation() {
  const data = getFormData();
  const hasAuthors = data.authors.some((a) => a.last || a.first);
  const hasOther = [data.year, data.title, data.publisher, data.url].some(Boolean);

  if (!hasAuthors && !hasOther) {
    output.textContent = PLACEHOLDER_MSG;
    return;
  }

  output.innerHTML = FORMATTERS[currentStyle].format(data);
}

// 4. Event Listeners
tabsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  currentStyle = btn.dataset.style;
  renderTabs();
  renderCitation();
});

document.getElementById('add-author-btn').addEventListener('click', () => {
  const row = createAuthorRow();
  authorsList.appendChild(row);
  syncRemoveButtons();
  row.querySelector('input').focus();
});

authorsList.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-remove');
  if (!btn || btn.disabled) return;
  btn.closest('.author-row').remove();
  syncRemoveButtons();
  renderCitation();
});

sourceTypeSelect.addEventListener('change', () => {
  updateFormUI();
  renderCitation();
});

form.addEventListener('input', renderCitation);

document.getElementById('reset-btn').addEventListener('click', () => {
  form.reset();
  resetAuthors();
  updateFormUI();
  renderCitation();
});

document.getElementById('copy-btn').addEventListener('click', async (e) => {
  const text = output.innerText;
  if (!text || text === PLACEHOLDER_MSG) return;

  await navigator.clipboard.writeText(text);
  const originalText = e.target.textContent;
  e.target.textContent = 'Copied!';
  setTimeout(() => (e.target.textContent = originalText), 1500);
});

// Initialize
resetAuthors();
renderTabs();
updateFormUI();