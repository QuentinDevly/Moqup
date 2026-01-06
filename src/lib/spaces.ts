import { ProjectSpace, ValidationStatus } from "@/types/database";
import { createClient } from "@/lib/supabase/client";

/**
 * Filters spaces that are visible to the client based on visibility rules:
 * - client_visible must be true
 * - If requires_validation is true, the previous space (by position) must be validated
 *
 * @param spaces - Array of project spaces sorted by position
 * @returns Array of spaces visible to the client
 */
export function getVisibleSpacesForClient(spaces: ProjectSpace[]): ProjectSpace[] {
  if (!spaces || spaces.length === 0) {
    return [];
  }

  // Sort spaces by position to ensure proper order
  const sortedSpaces = [...spaces].sort((a, b) => a.position - b.position);

  const visibleSpaces: ProjectSpace[] = [];

  for (let i = 0; i < sortedSpaces.length; i++) {
    const space = sortedSpaces[i];

    // Skip if not client visible
    if (!space.client_visible) {
      continue;
    }

    // If requires validation, check if previous space is validated
    if (space.requires_validation) {
      // Find the previous visible space
      const previousSpace = findPreviousClientVisibleSpace(sortedSpaces, i);

      // If there's a previous space, it must be validated
      if (previousSpace) {
        if (previousSpace.validation_status !== "validated") {
          // Previous space not validated, skip this space and all subsequent
          continue;
        }
      }
      // If no previous space exists, the first space doesn't require validation check
    }

    visibleSpaces.push(space);
  }

  return visibleSpaces;
}

/**
 * Find the previous client-visible space before the given index
 */
function findPreviousClientVisibleSpace(
  spaces: ProjectSpace[],
  currentIndex: number
): ProjectSpace | null {
  for (let i = currentIndex - 1; i >= 0; i--) {
    if (spaces[i].client_visible) {
      return spaces[i];
    }
  }
  return null;
}

/**
 * Check if a specific space is visible to the client
 *
 * @param space - The space to check
 * @param allSpaces - All spaces in the project (for validation chain check)
 * @returns boolean indicating if the space is visible
 */
export function isSpaceVisibleToClient(
  space: ProjectSpace,
  allSpaces: ProjectSpace[]
): boolean {
  if (!space.client_visible) {
    return false;
  }

  if (!space.requires_validation) {
    return true;
  }

  // Sort spaces by position
  const sortedSpaces = [...allSpaces].sort((a, b) => a.position - b.position);
  const spaceIndex = sortedSpaces.findIndex((s) => s.id === space.id);

  if (spaceIndex === -1) {
    return false;
  }

  // Find previous client-visible space
  const previousSpace = findPreviousClientVisibleSpace(sortedSpaces, spaceIndex);

  // If no previous space, no validation required
  if (!previousSpace) {
    return true;
  }

  // Previous space must be validated
  return previousSpace.validation_status === "validated";
}

/**
 * Get spaces that are blocked due to validation requirements
 *
 * @param spaces - Array of project spaces
 * @returns Array of spaces that are blocked
 */
export function getBlockedSpaces(spaces: ProjectSpace[]): ProjectSpace[] {
  if (!spaces || spaces.length === 0) {
    return [];
  }

  const sortedSpaces = [...spaces].sort((a, b) => a.position - b.position);
  const blockedSpaces: ProjectSpace[] = [];

  for (let i = 0; i < sortedSpaces.length; i++) {
    const space = sortedSpaces[i];

    if (!space.client_visible) {
      continue;
    }

    if (space.requires_validation) {
      const previousSpace = findPreviousClientVisibleSpace(sortedSpaces, i);

      if (previousSpace && previousSpace.validation_status !== "validated") {
        blockedSpaces.push(space);
      }
    }
  }

  return blockedSpaces;
}

/**
 * Validate or reject a space
 *
 * @param spaceId - The ID of the space to validate
 * @param status - The validation status (validated or rejected)
 * @param validatedBy - The ID of the user performing the validation
 * @returns Promise with the result of the operation
 */
export async function validateSpace(
  spaceId: string,
  status: "validated" | "rejected",
  validatedBy: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from("project_spaces")
      .update({
        validation_status: status,
        validated_at: new Date().toISOString(),
        validated_by: validatedBy,
      })
      .eq("id", spaceId);

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (err) {
    console.error("Error validating space:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error occurred",
    };
  }
}

/**
 * Reset validation status of a space back to pending
 *
 * @param spaceId - The ID of the space to reset
 * @returns Promise with the result of the operation
 */
export async function resetSpaceValidation(
  spaceId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from("project_spaces")
      .update({
        validation_status: "pending" as ValidationStatus,
        validated_at: null,
        validated_by: null,
      })
      .eq("id", spaceId);

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (err) {
    console.error("Error resetting space validation:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error occurred",
    };
  }
}

/**
 * Update space visibility settings
 *
 * @param spaceId - The ID of the space to update
 * @param settings - The visibility settings to update
 * @returns Promise with the result of the operation
 */
export async function updateSpaceVisibility(
  spaceId: string,
  settings: {
    client_visible?: boolean;
    requires_validation?: boolean;
  }
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    const updateData: Record<string, unknown> = { ...settings };

    // If enabling validation requirement and the space doesn't have a status yet,
    // automatically set it to pending
    if (settings.requires_validation) {
      const { data: space } = await supabase
        .from("project_spaces")
        .select("validation_status")
        .eq("id", spaceId)
        .single();

      if (space && !space.validation_status) {
        updateData.validation_status = "pending";
      }
    }

    const { error } = await supabase
      .from("project_spaces")
      .update(updateData)
      .eq("id", spaceId);

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (err) {
    console.error("Error updating space visibility:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error occurred",
    };
  }
}

/**
 * Get the validation chain status for spaces
 * Returns information about which spaces are blocking others
 *
 * @param spaces - Array of project spaces
 * @returns Object with validation chain information
 */
export function getValidationChainStatus(spaces: ProjectSpace[]): {
  chainComplete: boolean;
  blockingSpaces: { space: ProjectSpace; blockedSpaces: ProjectSpace[] }[];
  pendingValidation: ProjectSpace[];
} {
  const sortedSpaces = [...spaces].sort((a, b) => a.position - b.position);
  const clientVisibleSpaces = sortedSpaces.filter((s) => s.client_visible);

  const blockingSpaces: { space: ProjectSpace; blockedSpaces: ProjectSpace[] }[] = [];
  const pendingValidation: ProjectSpace[] = [];

  let chainComplete = true;

  for (let i = 0; i < clientVisibleSpaces.length; i++) {
    const space = clientVisibleSpaces[i];

    // Collect spaces pending validation
    if (space.requires_validation && space.validation_status === "pending") {
      pendingValidation.push(space);
    }

    // Check if this space is blocking subsequent spaces
    if (space.validation_status !== "validated") {
      const blockedByThisSpace: ProjectSpace[] = [];

      // Find all subsequent spaces that require validation
      for (let j = i + 1; j < clientVisibleSpaces.length; j++) {
        if (clientVisibleSpaces[j].requires_validation) {
          blockedByThisSpace.push(clientVisibleSpaces[j]);
          chainComplete = false;
        }
      }

      if (blockedByThisSpace.length > 0) {
        blockingSpaces.push({
          space,
          blockedSpaces: blockedByThisSpace,
        });
      }
    }
  }

  return {
    chainComplete,
    blockingSpaces,
    pendingValidation,
  };
}
