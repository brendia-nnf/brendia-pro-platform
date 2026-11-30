import { listRows } from "@/lib/website-content";

// Popis svih recenzija/poziva (poslani, predani, odobreni) za admin
export async function GET() {
  return listRows("course_reviews", "created_at", false);
}
