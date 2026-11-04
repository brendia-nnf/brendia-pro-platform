import { NextRequest } from "next/server";
import { listRows, createRow } from "@/lib/website-content";

// Admin CRUD za blog članke (marketing web)
export async function GET() {
  return listRows("blog_posts", "created_at", false);
}

export async function POST(request: NextRequest) {
  return createRow("blog_posts", await request.json());
}
