// Simple markdown parser for comments
// Supports: bold, italic, code, links, lists, mentions, and newlines

export type TokenType =
  | "text"
  | "bold"
  | "italic"
  | "code"
  | "link"
  | "list_item"
  | "newline"
  | "mention";

export interface ParsedToken {
  type: TokenType;
  content: string;
  href?: string; // For links
  userId?: string; // For mentions
}

// URL detection regex
const URL_REGEX = /(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/g;

// Mention detection regex (e.g., @john or @[user-id])
const MENTION_REGEX = /@\[([^\]]+)\]|@(\w+)/g;

/**
 * Parse markdown-like text into tokens for rendering
 */
export function parseMarkdown(text: string): ParsedToken[] {
  const tokens: ParsedToken[] = [];
  const lines = text.split("\n");

  lines.forEach((line, lineIndex) => {
    // Add newline token between lines (but not before first line)
    if (lineIndex > 0) {
      tokens.push({ type: "newline", content: "" });
    }

    // Check for list item
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      const content = line.trim().slice(2);
      tokens.push({
        type: "list_item",
        content: parseInlineContent(content),
      });
      return;
    }

    // Parse inline content
    const inlineTokens = parseInline(line);
    tokens.push(...inlineTokens);
  });

  return tokens;
}

/**
 * Parse inline markdown (bold, italic, code, links, mentions)
 */
function parseInline(text: string): ParsedToken[] {
  const tokens: ParsedToken[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    // Try to match patterns in order of priority

    // 1. Code (backticks) - highest priority to preserve content
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      tokens.push({ type: "code", content: codeMatch[1] });
      remaining = remaining.slice(codeMatch[0].length);
      continue;
    }

    // 2. Bold (**text**)
    const boldMatch = remaining.match(/^\*\*([^*]+)\*\*/);
    if (boldMatch) {
      tokens.push({ type: "bold", content: boldMatch[1] });
      remaining = remaining.slice(boldMatch[0].length);
      continue;
    }

    // 3. Italic (*text*)
    const italicMatch = remaining.match(/^\*([^*]+)\*/);
    if (italicMatch) {
      tokens.push({ type: "italic", content: italicMatch[1] });
      remaining = remaining.slice(italicMatch[0].length);
      continue;
    }

    // 4. URLs
    const urlMatch = remaining.match(/^(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/);
    if (urlMatch) {
      tokens.push({
        type: "link",
        content: urlMatch[1],
        href: urlMatch[1],
      });
      remaining = remaining.slice(urlMatch[0].length);
      continue;
    }

    // 5. Mentions with ID: @[user-id]
    const mentionIdMatch = remaining.match(/^@\[([^\]]+)\]/);
    if (mentionIdMatch) {
      tokens.push({
        type: "mention",
        content: mentionIdMatch[1],
        userId: mentionIdMatch[1],
      });
      remaining = remaining.slice(mentionIdMatch[0].length);
      continue;
    }

    // 6. Mentions with name: @username
    const mentionNameMatch = remaining.match(/^@(\w+)/);
    if (mentionNameMatch) {
      tokens.push({
        type: "mention",
        content: mentionNameMatch[1],
      });
      remaining = remaining.slice(mentionNameMatch[0].length);
      continue;
    }

    // No match - consume one character as text
    // But try to batch consecutive text characters
    let textEnd = 1;
    while (textEnd < remaining.length) {
      const char = remaining[textEnd];
      // Check if next position could start a pattern
      if (
        char === "`" ||
        char === "*" ||
        char === "@" ||
        remaining.slice(textEnd).match(/^https?:\/\//)
      ) {
        break;
      }
      textEnd++;
    }

    tokens.push({ type: "text", content: remaining.slice(0, textEnd) });
    remaining = remaining.slice(textEnd);
  }

  return tokens;
}

/**
 * Parse inline content and return as string (for nested contexts)
 */
function parseInlineContent(text: string): string {
  // For list items, we just return the text as-is for now
  // The rendering component will handle further formatting
  return text;
}

/**
 * Convert parsed tokens back to plain text
 */
export function tokensToPlainText(tokens: ParsedToken[]): string {
  return tokens
    .map((token) => {
      switch (token.type) {
        case "newline":
          return "\n";
        case "list_item":
          return `- ${token.content}`;
        case "mention":
          return `@${token.content}`;
        default:
          return token.content;
      }
    })
    .join("");
}

/**
 * Convert plain text to markdown (escape special characters)
 */
export function escapeMarkdown(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\*/g, "\\*")
    .replace(/`/g, "\\`")
    .replace(/@/g, "\\@");
}

/**
 * Extract mentions from text
 */
export function extractMentions(text: string): Array<{ name: string; userId?: string }> {
  const mentions: Array<{ name: string; userId?: string }> = [];
  let match;

  // Reset regex
  MENTION_REGEX.lastIndex = 0;

  while ((match = MENTION_REGEX.exec(text)) !== null) {
    if (match[1]) {
      // @[user-id] format
      mentions.push({ name: match[1], userId: match[1] });
    } else if (match[2]) {
      // @username format
      mentions.push({ name: match[2] });
    }
  }

  return mentions;
}

/**
 * Replace mention placeholders with display names
 */
export function replaceMentions(
  text: string,
  mentionMap: Map<string, string>
): string {
  return text.replace(MENTION_REGEX, (match, userId, username) => {
    const id = userId || username;
    const displayName = mentionMap.get(id);
    return displayName ? `@${displayName}` : match;
  });
}

/**
 * Format text for display with HTML entities escaped
 */
export function sanitizeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

/**
 * Check if text contains any formatting
 */
export function hasFormatting(text: string): boolean {
  return (
    /\*\*[^*]+\*\*/.test(text) || // Bold
    /\*[^*]+\*/.test(text) || // Italic
    /`[^`]+`/.test(text) || // Code
    /^[-*] /m.test(text) || // List
    /@[\w\[\]]+/.test(text) // Mention
  );
}

/**
 * Convert markdown to HTML string (for rich text preview)
 */
export function markdownToHtml(text: string, brandColor: string = "#ff6600"): string {
  const tokens = parseMarkdown(text);

  return tokens
    .map((token) => {
      const content = sanitizeHtml(token.content);

      switch (token.type) {
        case "bold":
          return `<strong class="font-semibold">${content}</strong>`;
        case "italic":
          return `<em class="italic">${content}</em>`;
        case "code":
          return `<code class="px-1.5 py-0.5 bg-gray-100 rounded font-mono text-sm" style="color: ${brandColor}">${content}</code>`;
        case "link":
          return `<a href="${token.href}" target="_blank" rel="noopener noreferrer" class="underline hover:no-underline" style="color: ${brandColor}">${content}</a>`;
        case "list_item":
          return `<li class="ml-4">${content}</li>`;
        case "newline":
          return "<br/>";
        case "mention":
          return `<span class="inline-flex items-center px-1.5 py-0.5 rounded font-medium text-sm" style="background-color: ${brandColor}20; color: ${brandColor}">@${content}</span>`;
        case "text":
        default:
          return content;
      }
    })
    .join("");
}
