import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

const allowedClasses = new Set([
  'red', 'pink', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'grey', 'rainbow',
  'kbd', 'label', 'default', 'primary', 'info', 'success', 'warning', 'danger', 'wavy', 'dot',
  'spoiler', 'blur',
]);

function escapeHtml(value = '') {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeClasses(source = '') {
  return source
    .split(/\s+/)
    .map((item) => item.replace(/^\./, '').trim())
    .filter((item) => /^[a-zA-Z][\w-]*$/.test(item) && allowedClasses.has(item))
    .join(' ');
}

export function parseMarkdownFile(source: string) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const meta: Record<string, string> = {};
  if (match) {
    match[1].split(/\r?\n/).forEach((line) => {
      const item = line.match(/^(\w+):\s*(.+)$/);
      if (item) meta[item[1]] = item[2].replace(/^['"]|['"]$/g, '').trim();
    });
  }
  return {
    meta,
    content: source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ''),
  };
}

function preprocessInline(source: string) {
  return source
    .replace(/\+\+(.+?)\+\+(?:\{((?:\.[\w-]+\s*)+)\})?/g, (_match, text, classes) => `<ins class="${safeClasses(classes || '')}">${text}</ins>`)
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/!!(.+?)!!(?:\{((?:\.[\w-]+\s*)+)\})?/g, (_match, text, classes) => `<span class="spoiler ${safeClasses(classes || '')}">${text}</span>`)
    .replace(/\{([^{}\n]+)\^([^{}\n]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>')
    .replace(/\[([^\]\n]+)\]\{((?:\.[\w-]+\s*)+)\}/g, (_match, text, classes) => `<span class="${safeClasses(classes)}">${text}</span>`);
}

function preprocessBlocks(source: string) {
  const lines = source.split(/\r?\n/);
  const output: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const note = lines[i].match(/^:::(\w+)(?:\s+(no-icon))?\s*$/);
    if (note) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^:::\s*$/.test(lines[i])) {
        body.push(lines[i]);
        i++;
      }
      output.push(`<div class="md-note md-note-${escapeHtml(note[1])}">${marked.parse(preprocessInline(body.join('\n')))}</div>`);
      continue;
    }
    const collapse = lines[i].match(/^\+\+\+(\w+)\s+(.+)$/);
    if (collapse) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\+\+\+\s*$/.test(lines[i])) {
        body.push(lines[i]);
        i++;
      }
      output.push(`<details class="md-collapse"><summary>${escapeHtml(collapse[2])}</summary>${marked.parse(preprocessInline(body.join('\n')))}</details>`);
      continue;
    }
    output.push(lines[i]);
  }
  return output.join('\n');
}

export function renderAdminMarkdown(source = '') {
  const raw = marked.parse(preprocessInline(preprocessBlocks(source)), {
    async: false,
    gfm: true,
    breaks: true,
  }) as string;

  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'span', 'mark', 'ins', 'sub', 'sup', 'ruby', 'rt', 'details', 'summary',
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      '*': ['class'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'title'],
      code: ['class'],
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }),
    },
  });
}
