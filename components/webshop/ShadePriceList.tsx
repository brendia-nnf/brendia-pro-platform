"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { HairType, Product, ShadeType } from "@/lib/types/webshop";
import { HAIR_TYPE_LABELS, SHADE_TYPE_LABELS } from "@/lib/types/webshop";

interface ShadePriceListProps {
  // Proizvodi već filtrirani na odabranu kategoriju nijanse
  products: Product[];
  shadeType: ShadeType;
}

interface ComboRow {
  lengthCm: number;
  weightG: number;
  minPrice: number;
  uniform: boolean;
}

// Cjenik odabrane kategorije nijanse (Standard ili Ombré/Mix) po liniji kose:
// duljina, gramaža i cijena — prikaz kao na klijentičinoj tablici 2026-12-10
export function ShadePriceList({ products, shadeType }: ShadePriceListProps) {
  const t = useTranslations("webshop.priceList");

  const sections = useMemo(() => {
    const byLine = new Map<HairType, Map<string, number[]>>();
    for (const p of products) {
      for (const v of p.variants || []) {
        if (!v.hairType || !v.lengthCm || !v.weightG || v.price <= 0) continue;
        const line = byLine.get(v.hairType) || new Map<string, number[]>();
        const key = `${v.lengthCm}|${v.weightG}`;
        line.set(key, [...(line.get(key) || []), v.price]);
        byLine.set(v.hairType, line);
      }
    }

    return (["asian", "russian"] as HairType[])
      .filter((line) => byLine.has(line))
      .map((line) => {
        const rows: ComboRow[] = [...byLine.get(line)!.entries()]
          .map(([key, prices]) => {
            const [lengthCm, weightG] = key.split("|").map(Number);
            return {
              lengthCm,
              weightG,
              minPrice: Math.min(...prices),
              uniform: new Set(prices).size === 1,
            };
          })
          .sort((a, b) => a.lengthCm - b.lengthCm || a.weightG - b.weightG);
        return { line, rows };
      });
  }, [products]);

  if (sections.length === 0) return null;

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("hr-HR", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: price % 1 === 0 ? 0 : 2,
    }).format(price);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {sections.map(({ line, rows }) => (
        <div
          key={line}
          className="bg-white border border-gray-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-3.5 bg-cream border-b border-gray-200">
            <p className="text-sm font-semibold text-primary uppercase">
              {HAIR_TYPE_LABELS[line]}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {t("categoryNote", { category: SHADE_TYPE_LABELS[shadeType] })}
            </p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-5 py-2.5 font-medium">{t("length")}</th>
                <th className="px-5 py-2.5 font-medium">{t("weight")}</th>
                <th className="px-5 py-2.5 font-medium text-right">
                  {t("price")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.lengthCm}|${row.weightG}`}
                  className="border-b border-gray-50 last:border-0"
                >
                  <td className="px-5 py-2.5 text-gray-700">
                    {row.lengthCm} cm
                  </td>
                  <td className="px-5 py-2.5 text-gray-700">{row.weightG} g</td>
                  <td className="px-5 py-2.5 text-right font-medium text-primary">
                    {row.uniform
                      ? formatPrice(row.minPrice)
                      : t("from", { price: formatPrice(row.minPrice) })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
