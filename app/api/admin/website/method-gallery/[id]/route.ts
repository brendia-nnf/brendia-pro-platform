import { NextRequest } from "next/server";
import { updateRow, deleteRow } from "@/lib/website-content";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return updateRow("method_gallery", id, await request.json());
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  return deleteRow("method_gallery", id);
}
