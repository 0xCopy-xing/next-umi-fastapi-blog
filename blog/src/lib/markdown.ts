import hljs from "highlight.js";
import katex from "katex";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { assetUrl } from "./assets";

export type TocHeading = {
  id: string;
  text: string;
  depth: number;
};

type SimpleRecord = Record<string, any>;

const SHOKA_CLASSES = new Set([
  "red",
  "pink",
  "orange",
  "yellow",
  "green",
  "aqua",
  "blue",
  "purple",
  "grey",
  "rainbow",
  "kbd",
  "label",
  "default",
  "primary",
  "info",
  "success",
  "warning",
  "danger",
  "wavy",
  "dot",
  "blur",
  "quiz",
  "multi",
  "true",
  "fill",
  "options",
  "correct",
  "gap",
  "mistake",
]);

function escapeHtml(value = "") {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripFrontMatter(content: string) {
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

function isBlankLine(value?: string) {
  return !value || value.trim() === "";
}

function isHorizontalRuleLine(value?: string) {
  return !!value && /^([-*_])(?:\s*\1){2,}\s*$/.test(value.trim());
}

function shouldPromoteHeading(text: string) {
  const clean = text.trim();
  return clean.length > 1 && clean.length <= 88 && !/[。！？!?；;：:]$/.test(clean);
}

function toMarkdownHeading(depth: number, line: string) {
  return `${"#".repeat(depth)} ${line.trim()}`;
}

function isFlowMarkerLine(value?: string) {
  return !!value && /^[↓↑←→↔↕\-–—=|｜\s]+$/.test(value.trim());
}

function isMarkdownControlLine(value?: string) {
  const clean = value?.trim() || "";
  return /^(#{1,6}|>{1,3}\s|[-*+]\s|\d+[.)、．]\s|\|)/.test(clean) || /^<\/?[a-z][\s\S]*>/i.test(clean);
}

function isBodyLikeLine(value?: string) {
  const clean = value?.trim() || "";
  if (!clean || isHorizontalRuleLine(clean) || isFlowMarkerLine(clean)) return false;
  if (/^[-*+]\s/.test(clean)) return clean.length >= 24;
  return clean.length >= 34 || /[。！？!?；;]$/.test(clean);
}

function plainTextHeadingCandidate(line: string) {
  const clean = line.trim();
  if (!shouldPromoteHeading(clean)) return false;
  if (clean.length > 72) return false;
  if (isMarkdownControlLine(clean) || isHorizontalRuleLine(clean) || isFlowMarkerLine(clean)) return false;
  if (/^(https?:\/\/|www\.|mailto:)/i.test(clean)) return false;
  if (/^\[[^\]]*\]$/.test(clean) || /^【[^】]*】$/.test(clean)) return false;
  if (/^(来源|链接|备注|说明|注意|举例|例如|提示)[：:]/.test(clean)) return false;
  if (/[=＝×]/.test(clean)) return false;
  return /^[\p{L}\p{N}]/u.test(clean);
}

function numberedSectionCandidate(line: string) {
  const clean = line.trim();
  const match = clean.match(/^(\d{1,2})[.．、]\s+(.+)$/);
  if (!match) return null;

  const title = match[2].trim();
  if (title.length > 72 || !shouldPromoteHeading(title)) return null;
  if (/^(https?:\/\/|www\.)/i.test(title)) return null;

  return { number: Number(match[1]), title };
}

function collectNumberedHeadingIndexes(lines: string[]) {
  const indexes = new Set<number>();
  const candidates: Array<{ index: number; number: number }> = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  lines.forEach((line, index) => {
    const clean = line.trim();
    const fence = clean.match(/^(`{3,}|~{3,})/);

    if (fence) {
      const char = fence[1][0];
      const len = fence[1].length;
      if (!inFence) {
        inFence = true;
        fenceChar = char;
        fenceLen = len;
      } else if (char === fenceChar && len >= fenceLen && /^(`{3,}|~{3,})\s*$/.test(clean)) {
        inFence = false;
      }
      return;
    }

    if (inFence) return;

    const current = numberedSectionCandidate(clean);
    if (!current) return;

    const next = numberedSectionCandidate(lines[index + 1] || "");
    if (next && next.number === current.number + 1) return;

    candidates.push({ index, number: current.number });
  });

  let sequence: Array<{ index: number; number: number }> = [];
  const flush = () => {
    if (sequence.length >= 2) sequence.forEach((item) => indexes.add(item.index));
    sequence = [];
  };

  for (const candidate of candidates) {
    if (candidate.number === 1) {
      flush();
      sequence = [candidate];
    } else if (sequence.length > 0 && candidate.number === sequence[sequence.length - 1].number + 1) {
      sequence.push(candidate);
    } else {
      flush();
    }
  }
  flush();

  return indexes;
}

function collectPlainTextHeadingIndexes(lines: string[]) {
  const indexes = new Set<number>();
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  lines.forEach((line, index) => {
    const clean = line.trim();
    const fence = clean.match(/^(`{3,}|~{3,})/);

    if (fence) {
      const char = fence[1][0];
      const len = fence[1].length;
      if (!inFence) {
        inFence = true;
        fenceChar = char;
        fenceLen = len;
      } else if (char === fenceChar && len >= fenceLen && /^(`{3,}|~{3,})\s*$/.test(clean)) {
        inFence = false;
      }
      return;
    }

    if (inFence || !plainTextHeadingCandidate(clean)) return;

    const prev = lines[index - 1]?.trim() || "";
    const next = lines[index + 1]?.trim() || "";
    const afterNext = lines[index + 2]?.trim() || "";
    if (isFlowMarkerLine(prev) || isFlowMarkerLine(next)) return;

    const hasNextBody = isBodyLikeLine(next) || /^[-*+]\s/.test(next);
    const hasBodyContext = index === 0 || isBlankLine(prev) || isHorizontalRuleLine(prev) || isBodyLikeLine(prev);
    const hasSeparatedContext = isBlankLine(prev) || isBlankLine(next) || isHorizontalRuleLine(prev) || isHorizontalRuleLine(next);
    const isShortBetweenParagraphs = clean.length <= 36 && hasBodyContext && hasNextBody;
    const isTitleThenBody = clean.length <= 48 && hasBodyContext && hasNextBody && !plainTextHeadingCandidate(next);
    const isOpeningTitle = index === 0 && hasNextBody && !plainTextHeadingCandidate(next);
    const isSeparatedTitle = clean.length <= 64 && hasSeparatedContext && hasNextBody && !plainTextHeadingCandidate(afterNext);

    if (isOpeningTitle || isShortBetweenParagraphs || isTitleThenBody || isSeparatedTitle) {
      indexes.add(index);
    }
  });

  return indexes;
}

