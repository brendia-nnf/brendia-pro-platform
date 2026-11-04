import { NextRequest } from "next/server";
import { updateRow, deleteRow } from "@/lib/website-content";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return updateRow("group_education_sessions", id, await request.json());
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  return deleteRow("group_education_sessions", id);
}
