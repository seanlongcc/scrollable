import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createEmptyWorkspace } from "@/lib/viewer/workspaces";
import {
  FeedWorkbench,
  installFeedWorkbenchTestHooks,
  readWorkspaceStoreForTest,
  readWorkspaceTemplateStoreForTest,
  savedWorkspaceTemplate,
  writeWorkspaceSessionStoreForTest,
  writeWorkspaceStoreForTest,
  writeWorkspaceTemplateStoreForTest,
} from "./feed-workbench-test-utils";

describe("shared imports during startup", () => {
  installFeedWorkbenchTestHooks();

  it.each(["Layout", "Template"])(
    "keeps saved items and open tabs when importing a shared %s",
    async (kind) => {
      window.history.replaceState({}, "", "/?import" + kind + "=shared");
      const saved = createEmptyWorkspace("saved", "My saved tab");
      writeWorkspaceStoreForTest({
        activeWorkspaceId: saved.id,
        workspaces: [saved],
      });
      writeWorkspaceSessionStoreForTest({
        activeWorkspaceId: saved.id,
        openWorkspaceIds: [saved.id],
      });
      writeWorkspaceTemplateStoreForTest({
        templates: [savedWorkspaceTemplate()],
      });

      const response = Promise.withResolvers<Response>();
      vi.stubGlobal("fetch", () => response.promise);
      render(<FeedWorkbench />);
      await screen.findByRole("button", { name: saved.name });
      response.resolve(
        Response.json(
          kind === "Layout"
            ? {
                workspace: {
                  ...createEmptyWorkspace("remote", "Shared"),
                  runtimeItems: ["blob:runtime"],
                },
              }
            : {
                template: {
                  ...savedWorkspaceTemplate(),
                  id: "remote",
                  name: "Shared",
                  sourceConfig: { url: "blob:runtime" },
                },
              },
        ),
      );

      await screen.findByRole("button", { name: "Shared" });
      const items =
        kind === "Layout"
          ? readWorkspaceStoreForTest().workspaces
          : readWorkspaceTemplateStoreForTest().templates;
      expect(items.map(({ name }) => name)).toEqual([
        kind === "Layout" ? saved.name : "Poster wall",
        "Shared",
      ]);
      expect(JSON.stringify(items)).not.toContain("blob:runtime");
      expect(
        screen.getByRole("button", { name: saved.name }),
      ).toBeInTheDocument();
    },
  );
});
