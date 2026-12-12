import { expect, it, vi } from "vitest";

import { GET } from "./route";

const exchange = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { exchangeCodeForSession: exchange },
  }),
}));

async function callback(next: string, params = "code=abc") {
  const request = new Request(
    `https://app.test/auth/callback?${params}&next=${encodeURIComponent(next)}`,
  );
  const response = await GET(request);
  return new URL(response.headers.get("location")!);
}

it("preserves the destination after a successful session exchange", async () => {
  exchange.mockResolvedValueOnce({ data: { session: {} }, error: null });
  const url = await callback("/?openLayout=example#viewer");
  expect(url.href).toBe(
    "https://app.test/?openLayout=example&signedIn=1#viewer",
  );
});

it("returns to sign-in without reporting success on an expired callback", async () => {
  exchange.mockResolvedValueOnce({
    data: { session: null },
    error: { message: "expired" },
  });
  const url = await callback("/?openLayout=example");
  expect(url.pathname).toBe("/login");
  expect(url.searchParams.get("error")).toBe("callback");
  expect(url.searchParams.get("next")).toBe("/?openLayout=example");
  expect(url.searchParams.has("signedIn")).toBe(false);
});

it("keeps return paths within the app after URL normalization", async () => {
  exchange.mockResolvedValueOnce({ data: { session: {} }, error: null });
  const url = await callback("/\\outside.test/path");
  expect(url.origin).toBe("https://app.test");
  expect(url.pathname).toBe("/");
});

it("lets the user retry when the provider cancels sign-in", async () => {
  const url = await callback("/", "error=access_denied");
  expect(url.pathname).toBe("/login");
  expect(url.searchParams.has("signedIn")).toBe(false);
});
