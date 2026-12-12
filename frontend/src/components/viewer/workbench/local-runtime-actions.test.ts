import { afterEach, describe, expect, it, vi } from "vitest";

import * as cache from "@/lib/local-uploads/file-cache";
import { createTimerState } from "@/lib/viewer/timer";
import { requestLocalCacheAccessAction } from "./local-runtime-actions";
import { createLocalRuntimeItems } from "./local-sources";
import { toggleSessionOrderRandomized } from "./source-order-state";
import type { FeedSession } from "./types";

afterEach(() => vi.restoreAllMocks());

function localSession(cacheSetId: string): FeedSession {
  return {
    id: "local",
    title: "Local upload",
    layerId: "layer-1",
    timerMode: "global",
    timer: createTimerState({ durationSeconds: 10, itemCount: 0 }),
    fixedSlot: 0,
    freeRect: { column: 1, row: 1, columnSpan: 4, rowSpan: 4 },
    items: [],
    sourceConfig: { kind: "local", cacheSetId, fileCount: 2 },
    localRestoreStatus: "permission-needed",
  };
}

function requestAccess(state: { current: FeedSession }) {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:local");
  return requestLocalCacheAccessAction({
    id: state.current.id,
    sessions: [state.current],
    updateSession: (_, update) => {
      state.current = update(state.current);
    },
    createLocalRuntimeItems: (files, ranges) =>
      createLocalRuntimeItems(files, { current: null }, ranges),
    onError: vi.fn(),
  });
}

describe("cached local file access", () => {
  const files = ["first", "second"].map(
    (name) => new File(["image"], name, { type: "image/png" }),
  );

  it.each(["loaded", "error"])(
    "ignores a late %s result after switching layouts",
    async (status) => {
      const load = vi.spyOn(cache, "loadLocalFiles");
      if (status === "loaded") load.mockResolvedValue({ status, files });
      else load.mockRejectedValue(new Error("Permission failed"));

      const state = { current: localSession("old") };
      const pending = requestAccess(state);
      const replacement = localSession("new");
      state.current = replacement;
      await pending;

      expect(state.current).toBe(replacement);
    },
  );

  it.each([true, false])(
    "restores the saved shuffle setting %s and keeps file order available",
    async (shuffle) => {
      vi.spyOn(cache, "loadLocalFiles").mockResolvedValue({
        status: "loaded",
        files,
      });
      vi.spyOn(Math, "random").mockReturnValue(0);
      const state = {
        current: { ...localSession("saved"), isOrderRandomized: shuffle },
      };
      await requestAccess(state);

      expect(state.current.items[0].title).toBe(shuffle ? "second" : "first");
      expect(toggleSessionOrderRandomized(state.current).items[0].title).toBe(
        shuffle ? "first" : "second",
      );
      expect(state.current.localFiles).toEqual(files);
    },
  );
});
