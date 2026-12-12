import { afterEach, describe, expect, it, vi } from "vitest";

import { extractGalleryRuntimeItems } from "./gallery";
import { resolveUrlSource } from "./resolver";
import { createResolverFetch } from "./resolver-network";
import type { FetchLike } from "./resolver-types";

const source = { kind: "url" as const, url: "https://media.example/watch" };
const ytDlpResolver = async () => [];
const lookup = vi.hoisted(() => vi.fn());
const getHttp = vi.hoisted(() => vi.fn());
vi.mock("node:http", () => ({ get: getHttp, default: { get: getHttp } }));
vi.mock("node:dns/promises", () => ({ lookup, default: { lookup } }));

afterEach(() => vi.useRealTimers());

describe("runtime URL networking", () => {
  it("rejects an invalid upstream status through the request promise", async () => {
    getHttp.mockReturnValueOnce({ on: vi.fn() });
    const pending = createResolverFetch()("http://media.example/", {
      method: "HEAD",
    });
    const destroy = vi.fn();
    getHttp.mock.calls[0][2]({
      statusCode: 999,
      headers: {},
      destroy,
      resume: vi.fn(),
    });
    await expect(pending).rejects.toThrow();
    expect(destroy).toHaveBeenCalled();
  });

  it("checks DNS at connection time and stops before a private address is contacted", async () => {
    lookup.mockResolvedValue([{ address: "192.168.1.1", family: 4 }]);
    const resolver = vi.fn(ytDlpResolver);
    await expect(
      resolveUrlSource(source, { ytDlpResolver: resolver }),
    ).rejects.toThrow(/public_host/);
    expect(lookup).toHaveBeenCalledWith("media.example", { all: true });
    expect(resolver).not.toHaveBeenCalled();
  });

  it.each(["application/x-mpegurl", "application/vnd.apple.mpegurl"])(
    "recognizes extensionless HLS URLs from %s headers",
    async (mime) => {
      const fetch = vi.fn<FetchLike>(
        async () =>
          new Response(null, {
            headers: { "content-type": `${mime}; charset=utf-8` },
          }),
      );
      const { resolution } = await resolveUrlSource(source, {
        fetch,
        ytDlpResolver,
      });
      expect(resolution).toMatchObject({
        mode: "direct-media",
        items: [{ media: [{ type: "video", isHls: true }] }],
      });
    },
  );

  it("rejects a non-public source before a saved resolver hint can run", async () => {
    const resolver = vi.fn(ytDlpResolver);
    await expect(
      resolveUrlSource(
        {
          ...source,
          url: "http://localhost/stream",
          resolverHint: "provider:yt-dlp",
        },
        { ytDlpResolver: resolver },
      ),
    ).rejects.toThrow(/public_host/);
    expect(resolver).not.toHaveBeenCalled();
  });

  it("follows relative redirects and keeps HEAD independent of media size", async () => {
    const fetch = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(redirect("/video"))
      .mockResolvedValueOnce(
        new Response(null, {
          headers: {
            "content-type": "video/mp4",
            "content-length": "80000000",
          },
        }),
      );
    const { resolution } = await resolveUrlSource(source, {
      fetch,
      ytDlpResolver,
    });
    expect(resolution).toMatchObject({
      status: "resolved",
      mode: "direct-media",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(String(fetch.mock.calls[1][0])).toBe("https://media.example/video");
    expect(fetch.mock.calls[1][1]).toMatchObject({
      method: "HEAD",
      cache: "no-store",
      redirect: "manual",
      signal: expect.anything(),
    });
  });

  it.each(["direct-media", "iframe", "metadata"] as const)(
    "stops %s at a private redirect without handing it to another resolver",
    async (resolverHint) => {
      const fetch = vi.fn<FetchLike>(async () => redirect("http://127.0.0.1/"));
      const resolver = vi.fn(ytDlpResolver);
      await expect(
        resolveUrlSource(
          { ...source, resolverHint },
          { fetch, ytDlpResolver: resolver },
        ),
      ).rejects.toThrow(/public_host/);
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(resolver).not.toHaveBeenCalled();
    },
  );

  it("stops following a redirect loop", async () => {
    const fetch = vi.fn<FetchLike>(async () => redirect("/watch"));
    await expect(
      resolveUrlSource(source, { fetch, ytDlpResolver }),
    ).rejects.toThrow(/redirect/);
    expect(fetch.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it("cancels oversized streamed metadata and preserves the normal fallback", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(3 * 1024 * 1024));
        controller.enqueue(new Uint8Array(1));
      },
      cancel,
    });
    const fetch = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(
        new Response(body, { headers: { "content-type": "text/html" } }),
      )
      .mockResolvedValue(new Response(null, { status: 404 }));
    const { resolution } = await resolveUrlSource(
      { ...source, resolverHint: "metadata" },
      { fetch, ytDlpResolver },
    );
    expect(cancel).toHaveBeenCalledOnce();
    expect(resolution).toMatchObject({ mode: "iframe" });
  });

  it("aborts delayed iframe probes and keeps the ordinary network-error fallback", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn<FetchLike>(
      (_, init) =>
        new Promise((_, reject) => {
          if (!init?.signal) return reject(new Error("no signal"));
          init.signal.addEventListener("abort", () =>
            reject(new Error("timeout")),
          );
        }),
    );
    const pending = resolveUrlSource(
      { ...source, resolverHint: "iframe" },
      { fetch },
    );
    await vi.advanceTimersByTimeAsync(10_000);
    expect((await pending).resolution).toMatchObject({ mode: "iframe" });
    expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });

  it("does not forward a gallery API key across origins", async () => {
    const fetch = vi
      .fn<FetchLike>()
      .mockResolvedValueOnce(redirect("https://cdn.example/pages"))
      .mockResolvedValue(new Response(null, { status: 404 }));
    await extractGalleryRuntimeItems("https://nhentai.net/g/123/", {
      fetch,
      nhentaiApiKey: "fixture",
    });
    const redirected = fetch.mock.calls.find(
      ([url]) => String(url) === "https://cdn.example/pages",
    );
    expect(redirected).toBeDefined();
    expect(new Headers(redirected?.[1]?.headers).has("authorization")).toBe(
      false,
    );
  });

  it("sends gallery API credentials only to the provider's HTTPS origin", async () => {
    const fetch = vi.fn<FetchLike>(
      async () => new Response(null, { status: 404 }),
    );
    await extractGalleryRuntimeItems("http://nhentai.net:8080/g/123/", {
      fetch,
      nhentaiApiKey: "fixture",
    });
    const authenticated = fetch.mock.calls.filter(([, init]) =>
      new Headers(init?.headers).has("authorization"),
    );
    expect(authenticated.map(([url]) => new URL(String(url)).origin)).toEqual([
      "https://nhentai.net",
      "https://nhentai.net",
    ]);
  });

  it("keeps invalid redirect locations out of the remaining provider chain", async () => {
    const fetch = vi.fn<FetchLike>(async () => redirect("https://[invalid"));
    const resolver = vi.fn(ytDlpResolver);
    await expect(
      resolveUrlSource(source, { fetch, ytDlpResolver: resolver }),
    ).rejects.toThrow(/redirect/);
    expect(resolver).not.toHaveBeenCalled();
  });

  it("stops reading oversized gallery responses before parsing", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({ cancel });
    const fetch = vi.fn<FetchLike>(
      async () =>
        new Response(body, {
          headers: {
            "content-length": "50000000",
            "content-type": "text/html",
          },
        }),
    );
    await expect(
      extractGalleryRuntimeItems("https://hentaifox.com/gallery/123/", {
        fetch,
      }),
    ).resolves.toEqual([]);
    expect(cancel).toHaveBeenCalledOnce();
  });
});

function redirect(location: string) {
  return new Response(null, { status: 302, headers: { location } });
}
