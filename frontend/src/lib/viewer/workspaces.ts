import type { RuntimeFeedItem } from "@/lib/feed/types";
import type {
  UrlRuntimeResolution,
  UrlSourceConfig,
} from "@/lib/url-source/types";
import type { VideoTimeRange } from "@/lib/viewer/video-time-range";
import {
  DEFAULT_FIXED_GRID,
  createFreeRect,
  type FixedGrid,
  type FreeRect,
} from "./layout";
import type { TimerMode } from "./timer";
import {
  templateMetadataSchema,
  workspaceMetadataSchema,
} from "./workspace-metadata";

export const WORKSPACE_STORAGE_KEY = "scrollable.workspaces.v1";
export const WORKSPACE_TEMPLATE_STORAGE_KEY =
  "scrollable.workspace-templates.v1";
export const DEFAULT_WORKSPACE_GLOBAL_TIMER_SECONDS = 10;
export const MAX_WORKSPACE_LAYERS = 3;

export type WorkspaceLayoutMode = "fixed" | "free";

export type WorkspaceLayer = {
  id: string;
  name: string;
};

export const DEFAULT_WORKSPACE_LAYERS: WorkspaceLayer[] = [
  { id: "layer-1", name: "Layer 1" },
  { id: "layer-2", name: "Layer 2" },
  { id: "layer-3", name: "Layer 3" },
];

export type RedditSourceConfig = {
  kind: "reddit";
  urls: string[];
  limit?: number;
  allowNsfw: boolean;
  hiddenItemIdHashes?: string[];
  hiddenPostIdHashes?: string[];
};

export type LocalSourceConfig = {
  kind: "local";
  fileCount: number;
  cacheSetId?: string;
  videoTimeRanges?: Record<string, VideoTimeRange>;
};

export type PersistedSourceConfig =
  | RedditSourceConfig
  | LocalSourceConfig
  | UrlSourceConfig;

export type WorkspaceSessionInput = {
  id: string;
  title: string;
  layerId?: string;
  templateSlotId?: string;
  timerMode: TimerMode;
  timerSeconds: number;
  timerActiveIndex?: number;
  timerPaused?: boolean;
  fixedSlot: number;
  freeRect: FreeRect;
  sourceConfig: PersistedSourceConfig;
  runtimeItems?: RuntimeFeedItem[];
  allRuntimeItems?: RuntimeFeedItem[];
  isOrderRandomized?: boolean;
  isAudioEnabled?: boolean;
  finishVideoBeforeAdvance?: boolean;
  randomVideoStart?: boolean;
  urlResolution?: UrlRuntimeResolution;
  localFiles?: File[];
};

export type SerializedWorkspaceSession = Omit<
  WorkspaceSessionInput,
  "runtimeItems" | "allRuntimeItems" | "urlResolution" | "localFiles"
>;

export type SerializedWorkspace = {
  id: string;
  name: string;
  layers: WorkspaceLayer[];
  activeLayerId: string;
  layoutMode: WorkspaceLayoutMode;
  fixedGrid: FixedGrid;
  globalTimerSeconds: number;
  sessions: SerializedWorkspaceSession[];
  templateSlots?: Array<WorkspaceTemplateSlot & { layerId: string }>;
  updatedAt: string;
};

export type WorkspaceStore = {
  activeWorkspaceId: string;
  workspaces: SerializedWorkspace[];
};

export type WorkspaceTemplateSlot = {
  id: string;
  layerId?: string;
  freeRect: FreeRect;
};

export type SerializedWorkspaceTemplate = {
  id: string;
  name: string;
  layers: WorkspaceLayer[];
  activeLayerId: string;
  globalTimerSeconds: number;
  slots: Array<WorkspaceTemplateSlot & { layerId: string }>;
  updatedAt: string;
};

export type WorkspaceTemplateStore = {
  templates: SerializedWorkspaceTemplate[];
};

