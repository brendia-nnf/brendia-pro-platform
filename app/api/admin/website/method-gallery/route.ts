import { NextRequest } from "next/server";
import { listRows, createRow } from "@/lib/website-content";

// Admin CRUD za galeriju metode (prije/poslije)
export async function GET() {
  return listRows("method_gallery", "sort_order", true);
}

export async function POST(request: NextRequest) {
  return createRow("method_gallery", await request.json());
}
