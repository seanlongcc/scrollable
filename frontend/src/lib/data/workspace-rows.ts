import type { Database } from "@/lib/supabase/database.types";
import {
  decodeWorkspace,
  decodeWorkspaceTemplate,
  layoutWithLocalSourcesAsEmptyBoxes,
} from "@/lib/viewer/workspaces";

type Tables = Database["public"]["Tables"];

function commonMetadata(
  row: Tables["viewer_sessions" | "viewer_templates"]["Row"],
) {
  return {
    id: row.id,
    name: row.name,
    layers: row.layers,
    activeLayerId: row.active_layer_id,
    globalTimerSeconds: row.global_timer_seconds,
    updatedAt: row.updated_at,
  };
}

export function viewerSessionRowToWorkspace(
  row: Tables["viewer_sessions"]["Row"],
) {
  const workspace = decodeWorkspace({
    ...commonMetadata(row),
    layoutMode: row.layout_mode,
    fixedGrid: { columns: row.fixed_columns, rows: row.fixed_rows },
    sessions: row.sessions,
    templateSlots: row.template_slots,
  });
  return workspace && layoutWithLocalSourcesAsEmptyBoxes(workspace);
}

export function viewerTemplateRowToTemplate(
  row: Tables["viewer_templates"]["Row"],
) {
  return decodeWorkspaceTemplate({ ...commonMetadata(row), slots: row.slots });
}
