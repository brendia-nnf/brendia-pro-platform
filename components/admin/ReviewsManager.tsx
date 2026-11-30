"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, Button, Input, Modal, ModalFooter } from "@/components/ui";
import { Plus, Trash2, Loader2, ExternalLink } from "lucide-react";

// Pozivi na Google recenziju: recenzije žive na Google Business profilu
// "Brendia Pro®" (web ih prikazuje automatski), a ovdje se polaznici nakon
// završene edukacije šalje mail s linkom na recenziju. Tablica je samo
// evidencija poslanih poziva, bez duplog slanja.

interface Invite {
  id: string;
  student_name: string;
  student_email: string;
  course_slug: string;
  sent_at: string | null;
}

const PROGRAMS: Record<string, string> = {
  "artist-online": "Artist Online",
  "artist-online-uzivo": "Artist Online + uživo",
  "artist-grupna-edukacija": "Artist Grupna edukacija",
  "artist-1-na-1-jedan-dan": "Artist 1 na 1 - jedan dan",
  "artist-1-na-1-dva-dana": "Artist 1 na 1 - dva dana",
};

const EMPTY_INVITE = {
  student_name: "",
  student_email: "",
  course_slug: "artist-grupna-edukacija",
};

export function ReviewsManager() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [sending, setSending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Invite | null>(null);

  const fetchInvites = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/website/reviews");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Dohvat nije uspio");
      }
      setInvites((await response.json()).rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Greška pri dohvatu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvites();
  }, [fetchInvites]);

  const sendInvite = async () => {
    if (!invite.student_name.trim() || !invite.student_email.trim()) {
      alert("Ime i email su obavezni.");
      return;
    }
    try {
      setSending(true);
      const response = await fetch("/api/admin/website/reviews/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invite),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Slanje nije uspjelo");
      }
      setInviteOpen(false);
      setInvite(EMPTY_INVITE);
      fetchInvites();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Slanje nije uspjelo");
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const response = await fetch(
      `/api/admin/website/reviews/${deleteTarget.id}`,
      { method: "DELETE" }
    );
    if (!response.ok) alert("Brisanje nije uspjelo");
    setDeleteTarget(null);
    fetchInvites();
  };

  const formatDate = (value: string | null) =>
    value ? new Date(value).toLocaleDateString("hr-HR") : "-";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-primary">
            Pozivi na Google recenziju
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Nakon završene edukacije pošaljite polaznici mail s linkom na
            Google recenziju. Recenzije se automatski prikazuju na webu.
          </p>
        </div>
        <Button onClick={() => setInviteOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Pošalji poziv
        </Button>
      </div>

      {error && (
        <Card className="p-4 border-red-200 bg-red-50 text-red-600 text-sm">{error}</Card>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-gray-500">
                <th className="p-4 font-medium">Polaznica</th>
                <th className="p-4 font-medium">Program</th>
                <th className="p-4 font-medium">Poslano</th>
                <th className="p-4 font-medium text-right">Radnje</th>
              </tr>
            </thead>
            <tbody>
              {invites.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-400">
                    Još nema poslanih poziva. Krenite s &bdquo;Pošalji
                    poziv&ldquo;.
                  </td>
                </tr>
              )}
              {invites.map((row) => (
                <tr key={row.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-4">
                    <p className="font-medium text-gray-900">{row.student_name}</p>
                    <p className="text-gray-500">{row.student_email}</p>
                  </td>
                  <td className="p-4 text-gray-600">
                    {PROGRAMS[row.course_slug] ?? row.course_slug}
                  </td>
                  <td className="p-4 text-gray-600">{formatDate(row.sent_at)}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setDeleteTarget(row)}
                        className="p-2 rounded hover:bg-gray-100 text-red-500"
                        title="Obriši zapis (omogućuje ponovno slanje)"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card className="p-4 text-sm text-gray-500 flex items-start gap-2">
        <ExternalLink className="h-4 w-4 mt-0.5 shrink-0" />
        <p>
          Polaznica recenziju ostavlja na Googleu (potrebna prijava na Google
          račun). Web stranica automatski prikazuje ocjenu profila i najnovije
          recenzije.
        </p>
      </Card>

      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Pošalji poziv na Google recenziju"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            Polaznica dobiva mail s linkom na Google recenziju profila Brendia
            Pro®. Jedan poziv po polaznici i programu.
          </p>
          <Input
            label="Ime i prezime"
            value={invite.student_name}
            onChange={(e) =>
              setInvite((prev) => ({ ...prev, student_name: e.target.value }))
            }
          />
          <Input
            label="Email"
            type="email"
            value={invite.student_email}
            onChange={(e) =>
              setInvite((prev) => ({ ...prev, student_email: e.target.value }))
            }
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Program
            </label>
            <select
              value={invite.course_slug}
              onChange={(e) =>
                setInvite((prev) => ({ ...prev, course_slug: e.target.value }))
              }
              className="w-full h-11 px-3 rounded-lg border border-gray-200 focus:border-secondary focus:outline-none bg-white"
            >
              {Object.entries(PROGRAMS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setInviteOpen(false)}>
            Odustani
          </Button>
          <Button onClick={sendInvite} disabled={sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Pošalji mail"}
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Obriši zapis?"
      >
        <p className="text-gray-600">
          Zapis o pozivu za {deleteTarget?.student_name} bit će obrisan, pa se
          poziv može poslati ponovno. Već poslani mail ovo ne povlači.
        </p>
        <ModalFooter>
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Odustani
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Obriši
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