export function createEmptyWorkspace(
  id: string,
  name: string,
): SerializedWorkspace {
  return {
    id,
    name,
    layers: DEFAULT_WORKSPACE_LAYERS,
    activeLayerId: DEFAULT_WORKSPACE_LAYERS[0].id,
    layoutMode: "fixed",
    fixedGrid: DEFAULT_FIXED_GRID,
    globalTimerSeconds: DEFAULT_WORKSPACE_GLOBAL_TIMER_SECONDS,
    sessions: [],
    updatedAt: new Date().toISOString(),
  };
}

export function serializeWorkspace(workspace: {
  id: string;
  name: string;
  layoutMode: WorkspaceLayoutMode;
  fixedGrid: FixedGrid;
  globalTimerSeconds?: number;
  layers?: WorkspaceLayer[];
  activeLayerId?: string;
  templateSlots?: WorkspaceTemplateSlot[];
  sessions: WorkspaceSessionInput[];
}): SerializedWorkspace {
  const layers = normalizeWorkspaceLayers(workspace.layers);
  const activeLayerId = layers.some(
    (layer) => layer.id === workspace.activeLayerId,
  )
    ? workspace.activeLayerId!
    : layers[0].id;

  return {
    id: workspace.id,
    name: workspace.name,
    layers,
    activeLayerId,
    layoutMode: workspace.layoutMode,
    fixedGrid: workspace.fixedGrid,
    globalTimerSeconds:
      workspace.globalTimerSeconds ?? DEFAULT_WORKSPACE_GLOBAL_TIMER_SECONDS,
    sessions: workspace.sessions.map(
      ({
        id,
        title,
        layerId,
        templateSlotId,
        timerMode,
        timerSeconds,
        timerActiveIndex,
        timerPaused,
        fixedSlot,
        freeRect,
        sourceConfig,
        isOrderRandomized,
        isAudioEnabled,
        finishVideoBeforeAdvance,
        randomVideoStart,
      }) => ({
        id,
        title,
        layerId: layerId ?? activeLayerId,
        templateSlotId,
        timerMode,
        timerSeconds,
        timerActiveIndex,
        timerPaused,
        fixedSlot,
        freeRect,
        sourceConfig,
        ...(isOrderRandomized === undefined ? {} : { isOrderRandomized }),
        ...(isAudioEnabled === undefined ? {} : { isAudioEnabled }),
        ...(finishVideoBeforeAdvance === undefined
          ? {}
          : { finishVideoBeforeAdvance }),
        ...(randomVideoStart === undefined ? {} : { randomVideoStart }),
      }),
    ),
    ...(workspace.templateSlots?.length
      ? {
          templateSlots: normalizeWorkspaceTemplateSlots(
            workspace.templateSlots,
            activeLayerId,
          ),
        }
      : {}),
    updatedAt: new Date().toISOString(),
  };
}

