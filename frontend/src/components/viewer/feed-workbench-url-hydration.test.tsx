import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { createEmptyWorkspace } from "@/lib/viewer/workspaces";
import {
  FeedWorkbench,
  installFeedWorkbenchTestHooks,
  writeWorkspaceSessionStoreForTest,
  writeWorkspaceStoreForTest,
} from "./feed-workbench-test-utils";

function savedUrl(id: string, fixedSlot = 0, layerId = "layer-1") {
  return {
    id,
    title: id,
    layerId,
    timerMode: "global" as const,
    timerSeconds: 10,
    fixedSlot,
    freeRect: { column: 1, row: 1, columnSpan: 4, rowSpan: 4 },
    sourceConfig: { kind: "url" as const, url: `https://example.test/${id}` },
  };
}

function metadataResponse(id: string) {
  return Response.json({
    resolution: {
      status: "resolved",
      mode: "metadata",
      hint: "metadata",
      title: `Loaded ${id}`,
      externalUrl: `https://example.test/${id}`,
      metadata: { title: id },
    },
  });
}

describe("FeedWorkbench saved URL loading", () => {
  installFeedWorkbenchTestHooks();

  it("requests each URL once when its grid cell or layer becomes visible", async () => {
    const workspace = createEmptyWorkspace("saved", "Saved URLs");
    workspace.fixedGrid = { columns: 1, rows: 1 };
    workspace.sessions = [
      savedUrl("first"),
      savedUrl("second", 1),
      savedUrl("third", 0, "layer-2"),
    ];
    writeWorkspaceStoreForTest({
      activeWorkspaceId: workspace.id,
      workspaces: [workspace],
    });
    writeWorkspaceSessionStoreForTest({
      activeWorkspaceId: workspace.id,
      openWorkspaceIds: [workspace.id],
    });
    const first = Promise.withResolvers<Response>();
    const requests = vi.fn((input: string) => {
      const url = new URL(input, window.location.origin).searchParams.get(
        "url",
      );
      const id = new URL(url!).pathname.slice(1);
      return id === "first"
        ? first.promise
        : Promise.resolve(metadataResponse(id));
    });
    vi.stubGlobal("fetch", requests);
    const user = userEvent.setup();
    render(<FeedWorkbench />);

    await screen.findByText("first");
    fireEvent.change(screen.getByLabelText("Global timer seconds"), {
      target: { value: "17" },
    });
    expect(requests).toHaveBeenCalledTimes(1);

    const columns = screen.getByLabelText("Columns");
    await user.clear(columns);
    await user.type(columns, "2{Enter}");
    expect(await screen.findByText("Loaded second")).toBeVisible();
    expect(requests).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Select Layer 2" }));
    expect(await screen.findByText("Loaded third")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Select Layer 1" }));
    await act(async () => first.resolve(metadataResponse("first")));
    expect(await screen.findByText("Loaded first")).toBeVisible();
    expect(requests).toHaveBeenCalledTimes(3);
  });

  it("ignores a late response after switching to a different source with the same session ID", async () => {
    const first = createEmptyWorkspace("first", "First layout");
    first.sessions = [savedUrl("original")];
    const second = createEmptyWorkspace("second", "Second layout");
    second.sessions = [{ ...savedUrl("replacement"), id: "original" }];
    writeWorkspaceStoreForTest({
      activeWorkspaceId: first.id,
      workspaces: [first, second],
    });
    writeWorkspaceSessionStoreForTest({
      activeWorkspaceId: first.id,
      openWorkspaceIds: [first.id, second.id],
    });
    const pending = Promise.withResolvers<Response>();
    const requests = vi.fn((input: string) =>
      input.includes("original")
        ? pending.promise
        : Promise.resolve(metadataResponse("replacement")),
    );
    vi.stubGlobal("fetch", requests);
    const user = userEvent.setup();
    render(<FeedWorkbench />);

    await user.click(
      await screen.findByRole("button", { name: "Second layout" }),
    );
    expect(await screen.findByText("Loaded replacement")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "First layout" }));
    expect(requests).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Second layout" }));
    await act(async () => pending.resolve(metadataResponse("original")));
    expect(screen.queryByText("Loaded original")).not.toBeInTheDocument();
    expect(screen.getByText("Loaded replacement")).toBeVisible();
  });
});
