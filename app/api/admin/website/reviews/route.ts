import { listRows } from "@/lib/website-content";

// Popis poslanih poziva na Google recenziju (evidencija za admin)
export async function GET() {
  return listRows("review_invites", "sent_at", false);
}
