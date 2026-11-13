"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Card, Badge, Button, Input, Modal, ModalFooter } from "@/components/ui";
import { RichTextEditor } from "./RichTextEditor";
import {
  Plus,
  Edit2,
  Trash2,
  ArrowLeft,
  Upload,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
} from "lucide-react";

// Blog admin (redizajn 2026-11): klijentica samostalno piše, uređuje i
// objavljuje članke. Objavljeni članci vidljivi su na brendiapro.hr/hr/blog.

interface BlogPost {
  id: string;
  slug: string;
  category: string;
  title: string;
  excerpt: string | null;
  content_html: string;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  author: string;
  meta_title: string | null;
  meta_description: string | null;
  cta_label: string | null;
  cta_url: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

const CATEGORIES = [
  { value: "za-frizerke", label: "Za frizerke" },
  { value: "za-klijentice", label: "Za klijentice" },
  { value: "iza-kulisa", label: "Iza kulisa" },
];

const EMPTY_POST = {
  slug: "",
  category: "za-frizerke",
  title: "",
  excerpt: "",
  content_html: "",
  cover_image_url: "",
  cover_image_alt: "",
  author: "Brendia Pro®",
  meta_title: "",
  meta_description: "",
  cta_label: "",
  cta_url: "/hr/tecajevi",
  is_published: false,
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[čć]/g, "c")
    .replace(/š/g, "s")
    .replace(/ž/g, "z")
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function uploadImage(file: File, folder: string): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);
  const response = await fetch("/api/upload", { method: "POST", body: formData });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Učitavanje slike nije uspjelo");
  }
  const data = await response.json();
  return data.url;
}

