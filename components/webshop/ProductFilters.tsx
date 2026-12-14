"use client";

import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { ProductCategory, ShadeType } from "@/lib/types/webshop";
import { SHADE_TYPE_LABELS } from "@/lib/types/webshop";

// Uz kategorije proizvoda, nijanse ekstenzija filtriraju se i po kategoriji
// nijanse (Standard / Ombré Mix) — zahtjev klijentice 2026-12-14
export type FilterCategory = ProductCategory | ShadeType | "all";

interface ProductFiltersProps {
  selectedCategory: FilterCategory;
  onCategoryChange: (category: FilterCategory) => void;
  // Chipovi Standard/Ombré se nude tek kad proizvodi imaju kategoriju nijanse
  showShadeFilters?: boolean;
  className?: string;
}

export function ProductFilters({
  selectedCategory,
  onCategoryChange,
  showShadeFilters = false,
  className,
}: ProductFiltersProps) {
  const t = useTranslations("webshop");

  const categories: { value: FilterCategory; label: string }[] = [
    { value: "all", label: t("allProducts") },
    { value: "extensions", label: t("categories.extensions") },
    ...(showShadeFilters
      ? [
          { value: "standard" as const, label: SHADE_TYPE_LABELS.standard },
          { value: "ombre_mix" as const, label: SHADE_TYPE_LABELS.ombre_mix },
        ]
      : []),
    { value: "tools", label: t("categories.tools") },
    { value: "care", label: t("categories.care") },
  ];

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {categories.map((category) => (
        <button
          key={category.value}
          onClick={() => onCategoryChange(category.value)}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium transition-colors",
            selectedCategory === category.value
              ? "bg-secondary text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          )}
        >
          {category.label}
        </button>
      ))}
    </div>
  );
}
