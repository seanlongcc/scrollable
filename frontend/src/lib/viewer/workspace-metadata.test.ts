import { describe, expect, it } from "vitest";

import { parseRedditSourceUrl } from "@/lib/reddit/source";
import {
  createEmptyWorkspace,
  decodeWorkspace,
  parseWorkspaceStore,
  parseWorkspaceTemplateStore,
} from "./workspaces";

const workspace = createEmptyWorkspace("saved", "Saved");
const freeRect = { column: 1, row: 1, columnSpan: 4, rowSpan: 4 };
const session = {
  id: "source",
  title: "My source",
  timerSeconds: 17,
  timerMode: "master",
  fixedSlot: 0,
  freeRect,
};

describe("stored workspace metadata", () => {
  it.each(["week", "hour"])(
    "converts v1 subreddit settings into a working top listing for %s",
    (timeRange) => {
      const sourceConfig = {
        kind: "reddit",
        subreddit: "pics",
        sort: "top",
        timeRange,
        allowNsfw: false,
        limit: 30,
        skip: 0,
      };
      const restored = decodeWorkspace({
        ...workspace,
        sessions: [{ ...session, sourceConfig }],
      });
      const url = `https://www.reddit.com/r/pics/top/?t=${timeRange}`;
      expect(restored?.sessions[0].sourceConfig).toEqual({
        kind: "reddit",
        urls: [url],
        allowNsfw: false,
        limit: 30,
      });
      expect(parseRedditSourceUrl(url)).toMatchObject({ timeRange });
    },
  );

  it("preserves user-authored titles and pasted Reddit permalink variants", () => {
    const url = {
      kind: "url",
      url: "https://example.com/watch",
      title: "A longer custom video title ".repeat(6).trim(),
    };
    const reddit = {
      kind: "reddit",
      urls: ["https://old.reddit.com/r/pics/comments/abc/example/?context=3"],
      allowNsfw: true,
    };
    const restored = decodeWorkspace({
      ...workspace,
      sessions: [
        { ...session, sourceConfig: url },
        { ...session, id: "reddit", sourceConfig: reddit },
      ],
    });
    expect(restored?.sessions.map(({ sourceConfig }) => sourceConfig)).toEqual([
      url,
      reddit,
    ]);
  });

  it("retains local playback settings and cache references without runtime fields or file paths", () => {
    const sourceConfig = {
      kind: "local",
      fileCount: 1,
      cacheSetId: "cache-1",
      videoTimeRanges: {
        0: { startSeconds: 10, endSeconds: 20, url: "blob:runtime" },
        "/private/movie.mp4": { startSeconds: 5 },
      },
      path: "/private/movie.mp4",
    };
    const result = parseWorkspaceStore(
      JSON.stringify({
        activeWorkspaceId: workspace.id,
        workspaces: [
          {
            ...workspace,
            globalTimerSeconds: undefined,
            fixedGrid: { columns: 2, rows: 1, payload: "runtime" },
            sessions: [
              {
                ...session,
                sourceConfig,
                isAudioEnabled: false,
                timerPaused: true,
                randomVideoStart: true,
                finishVideoBeforeAdvance: false,
                localFiles: [{ name: "runtime" }],
                runtimeItems: [{ url: "blob:runtime" }],
              },
            ],
          },
        ],
      }),
    );

    expect(result?.workspaces[0]).toMatchObject({
      updatedAt: workspace.updatedAt,
      globalTimerSeconds: 17,
      sessions: [
        {
          sourceConfig: {
            kind: "local",
            fileCount: 1,
            cacheSetId: "cache-1",
            videoTimeRanges: { 0: { startSeconds: 10, endSeconds: 20 } },
          },
          timerMode: "global",
          timerPaused: true,
          isAudioEnabled: false,
          randomVideoStart: true,
          finishVideoBeforeAdvance: false,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toMatch(/runtime|private/);
  });

  it("keeps only opaque Reddit exclusions when a malformed neighboring layout is skipped", () => {
    const hash = "sha256:" + "a".repeat(64);
    const sourceConfig = {
      kind: "reddit",
      urls: ["https://www.reddit.com/r/pics/new/"],
      allowNsfw: false,
      limit: 40,
      hiddenItemIdHashes: [hash],
      hiddenPostIdHashes: [hash],
    };
    const result = parseWorkspaceStore(
      JSON.stringify({
        activeWorkspaceId: workspace.id,
        workspaces: [
          { id: "broken", sessions: null },
          {
            ...workspace,
            sessions: [
              {
                ...session,
                sourceConfig: {
                  ...sourceConfig,
                  hiddenItemIdHashes: [hash, "raw-id", "sha256:raw-id"],
                  hiddenPostIdHashes: [hash, "raw-post"],
                  posts: [{ id: "raw-id" }],
                },
              },
            ],
          },
        ],
      }),
    );

    expect(result?.workspaces).toHaveLength(1);
    expect(result?.workspaces[0].sessions[0].sourceConfig).toEqual(
      sourceConfig,
    );
  });

  it("rejects a blob URL without losing other layouts or templates in local storage", () => {
    const result = parseWorkspaceStore(
      JSON.stringify({
        activeWorkspaceId: workspace.id,
        workspaces: [
          workspace,
          {
            ...workspace,
            id: "bad",
            sessions: [
              {
                ...session,
                sourceConfig: { kind: "url", url: "blob:item" },
              },
            ],
          },
        ],
      }),
    );
    expect(result?.workspaces.map(({ id }) => id)).toEqual(["saved"]);

    const slots = [{ id: "slot", layerId: "layer-1", freeRect }];
    const templates = parseWorkspaceTemplateStore(
      JSON.stringify({
        templates: [{ slots: null }, { ...workspace, slots }],
      }),
    );
    expect(templates?.templates[0].slots).toEqual(slots);
  });
});
