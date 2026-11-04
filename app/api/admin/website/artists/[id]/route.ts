import { NextRequest } from "next/server";
import { updateRow, deleteRow } from "@/lib/website-content";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  return updateRow("certified_artists", id, await request.json());
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  return deleteRow("certified_artists", id);
}
