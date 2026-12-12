import { beforeEach, describe, expect, it, vi } from "vitest";

import { resolveUrlSource } from "@/lib/url-source/resolver";
import { GET } from "./route";

const lookup = vi.hoisted(() => vi.fn());
vi.mock("node:dns/promises", () => ({ lookup, default: { lookup } }));

vi.mock("@/lib/url-source/resolver", () => ({
  resolveUrlSource: vi.fn(async () => ({
    resolution: {
      status: "resolved",
      mode: "iframe",
      hint: "iframe",
      title: "Example",
      iframeUrl: "https://example.com/",
      externalUrl: "https://example.com/",
    },
    nextResolverHint: "iframe",
  })),
}));

describe("GET /api/url/resolve", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lookup.mockResolvedValue([{ address: "8.8.8.8", family: 4 }]);
  });

  it("passes URL and resolver hint to the URL resolver", async () => {
    const response = await GET(
      new Request(
        "https://scrollable.test/api/url/resolve?url=https%3A%2F%2Fexample.com%2F&hint=metadata",
      ),
    );

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(resolveUrlSource).toHaveBeenCalledWith({
      kind: "url",
      url: "https://example.com/",
      resolverHint: "metadata",
    });
    await expect(response.json()).resolves.toMatchObject({
      resolution: { mode: "iframe" },
      nextResolverHint: "iframe",
    });
  });

  it("rejects non-http URLs before resolving", async () => {
    const response = await GET(
      new Request(
        "https://scrollable.test/api/url/resolve?url=file%3A%2F%2F%2Ftmp%2Fa.png",
      ),
    );

    expect(response.status).toBe(400);
    expect(resolveUrlSource).not.toHaveBeenCalled();
  });

  it.each([
    "http://localhost./image.jpg",
    "http://service.localhost/",
    "http://metadata.google.internal/",
    "http://127.0.0.1/",
    "https://10.0.0.1/",
    "http://172.16.0.1/",
    "https://192.168.1.1/",
    "http://100.64.0.1/",
    "http://169.254.169.254/",
    "http://[::1]/",
    "https://[::ffff:127.0.0.1]/",
    "https://[fc00::1]/",
    "http://[fe80::1]/",
    "https://user@example.com/",
  ])(
    "rejects non-public or credentialed targets before resolving %s",
    async (url) => {
      const response = await GET(requestForUrl(url));
      expect(response.status).toBe(400);
      expect(lookup).not.toHaveBeenCalled();
      expect(resolveUrlSource).not.toHaveBeenCalled();
    },
  );

  it("rejects hostnames with any non-public DNS answer", async () => {
    lookup.mockResolvedValue([
      { address: "8.8.8.8", family: 4 },
      { address: "fd00::1", family: 6 },
    ]);
    const response = await GET(
      requestForUrl("https://media.example/image.jpg"),
    );
    expect(response.status).toBe(400);
    expect(resolveUrlSource).not.toHaveBeenCalled();
  });

  it("keeps public IPv6 hosts usable", async () => {
    lookup.mockResolvedValue([{ address: "2606:4700:4700::1111", family: 6 }]);
    expect((await GET(requestForUrl("https://media.example/"))).status).toBe(
      200,
    );
  });
});

function requestForUrl(url: string) {
  return new Request(
    `https://scrollable.test/api/url/resolve?${new URLSearchParams({ url })}`,
  );
}
