"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { TypingDots } from "./presence/TypingIndicator";

// Types
export interface ProjectMessage {
  id: string;
  project_id: string;
  user_id: string | null;
  author_name: string;
  author_email: string | null;
  author_avatar_url: string | null;
  is_client: boolean;
  content: string;
  attachments: string[] | null;
  reply_to_id: string | null;
  edited_at: string | null;
  deleted_at: string | null;
  created_at: string;
}

interface CurrentUser {
  name: string;
  email?: string;
  isClient: boolean;
  avatarUrl?: string;
}

interface ProjectChatProps {
  projectId: string;
  currentUser: CurrentUser;
  onNewMessage?: () => void;
  brandColor?: string;
  className?: string;
}

// Constants
const MESSAGES_PER_PAGE = 30;
const TYPING_TIMEOUT = 3000;

export default function ProjectChat({
  projectId,
  currentUser,
  onNewMessage,
  brandColor = "#FF6B35",
  className = "",
}: ProjectChatProps) {
  // State
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [newMessageContent, setNewMessageContent] = useState("");
  const [replyingTo, setReplyingTo] = useState<ProjectMessage | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Refs
  const supabase = createClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isFirstLoad = useRef(true);
  const previousScrollHeight = useRef(0);

  // Scroll to bottom
  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "end",
      });
    }
  }, []);

  // Maintain scroll position when loading older messages
  const maintainScrollPosition = useCallback(() => {
    if (messagesContainerRef.current && previousScrollHeight.current > 0) {
      const newScrollHeight = messagesContainerRef.current.scrollHeight;
      const scrollDiff = newScrollHeight - previousScrollHeight.current;
      messagesContainerRef.current.scrollTop += scrollDiff;
      previousScrollHeight.current = 0;
    }
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(
    async (beforeDate?: string) => {
      try {
        setError(null);
        let query = supabase
          .from("project_messages")
          .select("*")
          .eq("project_id", projectId)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(MESSAGES_PER_PAGE);

        if (beforeDate) {
          query = query.lt("created_at", beforeDate);
        }

        const { data, error: fetchError } = await query;

        if (fetchError) throw fetchError;

        const fetchedMessages = (data || []).reverse();

        if (beforeDate) {
          // Prepend older messages
          setMessages((prev) => [...fetchedMessages, ...prev]);
          maintainScrollPosition();
        } else {
          // Initial load
          setMessages(fetchedMessages);
        }

        setHasMore((data || []).length === MESSAGES_PER_PAGE);
      } catch (err) {
        console.error("Error fetching messages:", err);
        setError(err instanceof Error ? err.message : "Failed to load messages");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [projectId, supabase, maintainScrollPosition]
  );

  // Load older messages
  const loadOlderMessages = useCallback(() => {
    if (loadingMore || !hasMore || messages.length === 0) return;

    // Store current scroll height before loading
    if (messagesContainerRef.current) {
      previousScrollHeight.current = messagesContainerRef.current.scrollHeight;
    }

    setLoadingMore(true);
    const oldestMessage = messages[0];
    fetchMessages(oldestMessage.created_at);
  }, [loadingMore, hasMore, messages, fetchMessages]);

  // Handle scroll for loading older messages
  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;

    const { scrollTop } = messagesContainerRef.current;

    // Load more when scrolled near the top
    if (scrollTop < 100 && !loadingMore && hasMore) {
      loadOlderMessages();
    }
  }, [loadOlderMessages, loadingMore, hasMore]);

  // Handle realtime message changes
  const handleMessageChange = useCallback(
    (payload: RealtimePostgresChangesPayload<ProjectMessage>) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;

      if (eventType === "INSERT" && newRecord) {
        const newMessage = newRecord as ProjectMessage;

        // Only add if it's for this project
        if (newMessage.project_id !== projectId) return;

        setMessages((prev) => {
          // Avoid duplicates
          if (prev.some((m) => m.id === newMessage.id)) {
            return prev.map((m) => (m.id === newMessage.id ? newMessage : m));
          }
          return [...prev, newMessage];
        });

        // Scroll to bottom for new messages
        setTimeout(() => scrollToBottom(), 100);

        // Notify parent
        onNewMessage?.();
      } else if (eventType === "UPDATE" && newRecord) {
        const updatedMessage = newRecord as ProjectMessage;

        if (updatedMessage.project_id !== projectId) return;

        setMessages((prev) =>
          prev.map((m) => (m.id === updatedMessage.id ? updatedMessage : m))
        );
      } else if (eventType === "DELETE" && oldRecord) {
        const deletedMessage = oldRecord as ProjectMessage;

        setMessages((prev) => prev.filter((m) => m.id !== deletedMessage.id));
      }
    },
    [projectId, scrollToBottom, onNewMessage]
  );

  // Send message
  const sendMessage = useCallback(async () => {
    if (!newMessageContent.trim() || isSending) return;

    setIsSending(true);
    const tempId = `temp-${Date.now()}`;

    // Optimistic update
    const optimisticMessage: ProjectMessage = {
      id: tempId,
      project_id: projectId,
      user_id: null,
      author_name: currentUser.name,
      author_email: currentUser.email || null,
      author_avatar_url: currentUser.avatarUrl || null,
      is_client: currentUser.isClient,
      content: newMessageContent.trim(),
      attachments: null,
      reply_to_id: replyingTo?.id || null,
      edited_at: null,
      deleted_at: null,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessageContent("");
    setReplyingTo(null);

    // Scroll to bottom
    setTimeout(() => scrollToBottom(), 50);

    // Stop typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    broadcastTyping(false);

    try {
      const { data, error } = await supabase
        .from("project_messages")
        .insert({
          project_id: projectId,
          author_name: currentUser.name,
          author_email: currentUser.email || null,
          author_avatar_url: currentUser.avatarUrl || null,
          is_client: currentUser.isClient,
          content: newMessageContent.trim(),
          reply_to_id: replyingTo?.id || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Replace optimistic message with real one
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? data : m))
      );
    } catch (err) {
      console.error("Error sending message:", err);
      // Rollback optimistic update
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setNewMessageContent(optimisticMessage.content);
      setError("Failed to send message. Please try again.");
    } finally {
      setIsSending(false);
    }
  }, [
    newMessageContent,
    isSending,
    projectId,
    currentUser,
    replyingTo,
    supabase,
    scrollToBottom,
  ]);

  // Broadcast typing status
  const broadcastTyping = useCallback(
    (isTyping: boolean) => {
      if (typingChannelRef.current) {
        typingChannelRef.current.send({
          type: "broadcast",
          event: "typing",
          payload: {
            name: currentUser.name,
            isTyping,
          },
        });
      }
    },
    [currentUser.name]
  );

  // Handle input change with typing indicator
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setNewMessageContent(e.target.value);

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      if (e.target.value.length > 0) {
        broadcastTyping(true);

        // Stop typing after inactivity
        typingTimeoutRef.current = setTimeout(() => {
          broadcastTyping(false);
        }, TYPING_TIMEOUT);
      } else {
        broadcastTyping(false);
      }
    },
    [broadcastTyping]
  );

  // Handle key press
  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage]
  );

  // Cancel reply
  const cancelReply = useCallback(() => {
    setReplyingTo(null);
    inputRef.current?.focus();
  }, []);

  // Get initials from name
  const getInitials = useCallback((name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, []);

  // Format timestamp
  const formatTime = useCallback((dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }, []);

  // Format full date for groups
  const formatDateGroup = useCallback((dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === now.toDateString()) {
      return "Today";
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    }
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  }, []);

  // Group messages by date
  const groupedMessages = useMemo(() => {
    const groups: { date: string; messages: ProjectMessage[] }[] = [];
    let currentDate = "";

    messages.forEach((message) => {
      const messageDate = new Date(message.created_at).toDateString();

      if (messageDate !== currentDate) {
        currentDate = messageDate;
        groups.push({
          date: message.created_at,
          messages: [message],
        });
      } else {
        groups[groups.length - 1].messages.push(message);
      }
    });

    return groups;
  }, [messages]);

  // Find reply-to message
  const findReplyToMessage = useCallback(
    (replyToId: string | null) => {
      if (!replyToId) return null;
      return messages.find((m) => m.id === replyToId) || null;
    },
    [messages]
  );

  // Setup realtime subscriptions
  useEffect(() => {
    // Initial fetch
    fetchMessages();

    // Create message channel
    const messageChannel = supabase
      .channel(`project-chat:${projectId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_messages",
          filter: `project_id=eq.${projectId}`,
        },
        handleMessageChange
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log(`Chat realtime subscribed for project ${projectId}`);
        }
      });

    channelRef.current = messageChannel;

    // Create typing channel
    const typingChannel = supabase
      .channel(`typing:${projectId}`)
      .on("broadcast", { event: "typing" }, (payload) => {
        const { name, isTyping } = payload.payload as {
          name: string;
          isTyping: boolean;
        };

        // Don't show our own typing indicator
        if (name === currentUser.name) return;

        setTypingUsers((prev) => {
          if (isTyping && !prev.includes(name)) {
            return [...prev, name];
          }
          if (!isTyping) {
            return prev.filter((n) => n !== name);
          }
          return prev;
        });
      })
      .subscribe();

    typingChannelRef.current = typingChannel;

    // Cleanup
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      if (typingChannelRef.current) {
        supabase.removeChannel(typingChannelRef.current);
        typingChannelRef.current = null;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [projectId, supabase, fetchMessages, handleMessageChange, currentUser.name]);

  // Scroll to bottom on initial load
  useEffect(() => {
    if (!loading && isFirstLoad.current && messages.length > 0) {
      isFirstLoad.current = false;
      setTimeout(() => scrollToBottom(false), 100);
    }
  }, [loading, messages.length, scrollToBottom]);

  // Message bubble component
  const MessageBubble = ({ message }: { message: ProjectMessage }) => {
    const isCurrentUser = message.author_name === currentUser.name;
    const replyToMessage = findReplyToMessage(message.reply_to_id);

    return (
      <div
        className={`flex gap-3 group ${isCurrentUser ? "flex-row-reverse" : ""}`}
      >
        {/* Avatar */}
        {message.author_avatar_url ? (
          <img
            src={message.author_avatar_url}
            alt={message.author_name}
            className="w-8 h-8 rounded-full shrink-0 object-cover"
          />
        ) : (
          <div
            className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold ${
              message.is_client
                ? "bg-purple-500/20 text-purple-400"
                : isCurrentUser
                ? "text-black"
                : "bg-bg-subtle text-text-secondary"
            }`}
            style={
              isCurrentUser && !message.is_client
                ? { backgroundColor: brandColor }
                : undefined
            }
          >
            {getInitials(message.author_name)}
          </div>
        )}

        {/* Content */}
        <div
          className={`flex flex-col max-w-[70%] ${
            isCurrentUser ? "items-end" : "items-start"
          }`}
        >
          {/* Author name and time */}
          <div
            className={`flex items-center gap-2 mb-1 ${
              isCurrentUser ? "flex-row-reverse" : ""
            }`}
          >
            <span
              className={`text-xs font-medium ${
                message.is_client ? "text-purple-400" : "text-text-secondary"
              }`}
            >
              {message.author_name}
              {message.is_client && (
                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] bg-purple-500/20 rounded text-purple-400">
                  Client
                </span>
              )}
            </span>
            <span className="text-[10px] text-text-muted opacity-0 group-hover:opacity-100 transition-opacity">
              {formatTime(message.created_at)}
            </span>
          </div>

          {/* Reply reference */}
          {replyToMessage && (
            <div
              className={`text-xs px-3 py-1.5 rounded-lg mb-1 cursor-pointer transition-colors ${
                isCurrentUser
                  ? "bg-white/10 hover:bg-white/15"
                  : "bg-bg-subtle hover:bg-bg-elevated"
              }`}
              style={{
                borderLeft: `2px solid ${brandColor}`,
              }}
            >
              <span className="text-text-muted">
                Replying to{" "}
                <span className="font-medium text-text-secondary">
                  {replyToMessage.author_name}
                </span>
              </span>
              <p className="text-text-muted truncate mt-0.5">
                {replyToMessage.content.slice(0, 50)}
                {replyToMessage.content.length > 50 ? "..." : ""}
              </p>
            </div>
          )}

          {/* Message bubble */}
          <div
            className={`px-4 py-2.5 rounded-2xl relative ${
              isCurrentUser
                ? message.is_client
                  ? "bg-purple-500/20 text-text rounded-tr-sm"
                  : "text-black rounded-tr-sm"
                : message.is_client
                ? "bg-purple-500/10 text-text rounded-tl-sm"
                : "bg-bg-card border border-border rounded-tl-sm"
            }`}
            style={
              isCurrentUser && !message.is_client
                ? {
                    backgroundColor: brandColor,
                    boxShadow: `0 2px 12px ${brandColor}30`,
                  }
                : undefined
            }
          >
            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>

            {/* Edited indicator */}
            {message.edited_at && (
              <span className="text-[10px] opacity-60 ml-2">(edited)</span>
            )}
          </div>

          {/* Reply button */}
          <button
            onClick={() => setReplyingTo(message)}
            className="mt-1 text-[10px] text-text-muted hover:text-text opacity-0 group-hover:opacity-100 transition-all"
          >
            Reply
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`flex flex-col h-full bg-bg-card rounded-2xl border border-border overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${brandColor}20` }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke={brandColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div>
            <h2 className="font-semibold text-text">Project Chat</h2>
            <p className="text-xs text-text-muted">
              {messages.length} message{messages.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Messages container */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-5 py-4"
        onScroll={handleScroll}
      >
        {/* Loading state */}
        {loading && (
          <div className="flex justify-center py-8">
            <div className="flex items-center gap-2 text-text-muted">
              <svg
                className="animate-spin w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeOpacity="0.3"
                />
                <path
                  d="M12 2a10 10 0 0 1 10 10"
                  stroke={brandColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-sm">Loading messages...</span>
            </div>
          </div>
        )}

        {/* Load more indicator */}
        {loadingMore && (
          <div className="flex justify-center py-3 mb-4">
            <div className="flex items-center gap-2 text-text-muted text-xs">
              <svg
                className="animate-spin w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeOpacity="0.3"
                />
                <path
                  d="M12 2a10 10 0 0 1 10 10"
                  stroke={brandColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span>Loading older messages...</span>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-12">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{
                backgroundColor: `${brandColor}15`,
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke={brandColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <h3 className="font-semibold text-text mb-1">No messages yet</h3>
            <p className="text-sm text-text-muted text-center max-w-xs">
              Start the conversation by sending the first message
            </p>
          </div>
        )}

        {/* Messages grouped by date */}
        {!loading &&
          groupedMessages.map((group, groupIndex) => (
            <div key={groupIndex} className="mb-6">
              {/* Date separator */}
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-text-muted font-medium px-2">
                  {formatDateGroup(group.date)}
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {/* Messages */}
              <div className="space-y-4">
                {group.messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
              </div>
            </div>
          ))}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 py-2 px-1 animate-fadeIn">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center"
              style={{ backgroundColor: `${brandColor}20` }}
            >
              <TypingDots color={brandColor} size="sm" />
            </div>
            <span className="text-xs text-text-muted">
              {typingUsers.length === 1
                ? `${typingUsers[0]} is typing...`
                : typingUsers.length === 2
                ? `${typingUsers[0]} and ${typingUsers[1]} are typing...`
                : `${typingUsers[0]} and ${typingUsers.length - 1} others are typing...`}
            </span>
          </div>
        )}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Error message */}
      {error && (
        <div className="px-5 py-2 bg-error/10 border-t border-error/20">
          <p className="text-xs text-error flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M7 4v3M7 9h.01"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-auto text-error/70 hover:text-error"
            >
              Dismiss
            </button>
          </p>
        </div>
      )}

      {/* Reply indicator */}
      {replyingTo && (
        <div className="px-5 py-2 border-t border-border bg-bg-subtle/50 flex items-center gap-3">
          <div
            className="w-1 h-8 rounded-full"
            style={{ backgroundColor: brandColor }}
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-text-muted">
              Replying to{" "}
              <span className="font-medium" style={{ color: brandColor }}>
                {replyingTo.author_name}
              </span>
            </p>
            <p className="text-xs text-text-secondary truncate">
              {replyingTo.content.slice(0, 60)}
              {replyingTo.content.length > 60 ? "..." : ""}
            </p>
          </div>
          <button
            onClick={cancelReply}
            className="w-6 h-6 rounded-full bg-bg-subtle hover:bg-bg-elevated flex items-center justify-center transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M9 3L3 9M3 3l6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="p-4 border-t border-border bg-bg-elevated/50 shrink-0">
        <div className="flex gap-3">
          {/* Text input */}
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={newMessageContent}
              onChange={handleInputChange}
              onKeyDown={handleKeyPress}
              placeholder="Type a message..."
              rows={1}
              disabled={isSending}
              className="w-full px-4 py-3 pr-12 bg-bg-card border border-border rounded-xl text-sm text-text placeholder:text-text-muted resize-none focus:outline-none focus:ring-2 transition-shadow disabled:opacity-50"
              style={{
                minHeight: "48px",
                maxHeight: "120px",
                // @ts-ignore
                "--tw-ring-color": brandColor,
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
              }}
            />
          </div>

          {/* Send button */}
          <button
            onClick={sendMessage}
            disabled={!newMessageContent.trim() || isSending}
            className="w-12 h-12 rounded-xl flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              backgroundColor: brandColor,
              boxShadow: newMessageContent.trim()
                ? `0 4px 15px ${brandColor}40`
                : "none",
            }}
          >
            {isSending ? (
              <svg
                className="animate-spin w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="black"
                  strokeWidth="2"
                  strokeOpacity="0.3"
                />
                <path
                  d="M12 2a10 10 0 0 1 10 10"
                  stroke="black"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                className="text-black"
              >
                <path
                  d="M17.5 2.5L9.16667 10.8333M17.5 2.5L12.0833 17.5L9.16667 10.8333M17.5 2.5L2.5 7.91667L9.16667 10.8333"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>

        {/* Keyboard shortcut hint */}
        <p className="text-[10px] text-text-muted mt-2 flex items-center gap-3">
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px] font-mono">
              Enter
            </kbd>
            send
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-bg-subtle rounded text-[10px] font-mono">
              Shift + Enter
            </kbd>
            new line
          </span>
        </p>
      </div>
    </div>
  );
}
