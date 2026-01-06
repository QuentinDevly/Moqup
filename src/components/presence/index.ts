// Presence components for real-time collaboration

// Online users display
export { default as OnlineUsers, OnlineUsersHeader } from "./OnlineUsers";

// Live cursor tracking
export { default as LiveCursor, LiveCursors, SimpleCursor, SimpleCursors } from "./LiveCursor";

// Typing indicators
export {
  default as TypingIndicator,
  TypingIndicatorCompact,
  TypingIndicatorInline,
  TypingBanner,
  TypingDots,
} from "./TypingIndicator";

// Viewers badge for file viewer
export {
  default as ViewersBadge,
  ViewersBadgeCompact,
  LiveIndicator,
} from "./ViewersBadge";

// Provider for file-level presence
export {
  FilePresenceProvider,
  FileViewerPresence,
  useFilePresence,
} from "./FilePresenceProvider";
