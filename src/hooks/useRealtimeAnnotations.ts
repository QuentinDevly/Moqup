"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AnnotationWithReplies, AnnotationReply } from "@/types/database";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface UseRealtimeAnnotationsOptions {
  fileId: string;
  initialAnnotations?: AnnotationWithReplies[];
  onNewAnnotation?: (annotation: AnnotationWithReplies) => void;
  onAnnotationUpdate?: (annotation: AnnotationWithReplies) => void;
  onAnnotationDelete?: (annotationId: string) => void;
}

interface UseRealtimeAnnotationsReturn {
  annotations: AnnotationWithReplies[];
  loading: boolean;
  error: string | null;
  addAnnotation: (annotation: Partial<AnnotationWithReplies>) => Promise<AnnotationWithReplies | null>;
  updateAnnotation: (id: string, updates: Partial<AnnotationWithReplies>) => Promise<void>;
  deleteAnnotation: (id: string) => Promise<void>;
  refetch: () => Promise<void>;
}

export function useRealtimeAnnotations({
  fileId,
  initialAnnotations = [],
  onNewAnnotation,
  onAnnotationUpdate,
  onAnnotationDelete,
}: UseRealtimeAnnotationsOptions): UseRealtimeAnnotationsReturn {
  const [annotations, setAnnotations] = useState<AnnotationWithReplies[]>(initialAnnotations);
  const [loading, setLoading] = useState(!initialAnnotations.length);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Fetch annotations with replies
  const fetchAnnotations = useCallback(async () => {
    try {
      setError(null);

      const { data: annotationsData, error: annotationsError } = await supabase
        .from("annotations")
        .select("*")
        .eq("file_id", fileId)
        .order("created_at", { ascending: true });

      if (annotationsError) throw annotationsError;

      // Fetch replies for all annotations
      const annotationIds = annotationsData?.map((a) => a.id) || [];
      let repliesData: AnnotationReply[] = [];

      if (annotationIds.length > 0) {
        const { data, error: repliesError } = await supabase
          .from("annotation_replies")
          .select("*")
          .in("annotation_id", annotationIds)
          .order("created_at", { ascending: true });

        if (repliesError) throw repliesError;
        repliesData = data || [];
      }

      // Combine annotations with their replies
      const annotationsWithReplies: AnnotationWithReplies[] = (annotationsData || []).map((annotation) => ({
        ...annotation,
        replies: repliesData.filter((reply) => reply.annotation_id === annotation.id),
      }));

      setAnnotations(annotationsWithReplies);
    } catch (err) {
      console.error("Error fetching annotations:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch annotations");
    } finally {
      setLoading(false);
    }
  }, [fileId, supabase]);

  // Handle realtime annotation changes
  const handleAnnotationChange = useCallback(
    (payload: RealtimePostgresChangesPayload<AnnotationWithReplies>) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;

      if (eventType === "INSERT" && newRecord) {
        const newAnnotation: AnnotationWithReplies = {
          ...(newRecord as AnnotationWithReplies),
          replies: [],
        };

        setAnnotations((prev) => {
          // Avoid duplicates (from optimistic updates)
          if (prev.some((a) => a.id === newAnnotation.id)) {
            return prev.map((a) => (a.id === newAnnotation.id ? newAnnotation : a));
          }
          return [...prev, newAnnotation];
        });

        onNewAnnotation?.(newAnnotation);
      } else if (eventType === "UPDATE" && newRecord) {
        setAnnotations((prev) =>
          prev.map((a) => {
            if (a.id === (newRecord as AnnotationWithReplies).id) {
              const updated = { ...a, ...(newRecord as AnnotationWithReplies) };
              onAnnotationUpdate?.(updated);
              return updated;
            }
            return a;
          })
        );
      } else if (eventType === "DELETE" && oldRecord) {
        const deletedId = (oldRecord as { id: string }).id;
        setAnnotations((prev) => prev.filter((a) => a.id !== deletedId));
        onAnnotationDelete?.(deletedId);
      }
    },
    [onNewAnnotation, onAnnotationUpdate, onAnnotationDelete]
  );

  // Handle realtime reply changes
  const handleReplyChange = useCallback(
    (payload: RealtimePostgresChangesPayload<AnnotationReply>) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;

      if (eventType === "INSERT" && newRecord) {
        const newReply = newRecord as AnnotationReply;
        setAnnotations((prev) =>
          prev.map((a) => {
            if (a.id === newReply.annotation_id) {
              // Avoid duplicates
              const existingReplies = a.replies || [];
              if (existingReplies.some((r) => r.id === newReply.id)) {
                return {
                  ...a,
                  replies: existingReplies.map((r) => (r.id === newReply.id ? newReply : r)),
                };
              }
              return { ...a, replies: [...existingReplies, newReply] };
            }
            return a;
          })
        );
      } else if (eventType === "UPDATE" && newRecord) {
        const updatedReply = newRecord as AnnotationReply;
        setAnnotations((prev) =>
          prev.map((a) => {
            if (a.id === updatedReply.annotation_id) {
              return {
                ...a,
                replies: (a.replies || []).map((r) =>
                  r.id === updatedReply.id ? updatedReply : r
                ),
              };
            }
            return a;
          })
        );
      } else if (eventType === "DELETE" && oldRecord) {
        const deletedReply = oldRecord as AnnotationReply;
        setAnnotations((prev) =>
          prev.map((a) => ({
            ...a,
            replies: (a.replies || []).filter((r) => r.id !== deletedReply.id),
          }))
        );
      }
    },
    []
  );

  // Setup realtime subscription
  useEffect(() => {
    // Fetch initial data if not provided
    if (!initialAnnotations.length) {
      fetchAnnotations();
    }

    // Create realtime channel
    const channel = supabase
      .channel(`annotations:${fileId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "annotations",
          filter: `file_id=eq.${fileId}`,
        },
        handleAnnotationChange
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "annotation_replies",
        },
        (payload) => {
          // Filter replies for annotations in this file
          const newRecord = payload.new as AnnotationReply | undefined;
          const oldRecord = payload.old as AnnotationReply | undefined;
          const annotationId = newRecord?.annotation_id || oldRecord?.annotation_id;

          if (annotationId) {
            // Check if this reply belongs to an annotation in our file
            const belongsToFile = annotations.some((a) => a.id === annotationId);
            if (belongsToFile || payload.eventType === "INSERT") {
              handleReplyChange(payload as RealtimePostgresChangesPayload<AnnotationReply>);
            }
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log(`Realtime subscribed for file ${fileId}`);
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
  }, [fileId, supabase, fetchAnnotations, handleAnnotationChange, handleReplyChange, initialAnnotations.length, annotations]);

  // Add annotation with optimistic update
  const addAnnotation = useCallback(
    async (annotationData: Partial<AnnotationWithReplies>): Promise<AnnotationWithReplies | null> => {
      const tempId = `temp-${Date.now()}`;
      const optimisticAnnotation: AnnotationWithReplies = {
        id: tempId,
        file_id: fileId,
        user_id: null,
        author_name: annotationData.author_name || "Anonymous",
        x_percent: annotationData.x_percent || 0,
        y_percent: annotationData.y_percent || 0,
        timestamp: annotationData.timestamp || null,
        page_number: annotationData.page_number || null,
        comment: annotationData.comment || "",
        resolved: false,
        parent_id: null,
        created_at: new Date().toISOString(),
        replies: [],
        ...annotationData,
      };

      // Optimistic update
      setAnnotations((prev) => [...prev, optimisticAnnotation]);

      try {
        const { data, error } = await supabase
          .from("annotations")
          .insert({
            file_id: fileId,
            author_name: optimisticAnnotation.author_name,
            x_percent: optimisticAnnotation.x_percent,
            y_percent: optimisticAnnotation.y_percent,
            timestamp: optimisticAnnotation.timestamp,
            page_number: optimisticAnnotation.page_number,
            comment: optimisticAnnotation.comment,
            user_id: optimisticAnnotation.user_id,
          })
          .select()
          .single();

        if (error) throw error;

        // Replace optimistic annotation with real one
        const realAnnotation: AnnotationWithReplies = { ...data, replies: [] };
        setAnnotations((prev) =>
          prev.map((a) => (a.id === tempId ? realAnnotation : a))
        );

        return realAnnotation;
      } catch (err) {
        console.error("Error adding annotation:", err);
        // Rollback optimistic update
        setAnnotations((prev) => prev.filter((a) => a.id !== tempId));
        setError(err instanceof Error ? err.message : "Failed to add annotation");
        return null;
      }
    },
    [fileId, supabase]
  );

  // Update annotation
  const updateAnnotation = useCallback(
    async (id: string, updates: Partial<AnnotationWithReplies>) => {
      // Optimistic update
      const previousAnnotations = annotations;
      setAnnotations((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
      );

      try {
        const { error } = await supabase
          .from("annotations")
          .update(updates)
          .eq("id", id);

        if (error) throw error;
      } catch (err) {
        console.error("Error updating annotation:", err);
        // Rollback
        setAnnotations(previousAnnotations);
        setError(err instanceof Error ? err.message : "Failed to update annotation");
      }
    },
    [annotations, supabase]
  );

  // Delete annotation
  const deleteAnnotation = useCallback(
    async (id: string) => {
      // Optimistic update
      const previousAnnotations = annotations;
      setAnnotations((prev) => prev.filter((a) => a.id !== id));

      try {
        const { error } = await supabase.from("annotations").delete().eq("id", id);

        if (error) throw error;
      } catch (err) {
        console.error("Error deleting annotation:", err);
        // Rollback
        setAnnotations(previousAnnotations);
        setError(err instanceof Error ? err.message : "Failed to delete annotation");
      }
    },
    [annotations, supabase]
  );

  return {
    annotations,
    loading,
    error,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    refetch: fetchAnnotations,
  };
}
