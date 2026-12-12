import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET as getLayout } from "@/app/api/share/layout/[slug]/route";
import { GET as getTemplate } from "@/app/api/share/template/[slug]/route";
import { loadViewerCloudLibraryFromAccount } from "@/components/viewer/workbench/workspace-sync-actions";
import { createLazySupabaseBrowserClient } from "@/lib/supabase/browser-lazy";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/browser-lazy", () => ({
  createLazySupabaseBrowserClient: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));
vi.mock("@/lib/supabase/env", () => ({ getSupabaseEnv: () => ({}) }));

const updatedAt = "2026-04-24T00:00:00.000Z";
const url = "https://example.com/watch";
const runtime = "blob:runtime";
const freeRect = { column: 1, row: 2, columnSpan: 3, rowSpan: 4 };
const slot = { id: "slot", layerId: "layer-2", freeRect };
const storedSlot = {
  ...slot,
  sourceConfig: { url },
  freeRect: { ...freeRect, thumbnailUrl: runtime },
};
const row = {
  name: "Saved",
  layers: [{ id: "layer-2", name: "Layer 1", url: runtime }],
  active_layer_id: "layer-2",
  global_timer_seconds: 19,
  updated_at: updatedAt,
};
const layout = {
  ...row,
  layout_mode: "free",
  fixed_columns: 3,
  fixed_rows: 2,
  template_slots: [storedSlot],
  sessions: [
    {
      id: "session",
      title: "My title",
      timerMode: "local",
      timerSeconds: 5,
      fixedSlot: 0,
      layerId: "layer-2",
      freeRect: { ...freeRect, url: runtime },
      runtimeItems: [{ url: runtime }],
      allRuntimeItems: [{ url: runtime }],
      urlResolution: { externalUrl: runtime },
      localFiles: [runtime],
      sourceConfig: {
        kind: "url",
        url,
        resolverHint: "provider:yt-dlp",
        thumbnailUrl: runtime,
        urlRows: [
          {
            id: "url-1",
            url,
            thumbnailUrl: runtime,
            videoTimeRange: {
              startSeconds: 3,
              endSeconds: 12,
              payload: runtime,
            },
          },
        ],
      },
    },
  ],
};
const template = { ...row, slots: [storedSlot] };

function useTestDatabase(signedIn = true) {
  const client = createClient<Database>("https://db.test", "test", {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      storageKey: crypto.randomUUID(),
    },
    global: {
      fetch: async (input) => {
        const { pathname, searchParams } = new URL(String(input));
        if (pathname.endsWith("/profiles")) return Response.json([]);
        if (pathname.endsWith("/share_links")) {
          return Response.json([
            {
              slug: "link",
              viewer_session_id: "public",
              viewer_template_id: "public",
            },
          ]);
        }
        const data = pathname.endsWith("/viewer_sessions") ? layout : template;
        const rows = [
          { ...data, owner_id: "me", id: "mine" },
          { ...data, owner_id: "someone", id: "public" },
        ];
        return Response.json(
          rows.filter(
            ({ owner_id, id }) =>
              (!searchParams.has("owner_id") ||
                searchParams.get("owner_id") === "eq." + owner_id) &&
              (!searchParams.has("id") ||
                searchParams.get("id") === "eq." + id),
          ),
        );
      },
    },
  });

  vi.spyOn(client.auth, "getUser").mockResolvedValue({
    data: { user: signedIn ? { id: "me" } : null },
    error: null,
  } as Awaited<ReturnType<typeof client.auth.getUser>>);
  vi.mocked(createLazySupabaseBrowserClient).mockResolvedValue(client);
  vi.mocked(createSupabaseServerClient).mockResolvedValue(client);
}

const route = { params: Promise.resolve({ slug: "link" }) };
const request = new Request("https://app.test/");

describe("Cloud library and shared workspace reads", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("only counts the signed-in owner's metadata even when other rows are publicly shared", async () => {
    useTestDatabase();
    const library = await loadViewerCloudLibraryFromAccount();
    expect(library).toMatchObject({
      status: "loaded",
      usage: { layoutCount: 1, templateCount: 1 },
      workspaces: { mine: { updatedAt, templateSlots: [slot] } },
      templates: { mine: { updatedAt, slots: [slot] } },
    });
    expect(JSON.stringify(library)).not.toMatch(
      /public|blob:runtime|runtimeItems/,
    );
  });

  it("allows explicit layout shares without returning runtime fields", async () => {
    useTestDatabase(false);
    expect(await loadViewerCloudLibraryFromAccount()).toMatchObject({
      status: "skipped",
    });
    const response = await getLayout(request, route);
    const payload = await response.json();
    expect(payload.workspace).toMatchObject({
      id: "public",
      updatedAt,
      globalTimerSeconds: 19,
      activeLayerId: "layer-2",
      fixedGrid: { columns: 3, rows: 2 },
      templateSlots: [slot],
      sessions: [
        {
          sourceConfig: {
            url,
            resolverHint: "provider:yt-dlp",
            urlRows: [
              {
                id: "url-1",
                url,
                videoTimeRange: { startSeconds: 3, endSeconds: 12 },
              },
            ],
          },
        },
      ],
    });
    expect(JSON.stringify(payload)).not.toMatch(
      /blob:runtime|runtimeItems|localFiles|urlResolution/,
    );
  });

  it("returns empty boxes only when loading an explicit template share", async () => {
    useTestDatabase(false);
    const response = await getTemplate(request, route);
    const payload = await response.json();
    expect(payload.template.slots).toEqual([slot]);
    expect(JSON.stringify(payload)).not.toMatch(/blob:runtime|sourceConfig/);
  });
});
