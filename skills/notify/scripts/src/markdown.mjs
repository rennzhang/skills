export function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

/**
 * Minimal zero-dependency block parser for basic Markdown:
 * fenced code blocks, ATX headings, hr, blockquotes, ordered/unordered lists, paragraphs.
 */
function parseBlocks(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fenceMatch = line.match(/^(`{3,}|~{3,})([^\n]*)$/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const lang = fenceMatch[2].trim().split(/\s+/)[0] || "";
      const codeLines = [];
      i += 1;
      const closeRe = new RegExp(`^${marker[0]}{${marker.length},}\\s*$`);
      while (i < lines.length && !closeRe.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", language: lang, text: codeLines.join("\n") });
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      blocks.push({ type: "heading", level: headingMatch[1].length, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    if (/^(?:---+|\*\*\*+|___+)\s*$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", text: quoteLines.join("\n") });
      continue;
    }

    const listMatch = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (!m) break;
        const depth = Math.floor(m[1].length / 2);
        const ordered = /\d+\./.test(m[2]);
        const number = ordered ? Number.parseInt(m[2], 10) : 0;
        items.push({ depth, ordered, number, text: m[3] });
        i += 1;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length
      && lines[i].trim()
      && !/^(`{3,}|~{3,})/.test(lines[i])
      && !/^#{1,6}\s+/.test(lines[i])
      && !/^(?:---+|\*\*\*+|___+)\s*$/.test(lines[i].trim())
      && !/^>\s?/.test(lines[i])
      && !/^(\s*)([-*+]|\d+\.)\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join("\n") });
  }

  return blocks;
}

function renderInline(text, mode) {
  const tokens = [];
  const stash = (rendered) => {
    const id = `\u0000${tokens.length}\u0000`;
    tokens.push(rendered);
    return id;
  };

  let out = String(text || "");

  // Protect inline code spans first so markers inside backticks are never reinterpreted.
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    if (mode === "html") return stash(`<code>${escapeHtml(code)}</code>`);
    if (mode === "plain") return stash(code);
    return stash(`\`${code.replaceAll("`", "")}\``);
  });

  // Images and links
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => {
    const label = alt.trim();
    if (mode === "html") return stash(`<a href="${escapeAttr(src)}">${escapeHtml(label || src)}</a>`);
    if (mode === "plain") return stash(label);
    return stash(label || src);
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    if (mode === "html") return stash(`<a href="${escapeAttr(href)}">${renderInline(label, "html")}</a>`);
    if (mode === "plain") return stash(label.trim() || href);
    return stash(`[${renderInline(label, "md")}](${href.replace(/\)/g, "%29")})`);
  });

  if (mode === "html") out = escapeHtml(out);

  // Bold, strikethrough, italic
  out = out.replace(/\*\*([^*]+)\*\*/g, (_, inner) => (mode === "html" ? `<b>${inner}</b>` : mode === "plain" ? inner : `**${inner}**`));
  out = out.replace(/~~([^~]+)~~/g, (_, inner) => (mode === "html" ? `<s>${inner}</s>` : mode === "plain" ? inner : `~~${inner}~~`));
  out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, (_, pre, inner) => (mode === "html" ? `${pre}<i>${inner}</i>` : mode === "plain" ? `${pre}${inner}` : `${pre}*${inner}*`));

  return out.replace(/\u0000(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] ?? "");
}

function fencedCode(content, language = "") {
  const runs = content.match(/`+/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, longest + 1));
  const lang = String(language || "").replace(/[^A-Za-z0-9_+#.-]/g, "");
  return `${fence}${lang}\n${content.endsWith("\n") ? content : `${content}\n`}${fence}`;
}

export function extractHeadings(markdown, level = 2) {
  return parseBlocks(markdown)
    .filter((block) => block.type === "heading" && block.level === level)
    .map((block) => renderInline(block.text, "plain").trim());
}

export function telegramHtml(markdown) {
  const parts = parseBlocks(markdown).map((block) => {
    switch (block.type) {
      case "heading":
        return `<b>${renderInline(block.text, "html")}</b>`;
      case "paragraph":
        return renderInline(block.text, "html");
      case "blockquote":
        return `<blockquote>${renderInline(block.text, "html").trim()}</blockquote>`;
      case "code":
        return `<pre>${escapeHtml(block.text.replace(/\n$/, ""))}</pre>`;
      case "hr":
        return "———";
      case "list":
        return block.items
          .map((item) => {
            const marker = item.ordered ? `${item.number}.` : "•";
            return `${"  ".repeat(item.depth)}${marker} ${renderInline(item.text, "html").trim()}`;
          })
          .join("\n");
      default:
        return "";
    }
  });
  return parts.filter(Boolean).join("\n\n").trim();
}

function renderMarkdownBase(markdown, { heading, blockquote }) {
  const parts = parseBlocks(markdown).map((block) => {
    switch (block.type) {
      case "heading":
        return heading(renderInline(block.text, "md"), block.level);
      case "paragraph":
        return renderInline(block.text, "md");
      case "blockquote":
        return blockquote(renderInline(block.text, "md"));
      case "code":
        return fencedCode(block.text, block.language);
      case "hr":
        return "———";
      case "list":
        return block.items
          .map((item) => {
            const marker = item.ordered ? `${item.number}.` : "-";
            return `${"  ".repeat(item.depth)}${marker} ${renderInline(item.text, "md").trim()}`;
          })
          .join("\n");
      default:
        return "";
    }
  });
  return parts.filter(Boolean).join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function feishuMarkdown(markdown) {
  return renderMarkdownBase(markdown, {
    heading: (text) => `**${text.trim()}**`,
    blockquote: (text) => text.trim(),
  });
}

function clipMarkdown(text, limit) {
  if (text.length <= limit) return text;
  const suffix = "\n\n...";
  let clipped = text.slice(0, Math.max(0, limit - suffix.length)).trimEnd();
  const fenceMatches = clipped.match(/^```/gm);
  if (fenceMatches && fenceMatches.length % 2 === 1) {
    const lastFence = clipped.lastIndexOf("\n```");
    clipped = lastFence >= 0 ? clipped.slice(0, lastFence).trimEnd() : `${clipped}\n\`\`\``;
  }
  return `${clipped}${suffix}`;
}

export function barkMarkdown(markdown, limit) {
  const rendered = renderMarkdownBase(markdown, {
    heading: (text, level) => `${"#".repeat(Math.min(Math.max(level || 2, 1), 6))} ${text.trim()}`,
    blockquote: (text) => text.trim().split("\n").map((line) => `> ${line}`).join("\n"),
  });
  return clipMarkdown(rendered, limit);
}

export function plainPreview(markdown, limit) {
  const text = parseBlocks(markdown)
    .map((block) => {
      if (block.type === "list") return block.items.map((item) => renderInline(item.text, "plain").trim()).join(" ");
      if (block.type === "code") return block.text.trim();
      if (block.type === "hr") return "";
      return renderInline(block.text || "", "plain").trim();
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= limit) return text;
  return `${text.slice(0, Math.max(0, limit - 3)).trimEnd()}...`;
}