export function BlogManager() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // null = popis; "new" = novi članak; inače id članka koji se uređuje
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>(EMPTY_POST);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [coverDragOver, setCoverDragOver] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/website/blog");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Dohvat članaka nije uspio");
      }
      const data = await response.json();
      setPosts(data.rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Greška pri dohvatu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const openEditor = (post?: BlogPost) => {
    if (post) {
      setForm({
        slug: post.slug,
        category: post.category,
        title: post.title,
        excerpt: post.excerpt || "",
        content_html: post.content_html,
        cover_image_url: post.cover_image_url || "",
        cover_image_alt: post.cover_image_alt || "",
        author: post.author,
        meta_title: post.meta_title || "",
        meta_description: post.meta_description || "",
        cta_label: post.cta_label || "",
        cta_url: post.cta_url || "",
        is_published: post.is_published,
      });
      setSlugTouched(true);
      setEditing(post.id);
    } else {
      setForm(EMPTY_POST);
      setSlugTouched(false);
      setEditing("new");
    }
  };

  const set = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleTitleChange = (title: string) => {
    set("title", title);
    if (!slugTouched) set("slug", slugify(title));
  };

  const handleCoverUpload = async (file: File) => {
    try {
      setUploading(true);
      const url = await uploadImage(file, "blog");
      set("cover_image_url", url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Učitavanje nije uspjelo");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.title || !form.slug || !form.content_html) {
      alert("Naslov, adresa (slug) i sadržaj članka su obavezni.");
      return;
    }
    try {
      setSaving(true);
      const isNew = editing === "new";
      const response = await fetch(
        isNew ? "/api/admin/website/blog" : `/api/admin/website/blog/${editing}`,
        {
          method: isNew ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Spremanje nije uspjelo");
      }
      setEditing(null);
      fetchPosts();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Spremanje nije uspjelo");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (post: BlogPost) => {
    const response = await fetch(`/api/admin/website/blog/${post.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !post.is_published }),
    });
    if (!response.ok) {
      alert("Promjena objave nije uspjela");
      return;
    }
    fetchPosts();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const response = await fetch(`/api/admin/website/blog/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      alert("Brisanje nije uspjelo");
    }
    setDeleteTarget(null);
    fetchPosts();
  };

  // ---------------------------------------------------------------- editor
  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setEditing(null)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Natrag na popis
          </button>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.is_published as boolean}
                onChange={(e) => set("is_published", e.target.checked)}
                className="h-4 w-4 accent-secondary"
              />
              Objavljen
            </label>
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Spremi članak"}
            </Button>
          </div>
        </div>

        <Card className="p-6 space-y-4">
          <Input
            label="Naslov"
            value={form.title as string}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Naslov članka"
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Input
                label="Adresa članka (slug)"
                value={form.slug as string}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
              />
              <p className="text-xs text-gray-400 mt-1">
                brendiapro.hr/hr/blog/{(form.slug as string) || "..."}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Kategorija
              </label>
              <select
                value={form.category as string}
                onChange={(e) => set("category", e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-200 focus:border-secondary focus:outline-none bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Kratki uvod (prikazuje se na popisu članaka)
            </label>
            <textarea
              value={form.excerpt as string}
              onChange={(e) => set("excerpt", e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-secondary focus:outline-none"
            />
          </div>

          {/* Naslovna slika */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Naslovna slika
            </label>
            <label
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes("Files")) {
                  e.preventDefault();
                  setCoverDragOver(true);
                }
              }}
              onDragLeave={() => setCoverDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setCoverDragOver(false);
                const file = Array.from(e.dataTransfer.files).find((f) =>
                  f.type.startsWith("image/")
                );
                if (file) handleCoverUpload(file);
              }}
              className={`flex items-center gap-4 p-4 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                coverDragOver
                  ? "border-secondary bg-secondary/5"
                  : "border-gray-300 hover:border-secondary"
              }`}
            >
              {form.cover_image_url ? (
                <div className="relative w-40 h-24 rounded-lg overflow-hidden border border-gray-200 shrink-0">
                  <Image
                    src={form.cover_image_url as string}
                    alt=""
                    fill
                    className="object-cover"
                  />
                </div>
              ) : null}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploading
                  ? "Učitavanje..."
                  : form.cover_image_url
                    ? "Povuci novu sliku ovdje ili klikni za zamjenu"
                    : "Povuci sliku ovdje ili klikni za odabir"}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleCoverUpload(file);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="mt-3">
              <Input
                label="Opis slike (alt tekst, za SEO)"
                value={form.cover_image_alt as string}
                onChange={(e) => set("cover_image_alt", e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Sadržaj članka
            </label>
            <RichTextEditor
              value={form.content_html as string}
              onChange={(html) => set("content_html", html)}
              onUploadImage={(file) => uploadImage(file, "blog")}
            />
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">SEO</h3>
          <div>
            <Input
              label="Meta naslov (do 60 znakova)"
              value={form.meta_title as string}
              onChange={(e) => set("meta_title", e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">
              {(form.meta_title as string).length}/60
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Meta opis (do 155 znakova)
            </label>
            <textarea
              value={form.meta_description as string}
              onChange={(e) => set("meta_description", e.target.value)}
              rows={2}
              maxLength={200}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-secondary focus:outline-none"
            />
            <p className="text-xs text-gray-400 mt-1">
              {(form.meta_description as string).length}/155
            </p>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">Poziv na akciju (dno članka)</h3>
          <Input
            label="Tekst poziva"
            value={form.cta_label as string}
            onChange={(e) => set("cta_label", e.target.value)}
            placeholder="npr. Naučite Brendia Pro® metodu."
          />
          <Input
            label="Poveznica gumba"
            value={form.cta_url as string}
            onChange={(e) => set("cta_url", e.target.value)}
            placeholder="/hr/tecajevi ili /hr/metoda"
          />
        </Card>
      </div>
    );
  }

  // ---------------------------------------------------------------- popis
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-primary">Blog</h1>
          <p className="text-sm text-gray-500 mt-1">
            Objavljeni članci vidljivi su na brendiapro.hr/hr/blog. Blog ulazi u
            izbornik weba kad su objavljena prva dva članka.
          </p>
        </div>
        <Button onClick={() => openEditor()}>
          <Plus className="h-4 w-4 mr-2" />
          Novi članak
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
                <th className="p-4 font-medium">Naslov</th>
                <th className="p-4 font-medium">Kategorija</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Radnje</th>
              </tr>
            </thead>
            <tbody>
              {posts.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-400">
                    Još nema članaka.
                  </td>
                </tr>
              )}
              {posts.map((post) => (
                <tr key={post.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-4">
                    <p className="font-medium text-gray-900">{post.title}</p>
                    <p className="text-xs text-gray-400">/{post.slug}</p>
                  </td>
                  <td className="p-4 text-gray-600">
                    {CATEGORIES.find((c) => c.value === post.category)?.label || post.category}
                  </td>
                  <td className="p-4">
                    {post.is_published ? (
                      <Badge variant="success">Objavljen</Badge>
                    ) : (
                      <Badge variant="secondary">Skica</Badge>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-1">
                      {post.is_published && (
                        <a
                          href={`https://brendiapro.hr/hr/blog/${post.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded hover:bg-gray-100 text-gray-500"
                          title="Otvori na webu"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        onClick={() => togglePublished(post)}
                        className="p-2 rounded hover:bg-gray-100 text-gray-500"
                        title={post.is_published ? "Skini s objave" : "Objavi"}
                      >
                        {post.is_published ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={() => openEditor(post)}
                        className="p-2 rounded hover:bg-gray-100 text-gray-500"
                        title="Uredi"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(post)}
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
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Obriši članak?"
      >
        <p className="text-gray-600">
          Članak &bdquo;{deleteTarget?.title}&ldquo; bit će trajno obrisan.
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
