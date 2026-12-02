import DOMPurify from 'dompurify';

export const richTextBlockTypes = ['paragraph', 'heading'] as const;

export const richTextFormats = {
  color: { forest: 'Xanh rừng', charcoal: 'Than', burgundy: 'Đỏ rượu' },
  highlight: { sand: 'Vàng kem', sage: 'Xanh nhạt', rose: 'Hồng nhạt' },
  font: { sans: 'Plus Jakarta Sans', serif: 'Playfair Display' },
} as const;

export const richTextAlignments = {
  left: 'Trái',
  center: 'Giữa',
  right: 'Phải',
  justify: 'Đều',
} as const;

export const richTextIndents = ['1', '2', '3', '4'] as const;

export const legacyRichTextClasses = [
  'features',
  'icons',
  'icons-end',
  'feature',
  'icon-bottom',
  'boxy-container',
  'top-section',
  'material',
  'product-info-new',
] as const;

const tags = [
  'div',
  'section',
  'p',
  'h2',
  'h3',
  'h4',
  'h5',
  'ul',
  'ol',
  'li',
  'strong',
  'b',
  'em',
  'i',
  'small',
  'u',
  's',
  'del',
  'strike',
  'sup',
  'sub',
  'blockquote',
  'figure',
  'figcaption',
  'span',
  'mark',
  'code',
  'pre',
  'br',
  'hr',
  'a',
  'img',
];

const blockTags = ['p', 'h2', 'h3', 'h4', 'h5'];
const formatNames = Object.keys(richTextFormats) as (keyof typeof richTextFormats)[];

export const isRichTextHtml = (value: string) =>
  /<(?:\/?[a-z][a-z0-9:-]*(?=[\s/>])[^<>]*|!--)/i.test(value);

export function safeRichTextUrl(value: string): string | null {
  const url = value.trim();
  if (!url || /[\\\s\p{Cc}]/u.test(url)) return null;
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (!/^https:\/\/[^/?#]/i.test(url)) return null;
  try {
    const parsed = new URL(url);
    return parsed.hostname && !parsed.username && !parsed.password ? url : null;
  } catch {
    return null;
  }
}

export function sanitizeRichTextHtml(html: string): string {
  if (!DOMPurify.isSupported) return '';
  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: tags,
    ALLOWED_ATTR: [
      'href',
      'src',
      'alt',
      'class',
      'start',
      'data-align',
      'data-indent',
      'data-color',
      'data-highlight',
      'data-font',
    ],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    ADD_URI_SAFE_ATTR: [
      'start',
      'data-align',
      'data-indent',
      'data-color',
      'data-highlight',
      'data-font',
    ],
    ALLOWED_URI_REGEXP: /^(?:https:\/\/|\/(?!\/))/i,
    RETURN_DOM_FRAGMENT: true,
  });

  for (const element of fragment.querySelectorAll('*')) {
    const tag = element.localName;
    for (const { name, value } of Array.from(element.attributes)) {
      if (name === 'class') {
        const classes = legacyRichTextClasses.filter((className) =>
          element.classList.contains(className),
        );
        if (classes.length) element.setAttribute('class', classes.join(' '));
        else element.removeAttribute(name);
        continue;
      }

      if ((name === 'href' && tag === 'a') || (name === 'src' && tag === 'img')) {
        const url = safeRichTextUrl(value);
        if (url) element.setAttribute(name, url);
        else element.removeAttribute(name);
        continue;
      }

      const allowed =
        (tag === 'img' && name === 'alt') ||
        (tag === 'ol' && name === 'start' && /^-?\d{1,9}$/.test(value)) ||
        (blockTags.includes(tag) &&
          ((name === 'data-align' && Object.hasOwn(richTextAlignments, value)) ||
            (name === 'data-indent' && richTextIndents.some((indent) => indent === value)))) ||
        ((tag === 'span' || tag === 'mark') &&
          formatNames.some(
            (format) => name === `data-${format}` && Object.hasOwn(richTextFormats[format], value),
          ));
      if (!allowed) element.removeAttribute(name);
    }
    if (tag === 'img' && !element.hasAttribute('src')) element.remove();
  }

  const container = document.createElement('div');
  container.append(fragment);
  return container.innerHTML;
}

export function toRichTextEditorHtml(value: string): string {
  if (isRichTextHtml(value)) return sanitizeRichTextHtml(value);
  if (!value) return '';
  const text = document.createElement('p');
  text.textContent = value;
  return `<p>${text.innerHTML.replace(/\r\n?|\n/g, '<br>')}</p>`;
}
