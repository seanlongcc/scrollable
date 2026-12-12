import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  FeedWorkbench,
  installFeedWorkbenchTestHooks,
  isLocalFileCacheSupported,
  openSavedLayouts,
  readWorkspaceStoreForTest,
  savedLocalUploadWorkspace,
  saveLocalFiles,
  stubObjectUrls,
  writeWorkspaceStoreForTest,
  writeWorkspaceSessionStoreForTest,
} from "./feed-workbench-test-utils";

describe("FeedWorkbench local file reselection", () => {
  installFeedWorkbenchTestHooks();

  it("ignores reselected files if another layout takes over during a cache write", async () => {
    stubObjectUrls();
    vi.mocked(isLocalFileCacheSupported).mockReturnValue(true);
    const write = Promise.withResolvers<void>();
    vi.mocked(saveLocalFiles).mockReturnValueOnce(write.promise);
    const first = savedLocalUploadWorkspace();
    const second = {
      ...savedLocalUploadWorkspace(),
      id: "other",
      name: "Other",
    };
    writeWorkspaceStoreForTest({
      activeWorkspaceId: first.id,
      workspaces: [first, second],
    });
    writeWorkspaceSessionStoreForTest({
      activeWorkspaceId: first.id,
      openWorkspaceIds: [first.id, second.id],
    });
    const user = userEvent.setup();
    render(<FeedWorkbench />);
    await user.upload(
      await screen.findByLabelText("Reload files for Local upload"),
      new File(["a"], "first.png", { type: "image/png" }),
    );
    expect(saveLocalFiles).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Other" }));
    await act(async () => write.resolve());
    expect(screen.queryByAltText("first.png")).not.toBeInTheDocument();
    expect(
      screen.getByLabelText("Reload files for Local upload"),
    ).toBeInTheDocument();
  });

  it("restores saved clip ranges by video index when files are reselected", async () => {
    stubObjectUrls();
    const layout = savedLocalUploadWorkspace();
    const clip = { startSeconds: 10, endSeconds: 12 };
    const sourceConfig = {
      kind: "local" as const,
      fileCount: 3,
      videoTimeRanges: {
        0: clip,
        1: { startSeconds: 8 },
        2: { startSeconds: 6 },
      },
    };
    writeWorkspaceStoreForTest({
      activeWorkspaceId: layout.id,
      workspaces: [
        { ...layout, sessions: [{ ...layout.sessions[0], sourceConfig }] },
      ],
    });

    const user = userEvent.setup();
    render(<FeedWorkbench />);
    await openSavedLayouts(user, ["Saved local"]);
    await user.upload(screen.getByLabelText("Reload files for Local upload"), [
      new File(["clip"], "clip.mp4", { type: "video/mp4" }),
      new File(["image"], "still.png", { type: "image/png" }),
    ]);
    const video = await screen.findByLabelText("clip.mp4");
    fireEvent.loadedMetadata(video);
    expect(video).toHaveProperty("currentTime", 10);

    await user.click(screen.getByRole("button", { name: "Save layout" }));
    const name = screen.getByLabelText("Layout name");
    await user.clear(name);
    await user.type(name, "Restored");
    await user.click(screen.getByRole("button", { name: "Save as layout" }));
    const saved = readWorkspaceStoreForTest().workspaces.find(
      (item) => item.name === "Restored",
    );
    expect(saved?.sessions?.[0].sourceConfig).toEqual({
      kind: "local",
      fileCount: 2,
      videoTimeRanges: { 0: clip },
    });
  });
});
