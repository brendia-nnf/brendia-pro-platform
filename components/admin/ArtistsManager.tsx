"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, Badge, Button, Input, Modal, ModalFooter } from "@/components/ui";
import { Plus, Edit2, Trash2, Loader2 } from "lucide-react";

// Certificirane Brendia Pro® Artistice: javni popis na
// brendiapro.hr/hr/certified-artists (pretraga po gradu i salonu).
// VAŽNO: na web ide SAMO polaznica koja je dala suglasnost (kvačica).

interface Artist {
  id: string;
  full_name: string;
  salon_name: string | null;
  city: string;
  country: string;
  instagram_url: string | null;
  website_url: string | null;
  certified_at: string | null;
  is_public: boolean;
}

const EMPTY_ARTIST = {
  full_name: "",
  salon_name: "",
  city: "",
  country: "Hrvatska",
  instagram_url: "",
  website_url: "",
  certified_at: "",
  is_public: false,
};

export function ArtistsManager() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>(EMPTY_ARTIST);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Artist | null>(null);

  const fetchArtists = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/website/artists");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Dohvat popisa nije uspio");
      }
      setArtists((await response.json()).rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Greška pri dohvatu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArtists();
  }, [fetchArtists]);

  const openModal = (artist?: Artist) => {
    if (artist) {
      setForm({
        full_name: artist.full_name,
        salon_name: artist.salon_name || "",
        city: artist.city,
        country: artist.country,
        instagram_url: artist.instagram_url || "",
        website_url: artist.website_url || "",
        certified_at: artist.certified_at || "",
        is_public: artist.is_public,
      });
      setEditingId(artist.id);
    } else {
      setForm(EMPTY_ARTIST);
      setEditingId(null);
    }
    setModalOpen(true);
  };

  const set = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const save = async () => {
    if (!form.full_name || !form.city) {
      alert("Ime i grad su obavezni.");
      return;
    }
    try {
      setSaving(true);
      const response = await fetch(
        editingId
          ? `/api/admin/website/artists/${editingId}`
          : "/api/admin/website/artists",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Spremanje nije uspjelo");
      }
      setModalOpen(false);
      fetchArtists();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Spremanje nije uspjelo");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const response = await fetch(`/api/admin/website/artists/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!response.ok) alert("Brisanje nije uspjelo");
    setDeleteTarget(null);
    fetchArtists();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-primary">
            Certificirane Artistice
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Javni popis na brendiapro.hr/hr/certified-artists. Na web ide samo
            polaznica koja je dala suglasnost.
          </p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Artistica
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
                <th className="p-4 font-medium">Ime</th>
                <th className="p-4 font-medium">Salon</th>
                <th className="p-4 font-medium">Grad</th>
                <th className="p-4 font-medium">Suglasnost / vidljivost</th>
                <th className="p-4 font-medium text-right">Radnje</th>
              </tr>
            </thead>
            <tbody>
              {artists.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    Još nema certificiranih Artistica na popisu.
                  </td>
                </tr>
              )}
              {artists.map((artist) => (
                <tr key={artist.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-4 font-medium text-gray-900">{artist.full_name}</td>
                  <td className="p-4 text-gray-600">{artist.salon_name || "-"}</td>
                  <td className="p-4 text-gray-600">
                    {artist.city}
                    {artist.country && artist.country !== "Hrvatska"
                      ? `, ${artist.country}`
                      : ""}
                  </td>
                  <td className="p-4">
                    {artist.is_public ? (
                      <Badge variant="success">Vidljiva na webu</Badge>
                    ) : (
                      <Badge variant="secondary">Skrivena</Badge>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openModal(artist)}
                        className="p-2 rounded hover:bg-gray-100 text-gray-500"
                        title="Uredi"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(artist)}
                        className="p-2 rounded hover:bg-gray-100 text-red-500"
                        title="Obriši"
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Uredi Artisticu" : "Nova Artistica"}
      >
        <div className="space-y-4">
          <Input
            label="Ime i prezime"
            value={form.full_name as string}
            onChange={(e) => set("full_name", e.target.value)}
          />
          <Input
            label="Salon"
            value={form.salon_name as string}
            onChange={(e) => set("salon_name", e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Grad"
              value={form.city as string}
              onChange={(e) => set("city", e.target.value)}
            />
            <Input
              label="Država"
              value={form.country as string}
              onChange={(e) => set("country", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Instagram (poveznica)"
              value={form.instagram_url as string}
              onChange={(e) => set("instagram_url", e.target.value)}
              placeholder="https://instagram.com/..."
            />
            <Input
              label="Web (poveznica)"
              value={form.website_url as string}
              onChange={(e) => set("website_url", e.target.value)}
            />
          </div>
          <Input
            label="Datum certifikacije"
            type="date"
            value={form.certified_at as string}
            onChange={(e) => set("certified_at", e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.is_public as boolean}
              onChange={(e) => set("is_public", e.target.checked)}
              className="h-4 w-4 accent-secondary"
            />
            Polaznica je dala suglasnost za objavu (vidljiva na webu)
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
        title="Obriši Artisticu?"
      >
        <p className="text-gray-600">
          &bdquo;{deleteTarget?.full_name}&ldquo; bit će uklonjena s popisa.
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
