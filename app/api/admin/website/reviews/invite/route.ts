import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { requireAdmin, websiteAdminClient } from "@/lib/website-content";
import { sendReviewInvite } from "@/lib/email/send";

// Slanje poziva na recenziju: kreira zapis s jednokratnim tokenom i šalje
// mail s linkom na formu na marketing webu (bez logina). Ako mail ne ode,
// zapis se briše pa se poziv može poslati ponovno bez duplikata.

const MARKETING_URL =
  process.env.NEXT_PUBLIC_MARKETING_URL || "https://www.brendiapro.hr";

// urlSlug programa na webu -> naziv u mailu
const PROGRAMS: Record<string, string> = {
  "artist-online": "Artist Online",
  "artist-online-uzivo": "Artist Online + uživo",
  "artist-grupna-edukacija": "Artist Grupna edukacija",
  "artist-1-na-1-jedan-dan": "Artist 1 na 1 - jedan dan",
  "artist-1-na-1-dva-dana": "Artist 1 na 1 - dva dana",
};

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: {
    student_name?: string;
    student_email?: string;
    course_slug?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Neispravan zahtjev." }, { status: 400 });
  }

  const name = (body.student_name ?? "").trim();
  const email = (body.student_email ?? "").trim().toLowerCase();
  const courseSlug = (body.course_slug ?? "").trim();

  if (!name || name.length > 100) {
    return NextResponse.json({ error: "Upišite ime polaznice." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Neispravan email." }, { status: 400 });
  }
  if (!PROGRAMS[courseSlug]) {
    return NextResponse.json({ error: "Odaberite program." }, { status: 400 });
  }

  const admin = websiteAdminClient();

  // Jedan aktivan (nepredan) poziv po emailu i programu — spriječi duplo slanje
  const { data: existing } = await admin
    .from("course_reviews")
    .select("id, submitted_at")
    .eq("student_email", email)
    .eq("course_slug", courseSlug)
    .limit(1);

  if (existing && existing.length > 0) {
    return NextResponse.json(
      {
        error: existing[0].submitted_at
          ? "Ova polaznica je već predala recenziju za taj program."
          : "Poziv za ovu polaznicu i program već postoji. Obrišite ga pa pošaljite novi.",
      },
      { status: 409 }
    );
  }

  const token = randomBytes(24).toString("base64url");

  const { data: row, error: insertError } = await admin
    .from("course_reviews")
    .insert({
      student_name: name,
      student_email: email,
      course_slug: courseSlug,
      token,
    })
    .select()
    .single();

  if (insertError) {
    console.error("review invite insert failed:", insertError);
    return NextResponse.json(
      { error: "Spremanje nije uspjelo. Je li migracija 012 primijenjena?" },
      { status: 500 }
    );
  }

  const reviewUrl = `${MARKETING_URL}/hr/recenzija/${token}`;

  try {
    await sendReviewInvite(email, name, PROGRAMS[courseSlug], reviewUrl);
  } catch (error) {
    console.error("review invite email failed:", error);
    await admin.from("course_reviews").delete().eq("id", row.id);
    return NextResponse.json(
      { error: "Mail nije poslan. Pokušajte ponovno." },
      { status: 502 }
    );
  }

  return NextResponse.json({ row });
}
