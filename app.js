// 1. Common Utilities (DRY: Shared formatting helpers)
const esc = (str) =>
  str.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const joinParts = (parts, sep = ' ') => parts.filter(Boolean).join(sep);

const formatAuthor = (last, first, style) => {
  if (!last && !first) return '';
  if (!first) return esc(last);
  return `${esc(last)}, ${style === 'apa' ? esc(first[0]) + '.' : esc(first)}`;
};

// 2. Style Formatters (Extension point: Add new styles here)
const FORMATTERS = {
  APA: {
    label: 'APA (7th ed.)',
    format({ sourceType, lastName, firstName, year, title, publisher, url }) {
      const author = formatAuthor(lastName, firstName, 'apa');
      const date = year ? `(${esc(year)}).` : '(n.d.).';
      const formattedTitle = title ? `<i>${esc(title)}</i>.` : '';
      const pub = publisher ? `${esc(publisher)}.` : '';
      const link = sourceType === 'website' && url ? esc(url) : '';

      return author
        ? joinParts([author, date, formattedTitle, pub, link])
        : joinParts([formattedTitle, date, pub, link]);
    },
  },

  MLA: {
    label: 'MLA (9th ed.)',
    format({ sourceType, lastName, firstName, year, title, publisher, url }) {
      const author = formatAuthor(lastName, firstName, 'mla');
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

      return joinParts([author ? `${author}.` : '', formattedTitle, container, date, link]);
    },
  },

  Chicago: {
    label: 'Chicago (17th ed.)',
    format({ sourceType, lastName, firstName, year, title, publisher, url }) {
      const author = formatAuthor(lastName, firstName, 'chicago');
      const formattedTitle = title
        ? sourceType === 'website'
          ? `"${esc(title)}."`
          : `<i>${esc(title)}</i>.`
        : '';
      const pub = publisher ? `${esc(publisher)},` : '';
      const date = year ? `${esc(year)}.` : 'n.d.';
      const link = sourceType === 'website' && url ? `${esc(url)}.` : '';

      return joinParts([author ? `${author}.` : '', formattedTitle, pub, date, link]);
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

function renderCitation() {
  const rawData = Object.fromEntries(new FormData(form).entries());
  const hasInput = Object.entries(rawData).some(([k, v]) => k !== 'sourceType' && v.trim() !== '');

  if (!hasInput) {
    output.textContent = PLACEHOLDER_MSG;
    return;
  }

  const trimmed = Object.fromEntries(Object.entries(rawData).map(([k, v]) => [k, v.trim()]));
  output.innerHTML = FORMATTERS[currentStyle].format(trimmed);
}

// 4. Event Listeners
tabsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  currentStyle = btn.dataset.style;
  renderTabs();
  renderCitation();
});

sourceTypeSelect.addEventListener('change', () => {
  updateFormUI();
  renderCitation();
});

form.addEventListener('input', renderCitation);

document.getElementById('reset-btn').addEventListener('click', () => {
  form.reset();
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
renderTabs();
updateFormUI();