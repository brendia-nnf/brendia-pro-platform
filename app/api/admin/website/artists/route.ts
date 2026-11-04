import { NextRequest } from "next/server";
import { listRows, createRow } from "@/lib/website-content";

// Admin CRUD za certificirane Artistice
export async function GET() {
  return listRows("certified_artists", "city", true);
}

export async function POST(request: NextRequest) {
  return createRow("certified_artists", await request.json());
}
