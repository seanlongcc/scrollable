"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { HiddenUiRevealButton } from "./workbench/hidden-ui-reveal-button";
import type { FeedSession } from "./workbench/types";
import { WorkbenchChrome } from "./workbench/workbench-chrome";
import type { WorkbenchChromeProps } from "./workbench/workbench-chrome";
import { WorkbenchHeader } from "./workbench/workbench-header";
import type { WorkbenchHeaderProps } from "./workbench/workbench-header";
import { WorkbenchStage } from "./workbench/workbench-stage";
import type { WorkbenchStageProps } from "./workbench/workbench-stage";
import type {
  SourceDialogProps,
  SourceKind,
} from "./workbench/source-add-dialog";
import { SourceDialog } from "./workbench/source-add-dialog";
import type { WorkbenchOverlaysProps } from "./workbench/workbench-overlays";

export const loadWorkbenchOverlays = () =>
  import("./workbench/workbench-overlays");
const WorkbenchOverlays = dynamic(
  () => loadWorkbenchOverlays().then((module) => module.WorkbenchOverlays),
  { ssr: false },
);

export type FeedWorkbenchRenderProps = {
  isUiHidden: boolean;
  isUiRevealVisible: boolean;
  maximized: FeedSession | null;
  onRevealUi: () => void;
  header: WorkbenchHeaderProps;
  sourceDialog: Omit<SourceDialogProps, "sourceKind" | "setSourceKind">;
  shouldMountOverlays: boolean;
  overlays: WorkbenchOverlaysProps;
  stage: WorkbenchStageProps;
  chrome: WorkbenchChromeProps;
};

export function FeedWorkbenchRender({
  isUiHidden,
  isUiRevealVisible,
  maximized,
  onRevealUi,
  header,
  sourceDialog,
  shouldMountOverlays,
  overlays,
  stage,
  chrome,
}: FeedWorkbenchRenderProps) {
  const [sourceKind, setSourceKind] = useState<SourceKind>("local");

  return (
    <main
      className={cn(
        "grid h-dvh grid-rows-[1fr] overflow-hidden bg-background text-foreground",
        (isUiHidden || maximized) && "select-none",
      )}
    >
      {isUiHidden ? (
        <HiddenUiRevealButton
          isVisible={isUiRevealVisible}
          onReveal={onRevealUi}
        />
      ) : !maximized ? (
        <WorkbenchHeader {...header} />
      ) : null}

      {sourceDialog.open ? (
        <SourceDialog
          {...sourceDialog}
          sourceKind={sourceKind}
          setSourceKind={setSourceKind}
        />
      ) : null}

      {shouldMountOverlays ? <WorkbenchOverlays {...overlays} /> : null}

      <WorkbenchStage {...stage} />
      {!isUiHidden && !maximized ? <WorkbenchChrome {...chrome} /> : null}
    </main>
  );
}
