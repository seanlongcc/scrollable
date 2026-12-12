import { NextResponse } from "next/server";

import { getSharedTemplateMetadata } from "@/lib/data/share";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const shared = await getSharedTemplateMetadata(slug);

  if (shared.status !== "ok") {
    return NextResponse.json(shared, {
      status: shared.status === "unconfigured" ? 503 : 404,
    });
  }

  return NextResponse.json({ status: "ok", template: shared.template });
}
