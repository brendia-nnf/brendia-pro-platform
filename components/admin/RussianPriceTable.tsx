"use client";

import { useEffect, useState } from "react";
import { Card, Button } from "@/components/ui";
import { Loader2 } from "lucide-react";

// Centralni cjenik ruske kose — tablica kao na klijentičinoj fotografiji
// (Dužina | Gramaža | Standard | Ombré/Mix). Spremanjem se cijene primjenjuju
// na ruske varijante svih nijansi prema njihovoj kategoriji (shade_type).

interface PriceRow {
  lengthCm: number;
  weightG: number;
  standard: number | null;
  ombreMix: number | null;
  standardMixed?: boolean;
  ombreMixMixed?: boolean;
}

interface EditRow {
  lengthCm: number;
  weightG: number;
  standard: string;
  ombreMix: string;
  mixedNote: boolean;
}

export function RussianPriceTable() {
  const [rows, setRows] = useState<EditRow[]>([]);
  const [counts, setCounts] = useState<{ standard: number; ombre_mix: number }>(
    { standard: 0, ombre_mix: 0 }
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/admin/russian-prices");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Neuspješno učitavanje cjenika");
      }
      const data = await response.json();
      setRows(
        (data.rows as PriceRow[]).map((r) => ({
          lengthCm: r.lengthCm,
          weightG: r.weightG,
          standard: r.standard !== null ? String(r.standard) : "",
          ombreMix: r.ombreMix !== null ? String(r.ombreMix) : "",
          mixedNote: !!(r.standardMixed || r.ombreMixMixed),
        }))
      );
      setCounts(data.counts || { standard: 0, ombre_mix: 0 });
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Neuspješno učitavanje cjenika"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateCell = (
    index: number,
    field: "standard" | "ombreMix",
    value: string
  ) => {
    setSaveMessage(null);
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );
  };

  const handleSave = async () => {
    const invalid = rows.some(
      (r) =>
        (r.standard !== "" && Number(r.standard) <= 0) ||
        (r.ombreMix !== "" && Number(r.ombreMix) <= 0)
    );
    if (invalid) {
      alert("Cijene moraju biti veće od 0.");
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);
    try {
      const response = await fetch("/api/admin/russian-prices", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: rows.map((r) => ({
            lengthCm: r.lengthCm,
            weightG: r.weightG,
            standard: r.standard === "" ? null : Number(r.standard),
            ombreMix: r.ombreMix === "" ? null : Number(r.ombreMix),
          })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Spremanje nije uspjelo");
      }
      setSaveMessage(
        `Spremljeno — ažurirano ${data.updatedVariants ?? 0} varijanti.`
      );
      await load();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Spremanje nije uspjelo");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card padding="lg" className="mb-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-primary">
            Cjenik ruske kose
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Cijene vrijede za sve nijanse odjednom: Standard ({counts.standard}{" "}
            nijansi) i Ombré / Mix ({counts.ombre_mix} nijansi). Kategorija
            nijanse mijenja se na samom proizvodu.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-gray-500 py-6">
          <Loader2 className="h-4 w-4 animate-spin" />
          Učitavanje cjenika...
        </div>
      ) : loadError ? (
        <p className="text-sm text-red-500 py-4">{loadError}</p>
      ) : (
        <>
          <div className="border border-gray-200 rounded-lg overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-600">
                    Dužina
                  </th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-600">
                    Gramaža
                  </th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-600 w-36">
                    Standard (€)
                  </th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-600 w-36">
                    Ombré / Mix (€)
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr
                    key={`${row.lengthCm}|${row.weightG}`}
                    className="border-t border-gray-100"
                  >
                    <td className="px-4 py-2 text-gray-700">
                      {row.lengthCm} cm
                    </td>
                    <td className="px-4 py-2 text-gray-700">{row.weightG} g</td>
                    {(["standard", "ombreMix"] as const).map((field) => (
                      <td key={field} className="px-4 py-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row[field]}
                          onChange={(e) =>
                            updateCell(index, field, e.target.value)
                          }
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                          placeholder="—"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rows.some((r) => r.mixedNote) && (
            <p className="text-xs text-amber-600 mt-2">
              Neke nijanse trenutno imaju različite cijene unutar iste
              kategorije — prikazana je najčešća. Spremanjem se cijene
              ujednačuju prema tablici.
            </p>
          )}

          <div className="flex items-center gap-3 mt-4">
            <Button type="button" onClick={handleSave} isLoading={isSaving}>
              Spremi cjenik
            </Button>
            {saveMessage && (
              <p className="text-sm text-success">{saveMessage}</p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
