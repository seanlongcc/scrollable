import type { Dispatch, SetStateAction } from "react";
import { useEffect, useEffectEvent } from "react";

import { toast } from "@/lib/toast";
import type { FixedGrid } from "@/lib/viewer/layout";
import {
  decodeWorkspace,
  decodeWorkspaceTemplate,
  layoutWithLocalSourcesAsEmptyBoxes,
} from "@/lib/viewer/workspaces";
import { uniqueTemplateCopyName } from "./cloud-save-helpers";
import { uniqueWorkspaceName, workspaceFromTemplate } from "./helpers";
import type {
  FeedSession,
  LayoutMode,
  RuntimeWorkspace,
  SerializedWorkspace,
  SerializedWorkspaceTemplate,
  WorkspaceLayer,
  WorkspaceTab,
  WorkspaceTemplateSlot,
} from "./types";
import {
  createCurrentWorkspaceState,
  writeWorkspaceSessionStore,
  writeWorkspaceStore,
  writeWorkspaceTemplateStore,
} from "./workspace-state";

type SharedViewerUrlActionsInput = {
  workspaceReady: boolean;
  activeWorkspaceId: string;
  workspaceName: string;
  layers: WorkspaceLayer[];
  activeLayerId: string;
  layoutMode: LayoutMode;
  fixedGrid: FixedGrid;
  globalSeconds: number;
  sessions: FeedSession[];
  templateSlots: WorkspaceTemplateSlot[];
  workspaceTabs: WorkspaceTab[];
  workspaceStates: Record<string, RuntimeWorkspace>;
  savedWorkspaces: Record<string, SerializedWorkspace>;
  savedTemplates: Record<string, SerializedWorkspaceTemplate>;
  createId: () => string;
  applyWorkspaceSnapshot: (workspace: RuntimeWorkspace) => void;
  setWorkspaceTabs: Dispatch<SetStateAction<WorkspaceTab[]>>;
  setWorkspaceStates: Dispatch<
    SetStateAction<Record<string, RuntimeWorkspace>>
  >;
  setActiveWorkspaceId: Dispatch<SetStateAction<string>>;
  setSavedWorkspaces: Dispatch<
    SetStateAction<Record<string, SerializedWorkspace>>
  >;
  setSavedTemplates: Dispatch<
    SetStateAction<Record<string, SerializedWorkspaceTemplate>>
  >;
};

export function useSharedViewerUrlActions({
  workspaceReady,
  activeWorkspaceId,
  workspaceName,
  layers,
  activeLayerId,
  layoutMode,
  fixedGrid,
  globalSeconds,
  sessions,
  templateSlots,
  workspaceTabs,
  workspaceStates,
  savedWorkspaces,
  savedTemplates,
  createId,
  applyWorkspaceSnapshot,
  setWorkspaceTabs,
  setWorkspaceStates,
  setActiveWorkspaceId,
  setSavedWorkspaces,
  setSavedTemplates,
}: SharedViewerUrlActionsInput) {
  function openWorkspace(
    workspace: RuntimeWorkspace,
    saved: Record<string, SerializedWorkspace>,
  ) {
    const current = createCurrentWorkspaceState({
      activeWorkspaceId,
      name: workspaceName,
      layers,
      activeLayerId,
      layoutMode,
      fixedGrid,
      globalSeconds,
      sessions,
      templateSlots,
    });
    const nextTabs = [
      ...workspaceTabs,
      { id: workspace.id, name: workspace.name },
    ];
    setWorkspaceTabs(nextTabs);
    setWorkspaceStates({
      ...workspaceStates,
      [activeWorkspaceId]: current,
      [workspace.id]: workspace,
    });
    setActiveWorkspaceId(workspace.id);
    writeWorkspaceSessionStore(nextTabs, workspace.id, saved);
    applyWorkspaceSnapshot(workspace);
  }

  const openSharedLayout = useEffectEvent(
    (layout: SerializedWorkspace, shouldImport: boolean) => {
      const copy = {
        ...layoutWithLocalSourcesAsEmptyBoxes(layout),
        id: createId(),
        name: uniqueWorkspaceName(layout.name, workspaceTabs, savedWorkspaces),
        updatedAt: new Date().toISOString(),
      };
      const nextSaved = shouldImport
        ? { ...savedWorkspaces, [copy.id]: copy }
        : savedWorkspaces;
      if (shouldImport) {
        writeWorkspaceStore(nextSaved, copy.id);
        setSavedWorkspaces(nextSaved);
      }
      openWorkspace(
        { ...copy, templateSlots: copy.templateSlots ?? [] },
        nextSaved,
      );
      toast.success(
        shouldImport ? "Imported shared layout" : "Opened shared layout",
      );
    },
  );

  const openSharedTemplate = useEffectEvent(
    (shared: SerializedWorkspaceTemplate, shouldImport: boolean) => {
      const template = {
        ...shared,
        id: createId(),
        name: uniqueTemplateCopyName(shared.name, savedTemplates),
        updatedAt: new Date().toISOString(),
      };
      if (shouldImport) {
        const nextTemplates = { ...savedTemplates, [template.id]: template };
        writeWorkspaceTemplateStore(nextTemplates);
        setSavedTemplates(nextTemplates);
      }
      openWorkspace(
        workspaceFromTemplate(template, createId(), template.name),
        savedWorkspaces,
      );
      toast.success(
        shouldImport ? "Imported shared template" : "Opened shared template",
      );
    },
  );

  useEffect(() => {
    if (!workspaceReady) return;
    const params = new URLSearchParams(window.location.search);
    const layout = params.get("openLayout") || params.get("importLayout");
    const slug =
      layout || params.get("openTemplate") || params.get("importTemplate");
    if (!slug) return;

    const kind = layout ? "layout" : "template";
    let cancelled = false;
    async function loadSharedItem(slug: string) {
      const response = await fetch(
        `/api/share/${kind}/${encodeURIComponent(slug)}`,
      );
      if (!response.ok) throw new Error("Unavailable");
      const payload = await response.json();
      if (cancelled) return;
      if (kind === "layout") {
        const workspace = decodeWorkspace(payload.workspace);
        if (!workspace) throw new Error("Invalid layout");
        openSharedLayout(workspace, Boolean(params.get("importLayout")));
      } else {
        const template = decodeWorkspaceTemplate(payload.template);
        if (!template) throw new Error("Invalid template");
        openSharedTemplate(template, Boolean(params.get("importTemplate")));
      }
    }
    void loadSharedItem(slug).catch(() => {
      if (!cancelled) toast.error(`Shared ${kind} is unavailable.`);
    });
    return () => {
      cancelled = true;
    };
  }, [workspaceReady]);
}