function implicitHeadingDepth(line: string, prev?: string, next?: string) {
  const clean = line.trim();
  if (!clean) return 0;
  if (/^(#{1,6}|>{1,3}\s|[-*+]\s|\d+\.\s|\|)/.test(clean)) return 0;
  if (/^<\/?[a-z][\s\S]*>/i.test(clean)) return 0;
  if (!shouldPromoteHeading(clean)) return 0;

  if (/^第[一二三四五六七八九十百千万\d]+[章节篇部节回讲课步](?:[\s:：、.．-].*)?$/.test(clean)) return 2;
  if (/^(原因|方法|步骤|阶段|部分|问题|提示|风险|场景)[一二三四五六七八九十百千万\d]+[：:、.．]\s*\S/.test(clean)) return 3;
  if (/^[一二三四五六七八九十百千万]+[、.．]\s*\S/.test(clean)) return 2;
  if (/^[（(][一二三四五六七八九十百千万\d]+[）)]\s*\S/.test(clean)) return 3;
  if (/^\d+(?:\.\d+)+[、.．\s]+\S/.test(clean)) return 3;

  if (isHorizontalRuleLine(prev) && /^[\p{L}\p{N}]/u.test(clean) && clean.length <= 72) return 2;

  const standalone = isBlankLine(prev) && isBlankLine(next);
  if (standalone && /^\d{1,2}[、.．]\s*\S/.test(clean)) return 2;
  if (standalone && /^[\p{L}\p{N}][\p{L}\p{N}\s「」『』《》【】（）()：:、\-—]{1,60}$/u.test(clean)) return 2;
  return 0;
}

function normalizeImplicitHeadings(content: string) {
  const lines = content.split(/\r?\n/);
  const numberedHeadingIndexes = collectNumberedHeadingIndexes(lines);
  const plainTextHeadingIndexes = collectPlainTextHeadingIndexes(lines);
  const output: string[] = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const clean = line.trim();
    const fence = clean.match(/^(`{3,}|~{3,})/);

    if (fence) {
      const char = fence[1][0];
      const len = fence[1].length;
      if (!inFence) {
        inFence = true;
        fenceChar = char;
        fenceLen = len;
      } else if (char === fenceChar && len >= fenceLen && /^(`{3,}|~{3,})\s*$/.test(clean)) {
        inFence = false;
      }
      output.push(line);
      continue;
    }

    if (inFence) {
      output.push(line);
      continue;
    }

    if (numberedHeadingIndexes.has(index)) {
      output.push(toMarkdownHeading(2, clean));
      continue;
    }

    if (plainTextHeadingIndexes.has(index)) {
      output.push(toMarkdownHeading(2, clean));
      continue;
    }

    const fullWidthHeading = clean.match(/^(＃{1,6})\s*(.+)$/);
    if (fullWidthHeading) {
      output.push(`${"#".repeat(fullWidthHeading[1].length)} ${fullWidthHeading[2].trim()}`);
      continue;
    }

    const depth = implicitHeadingDepth(clean, lines[index - 1], lines[index + 1]);
    output.push(depth ? toMarkdownHeading(depth, clean) : line);
  }

  return output.join("\n");
}

