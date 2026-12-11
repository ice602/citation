export const esc = (str) =>
  str.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

export const joinParts = (parts, sep = ' ') => parts.filter(Boolean).join(sep);

export const withPeriod = (str) => (str ? (str.endsWith('.') ? str : `${str}.`) : '');

export const getValidAuthors = (authors) => authors.filter((a) => a.first || a.last);

// 단일 저자 이름 포맷팅 (역순/정순, 이니셜 여부 옵션 제공)
export const formatSingleName = ({ first, last }, { invert = true, initialOnly = false } = {}) => {
  if (!first && !last) return '';
  if (!first) return esc(last);
  if (!last) return esc(first);
  const f = initialOnly ? `${esc(first[0])}.` : esc(first);
  return invert ? `${esc(last)}, ${f}` : `${f} ${esc(last)}`;
};