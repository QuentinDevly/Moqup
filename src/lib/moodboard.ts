import { createClient } from "@/lib/supabase/client";
import type {
  Moodboard,
  MoodboardElement,
  MoodboardElementContent,
  MoodboardElementStyle,
  MoodboardElementType,
  DEFAULT_ELEMENT_STYLE,
} from "@/types/moodboard";

// ==================== MOODBOARD OPERATIONS ====================

/**
 * Create a new moodboard
 */
export async function createMoodboard(
  projectId: string,
  name: string,
  spaceId?: string
): Promise<{ data: Moodboard | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboards")
      .insert({
        project_id: projectId,
        space_id: spaceId || null,
        name,
        description: null,
        background_color: "#1a1a1a",
        canvas_width: 4000,
        canvas_height: 3000,
      })
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (err) {
    console.error("Error creating moodboard:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to create moodboard",
    };
  }
}

/**
 * Get a moodboard by ID
 */
export async function getMoodboard(
  moodboardId: string
): Promise<{ data: Moodboard | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboards")
      .select("*")
      .eq("id", moodboardId)
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (err) {
    console.error("Error getting moodboard:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to get moodboard",
    };
  }
}

/**
 * Get moodboards by space ID
 */
export async function getMoodboardBySpace(
  spaceId: string
): Promise<{ data: Moodboard[] | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboards")
      .select("*")
      .eq("space_id", spaceId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return { data: data || [], error: null };
  } catch (err) {
    console.error("Error getting moodboards by space:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to get moodboards",
    };
  }
}

/**
 * Get moodboards by project ID
 */
export async function getMoodboardsByProject(
  projectId: string
): Promise<{ data: Moodboard[] | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboards")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return { data: data || [], error: null };
  } catch (err) {
    console.error("Error getting moodboards by project:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to get moodboards",
    };
  }
}

/**
 * Update a moodboard
 */
export async function updateMoodboard(
  moodboardId: string,
  updates: Partial<Omit<Moodboard, "id" | "created_at" | "updated_at">>
): Promise<{ data: Moodboard | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboards")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", moodboardId)
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (err) {
    console.error("Error updating moodboard:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to update moodboard",
    };
  }
}

/**
 * Delete a moodboard
 */
export async function deleteMoodboard(
  moodboardId: string
): Promise<{ success: boolean; error: string | null }> {
  const supabase = createClient();

  try {
    // Delete all elements first
    await supabase
      .from("moodboard_elements")
      .delete()
      .eq("moodboard_id", moodboardId);

    // Delete the moodboard
    const { error } = await supabase
      .from("moodboards")
      .delete()
      .eq("id", moodboardId);

    if (error) throw error;

    return { success: true, error: null };
  } catch (err) {
    console.error("Error deleting moodboard:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete moodboard",
    };
  }
}

// ==================== ELEMENT OPERATIONS ====================

/**
 * Get all elements for a moodboard
 */
export async function getMoodboardElements(
  moodboardId: string
): Promise<{ data: MoodboardElement[] | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboard_elements")
      .select("*")
      .eq("moodboard_id", moodboardId)
      .order("z_index", { ascending: true });

    if (error) throw error;

    return { data: data || [], error: null };
  } catch (err) {
    console.error("Error getting moodboard elements:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to get elements",
    };
  }
}

/**
 * Add a new element to a moodboard
 */
export async function addElement(
  moodboardId: string,
  element: Omit<MoodboardElement, "id" | "moodboard_id" | "created_at" | "updated_at">
): Promise<{ data: MoodboardElement | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboard_elements")
      .insert({
        moodboard_id: moodboardId,
        ...element,
      })
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (err) {
    console.error("Error adding element:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to add element",
    };
  }
}

/**
 * Update an element
 */
