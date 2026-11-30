import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, websiteAdminClient } from "@/lib/website-content";
import { sendReviewInvite } from "@/lib/email/send";

// Slanje poziva na Google recenziju: mail s review linkom profila
// "Brendia Pro®" + zapis u review_invites (evidencija, bez duplog slanja).
// GOOGLE_REVIEW_URL se postavlja tek kad Business profil prođe
// verifikaciju — do tada ruta vraća jasnu grešku i ništa se ne šalje.

const GOOGLE_REVIEW_URL = process.env.GOOGLE_REVIEW_URL;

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

  if (!GOOGLE_REVIEW_URL) {
    return NextResponse.json(
      {
        error:
          "Google review link još nije postavljen (profil čeka verifikaciju). Javite Bruni.",
      },
      { status: 503 }
    );
  }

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

  // Jedan poziv po emailu i programu — za ponovno slanje obrišite stari zapis
  const { data: existing } = await admin
    .from("review_invites")
    .select("id")
    .eq("student_email", email)
    .eq("course_slug", courseSlug)
    .limit(1);

  if (existing && existing.length > 0) {
    return NextResponse.json(
      {
        error:
          "Poziv za ovu polaznicu i program je već poslan. Za ponovno slanje obrišite stari zapis.",
      },
      { status: 409 }
    );
  }

  try {
    await sendReviewInvite(email, name, PROGRAMS[courseSlug], GOOGLE_REVIEW_URL);
  } catch (error) {
    console.error("review invite email failed:", error);
    return NextResponse.json(
      { error: "Mail nije poslan. Pokušajte ponovno." },
      { status: 502 }
    );
  }

  const { data: row, error: insertError } = await admin
    .from("review_invites")
    .insert({
      student_name: name,
      student_email: email,
      course_slug: courseSlug,
    })
    .select()
    .single();

  if (insertError) {
    // Mail je otišao, samo evidencija nije spremljena
    console.error("review invite insert failed:", insertError);
    return NextResponse.json(
      {
        error:
          "Mail je poslan, ali evidencija nije spremljena. Je li migracija 024 primijenjena?",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ row });
}
