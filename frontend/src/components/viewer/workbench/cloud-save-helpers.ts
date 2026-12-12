import {
  layoutNameWithSuffix,
  limitLayoutName,
  normalizeLayoutName,
} from "./workspace-name-helpers";
import type { SerializedWorkspaceTemplate } from "./types";

export function uniqueTemplateCopyName(
  baseName: string,
  templates: Record<string, SerializedWorkspaceTemplate>,
) {
  const base = limitLayoutName(baseName.trim() || "Template");
  const used = new Set(
    Object.values(templates).map((template) =>
      normalizeLayoutName(template.name),
    ),
  );

  if (!used.has(normalizeLayoutName(base))) return base;

  for (let index = 1; ; index += 1) {
    const name = layoutNameWithSuffix(base, ` copy ${index}`);
    if (!used.has(normalizeLayoutName(name))) return name;
  }
}

export function safeFileName(name: string) {
  return (
    name
      .trim()
      .toLocaleLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "scrollable-save"
  );
}