function textFromTokens(tokens: unknown[]): string {
  return tokens
    .map((token: any) => {
      if (typeof token?.text === "string") return token.text;
      if (Array.isArray(token?.tokens)) return textFromTokens(token.tokens);
      return "";
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(text: string, index: number) {
  const ascii = text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
  return ascii || `heading-${index + 1}`;
}

function safeClasses(source = "") {
  const classes = source
    .split(/\s+/)
    .map((item) => item.trim().replace(/^\./, ""))
    .filter((item) => /^[a-zA-Z][\w-]*$/.test(item) && SHOKA_CLASSES.has(item));

  return [...new Set(classes.flatMap((item) => [item, `shoka-${item}`]))].join(" ");
}

function parseMeta(meta = "") {
  const data: Record<string, string> = {};
  meta.replace(/(\w+)="([^"]*)"/g, (_match, key, value) => {
    data[key] = value;
    return "";
  });
  const mark = meta.match(/mark:([0-9,\-]+)/);
  if (mark) data.mark = mark[1];
  const command = meta.match(/command:\(([^)]*)\)/);
  if (command) data.command = command[1];
  return data;
}

function parseSimpleYaml(lines: string[]) {
  const items: SimpleRecord[] = [];
  let current: SimpleRecord | null = null;
  let listKey: string | null = null;

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    const itemMatch = line.match(/^\s*-\s*(?:(\w+)\s*:?\s*(.*))?$/);
    if (itemMatch && !line.startsWith("    -")) {
      current = {};
      items.push(current);
      listKey = null;
      if (itemMatch[1]) current[itemMatch[1]] = cleanYamlValue(itemMatch[2]);
      continue;
    }
    if (!current) continue;

    const listItem = line.match(/^\s{4,}-\s*(.+)$/);
    if (listItem && listKey) {
      current[listKey] = Array.isArray(current[listKey]) ? current[listKey] : [];
      current[listKey].push(cleanYamlValue(listItem[1]));
      continue;
    }

    const prop = line.match(/^\s+(\w+)\s*:?\s*(.*)$/);
    if (prop) {
      const [, key, value] = prop;
      if (value === "") {
        current[key] = [];
        listKey = key;
      } else {
        current[key] = cleanYamlValue(value);
        listKey = null;
      }
    }
  }

  return items;
}

