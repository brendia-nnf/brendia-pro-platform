import { NextRequest } from "next/server";
import { deleteRow } from "@/lib/website-content";

// Brisanje zapisa o pozivu (npr. da bi se poziv mogao poslati ponovno)
interface Params {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  return deleteRow("review_invites", id);
}
