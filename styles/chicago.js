import { esc, joinParts, withPeriod, getValidAuthors, formatSingleName } from './utils.js';

function formatAuthors(authors) {
  const valid = getValidAuthors(authors);
  if (!valid.length) return '';

  const list = valid.length > 10 ? valid.slice(0, 7) : valid;
  const names = list.map((a, i) => formatSingleName(a, { invert: i === 0 }));
  if (valid.length === 1) return names[0];
  if (valid.length > 10) return `${names.join(', ')}, et al.`;
  return `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}

export default {
  id: 'Chicago',
  label: 'Chicago (17th ed.)',
  format({ sourceType, authors, year, title, publisher, url }) {
    const author = withPeriod(formatAuthors(authors));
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
};