export function serializeWorkspaceTemplate(workspace: {
  id: string;
  name: string;
  layoutMode?: WorkspaceLayoutMode;
  globalTimerSeconds?: number;
  layers?: WorkspaceLayer[];
  activeLayerId?: string;
  templateSlots?: WorkspaceTemplateSlot[];
  sessions?: WorkspaceSessionInput[];
}): SerializedWorkspaceTemplate {
  const layers = normalizeWorkspaceLayers(workspace.layers);
  const activeLayerId = layers.some(
    (layer) => layer.id === workspace.activeLayerId,
  )
    ? workspace.activeLayerId!
    : layers[0].id;

  const slots = normalizeWorkspaceTemplateSlots(
    [
      ...(workspace.templateSlots ?? []),
      ...(workspace.sessions ?? []).map((session) => ({
        id: session.id,
        layerId: session.layerId,
        freeRect: session.freeRect,
      })),
    ],
    activeLayerId,
  );

  return {
    id: workspace.id,
    name: workspace.name,
    layers,
    activeLayerId,
    globalTimerSeconds:
      workspace.globalTimerSeconds ?? DEFAULT_WORKSPACE_GLOBAL_TIMER_SECONDS,
    slots,
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeWorkspaceTemplateSlots(
  slots: WorkspaceTemplateSlot[] | undefined,
  activeLayerId: string,
): Array<WorkspaceTemplateSlot & { layerId: string }> {
  return (slots ?? []).map((slot) => ({
    id: slot.id,
    layerId: slot.layerId ?? activeLayerId,
    freeRect: createFreeRect(slot.freeRect),
  }));
}

export function normalizeWorkspaceLayers(layers?: WorkspaceLayer[]) {
  const normalized =
    layers
      ?.filter((layer) => layer.id.trim() && layer.name.trim())
      .slice(0, MAX_WORKSPACE_LAYERS)
      .map((layer, index) => ({
        id: layer.id,
        name: `Layer ${index + 1}`,
      })) ?? [];

  return normalized.length ? normalized : DEFAULT_WORKSPACE_LAYERS;
}

export function decodeWorkspace(value: unknown): SerializedWorkspace | null {
  try {
    const data = workspaceMetadataSchema.parse(value);
    const workspace = serializeWorkspace({
      ...data,
      globalTimerSeconds:
        data.globalTimerSeconds ??
        data.sessions.find((session) => session.timerMode === "global")
          ?.timerSeconds,
    });
    return { ...workspace, updatedAt: data.updatedAt ?? workspace.updatedAt };
  } catch {
    return null;
  }
}

export function decodeWorkspaceTemplate(
  value: unknown,
): SerializedWorkspaceTemplate | null {
  try {
    const data = templateMetadataSchema.parse(value);
    const template = serializeWorkspaceTemplate({
      ...data,
      templateSlots: data.slots,
    });
    return { ...template, updatedAt: data.updatedAt ?? template.updatedAt };
  } catch {
    return null;
  }
}

export function layoutWithLocalSourcesAsEmptyBoxes(
  workspace: SerializedWorkspace,
): SerializedWorkspace {
  const localSessions = workspace.sessions.filter(
    (session) => session.sourceConfig.kind === "local",
  );

  if (localSessions.length === 0) return workspace;

  const sessions = workspace.sessions.filter(
    (session) => session.sourceConfig.kind !== "local",
  );
  const existingTemplateSlots = normalizeWorkspaceTemplateSlots(
    workspace.templateSlots,
    workspace.activeLayerId,
  );

  if (workspace.layoutMode !== "free") {
    return {
      ...workspace,
      sessions,
      ...(existingTemplateSlots.length
        ? { templateSlots: existingTemplateSlots }
        : {}),
    };
  }

  const usedSlotIds = new Set(existingTemplateSlots.map((slot) => slot.id));
  const replacementSlots = localSessions
    .map((session) => ({
      id: session.templateSlotId ?? session.id,
      layerId: session.layerId ?? workspace.activeLayerId,
      freeRect: session.freeRect,
    }))
    .filter((slot) => {
      if (usedSlotIds.has(slot.id)) return false;
      usedSlotIds.add(slot.id);
      return true;
    });
  const templateSlots = normalizeWorkspaceTemplateSlots(
    [...existingTemplateSlots, ...replacementSlots],
    workspace.activeLayerId,
  );

  return {
    ...workspace,
    sessions,
    templateSlots,
  };
}

export function parseWorkspaceStore(
  value: string | null,
): WorkspaceStore | null {
  if (!value) return null;

  try {
    const parsed: { activeWorkspaceId?: unknown; workspaces?: unknown } =
      JSON.parse(value);
    if (
      !Array.isArray(parsed.workspaces) ||
      typeof parsed.activeWorkspaceId !== "string" ||
      !parsed.activeWorkspaceId
    ) {
      return null;
    }
    const workspaces = parsed.workspaces.flatMap(
      (item: unknown) => decodeWorkspace(item) ?? [],
    );
    if (parsed.workspaces.length && !workspaces.length) return null;
    return { activeWorkspaceId: parsed.activeWorkspaceId, workspaces };
  } catch {
    return null;
  }
}

export function parseWorkspaceTemplateStore(
  value: string | null,
): WorkspaceTemplateStore | null {
  if (!value) return null;

  try {
    const parsed: { templates?: unknown } = JSON.parse(value);
    if (!Array.isArray(parsed.templates)) return null;
    const templates = parsed.templates.flatMap(
      (item: unknown) => decodeWorkspaceTemplate(item) ?? [],
    );
    if (parsed.templates.length && !templates.length) return null;
    return { templates };
  } catch {
    return null;
  }
}
