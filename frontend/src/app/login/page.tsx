import type { Metadata } from "next";
import Link from "next/link";

import { SignInPanel } from "@/components/auth/sign-in-panel";
import { SiteLogo } from "@/components/site-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Sign in",
    description:
      "Sign in to save Scrollable layouts, templates, and feed configurations.",
    path: "/login",
    noIndex: true,
  }),
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 text-foreground">
      <div className="grid w-full max-w-sm gap-6">
        <SiteLogo className="-ml-2.5" />
        <Card className="rounded-lg border border-border/60">
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {params.error === "callback" ? (
              <p role="alert" className="text-sm text-muted-foreground">
                Sign-in failed. Try again or request a new link.
              </p>
            ) : null}
            <SignInPanel next={params.next ?? "/"} />
            <Button asChild variant="outline">
              <Link href="/">Viewer</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
