import { NextRequest } from "next/server";
import { updateRow, deleteRow } from "@/lib/website-content";

// Moderacija recenzije (is_approved / is_featured) + brisanje
interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return updateRow("course_reviews", id, await request.json());
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  return deleteRow("course_reviews", id);
}