export async function updateElement(
  elementId: string,
  updates: Partial<Omit<MoodboardElement, "id" | "moodboard_id" | "created_at" | "updated_at">>
): Promise<{ data: MoodboardElement | null; error: string | null }> {
  const supabase = createClient();

  try {
    const { data, error } = await supabase
      .from("moodboard_elements")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", elementId)
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (err) {
    console.error("Error updating element:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to update element",
    };
  }
}

/**
 * Update multiple elements at once
 */
export async function updateElements(
  updates: Array<{ id: string; updates: Partial<MoodboardElement> }>
): Promise<{ success: boolean; error: string | null }> {
  const supabase = createClient();

  try {
    // Use Promise.all for batch updates
    await Promise.all(
      updates.map(({ id, updates: elementUpdates }) =>
        supabase
          .from("moodboard_elements")
          .update({
            ...elementUpdates,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
      )
    );

    return { success: true, error: null };
  } catch (err) {
    console.error("Error updating elements:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update elements",
    };
  }
}

/**
 * Delete an element
 */
export async function deleteElement(
  elementId: string
): Promise<{ success: boolean; error: string | null }> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from("moodboard_elements")
      .delete()
      .eq("id", elementId);

    if (error) throw error;

    return { success: true, error: null };
  } catch (err) {
    console.error("Error deleting element:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete element",
    };
  }
}

/**
 * Delete multiple elements
 */
export async function deleteElements(
  elementIds: string[]
): Promise<{ success: boolean; error: string | null }> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from("moodboard_elements")
      .delete()
      .in("id", elementIds);

    if (error) throw error;

    return { success: true, error: null };
  } catch (err) {
    console.error("Error deleting elements:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete elements",
    };
  }
}

/**
 * Duplicate an element
 */
