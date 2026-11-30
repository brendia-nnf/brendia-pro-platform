"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, Badge, Button, Input, Modal, ModalFooter } from "@/components/ui";
import { Plus, Trash2, Loader2, Star, Eye, EyeOff, Sparkles } from "lucide-react";

// Recenzije polaznica: admin šalje poziv mailom (jednokratni link na formu
// na webu), polaznica ostavi ocjenu i tekst, admin ovdje odobrava prikaz.
// Odobrene se vide na stranici programa; izdvojene (featured) i na Početnoj.

interface Review {
  id: string;
  course_slug: string;
  student_name: string;
  student_email: string;
  invited_at: string | null;
  submitted_at: string | null;
  rating: number | null;
  review_text: string | null;
  is_approved: boolean;
  is_featured: boolean;
  created_at: string;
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
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [sending, setSending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/website/reviews");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Dohvat nije uspio");
      }
      setReviews((await response.json()).rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Greška pri dohvatu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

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
      fetchReviews();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Slanje nije uspjelo");
    } finally {
      setSending(false);
    }
  };

  const patch = async (id: string, body: Partial<Review>) => {
    const response = await fetch(`/api/admin/website/reviews/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      alert(data.error || "Spremanje nije uspjelo");
    }
    fetchReviews();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const response = await fetch(
      `/api/admin/website/reviews/${deleteTarget.id}`,
      { method: "DELETE" }
    );
    if (!response.ok) alert("Brisanje nije uspjelo");
    setDeleteTarget(null);
    fetchReviews();
  };

  const formatDate = (value: string | null) =>
    value ? new Date(value).toLocaleDateString("hr-HR") : "-";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-primary">
            Recenzije polaznica
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Pošaljite polaznici mail s pozivom; recenzija se na webu prikazuje
            tek kad je ovdje odobrite. Izdvojene idu i na Početnu stranicu.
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
                <th className="p-4 font-medium">Ocjena</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Radnje</th>
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    Još nema poziva ni recenzija. Krenite s &bdquo;Pošalji
                    poziv&ldquo;.
                  </td>
                </tr>
              )}
              {reviews.map((review) => (
                <tr
                  key={review.id}
                  className="border-b border-gray-50 hover:bg-gray-50/50 align-top"
                >
                  <td className="p-4">
                    <p className="font-medium text-gray-900">{review.student_name}</p>
                    <p className="text-gray-500">{review.student_email}</p>
                  </td>
                  <td className="p-4 text-gray-600">
                    {PROGRAMS[review.course_slug] ?? review.course_slug}
                  </td>
                  <td className="p-4">
                    {review.submitted_at && review.rating ? (
                      <div>
                        <span className="inline-flex items-center gap-1 text-gray-900">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {review.rating}/5
                        </span>
                        {review.review_text && (
                          <button
                            onClick={() =>
                              setExpanded(expanded === review.id ? null : review.id)
                            }
                            className="block text-left text-gray-500 mt-1 max-w-xs"
                          >
                            {expanded === review.id
                              ? review.review_text
                              : `${review.review_text.slice(0, 80)}${
                                  review.review_text.length > 80 ? "… (klik za sve)" : ""
                                }`}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">
                        Poslano {formatDate(review.invited_at)}
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col gap-1">
                      {!review.submitted_at ? (
                        <Badge variant="secondary">Čeka recenziju</Badge>
                      ) : review.is_approved ? (
                        <Badge variant="success">Na webu</Badge>
                      ) : (
                        <Badge variant="warning">Čeka odobrenje</Badge>
                      )}
                      {review.is_featured && (
                        <Badge variant="outline">Na Početnoj</Badge>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-1">
                      {review.submitted_at && (
                        <>
                          <button
                            onClick={() =>
                              patch(review.id, { is_approved: !review.is_approved })
                            }
                            className="p-2 rounded hover:bg-gray-100 text-gray-500"
                            title={
                              review.is_approved
                                ? "Sakrij s weba"
                                : "Odobri (prikaži na webu)"
                            }
                          >
                            {review.is_approved ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            onClick={() =>
                              patch(review.id, { is_featured: !review.is_featured })
                            }
                            className={`p-2 rounded hover:bg-gray-100 ${
                              review.is_featured ? "text-amber-500" : "text-gray-400"
                            }`}
                            title={
                              review.is_featured
                                ? "Makni s Početne"
                                : "Istakni na Početnoj"
                            }
                          >
                            <Sparkles className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setDeleteTarget(review)}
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
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Pošalji poziv na recenziju"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            Polaznica dobiva mail s osobnim linkom na formu (bez prijave).
            Jedan poziv po polaznici i programu.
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
        title="Obriši?"
      >
        <p className="text-gray-600">
          {deleteTarget?.submitted_at
            ? `Recenzija polaznice ${deleteTarget?.student_name} bit će trajno obrisana.`
            : `Poziv za ${deleteTarget?.student_name} bit će obrisan, a link iz maila prestaje vrijediti.`}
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
