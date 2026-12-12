import { spawn } from "node:child_process";
import { describe, expect, it, vi } from "vitest";

import { extractYtDlpRuntimeResolution } from "./ytdlp";

vi.mock("node:child_process", () => {
  const spawn = vi.fn();
  return { spawn, default: { spawn } };
});
const lookup = vi.hoisted(() => vi.fn());
vi.mock("node:dns/promises", () => ({ lookup, default: { lookup } }));

describe("yt-dlp runtime URLs", () => {
  it("skips non-public targets arriving from external providers", async () => {
    lookup.mockResolvedValue([{ address: "192.168.0.10", family: 4 }]);
    await expect(
      extractYtDlpRuntimeResolution("https://media.example/clip"),
    ).resolves.toBeNull();
    expect(spawn).not.toHaveBeenCalled();
  });
});
