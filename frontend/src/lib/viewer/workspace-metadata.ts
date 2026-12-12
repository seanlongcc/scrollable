import { z } from "zod";

import { parseRedditSourceUrl } from "@/lib/reddit/source";
import { parseUrlSourceConfig } from "@/lib/url-source/validation";
import { createFixedGrid, createFreeRect } from "./layout";
import { normalizeTimerMode } from "./timer";
import {
  normalizeVideoTimeRange,
  type VideoTimeRange,
} from "./video-time-range";

const id = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^/\\]+$/);
const hashes = z
  .array(z.unknown())
  .transform((values) =>
    values.filter(
      (hash): hash is string =>
        typeof hash === "string" && /^sha256:[0-9a-f]{64}$/i.test(hash),
    ),
  );

const redditSource = z.object({
  kind: z.literal("reddit"),
  urls: z
    .array(
      z.httpUrl().transform((url) => {
        parseRedditSourceUrl(url);
        return url;
      }),
    )
    .min(1),
  allowNsfw: z.boolean().default(true),
  limit: z.number().int().positive().optional(),
  hiddenItemIdHashes: hashes.optional(),
  hiddenPostIdHashes: hashes.optional(),
});

// Early v1 layouts stored listing fields before the switch to pasted URLs.
const legacyRedditSource = redditSource
  .extend({
    urls: z.undefined(),
    subreddit: z
      .string()
      .trim()
      .regex(/^(r\/)?[a-zA-Z0-9_]+$/),
    sort: z.enum(["hot", "new", "top"]),
    timeRange: z.enum(["hour", "day", "week", "month", "year", "all"]),
  })
  .transform(({ subreddit, sort, timeRange, ...source }) => {
    const name = subreddit.replace(/^r\//, "");
    const query = sort === "top" ? `?t=${timeRange}` : "";
    return {
      ...source,
      urls: [`https://www.reddit.com/r/${name}/${sort}/${query}`],
    };
  });

// The workbench accepts custom titles longer than the URL resolver's limit.
const urlSource = z
  .looseObject({ kind: z.literal("url"), title: z.string().optional() })
  .transform(({ title, ...input }) => ({
    ...parseUrlSourceConfig(input),
    ...(title ? { title } : {}),
  }));

function localVideoTimeRanges(ranges: Record<string, unknown>) {
  const normalized: Record<string, VideoTimeRange> = {};
  for (const [index, range] of Object.entries(ranges)) {
    if (!/^(0|[1-9]\d*)$/.test(index)) continue;
    if (!range || typeof range !== "object") continue;
    const result = normalizeVideoTimeRange(range);
    if (result.ok && result.range) normalized[index] = result.range;
  }
  return normalized;
}

const localSource = z.object({
  kind: z.literal("local"),
  fileCount: z.number().int().nonnegative(),
  cacheSetId: id.optional(),
  videoTimeRanges: z
    .record(z.string(), z.unknown())
    .transform(localVideoTimeRanges)
    .optional(),
});

const slot = z.object({
  id,
  layerId: id.optional(),
  freeRect: z
    .object({
      column: z.number(),
      row: z.number(),
      columnSpan: z.number(),
      rowSpan: z.number(),
    })
    .transform(createFreeRect),
});

const session = slot.extend({
  title: z.string(),
  templateSlotId: id.optional(),
  timerMode: z.unknown().transform(normalizeTimerMode),
  timerSeconds: z.number().positive(),
  timerActiveIndex: z.number().int().nonnegative().optional(),
  timerPaused: z.boolean().optional(),
  fixedSlot: z.number().int().nonnegative(),
  sourceConfig: z.union([
    urlSource,
    redditSource,
    localSource,
    legacyRedditSource,
  ]),
  isOrderRandomized: z.boolean().optional(),
  isAudioEnabled: z.boolean().optional(),
  finishVideoBeforeAdvance: z.boolean().optional(),
  randomVideoStart: z.boolean().optional(),
});

const metadata = z.object({
  id,
  name: z.string().trim().min(1),
  layers: z.array(z.object({ id, name: z.string() })).optional(),
  activeLayerId: id.optional(),
  globalTimerSeconds: z.number().positive().optional(),
  updatedAt: z.string().optional(),
});

export const workspaceMetadataSchema = metadata.extend({
  layoutMode: z.enum(["free", "fixed"]),
  fixedGrid: z
    .object({ columns: z.number(), rows: z.number() })
    .transform(({ columns, rows }) => createFixedGrid(columns, rows)),
  sessions: z.array(session),
  templateSlots: z.array(slot).optional(),
});

export const templateMetadataSchema = metadata.extend({
  slots: z.array(slot),
});
