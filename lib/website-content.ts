import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Pomoćnici za admin CRUD nad sadržajem marketing weba (redizajn 2026-11):
// blog_posts, group_education_sessions, method_gallery, certified_artists.
// Tablice žive u shared bazi (migracije 008-010 u brendia-pro repou), a
// uređuju se isključivo kroz ove admin rute (service role; RLS dopušta
// javnosti samo čitanje objavljenog).

export async function requireAdmin(): Promise<NextResponse | null> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = (await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()) as { data: { role: string } | null };

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return null;
}

// Netipizirani service-role klijent — tablice weba nisu u generiranim
// tipovima platforme (lib/supabase/types.ts), a CRUD je trivijalan.
export function websiteAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// Dozvoljena polja po tablici — sve ostalo iz bodyja se ignorira
export const WEBSITE_TABLES = {
  blog_posts: [
    "slug",
    "category",
    "title",
    "excerpt",
    "content_html",
    "cover_image_url",
    "cover_image_alt",
    "author",
    "meta_title",
    "meta_description",
    "og_image_url",
    "cta_label",
    "cta_url",
    "is_published",
  ],
  group_education_sessions: [
    "dates_label_hr",
    "dates_label_en",
    "starts_on",
    "enrollment_deadline",
    "total_seats",
    "seats_taken",
    "is_open",
    "show_popup",
    "notes",
  ],
  method_gallery: [
    "image_before_url",
    "image_after_url",
    "caption",
    "sort_order",
    "is_public",
  ],
  certified_artists: [
    "full_name",
    "salon_name",
    "city",
    "country",
    "instagram_url",
    "website_url",
    "certified_at",
    "is_public",
  ],
  // Recenzije polaznica (migracija 012 u brendia-pro repou): admin smije
  // mijenjati samo moderaciju — sadržaj recenzije piše polaznica kroz
  // tokenizirani link na webu, a pozivi se kreiraju kroz /reviews/invite.
  course_reviews: ["is_approved", "is_featured"],
} as const;

export type WebsiteTable = keyof typeof WEBSITE_TABLES;

export function pickFields(
  table: WebsiteTable,
  body: Record<string, unknown>
): Record<string, unknown> {
  const picked: Record<string, unknown> = {};
  for (const field of WEBSITE_TABLES[table]) {
    if (field in body) {
      // Prazni stringovi iz formi spremaju se kao NULL
      picked[field] = body[field] === "" ? null : body[field];
    }
  }
  return picked;
}

// Zajednički GET (popis) + POST (novi zapis) za website tablice
export async function listRows(table: WebsiteTable, orderBy: string, ascending: boolean) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await websiteAdminClient()
    .from(table)
    .select("*")
    .order(orderBy, { ascending });

  if (error) {
    console.error(`${table} list failed:`, error);
    return NextResponse.json(
      { error: "Dohvat nije uspio. Jesu li migracije 008-010 primijenjene?" },
      { status: 500 }
    );
  }
  return NextResponse.json({ rows: data ?? [] });
}

export async function createRow(table: WebsiteTable, body: Record<string, unknown>) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const row = pickFields(table, body);
  // Objava bloga: prvi put postavi published_at
  if (table === "blog_posts" && row.is_published) {
    row.published_at = new Date().toISOString();
  }

  const { data, error } = await websiteAdminClient()
    .from(table)
    .insert(row)
    .select()
    .single();

  if (error) {
    console.error(`${table} insert failed:`, error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ row: data });
}

export async function updateRow(
  table: WebsiteTable,
  id: string,
  body: Record<string, unknown>
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = websiteAdminClient();
  const row = pickFields(table, body);
  row.updated_at = new Date().toISOString();

  // Objava bloga: postavi published_at pri prvoj objavi (ne diraj postojeći)
  if (table === "blog_posts" && row.is_published) {
    const { data: existing } = await admin
      .from(table)
      .select("published_at")
      .eq("id", id)
      .single();
    if (!existing?.published_at) {
      row.published_at = new Date().toISOString();
    }
  }

  const { data, error } = await admin
    .from(table)
    .update(row)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error(`${table} update failed:`, error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ row: data });
}

export async function deleteRow(table: WebsiteTable, id: string) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { error } = await websiteAdminClient().from(table).delete().eq("id", id);

  if (error) {
    console.error(`${table} delete failed:`, error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ success: true });
}
