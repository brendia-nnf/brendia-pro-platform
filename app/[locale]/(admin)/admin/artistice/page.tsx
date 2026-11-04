"use client";

import { Container } from "@/components/ui";
import { ArtistsManager } from "@/components/admin";

export default function AdminArtistsPage() {
  return (
    <Container size="xl">
      <ArtistsManager />
    </Container>
  );
}
