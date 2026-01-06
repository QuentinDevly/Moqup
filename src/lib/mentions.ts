/**
 * Mentions system for annotations and comments
 * Format: @[userId:displayName]
 */

export interface ParsedMention {
  userId: string;
  displayName: string;
  startIndex: number;
  endIndex: number;
  rawText: string;
}

export interface MentionUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role?: string;
  isOwner?: boolean;
  recentlyMentioned?: boolean;
}

// Regex to match @[userId:displayName] format
const MENTION_REGEX = /@\[([^:]+):([^\]]+)\]/g;

// Regex to detect @trigger (when user types @)
const TRIGGER_REGEX = /@(\w*)$/;

/**
 * Parse text to extract all mentions
 */
export function parseMentions(text: string): ParsedMention[] {
  const mentions: ParsedMention[] = [];
  let match;

  while ((match = MENTION_REGEX.exec(text)) !== null) {
    mentions.push({
      userId: match[1],
      displayName: match[2],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
      rawText: match[0],
    });
  }

  return mentions;
}

/**
 * Extract user IDs from text containing mentions
 */
export function extractMentionedUserIds(text: string): string[] {
  const mentions = parseMentions(text);
  return [...new Set(mentions.map((m) => m.userId))];
}

/**
 * Format mention for storage: @[userId:displayName]
 */
export function formatMention(userId: string, displayName: string): string {
  return `@[${userId}:${displayName}]`;
}

/**
 * Convert stored mention format to display format
 * @[userId:displayName] -> @displayName (styled)
 */
export function formatMentionForDisplay(text: string): string {
  return text.replace(MENTION_REGEX, "@$2");
}

/**
 * Convert text with mentions to HTML for rendering
 * Mentions are wrapped in styled spans
 */
export function mentionsToHtml(text: string, brandColor: string = "#ff6600"): string {
  return text.replace(
    MENTION_REGEX,
    `<span class="mention" data-user-id="$1" style="color: ${brandColor}; font-weight: 500; cursor: pointer;">@$2</span>`
  );
}

/**
 * Convert text with mentions to React-friendly segments
 */
export interface TextSegment {
  type: "text" | "mention";
  content: string;
  userId?: string;
  displayName?: string;
}

export function parseTextWithMentions(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  let match;

  const regex = new RegExp(MENTION_REGEX.source, "g");

  while ((match = regex.exec(text)) !== null) {
    // Add text before the mention
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        content: text.slice(lastIndex, match.index),
      });
    }

    // Add the mention
    segments.push({
      type: "mention",
      content: `@${match[2]}`,
      userId: match[1],
      displayName: match[2],
    });

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    segments.push({
      type: "text",
      content: text.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Check if cursor position is at a mention trigger (@)
 * Returns the search query if triggered, null otherwise
 */
export function getMentionTrigger(text: string, cursorPosition: number): string | null {
  const textBeforeCursor = text.slice(0, cursorPosition);
  const match = TRIGGER_REGEX.exec(textBeforeCursor);

  if (match) {
    return match[1]; // Return the search query after @
  }

  return null;
}

/**
 * Get the trigger position in the text
 */
export function getMentionTriggerPosition(text: string, cursorPosition: number): number | null {
  const textBeforeCursor = text.slice(0, cursorPosition);
  const match = TRIGGER_REGEX.exec(textBeforeCursor);

  if (match) {
    return match.index;
  }

  return null;
}

/**
 * Replace the mention trigger with the formatted mention
 */
export function insertMention(
  text: string,
  cursorPosition: number,
  user: MentionUser
): { text: string; newCursorPosition: number } {
  const triggerPosition = getMentionTriggerPosition(text, cursorPosition);

  if (triggerPosition === null) {
    return { text, newCursorPosition: cursorPosition };
  }

  const beforeTrigger = text.slice(0, triggerPosition);
  const afterCursor = text.slice(cursorPosition);
  const mention = formatMention(user.id, user.displayName);

  const newText = beforeTrigger + mention + " " + afterCursor;
  const newCursorPosition = beforeTrigger.length + mention.length + 1;

  return { text: newText, newCursorPosition };
}

/**
 * Filter users based on search query
 */
export function filterMentionUsers(
  users: MentionUser[],
  query: string,
  currentUserId?: string
): MentionUser[] {
  const normalizedQuery = query.toLowerCase().trim();

  // Filter out current user and match query
  let filtered = users.filter((user) => {
    if (currentUserId && user.id === currentUserId) return false;

    const displayName = user.displayName.toLowerCase();
    const email = user.email.toLowerCase();

    return displayName.includes(normalizedQuery) || email.includes(normalizedQuery);
  });

  // Sort: recently mentioned first, then owner, then alphabetically
  filtered.sort((a, b) => {
    // Recently mentioned first
    if (a.recentlyMentioned && !b.recentlyMentioned) return -1;
    if (!a.recentlyMentioned && b.recentlyMentioned) return 1;

    // Owner next
    if (a.isOwner && !b.isOwner) return -1;
    if (!a.isOwner && b.isOwner) return 1;

    // Alphabetically
    return a.displayName.localeCompare(b.displayName);
  });

  return filtered;
}

/**
 * Create "Mention Everyone" special user
 */
export function createEveryoneMention(): MentionUser {
  return {
    id: "everyone",
    email: "",
    displayName: "tout le monde",
    role: "Notifier tous les membres",
  };
}

/**
 * Strip mentions from text (for plain text preview)
 */
export function stripMentions(text: string): string {
  return text.replace(MENTION_REGEX, "@$2");
}

/**
 * Count mentions in text
 */
export function countMentions(text: string): number {
  const matches = text.match(MENTION_REGEX);
  return matches ? matches.length : 0;
}

/**
 * Check if text contains a specific user mention
 */
export function containsMention(text: string, userId: string): boolean {
  const mentions = parseMentions(text);
  return mentions.some((m) => m.userId === userId);
}

/**
 * Check if text contains "everyone" mention
 */
export function containsEveryoneMention(text: string): boolean {
  return containsMention(text, "everyone");
}
