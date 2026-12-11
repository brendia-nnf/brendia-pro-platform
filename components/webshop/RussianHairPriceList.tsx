"use client";

import { useTranslations } from "next-intl";

// Cjenik ruske kose (zadala Anamaria, 2026-12-10). Ruska kosa se još ne
// prodaje kao proizvod s varijantama — do tada se prikazuje samo cjenik.
const ROWS: Array<{
  lengthCm: number;
  weightG: number;
  standard: number;
  ombreMix: number;
}> = [
  { lengthCm: 30, weightG: 75, standard: 259, ombreMix: 299 },
  { lengthCm: 40, weightG: 85, standard: 339, ombreMix: 369 },
  { lengthCm: 45, weightG: 85, standard: 369, ombreMix: 419 },
  { lengthCm: 50, weightG: 85, standard: 529, ombreMix: 599 },
  { lengthCm: 60, weightG: 100, standard: 649, ombreMix: 719 },
  { lengthCm: 70, weightG: 100, standard: 729, ombreMix: 799 },
];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("hr-HR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);

export function RussianHairPriceList() {
  const t = useTranslations("webshop.russianHair");

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-heading font-semibold text-primary uppercase">
        {t("title")}
      </h2>
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[420px]">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                {t("length")}
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                {t("weight")}
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                Standard
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                Ombré / Mix
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, index) => (
              <tr
                key={row.lengthCm}
                className={index % 2 === 0 ? "bg-white" : "bg-gray-50/60"}
              >
                <td className="px-4 py-3 text-sm text-primary">
                  {row.lengthCm} cm
                </td>
                <td className="px-4 py-3 text-sm text-primary">
                  {row.weightG} g
                </td>
                <td className="px-4 py-3 text-sm font-medium text-primary">
                  {formatPrice(row.standard)}
                </td>
                <td className="px-4 py-3 text-sm font-medium text-primary">
                  {formatPrice(row.ombreMix)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-gray-500">{t("note")}</p>
    </section>
  );
}
