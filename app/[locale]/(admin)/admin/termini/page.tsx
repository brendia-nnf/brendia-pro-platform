"use client";

import { Container } from "@/components/ui";
import { GroupSessionsManager } from "@/components/admin";

export default function AdminGroupSessionsPage() {
  return (
    <Container size="xl">
      <GroupSessionsManager />
    </Container>
  );
}
