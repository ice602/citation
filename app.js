import apa from './styles/apa.js';
import mla from './styles/mla.js';
import chicago from './styles/chicago.js';

// 등록된 스타일 목록 (새 스타일 추가 시 import 후 이 배열에 넣기만 하면 됨)
const STYLES = [apa, mla, chicago];
const FORMATTERS = Object.fromEntries(STYLES.map((style) => [style.id, style]));

const PLACEHOLDER_MSG = 'Enter source details above to generate a citation.';
let currentStyle = STYLES[0].id;

const form = document.getElementById('citation-form');
const output = document.getElementById('output');
const tabsContainer = document.getElementById('style-tabs');
const sourceTypeSelect = document.getElementById('sourceType');
const authorsList = document.getElementById('authors-list');
const addAuthorBtn = document.getElementById('add-author-btn');
const resetBtn = document.getElementById('reset-btn');
const copyBtn = document.getElementById('copy-btn');

function createAuthorRow(first = '', last = '') {
  const row = document.createElement('div');
  row.className = 'author-row';

  const firstInput = document.createElement('input');
  firstInput.type = 'text';
  firstInput.name = 'firstName';
  firstInput.placeholder = 'First name (e.g., John)';
  firstInput.value = first;

  const lastInput = document.createElement('input');
  lastInput.type = 'text';
  lastInput.name = 'lastName';
  lastInput.placeholder = 'Last name (e.g., Smith)';
  lastInput.value = last;

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn-remove';
  removeBtn.title = 'Remove author';
  removeBtn.setAttribute('aria-label', 'Remove author');
  removeBtn.textContent = '×';

  row.append(firstInput, lastInput, removeBtn);
  return row;
}

function syncRemoveButtons() {
  const buttons = authorsList.querySelectorAll('.btn-remove');
  buttons.forEach((btn) => {
    btn.disabled = buttons.length === 1;
  });
}

function resetAuthors() {
  authorsList.innerHTML = '';
  authorsList.appendChild(createAuthorRow());
  syncRemoveButtons();
}

function renderTabs() {
  tabsContainer.innerHTML = STYLES.map(
    ({ id, label }) => `
      <button type="button" class="tab-btn ${id === currentStyle ? 'active' : ''}" data-style="${id}">
        ${label}
      </button>
    `
  ).join('');
}

function updateFormUI() {
  const isWeb = sourceTypeSelect.value === 'website';
  document.getElementById('publisher-label').textContent = isWeb ? 'Website / Publication Name' : 'Publisher';
  document.getElementById('url-field').style.display = isWeb ? 'flex' : 'none';
}

function getFormData() {
  const authors = Array.from(authorsList.querySelectorAll('.author-row')).map((row) => ({
    first: row.querySelector('[name="firstName"]').value.trim(),
    last: row.querySelector('[name="lastName"]').value.trim(),
  }));

  return {
    sourceType: sourceTypeSelect.value,
    authors,
    year: document.getElementById('year').value.trim(),
    title: document.getElementById('title').value.trim(),
    publisher: document.getElementById('publisher').value.trim(),
    url: document.getElementById('url').value.trim(),
  };
}

function renderCitation() {
  const data = getFormData();
  const hasAuthors = data.authors.some((a) => a.first || a.last);
  const hasOther = [data.year, data.title, data.publisher, data.url].some(Boolean);

  if (!hasAuthors && !hasOther) {
    output.textContent = PLACEHOLDER_MSG;
    return;
  }

  output.innerHTML = FORMATTERS[currentStyle].format(data);
}

// Event Listeners
form.addEventListener('submit', (e) => e.preventDefault());

tabsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  currentStyle = btn.dataset.style;
  renderTabs();
  renderCitation();
});

addAuthorBtn.addEventListener('click', () => {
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

resetBtn.addEventListener('click', () => {
  form.reset();
  resetAuthors();
  updateFormUI();
  renderCitation();
});

copyBtn.addEventListener('click', async () => {
  const text = output.innerText;
  if (!text || text === PLACEHOLDER_MSG) return;

  await navigator.clipboard.writeText(text);
  const originalText = copyBtn.textContent;
  copyBtn.textContent = 'Copied!';
  setTimeout(() => {
    copyBtn.textContent = originalText;
  }, 1500);
});

// Initialize
resetAuthors();
renderTabs();
updateFormUI();