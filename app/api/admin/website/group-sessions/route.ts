import { NextRequest } from "next/server";
import { listRows, createRow } from "@/lib/website-content";

// Admin CRUD za termine grupne edukacije
export async function GET() {
  return listRows("group_education_sessions", "starts_on", true);
}

export async function POST(request: NextRequest) {
  return createRow("group_education_sessions", await request.json());
}