export async function duplicateElement(
  elementId: string,
  offsetX: number = 20,
  offsetY: number = 20
): Promise<{ data: MoodboardElement | null; error: string | null }> {
  const supabase = createClient();

  try {
    // Get the original element
    const { data: original, error: fetchError } = await supabase
      .from("moodboard_elements")
      .select("*")
      .eq("id", elementId)
      .single();

    if (fetchError) throw fetchError;
    if (!original) throw new Error("Element not found");

    // Get the highest z_index
    const { data: maxZIndexResult } = await supabase
      .from("moodboard_elements")
      .select("z_index")
      .eq("moodboard_id", original.moodboard_id)
      .order("z_index", { ascending: false })
      .limit(1)
      .single();

    const newZIndex = (maxZIndexResult?.z_index || 0) + 1;

    // Create duplicate
    const { data, error } = await supabase
      .from("moodboard_elements")
      .insert({
        moodboard_id: original.moodboard_id,
        type: original.type,
        x: original.x + offsetX,
        y: original.y + offsetY,
        width: original.width,
        height: original.height,
        rotation: original.rotation,
        z_index: newZIndex,
        content: original.content,
        style: original.style,
        locked: false,
        visible: true,
      })
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (err) {
    console.error("Error duplicating element:", err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to duplicate element",
    };
  }
}

/**
 * Bring element to front (highest z-index)
 */
export async function bringToFront(
  moodboardId: string,
  elementId: string
): Promise<{ success: boolean; error: string | null }> {
  const supabase = createClient();

  try {
    // Get the highest z_index
    const { data: maxZIndexResult } = await supabase
      .from("moodboard_elements")
      .select("z_index")
      .eq("moodboard_id", moodboardId)
      .order("z_index", { ascending: false })
      .limit(1)
      .single();

    const newZIndex = (maxZIndexResult?.z_index || 0) + 1;

    const { error } = await supabase
      .from("moodboard_elements")
      .update({ z_index: newZIndex })
      .eq("id", elementId);

    if (error) throw error;

    return { success: true, error: null };
  } catch (err) {
    console.error("Error bringing element to front:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to bring to front",
    };
  }
}

/**
 * Send element to back (lowest z-index)
 */
export async function sendToBack(
  moodboardId: string,
  elementId: string
): Promise<{ success: boolean; error: string | null }> {
  const supabase = createClient();

  try {
    // Get the lowest z_index
    const { data: minZIndexResult } = await supabase
      .from("moodboard_elements")
      .select("z_index")
      .eq("moodboard_id", moodboardId)
      .order("z_index", { ascending: true })
      .limit(1)
      .single();

    const newZIndex = (minZIndexResult?.z_index || 1) - 1;

    const { error } = await supabase
      .from("moodboard_elements")
      .update({ z_index: newZIndex })
      .eq("id", elementId);

    if (error) throw error;

    return { success: true, error: null };
  } catch (err) {
    console.error("Error sending element to back:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to send to back",
    };
  }
}

// ==================== REALTIME SUBSCRIPTION ====================

/**
 * Subscribe to moodboard element changes
 */
export function subscribeToMoodboardChanges(
  moodboardId: string,
  callbacks: {
    onInsert?: (element: MoodboardElement) => void;
    onUpdate?: (element: MoodboardElement) => void;
    onDelete?: (elementId: string) => void;
  }
) {
  const supabase = createClient();

  const channel = supabase
    .channel(`moodboard-${moodboardId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "moodboard_elements",
        filter: `moodboard_id=eq.${moodboardId}`,
      },
      (payload) => {
        callbacks.onInsert?.(payload.new as MoodboardElement);
      }
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "moodboard_elements",
        filter: `moodboard_id=eq.${moodboardId}`,
      },
      (payload) => {
        callbacks.onUpdate?.(payload.new as MoodboardElement);
      }
    )
    .on(
      "postgres_changes",
      {
        event: "DELETE",
        schema: "public",
        table: "moodboard_elements",
        filter: `moodboard_id=eq.${moodboardId}`,
      },
      (payload) => {
        callbacks.onDelete?.(payload.old.id);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Create a default element based on type
 */
export function createDefaultElement(
  type: MoodboardElementType,
  position: { x: number; y: number }
): Omit<MoodboardElement, "id" | "moodboard_id" | "created_at" | "updated_at"> {
  const baseElement = {
    type,
    x: position.x,
    y: position.y,
    rotation: 0,
    z_index: Date.now(), // Use timestamp for initial z-index
    locked: false,
    visible: true,
    style: {
      backgroundColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 0,
      opacity: 1,
      color: "#ffffff",
    },
  };

  switch (type) {
    case "text":
      return {
        ...baseElement,
        width: 200,
        height: 50,
        content: {
          text: "Double-click to edit",
          fontSize: 16,
          fontWeight: 400,
          textAlign: "left",
          lineHeight: 1.5,
        },
      };

    case "note":
      return {
        ...baseElement,
        width: 200,
        height: 200,
        content: {
          noteText: "",
          noteFontSize: "medium",
        },
        style: {
          ...baseElement.style,
          backgroundColor: "#fef3c7",
          color: "#92400e",
          borderRadius: 8,
        },
      };

    case "image":
      return {
        ...baseElement,
        width: 300,
        height: 200,
        content: {
          src: "",
          alt: "",
          fit: "contain",
        },
        style: {
          ...baseElement.style,
          borderRadius: 8,
        },
      };

    case "video":
      return {
        ...baseElement,
        width: 400,
        height: 225,
        content: {
          videoSrc: "",
          autoPlay: false,
          loop: false,
          muted: true,
        },
        style: {
          ...baseElement.style,
          borderRadius: 8,
        },
      };

    case "shape":
      return {
        ...baseElement,
        width: 100,
        height: 100,
        content: {
          shapeType: "rectangle",
        },
        style: {
          ...baseElement.style,
          backgroundColor: "#ff6600",
          borderRadius: 0,
        },
      };

    case "link":
      return {
        ...baseElement,
        width: 300,
        height: 80,
        content: {
          url: "",
          linkTitle: "",
          linkDescription: "",
        },
        style: {
          ...baseElement.style,
          backgroundColor: "#262626",
          borderColor: "#404040",
          borderWidth: 1,
          borderRadius: 8,
        },
      };

    default:
      return baseElement as Omit<MoodboardElement, "id" | "moodboard_id" | "created_at" | "updated_at">;
  }
}

/**
 * Calculate the bounding box for multiple elements
 */
export function getBoundingBox(
  elements: MoodboardElement[]
): { x: number; y: number; width: number; height: number } | null {
  if (elements.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  elements.forEach((element) => {
    minX = Math.min(minX, element.x);
    minY = Math.min(minY, element.y);
    maxX = Math.max(maxX, element.x + element.width);
    maxY = Math.max(maxY, element.y + element.height);
  });

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Check if an element is within a selection box
 */
export function isElementInSelectionBox(
  element: MoodboardElement,
  selectionBox: { startX: number; startY: number; endX: number; endY: number }
): boolean {
  const boxLeft = Math.min(selectionBox.startX, selectionBox.endX);
  const boxRight = Math.max(selectionBox.startX, selectionBox.endX);
  const boxTop = Math.min(selectionBox.startY, selectionBox.endY);
  const boxBottom = Math.max(selectionBox.startY, selectionBox.endY);

  const elementRight = element.x + element.width;
  const elementBottom = element.y + element.height;

  return (
    element.x < boxRight &&
    elementRight > boxLeft &&
    element.y < boxBottom &&
    elementBottom > boxTop
  );
}

/**
 * Snap position to grid
 */
export function snapToGrid(
  value: number,
  gridSize: number,
  enabled: boolean
): number {
  if (!enabled) return value;
  return Math.round(value / gridSize) * gridSize;
}

/**
 * Get the next z-index for a new element
 */
export function getNextZIndex(elements: MoodboardElement[]): number {
  if (elements.length === 0) return 1;
  return Math.max(...elements.map((e) => e.z_index)) + 1;
}

/**
 * Generate a unique element ID (for local state before saving)
 */
export function generateElementId(): string {
  return `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
