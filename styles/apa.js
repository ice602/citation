import { esc, joinParts, withPeriod, getValidAuthors, formatSingleName } from './utils.js';

function formatAuthors(authors) {
  const valid = getValidAuthors(authors);
  if (!valid.length) return '';

  const names = valid.map((a) => formatSingleName(a, { invert: true, initialOnly: true }));
  if (names.length === 1) return names[0];
  if (names.length <= 20) return `${names.slice(0, -1).join(', ')}, & ${names.at(-1)}`;
  return `${names.slice(0, 19).join(', ')}, ... ${names.at(-1)}`;
}

export default {
  id: 'APA',
  label: 'APA (7th ed.)',
  format({ sourceType, authors, year, title, publisher, url }) {
    const author = formatAuthors(authors);
    const date = year ? `(${esc(year)}).` : '(n.d.).';
    const formattedTitle = title ? `<i>${esc(title)}</i>.` : '';
    const pub = publisher ? `${esc(publisher)}.` : '';
    const link = sourceType === 'website' && url ? esc(url) : '';

    return author
      ? joinParts([withPeriod(author), date, formattedTitle, pub, link])
      : joinParts([formattedTitle, date, pub, link]);
  },
};