"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Card, Badge, Button, Input, Modal, ModalFooter } from "@/components/ui";
import { Plus, Edit2, Trash2, Loader2, Upload } from "lucide-react";

// Galerija prije/poslije na stranici brendiapro.hr/hr/metoda: klijentica
// sama dodaje radove iz Studio One by Nina.
// Predložak opisa: "[Tip kose] · [broj redova] · [Hand-tied / Genius] weft"

interface GalleryItem {
  id: string;
  image_before_url: string | null;
  image_after_url: string | null;
  caption: string | null;
  sort_order: number;
  is_public: boolean;
}

const EMPTY_ITEM = {
  image_before_url: "",
  image_after_url: "",
  caption: "",
  sort_order: "0",
  is_public: true,
};

async function uploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", "method");
  const response = await fetch("/api/upload", { method: "POST", body: formData });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Učitavanje slike nije uspjelo");
  }
  return (await response.json()).url;
}

export function MethodGalleryManager() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>(EMPTY_ITEM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"before" | "after" | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/website/method-gallery");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Dohvat galerije nije uspio");
      }
      setItems((await response.json()).rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Greška pri dohvatu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const openModal = (item?: GalleryItem) => {
    if (item) {
      setForm({
        image_before_url: item.image_before_url || "",
        image_after_url: item.image_after_url || "",
        caption: item.caption || "",
        sort_order: String(item.sort_order),
        is_public: item.is_public,
      });
      setEditingId(item.id);
    } else {
      setForm({ ...EMPTY_ITEM, sort_order: String(items.length) });
      setEditingId(null);
    }
    setModalOpen(true);
  };

  const set = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleUpload = async (which: "before" | "after", file: File) => {
    try {
      setUploading(which);
      const url = await uploadImage(file);
      set(which === "before" ? "image_before_url" : "image_after_url", url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Učitavanje nije uspjelo");
    } finally {
      setUploading(null);
    }
  };

  const save = async () => {
    if (!form.image_before_url && !form.image_after_url) {
      alert("Učitajte barem jednu fotografiju (prije ili poslije).");
      return;
    }
    try {
      setSaving(true);
      const payload = { ...form, sort_order: Number(form.sort_order) || 0 };
      const response = await fetch(
        editingId
          ? `/api/admin/website/method-gallery/${editingId}`
          : "/api/admin/website/method-gallery",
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
      fetchItems();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Spremanje nije uspjelo");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const response = await fetch(
      `/api/admin/website/method-gallery/${deleteTarget.id}`,
      { method: "DELETE" }
    );
    if (!response.ok) alert("Brisanje nije uspjelo");
    setDeleteTarget(null);
    fetchItems();
  };

  const uploadButton = (which: "before" | "after", label: string) => {
    const url = form[which === "before" ? "image_before_url" : "image_after_url"] as string;
    return (
      <div>
        <p className="text-sm font-medium text-gray-700 mb-1.5">{label}</p>
        <div className="flex items-center gap-3">
          {url && (
            <div className="relative w-20 h-24 rounded-lg overflow-hidden border border-gray-200">
              <Image src={url} alt="" fill className="object-cover" />
            </div>
          )}
          <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-secondary text-sm text-gray-600">
            {uploading === which ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {url ? "Zamijeni" : "Učitaj"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(which, file);
              }}
            />
          </label>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-primary">
            Radovi (metoda)
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Prije/poslije galerija na stranici brendiapro.hr/hr/metoda.
          </p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus className="h-4 w-4 mr-2" />
          Novi rad
        </Button>
      </div>

      {error && (
        <Card className="p-4 border-red-200 bg-red-50 text-red-600 text-sm">{error}</Card>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center text-gray-400">Još nema radova u galeriji.</Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[item.image_before_url, item.image_after_url].map(
                  (url, i) =>
                    url && (
                      <div key={i} className="relative aspect-[3/4] rounded-lg overflow-hidden">
                        <Image src={url} alt="" fill className="object-cover" />
                        <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded">
                          {i === 0 ? "Prije" : "Poslije"}
                        </span>
                      </div>
                    )
                )}
              </div>
              <p className="text-sm text-gray-700 mb-2 min-h-5">{item.caption}</p>
              <div className="flex items-center justify-between">
                {item.is_public ? (
                  <Badge variant="success">Javno</Badge>
                ) : (
                  <Badge variant="secondary">Skriveno</Badge>
                )}
                <div className="flex gap-1">
                  <button
                    onClick={() => openModal(item)}
                    className="p-2 rounded hover:bg-gray-100 text-gray-500"
                    title="Uredi"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded hover:bg-gray-100 text-red-500"
                    title="Obriši"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Uredi rad" : "Novi rad"}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {uploadButton("before", "Fotografija prije")}
            {uploadButton("after", "Fotografija poslije")}
          </div>
          <Input
            label="Opis (npr. Tanka kosa · 2 reda · Hand-tied weft)"
            value={form.caption as string}
            onChange={(e) => set("caption", e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4 items-end">
            <Input
              label="Redoslijed (manji broj = prvi)"
              type="number"
              value={form.sort_order as string}
              onChange={(e) => set("sort_order", e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-gray-700 pb-3">
              <input
                type="checkbox"
                checked={form.is_public as boolean}
                onChange={(e) => set("is_public", e.target.checked)}
                className="h-4 w-4 accent-secondary"
              />
              Vidljivo na webu
            </label>
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Odustani
          </Button>
          <Button onClick={save} disabled={saving || uploading !== null}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Spremi"}
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Obriši rad?"
      >
        <p className="text-gray-600">Rad će biti trajno uklonjen iz galerije.</p>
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
