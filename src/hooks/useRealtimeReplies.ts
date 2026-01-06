"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AnnotationReply } from "@/types/database";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface UseRealtimeRepliesOptions {
  annotationId: string;
  initialReplies?: AnnotationReply[];
  onNewReply?: (reply: AnnotationReply) => void;
  onReplyUpdate?: (reply: AnnotationReply) => void;
  onReplyDelete?: (replyId: string) => void;
}

interface UseRealtimeRepliesReturn {
  replies: AnnotationReply[];
  loading: boolean;
  error: string | null;
  addReply: (content: string, authorName: string, authorEmail?: string) => Promise<AnnotationReply | null>;
  updateReply: (id: string, content: string) => Promise<void>;
  deleteReply: (id: string) => Promise<void>;
  refetch: () => Promise<void>;
}

export function useRealtimeReplies({
  annotationId,
  initialReplies = [],
  onNewReply,
  onReplyUpdate,
  onReplyDelete,
}: UseRealtimeRepliesOptions): UseRealtimeRepliesReturn {
  const [replies, setReplies] = useState<AnnotationReply[]>(initialReplies);
  const [loading, setLoading] = useState(!initialReplies.length);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Fetch replies for the annotation
  const fetchReplies = useCallback(async () => {
    try {
      setError(null);

      const { data, error: fetchError } = await supabase
        .from("annotation_replies")
        .select("*")
        .eq("annotation_id", annotationId)
        .order("created_at", { ascending: true });

      if (fetchError) throw fetchError;

      setReplies(data || []);
    } catch (err) {
      console.error("Error fetching replies:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch replies");
    } finally {
      setLoading(false);
    }
  }, [annotationId, supabase]);

  // Handle realtime reply changes
  const handleReplyChange = useCallback(
    (payload: RealtimePostgresChangesPayload<AnnotationReply>) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;

      if (eventType === "INSERT" && newRecord) {
        const newReply = newRecord as AnnotationReply;

        // Only handle replies for this annotation
        if (newReply.annotation_id !== annotationId) return;

        setReplies((prev) => {
          // Avoid duplicates (from optimistic updates)
          if (prev.some((r) => r.id === newReply.id)) {
            return prev.map((r) => (r.id === newReply.id ? newReply : r));
          }
          return [...prev, newReply];
        });

        onNewReply?.(newReply);
      } else if (eventType === "UPDATE" && newRecord) {
        const updatedReply = newRecord as AnnotationReply;

        if (updatedReply.annotation_id !== annotationId) return;

        setReplies((prev) =>
          prev.map((r) => {
            if (r.id === updatedReply.id) {
              onReplyUpdate?.(updatedReply);
              return updatedReply;
            }
            return r;
          })
        );
      } else if (eventType === "DELETE" && oldRecord) {
        const deletedReply = oldRecord as AnnotationReply;

        setReplies((prev) => prev.filter((r) => r.id !== deletedReply.id));
        onReplyDelete?.(deletedReply.id);
      }
    },
    [annotationId, onNewReply, onReplyUpdate, onReplyDelete]
  );

  // Setup realtime subscription
  useEffect(() => {
    // Fetch initial data if not provided
    if (!initialReplies.length) {
      fetchReplies();
    }

    // Create realtime channel
    const channel = supabase
      .channel(`replies:${annotationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "annotation_replies",
          filter: `annotation_id=eq.${annotationId}`,
        },
        handleReplyChange
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log(`Realtime subscribed for annotation replies ${annotationId}`);
        }
      });

    subscriptionRef.current = channel;

    // Cleanup on unmount
    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
        subscriptionRef.current = null;
      }
    };
  }, [annotationId, supabase, fetchReplies, handleReplyChange, initialReplies.length]);

  // Add reply with optimistic update
  const addReply = useCallback(
    async (
      content: string,
      authorName: string,
      authorEmail?: string
    ): Promise<AnnotationReply | null> => {
      const tempId = `temp-${Date.now()}`;
      const optimisticReply: AnnotationReply = {
        id: tempId,
        annotation_id: annotationId,
        content,
        author_name: authorName,
        author_email: authorEmail || null,
        created_at: new Date().toISOString(),
      };

      // Optimistic update
      setReplies((prev) => [...prev, optimisticReply]);

      try {
        const { data, error } = await supabase
          .from("annotation_replies")
          .insert({
            annotation_id: annotationId,
            content,
            author_name: authorName,
            author_email: authorEmail || null,
          })
          .select()
          .single();

        if (error) throw error;

        // Replace optimistic reply with real one
        setReplies((prev) =>
          prev.map((r) => (r.id === tempId ? data : r))
        );

        return data;
      } catch (err) {
        console.error("Error adding reply:", err);
        // Rollback optimistic update
        setReplies((prev) => prev.filter((r) => r.id !== tempId));
        setError(err instanceof Error ? err.message : "Failed to add reply");
        return null;
      }
    },
    [annotationId, supabase]
  );

  // Update reply
  const updateReply = useCallback(
    async (id: string, content: string) => {
      // Optimistic update
      const previousReplies = replies;
      setReplies((prev) =>
        prev.map((r) => (r.id === id ? { ...r, content } : r))
      );

      try {
        const { error } = await supabase
          .from("annotation_replies")
          .update({ content })
          .eq("id", id);

        if (error) throw error;
      } catch (err) {
        console.error("Error updating reply:", err);
        // Rollback
        setReplies(previousReplies);
        setError(err instanceof Error ? err.message : "Failed to update reply");
      }
    },
    [replies, supabase]
  );

  // Delete reply
  const deleteReply = useCallback(
    async (id: string) => {
      // Optimistic update
      const previousReplies = replies;
      setReplies((prev) => prev.filter((r) => r.id !== id));

      try {
        const { error } = await supabase
          .from("annotation_replies")
          .delete()
          .eq("id", id);

        if (error) throw error;
      } catch (err) {
        console.error("Error deleting reply:", err);
        // Rollback
        setReplies(previousReplies);
        setError(err instanceof Error ? err.message : "Failed to delete reply");
      }
    },
    [replies, supabase]
  );

  return {
    replies,
    loading,
    error,
    addReply,
    updateReply,
    deleteReply,
    refetch: fetchReplies,
  };
}
