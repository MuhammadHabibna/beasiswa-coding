import { marked } from 'marked';
import { Parser } from 'htmlparser2';

const ALLOWED_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'br', 'hr', 'blockquote',
  'ul', 'ol', 'li',
  'strong', 'b', 'em', 'i', 'code', 'pre', 'span',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'a',
]);

const VOID_TAGS = new Set(['br', 'hr']);

// Non-void container tags whose entire inner text/markup must be discarded
const DROP_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'svg', 'math',
  'template', 'textarea', 'noscript', 'title', 'xmp', 'head',
]);

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeHref(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  // Strip control characters & whitespace when checking URL scheme so obfuscated
  // payloads like "java\tscript:" or "\x01javascript:" are rejected.
  const schemeProbe = trimmed.replace(/[\u0000-\u0020\u007F]+/g, '').toLowerCase();
  if (
    schemeProbe.startsWith('https://') ||
    schemeProbe.startsWith('http://') ||
    schemeProbe.startsWith('mailto:')
  ) {
    return trimmed;
  }
  if (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  return null;
}

export function sanitizeHtmlStrict(dirtyHtml: string): string {
  const chunks: string[] = [];
  const dropStack: string[] = [];
  const openAllowedStack: string[] = [];

  const parser = new Parser(
    {
      onopentag(rawName, attribs) {
        const tag = rawName.toLowerCase();

        if (DROP_CONTENT_TAGS.has(tag)) {
          dropStack.push(tag);
          return;
        }
        if (dropStack.length > 0) return;

        if (!ALLOWED_TAGS.has(tag)) return;

        const safeAttrs: string[] = [];

        if (tag === 'a') {
          const safeHref = sanitizeHref(attribs.href || '');
          if (safeHref) {
            safeAttrs.push(`href="${escapeHtmlAttr(safeHref)}"`);
          }
          if (attribs.title) {
            safeAttrs.push(`title="${escapeHtmlAttr(attribs.title)}"`);
          }
          safeAttrs.push('rel="noopener noreferrer"');
          safeAttrs.push('target="_blank"');
        } else if (tag === 'code' || tag === 'pre') {
          const cls = (attribs.class || '').trim();
          if (cls && /^[a-zA-Z0-9_-]+(\s+[a-zA-Z0-9_-]+)*$/.test(cls)) {
            safeAttrs.push(`class="${escapeHtmlAttr(cls)}"`);
          }
        } else if (tag === 'th' || tag === 'td') {
          const align = (attribs.align || '').trim().toLowerCase();
          if (align === 'left' || align === 'center' || align === 'right') {
            safeAttrs.push(`align="${align}"`);
          }
        }

        const attrStr = safeAttrs.length > 0 ? ' ' + safeAttrs.join(' ') : '';
        chunks.push(`<${tag}${attrStr}>`);

        if (!VOID_TAGS.has(tag)) {
          openAllowedStack.push(tag);
        }
      },

      ontext(text) {
        if (dropStack.length > 0) return;
        chunks.push(escapeHtmlText(text));
      },

      onclosetag(rawName) {
        const tag = rawName.toLowerCase();

        if (dropStack.length > 0) {
          const idx = dropStack.lastIndexOf(tag);
          if (idx !== -1) {
            dropStack.length = idx;
          }
          return;
        }

        if (VOID_TAGS.has(tag) || !ALLOWED_TAGS.has(tag)) return;

        const idx = openAllowedStack.lastIndexOf(tag);
        if (idx !== -1) {
          while (openAllowedStack.length > idx) {
            const popped = openAllowedStack.pop()!;
            chunks.push(`</${popped}>`);
          }
        }
      },
    },
    {
      decodeEntities: true,
      lowerCaseTags: true,
      lowerCaseAttributeNames: true,
    }
  );

  parser.write(dirtyHtml || '');
  parser.end();

  while (openAllowedStack.length > 0) {
    const popped = openAllowedStack.pop()!;
    chunks.push(`</${popped}>`);
  }

  return chunks.join('');
}

export interface SkillFrontmatter {
  name?: string;
  description?: string;
  body: string;
}

export function extractSkillFrontmatter(markdown: string): SkillFrontmatter {
  const raw = (markdown || '').replace(/\r\n/g, '\n').trimStart();
  if (!raw.startsWith('---\n')) {
    return { body: markdown || '' };
  }
  const endIdx = raw.indexOf('\n---', 4);
  if (endIdx === -1) {
    return { body: markdown || '' };
  }
  const fmBlock = raw.slice(4, endIdx);
  const body = raw.slice(endIdx + 4).trimStart();
  const nameMatch = fmBlock.match(/^name:\s*(.+)$/m);
  const descMatch = fmBlock.match(/^description:\s*"?(.+?)"?\s*$/m);
  return {
    name: nameMatch ? nameMatch[1].trim() : undefined,
    description: descMatch ? descMatch[1].trim() : undefined,
    body,
  };
}

export async function renderSafeMarkdown(markdown: string): Promise<string> {
  // Strip YAML frontmatter for HTML display (raw copy & download keep full frontmatter intact!)
  const { body } = extractSkillFrontmatter(markdown || '');
  // Normalize GitHub-style alert tags ([!IMPORTANT], [!NOTE], [!TIP], [!WARNING])
  // and single newlines inside blockquotes into readable bold callout headers before parsing.
  const normalized = body
    .replace(/^>\s*\[!(IMPORTANT|WARNING|CAUTION|NOTE|TIP)\]\s*$/gim, (_, kind: string) => {
      const labelMap: Record<string, string> = {
        IMPORTANT: 'PENTING',
        WARNING: 'PERHATIAN',
        CAUTION: 'PERINGATAN',
        NOTE: 'CATATAN',
        TIP: 'TIPS',
      };
      return `> **${labelMap[kind.toUpperCase()] || kind.toUpperCase()}**  `;
    })
    .replace(/(^>\s*\*\*Format:\*\*[^\n]+)\n(>\s*\*\*Cara pakai)/gm, '$1  \n$2');
  const rawHtml = await marked.parse(normalized);
  return sanitizeHtmlStrict(rawHtml);
}
