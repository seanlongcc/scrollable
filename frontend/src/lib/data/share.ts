import { getSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SerializedWorkspace } from "@/lib/viewer/workspaces";
import {
  viewerSessionRowToWorkspace,
  viewerTemplateRowToTemplate,
} from "./workspace-rows";

export async function getSharedConfigMetadata(slug: string) {
  if (!getSupabaseEnv()) return { status: "unconfigured" as const };

  const supabase = await createSupabaseServerClient();
  const { data: shareLink } = await supabase
    .from("share_links")
    .select("*")
    .eq("slug", slug)
    .eq("is_enabled", true)
    .not("feed_config_id", "is", null)
    .maybeSingle();

  if (!shareLink?.feed_config_id)
    return { status: "sign-in-required" as const };

  const { data: config } = await supabase
    .from("feed_configs")
    .select("*")
    .eq("id", shareLink.feed_config_id)
    .maybeSingle();

  if (!config) return { status: "sign-in-required" as const };

  return {
    status: "ok" as const,
    slug: shareLink.slug,
    config,
  };
}

export async function getSharedLayoutMetadata(slug: string) {
  if (!getSupabaseEnv()) return { status: "unconfigured" as const };

  const supabase = await createSupabaseServerClient();
  const { data: shareLink } = await supabase
    .from("share_links")
    .select("*")
    .eq("slug", slug)
    .eq("is_enabled", true)
    .not("viewer_session_id", "is", null)
    .maybeSingle();

  if (!shareLink?.viewer_session_id) return { status: "unavailable" as const };

  const { data: row } = await supabase
    .from("viewer_sessions")
    .select("*")
    .eq("id", shareLink.viewer_session_id)
    .maybeSingle();

  const layout = row && viewerSessionRowToWorkspace(row);
  if (!row || !layout) return { status: "unavailable" as const };

  return {
    status: "ok" as const,
    slug: shareLink.slug,
    layout,
    metadataBytes: row.metadata_bytes,
    summary: viewerLayoutSummary(layout),
  };
}

export async function getSharedTemplateMetadata(slug: string) {
  if (!getSupabaseEnv()) return { status: "unconfigured" as const };

  const supabase = await createSupabaseServerClient();
  const { data: shareLink } = await supabase
    .from("share_links")
    .select("*")
    .eq("slug", slug)
    .eq("is_enabled", true)
    .not("viewer_template_id", "is", null)
    .maybeSingle();

  if (!shareLink?.viewer_template_id) return { status: "unavailable" as const };

  const { data: row } = await supabase
    .from("viewer_templates")
    .select("*")
    .eq("id", shareLink.viewer_template_id)
    .maybeSingle();

  const template = row && viewerTemplateRowToTemplate(row);
  if (!row || !template) return { status: "unavailable" as const };

  return {
    status: "ok" as const,
    slug: shareLink.slug,
    template,
    metadataBytes: row.metadata_bytes,
    summary: {
      boxCount: template.slots.length,
    },
  };
}

function viewerLayoutSummary({
  sessions,
  templateSlots = [],
}: SerializedWorkspace) {
  const sourceCounts = { reddit: 0, url: 0, local: 0 };
  for (const { sourceConfig } of sessions) sourceCounts[sourceConfig.kind] += 1;

  return {
    sourceCount: sessions.length,
    boxCount: sessions.length + templateSlots.length,
    sourceCounts,
  };
}
