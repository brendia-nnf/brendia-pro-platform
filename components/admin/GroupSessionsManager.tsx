"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, Badge, Button, Input, Modal, ModalFooter } from "@/components/ui";
import { Plus, Edit2, Trash2, Loader2 } from "lucide-react";

// Termini grupne edukacije (redizajn 2026-11): klijentica sama uređuje
// termin, rok upisa i broj mjesta. Web prikazuje prvi otvoreni termin;
// mjesta se automatski umanjuju nakon uplate predujma.

interface GroupSession {
  id: string;
  dates_label_hr: string;
  dates_label_en: string;
  starts_on: string;
  enrollment_deadline: string;
  total_seats: number;
  seats_taken: number;
  is_open: boolean;
  show_popup: boolean;
  notes: string | null;
}

const EMPTY_SESSION = {
  dates_label_hr: "",
  dates_label_en: "",
  starts_on: "",
  enrollment_deadline: "",
  total_seats: "5",
  seats_taken: "0",
  is_open: true,
  show_popup: false,
  notes: "",
};

export function GroupSessionsManager() {
  const [sessions, setSessions] = useState<GroupSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>(EMPTY_SESSION);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GroupSession | null>(null);

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/website/group-sessions");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Dohvat termina nije uspio");
      }
      const data = await response.json();
      setSessions(data.rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Greška pri dohvatu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const openModal = (session?: GroupSession) => {
    if (session) {
      setForm({
        dates_label_hr: session.dates_label_hr,
        dates_label_en: session.dates_label_en,
        starts_on: session.starts_on,
        enrollment_deadline: session.enrollment_deadline,
        total_seats: String(session.total_seats),
        seats_taken: String(session.seats_taken),
        is_open: session.is_open,
        show_popup: session.show_popup,
        notes: session.notes || "",
      });
      setEditingId(session.id);
    } else {
      setForm(EMPTY_SESSION);
      setEditingId(null);
    }
    setModalOpen(true);
  };

  const set = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const save = async () => {
    if (!form.dates_label_hr || !form.starts_on || !form.enrollment_deadline) {
      alert("Termin (HR tekst), datum početka i rok upisa su obavezni.");
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...form,
        dates_label_en: form.dates_label_en || form.dates_label_hr,
        total_seats: Number(form.total_seats) || 5,
        seats_taken: Number(form.seats_taken) || 0,
      };
      const response = await fetch(
        editingId
          ? `/api/admin/website/group-sessions/${editingId}`
          : "/api/admin/website/group-sessions",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Spremanje nije uspjelo");
      }
      setModalOpen(false);
      fetchSessions();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Spremanje nije uspjelo");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const response = await fetch(
      `/api/admin/website/group-sessions/${deleteTarget.id}`,
      { method: "DELETE" }
    );
    if (!response.ok) {
      alert("Brisanje nije uspjelo (termin možda ima vezane narudžbe).");
    }
    setDeleteTarget(null);
    fetchSessions();
  };

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat("hr", { day: "numeric", month: "numeric", year: "numeric" })
      .format(new Date(iso + "T12:00:00"));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-primary">
            Termini grupne edukacije
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Web prikazuje prvi otvoreni termin. Mjesta se automatski umanjuju
            nakon uplate predujma od 30 %.
          </p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus className="h-4 w-4 mr-2" />
          Novi termin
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
                <th className="p-4 font-medium">Termin</th>
                <th className="p-4 font-medium">Rok upisa</th>
                <th className="p-4 font-medium">Mjesta</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Radnje</th>
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    Još nema termina.
                  </td>
                </tr>
              )}
              {sessions.map((session) => {
                const seatsLeft = session.total_seats - session.seats_taken;
                return (
                  <tr key={session.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="p-4">
                      <p className="font-medium text-gray-900">{session.dates_label_hr}</p>
                      <p className="text-xs text-gray-400">
                        počinje {formatDate(session.starts_on)}
                      </p>
                    </td>
                    <td className="p-4 text-gray-600">
                      {formatDate(session.enrollment_deadline)}
                    </td>
                    <td className="p-4">
                      <span className={seatsLeft <= 0 ? "text-red-600 font-medium" : "text-gray-900"}>
                        {session.seats_taken}/{session.total_seats} zauzeto
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {session.is_open ? (
                          <Badge variant="success">Otvoren</Badge>
                        ) : (
                          <Badge variant="secondary">Zatvoren</Badge>
                        )}
                        {session.show_popup && (
                          <Badge variant="warning">Pop-up uključen</Badge>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openModal(session)}
                          className="p-2 rounded hover:bg-gray-100 text-gray-500"
                          title="Uredi"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(session)}
                          className="p-2 rounded hover:bg-gray-100 text-red-500"
                          title="Obriši"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Forma za termin */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Uredi termin" : "Novi termin"}
      >
        <div className="space-y-4">
          <Input
            label="Termin, tekst na webu (HR)"
            value={form.dates_label_hr as string}
            onChange={(e) => set("dates_label_hr", e.target.value)}
            placeholder="npr. 5. i 6. prosinca 2026."
          />
          <Input
            label="Termin, tekst na webu (EN)"
            value={form.dates_label_en as string}
            onChange={(e) => set("dates_label_en", e.target.value)}
            placeholder="npr. 5 and 6 December 2026"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Datum početka"
              type="date"
              value={form.starts_on as string}
              onChange={(e) => set("starts_on", e.target.value)}
            />
            <Input
              label="Rok upisa"
              type="date"
              value={form.enrollment_deadline as string}
              onChange={(e) => set("enrollment_deadline", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ukupno mjesta"
              type="number"
              min={1}
              value={form.total_seats as string}
              onChange={(e) => set("total_seats", e.target.value)}
            />
            <Input
              label="Zauzeto mjesta"
              type="number"
              min={0}
              value={form.seats_taken as string}
              onChange={(e) => set("seats_taken", e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.is_open as boolean}
              onChange={(e) => set("is_open", e.target.checked)}
              className="h-4 w-4 accent-secondary"
            />
            Upis otvoren (termin vidljiv na webu)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.show_popup as boolean}
              onChange={(e) => set("show_popup", e.target.checked)}
              className="h-4 w-4 accent-secondary"
            />
            Prikaži pop-up s ovim terminom na webu (iskače posjetiteljima
            s linkom na prijavu)
          </label>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Odustani
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Spremi"}
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Obriši termin?"
      >
        <p className="text-gray-600">
          Termin &bdquo;{deleteTarget?.dates_label_hr}&ldquo; bit će obrisan.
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
