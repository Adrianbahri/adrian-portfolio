import sanitizeHtml from 'sanitize-html';

export function editorialHtml(value: string) {
  return sanitizeHtml(value, {
    allowedTags: ['p', 'br', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'strong', 'b', 'em', 'i', 'u', 's', 'del', 'blockquote', 'pre', 'code',
      'ul', 'ol', 'li', 'hr', 'a', 'img', 'figure', 'figcaption', 'table', 'thead',
      'tbody', 'tr', 'th', 'td', 'sup', 'sub', 'mark'],
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title'], ol: ['start'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https', 'http'] },
    allowProtocolRelative: false,
  });
}
