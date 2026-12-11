import { esc, joinParts, withPeriod, getValidAuthors, formatSingleName } from './utils.js';

function formatAuthors(authors) {
  const valid = getValidAuthors(authors);
  if (!valid.length) return '';

  const first = formatSingleName(valid[0], { invert: true });
  if (valid.length === 1) return first;
  if (valid.length === 2) return `${first}, and ${formatSingleName(valid[1], { invert: false })}`;
  return `${first}, et al.`;
}

export default {
  id: 'MLA',
  label: 'MLA (9th ed.)',
  format({ sourceType, authors, year, title, publisher, url }) {
    const author = withPeriod(formatAuthors(authors));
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
};