function cleanYamlValue(value = "") {
  return value.trim().replace(/^['"]|['"]$/g, "");
}

function renderFriendLinks(lines: string[]) {
  const items = parseSimpleYaml(lines);
  const cards = items
    .filter((item) => item.site && item.url)
    .map((item) => {
      const color = /^#[0-9a-fA-F]{3,8}$/.test(item.color || "") ? ` style="--link-color:${escapeHtml(item.color)}"` : "";
      const image = item.image ? `<img src="${escapeHtml(item.image)}" alt="" />` : "";
      const desc = item.desc ? `<p>${escapeHtml(item.desc)}</p>` : "";
      return `<a class="friend-link-card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"${color}>${image}<div><strong>${escapeHtml(item.site)}</strong><span>${escapeHtml(item.owner || "")}</span>${desc}</div></a>`;
    })
    .join("");

  return `<div class="friend-links-grid">${cards}</div>`;
}

function renderMedia(type: "audio" | "video", lines: string[]) {
  const items = parseSimpleYaml(lines);
  const body = items
    .map((item) => {
      const urls = Array.isArray(item.list) ? item.list : item.url ? [item.url] : [];
      const title = item.title || item.name || "";
      const fallbackTitle = type === "audio"
        ? '<span data-i18n-key="audio">音声</span>'
        : '<span data-i18n-key="video">動画</span>';
      const caption = title ? escapeHtml(title) : fallbackTitle;
      return urls
        .map((url: string) => {
          const safeUrl = escapeHtml(url);
          if (type === "video") {
            return `<figure class="shoka-media-card"><figcaption>${caption}</figcaption><video src="${safeUrl}" controls preload="metadata"></video></figure>`;
          }
          return `<figure class="shoka-media-card"><figcaption>${caption}</figcaption><audio src="${safeUrl}" controls preload="metadata"></audio><a href="${safeUrl}" target="_blank" rel="noopener noreferrer" data-i18n-key="openAudioLink">音声リンクを開く</a></figure>`;
        })
        .join("");
    })
    .join("");
  return `<div class="shoka-media-grid shoka-media-${type}">${body}</div>`;
}

function processOutsideProtectedRegions(text: string, fn: (segment: string) => string) {
  const protectedRegex = /(^`{3,}.*\n[\s\S]*?^`{3,}\s*$|^~{3,}.*\n[\s\S]*?^~{3,}\s*$|`[^`\n]+`)/gm;
  let lastIndex = 0;
  const parts: string[] = [];

  for (let match = protectedRegex.exec(text); match; match = protectedRegex.exec(text)) {
    if (match.index > lastIndex) parts.push(fn(text.slice(lastIndex, match.index)));
    parts.push(match[0]);
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(fn(text.slice(lastIndex)));

  return parts.join("");
}

function renderMathSegment(segment: string) {
  segment = segment.replace(/\$\$([\s\S]+?)\$\$/g, (_match, math) => {
    try {
      return `<div class="math-block">${katex.renderToString(math.trim(), { displayMode: true, throwOnError: false })}</div>`;
    } catch {
      return `<pre class="math-error">${escapeHtml(math)}</pre>`;
    }
  });

  return segment.replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_match, prefix, math) => {
    try {
      return `${prefix}<span class="math-inline">${katex.renderToString(math.trim(), { displayMode: false, throwOnError: false })}</span>`;
    } catch {
      return `${prefix}<code>${escapeHtml(math)}</code>`;
    }
  });
}

function preprocessInlineSyntax(content: string) {
  return processOutsideProtectedRegions(content, (segment) => {
    segment = renderMathSegment(segment);
    segment = segment.replace(/\+\+(.+?)\+\+(?:\{((?:\.[\w-]+\s*)+)\})?/g, (_match, text, classes) => {
      return `<ins class="${safeClasses(classes || "")}">${text}</ins>`;
    });
    segment = segment.replace(/==(.+?)==/g, "<mark>$1</mark>");
    segment = segment.replace(/!!(.+?)!!(?:\{((?:\.[\w-]+\s*)+)\})?/g, (_match, text, classes) => {
      const cls = safeClasses(`.spoiler ${classes || ""}`) || "spoiler shoka-spoiler";
      return `<span class="${cls}" tabindex="0">${text}</span>`;
    });
    segment = segment.replace(/\{([^{}\n]+)\^([^{}\n]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
    segment = segment.replace(/(?<![~\\])~([^~\s][^~\n]*?)~(?!~)/g, "<sub>$1</sub>");
    segment = segment.replace(/(?<![\\^])\^([^^\s][^^\n]*?)\^/g, "<sup>$1</sup>");
    segment = segment.replace(/\[([^\]\n]+)\]\{((?:\.[\w-]+\s*)+)\}/g, (_match, text, classes) => {
      return `<span class="${safeClasses(classes)}">${text}</span>`;
    });
    return segment;
  });
}

function processBlocks(content: string, renderInner: (source: string) => string, depth = 0): string {
  if (depth > 8) return content;
  const lines = content.split(/\r?\n/);
  const output: string[] = [];
  let i = 0;
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let pendingTabId = "";
  let pendingTabs: Array<{ title: string; body: string }> = [];

  const flushTabs = () => {
    if (!pendingTabId || pendingTabs.length === 0) return;
    const id = escapeHtml(pendingTabId);
    output.push(`<div class="tab-group" data-tab-group="${id}">`);
    output.push('<div class="tab-headers" role="tablist">');
    pendingTabs.forEach((tab, index) => {
      output.push(`<button type="button" class="tab-header${index === 0 ? " active" : ""}" role="tab" aria-selected="${index === 0}" data-tab-index="${index}">${escapeHtml(tab.title)}</button>`);
    });
    output.push("</div>");
    pendingTabs.forEach((tab, index) => {
      output.push(`<div class="tab-panel${index === 0 ? " active" : ""}" role="tabpanel" data-tab-index="${index}">${renderInner(tab.body)}</div>`);
    });
    output.push("</div>");
    pendingTabId = "";
    pendingTabs = [];
  };

  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^(`{3,}|~{3,})/);
    if (fence) {
      const char = fence[1][0];
      const len = fence[1].length;
      if (!inFence) {
        flushTabs();
        inFence = true;
        fenceChar = char;
        fenceLen = len;
      } else if (char === fenceChar && len >= fenceLen && /^(`{3,}|~{3,})\s*$/.test(line)) {
        inFence = false;
      }
      output.push(line);
      i++;
      continue;
    }
    if (inFence) {
      output.push(line);
      i++;
      continue;
    }

    const note = line.match(/^:::([A-Za-z][\w-]*)(?:\{([^}]+)\})?(?:\s+(no-icon))?\s*$/);
    if (note) {
      flushTabs();
      const [, style, rawAttrs, noIcon] = note;
      const inner = collectUntil(lines, i + 1, /^:::\s*$/);
      i = inner.next;
      if (style === "encrypted") {
        const password = rawAttrs?.match(/password="([^"]+)"/)?.[1] || "";
        output.push(`<div class="encrypted-block" data-password="${escapeHtml(password)}" data-content="${escapeHtml(renderInner(inner.body))}"><strong data-i18n-key="protectedContent">保護された内容</strong><p data-i18n-key="protectedHint">パスワードを入力すると、この Markdown 内容を表示できます。</p><input type="password" placeholder="パスワード" data-i18n-placeholder="password" /><button type="button" data-i18n-key="unlock">解除</button><div class="encrypted-message"></div></div>`);
      } else {
        output.push(`<div class="note-block note-${escapeHtml(style)}${noIcon ? " no-icon" : ""}"><div class="note-content">${renderInner(inner.body)}</div></div>`);
      }
      continue;
    }

    const collapse = line.match(/^\+\+\+([A-Za-z][\w-]*)\s+(.+)$/);
    if (collapse) {
      flushTabs();
      const inner = collectUntil(lines, i + 1, /^\+\+\+\s*$/);
      i = inner.next;
      output.push(`<details class="collapse-block collapse-${escapeHtml(collapse[1])}"><summary>${escapeHtml(collapse[2])}</summary><div class="collapse-content">${renderInner(inner.body)}</div></details>`);
      continue;
    }

    const tab = line.match(/^;;;(\S+)\s+(.+)$/);
    if (tab) {
      const inner = collectUntil(lines, i + 1, /^;;;\s*$/);
      i = inner.next;
      if (pendingTabId && pendingTabId !== tab[1]) flushTabs();
      pendingTabId = tab[1];
      pendingTabs.push({ title: tab[2], body: inner.body });
      continue;
    }

    if (line.trim() === "{% links %}") {
      flushTabs();
      const inner = collectUntil(lines, i + 1, /^\s*\{% endlinks %\}\s*$/);
      i = inner.next;
      output.push(renderFriendLinks(inner.body.split("\n")));
      continue;
    }

    const media = line.trim().match(/^\{% media (audio|video) %\}$/);
    if (media) {
      flushTabs();
      const inner = collectUntil(lines, i + 1, /^\s*\{% endmedia %\}\s*$/);
      i = inner.next;
      output.push(renderMedia(media[1] as "audio" | "video", inner.body.split("\n")));
      continue;
    }

    if (pendingTabId && line.trim() === "") {
      i++;
      continue;
    }
    flushTabs();
    output.push(line);
    i++;
  }

  flushTabs();
  return output.join("\n");
}

function collectUntil(lines: string[], start: number, closing: RegExp) {
  const body: string[] = [];
  let i = start;
  while (i < lines.length) {
    if (closing.test(lines[i])) {
      i++;
      break;
    }
    body.push(lines[i]);
    i++;
  }
  return { body: body.join("\n"), next: i };
}

function createRenderer(headings: TocHeading[]) {
  const renderer = new marked.Renderer();
  const seenIds = new Map<string, number>();

  renderer.heading = ({ tokens, depth }) => {
    const text = textFromTokens(tokens);
    const baseId = slugify(text, headings.length);
    const seen = seenIds.get(baseId) || 0;
    seenIds.set(baseId, seen + 1);
    const id = seen ? `${baseId}-${seen + 1}` : baseId;
    headings.push({ id, text, depth });
    return `<h${depth} id="${id}">${renderer.parser.parseInline(tokens)}</h${depth}>`;
  };

  renderer.code = ({ text, lang = "", escaped }) => {
    const [languageName = "text", ...metaParts] = lang.split(/\s+/);
    const language = languageName.toLowerCase();
    const meta = parseMeta(metaParts.join(" "));
    const code = escaped ? text : escapeHtml(text);
    const highlighted =
      language && hljs.getLanguage(language) && !["mermaid", "infographic"].includes(language)
        ? hljs.highlight(text, { language, ignoreIllegals: true }).value
        : code;
    const attrs = [
      `data-language="${escapeHtml(language || "text")}"`,
      meta.title ? `data-title="${escapeHtml(meta.title)}"` : "",
      meta.url ? `data-url="${escapeHtml(meta.url)}"` : "",
      meta.linkText ? `data-link-text="${escapeHtml(meta.linkText)}"` : "",
      meta.mark ? `data-mark="${escapeHtml(meta.mark)}"` : "",
      meta.command ? `data-command="${escapeHtml(meta.command)}"` : "",
    ]
      .filter(Boolean)
      .join(" ");
    return `<pre ${attrs}><code class="language-${escapeHtml(language)}">${highlighted}</code></pre>`;
  };

  renderer.paragraph = ({ tokens }) => {
    const text = textFromTokens(tokens);
    if (/^https?:\/\/\S+$/.test(text)) {
      const safeUrl = escapeHtml(text);
      const label = text.replace(/^https?:\/\//, "").replace(/\/$/, "");
      return `<a class="link-preview-card" href="${safeUrl}" target="_blank" rel="noopener noreferrer"><span data-i18n-key="linkPreview">リンクプレビュー</span><strong>${escapeHtml(label)}</strong><small>${safeUrl}</small></a>`;
    }
    return `<p>${renderer.parser.parseInline(tokens)}</p>`;
  };

  renderer.image = ({ href, title, text }) => {
    const safeHref = escapeHtml(assetUrl(href));
    const safeTitle = title ? ` title="${escapeHtml(title)}"` : "";
    return `<img src="${safeHref}" alt="${escapeHtml(text || "")}"${safeTitle} loading="lazy" />`;
  };

  return renderer;
}

export function renderMarkdown(content = "") {
  const headings: TocHeading[] = [];
  const renderer = createRenderer(headings);

  const renderInner = (source: string): string => {
    const normalized = normalizeImplicitHeadings(source);
    const processed = preprocessInlineSyntax(processBlocks(normalized, renderInner, 1));
    return marked.parse(processed, {
      async: false,
      breaks: true,
      gfm: true,
      renderer,
    }) as string;
  };

  const rawHtml = renderInner(stripFrontMatter(content));

  const html = sanitizeHtml(rawHtml, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "span",
      "mark",
      "ins",
      "sub",
      "sup",
      "ruby",
      "rt",
      "details",
      "summary",
      "button",
      "input",
      "figure",
      "figcaption",
      "audio",
      "video",
      "source",
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      "*": ["class", "id", "style", "role", "aria-selected", "tabindex", "data-i18n-key", "data-i18n-placeholder", "data-i18n-aria-label"],
      a: ["href", "name", "target", "rel", "class", "data-i18n-key"],
      audio: ["src", "controls", "preload"],
      video: ["src", "controls", "preload"],
      source: ["src", "type"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      input: ["type", "placeholder", "data-i18n-placeholder"],
      button: ["type", "data-tab-index", "data-i18n-key"],
      div: ["class", "id", "data-tab-group", "data-tab-index", "data-password", "data-content", "role", "aria-selected"],
      pre: ["class", "data-language", "data-title", "data-url", "data-link-text", "data-mark", "data-command"],
      code: ["class"],
      h1: ["id"],
      h2: ["id"],
      h3: ["id"],
      h4: ["id"],
      h5: ["id"],
      h6: ["id"],
      span: ["class", "tabindex"],
      ins: ["class"],
      details: ["class", "open"],
      summary: ["class"],
      figure: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel", "data"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        target: "_blank",
        rel: "noopener noreferrer",
      }),
    },
  });

  return { html, headings };
}
