import { NextRequest, NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  createAdminClient,
} from "@/lib/supabase/server";
import { RUSSIAN_HAIR_COMBOS, type ShadeType } from "@/lib/types/webshop";

// Centralni cjenik ruske kose: jedna tablica (duljina/gramaža × Standard i
// Ombré/Mix) koja uređuje cijene ruskih varijanti SVIH nijansi odjednom,
// prema kategoriji nijanse proizvoda (products.shade_type).

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized", status: 401 };

  const { data: profile } = (await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()) as { data: { role: string } | null };

  if (profile?.role !== "admin") return { error: "Forbidden", status: 403 };
  return null;
}

interface ShadeProduct {
  id: string;
  shade_type: ShadeType | null;
  product_variants: Array<{
    hair_type: string | null;
    length_cm: number | null;
    weight_g: number | null;
    price: number;
  }> | null;
}

async function fetchShadeProducts() {
  const adminClient = createAdminClient();
  return (await adminClient
    .from("products")
    .select("id, shade_type, product_variants(hair_type, length_cm, weight_g, price)")
    .eq("category", "extensions")) as {
    data: ShadeProduct[] | null;
    error: { message: string } | null;
  };
}

// GET - current price table (most common price per combo within a tier)
export async function GET() {
  try {
    const authError = await requireAdmin();
    if (authError) {
      return NextResponse.json(
        { error: authError.error },
        { status: authError.status }
      );
    }

    const { data: products, error } = await fetchShadeProducts();
    if (error) {
      console.error("Russian prices fetch error:", error);
      return NextResponse.json(
        { error: "Failed to fetch prices (je li migracija 026 primijenjena?)" },
        { status: 500 }
      );
    }

    const tiers: ShadeType[] = ["standard", "ombre_mix"];
    const counts = { standard: 0, ombre_mix: 0 };
    // combo key -> tier -> price (cents) -> occurrences
    const tally = new Map<string, Record<ShadeType, Map<number, number>>>();

    for (const p of products || []) {
      if (!p.shade_type) continue;
      counts[p.shade_type] += 1;
      for (const v of p.product_variants || []) {
        if (v.hair_type !== "russian" || !v.length_cm || !v.weight_g) continue;
        const key = `${v.length_cm}|${v.weight_g}`;
        const cell =
          tally.get(key) ||
          ({ standard: new Map(), ombre_mix: new Map() } as Record<
            ShadeType,
            Map<number, number>
          >);
        cell[p.shade_type].set(v.price, (cell[p.shade_type].get(v.price) || 0) + 1);
        tally.set(key, cell);
      }
    }

    const mostCommon = (prices: Map<number, number>): number | null => {
      let best: number | null = null;
      let bestCount = 0;
      for (const [price, count] of prices) {
        if (count > bestCount) {
          best = price;
          bestCount = count;
        }
      }
      return best;
    };

    const rows = RUSSIAN_HAIR_COMBOS.map((combo) => {
      const cell = tally.get(`${combo.lengthCm}|${combo.weightG}`);
      const result: Record<string, unknown> = {
        lengthCm: combo.lengthCm,
        weightG: combo.weightG,
      };
      for (const tier of tiers) {
        const prices = cell?.[tier] || new Map<number, number>();
        const common = mostCommon(prices);
        result[tier === "standard" ? "standard" : "ombreMix"] =
          common !== null ? common / 100 : null;
        // Više različitih cijena unutar kategorije — spremanjem se ujednačuju
        result[tier === "standard" ? "standardMixed" : "ombreMixMixed"] =
          prices.size > 1;
      }
      return result;
    });

    return NextResponse.json({ rows, counts });
  } catch (error) {
    console.error("Russian prices GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - apply the table: update russian variant prices of every shade in
// each tier, then refresh the products' base "od" price
export async function PUT(request: NextRequest) {
  try {
    const authError = await requireAdmin();
    if (authError) {
      return NextResponse.json(
        { error: authError.error },
        { status: authError.status }
      );
    }

    const body = await request.json();
    const rows: Array<{
      lengthCm: number;
      weightG: number;
      standard: number | null;
      ombreMix: number | null;
    }> = Array.isArray(body.rows) ? body.rows : [];

    const validCombo = (r: { lengthCm: number; weightG: number }) =>
      RUSSIAN_HAIR_COMBOS.some(
        (c) => c.lengthCm === r.lengthCm && c.weightG === r.weightG
      );
    if (rows.length === 0 || !rows.every(validCombo)) {
      return NextResponse.json(
        { error: "Neispravne kombinacije cjenika" },
        { status: 400 }
      );
    }

    const { data: products, error } = await fetchShadeProducts();
    if (error) {
      console.error("Russian prices fetch error:", error);
      return NextResponse.json(
        { error: "Failed to fetch products (je li migracija 026 primijenjena?)" },
        { status: 500 }
      );
    }

    const idsByTier: Record<ShadeType, string[]> = {
      standard: [],
      ombre_mix: [],
    };
    for (const p of products || []) {
      if (p.shade_type) idsByTier[p.shade_type].push(p.id);
    }

    const adminClient = createAdminClient();
    let updated = 0;

    for (const row of rows) {
      const perTier: Array<{ tier: ShadeType; price: number | null }> = [
        { tier: "standard", price: row.standard },
        { tier: "ombre_mix", price: row.ombreMix },
      ];
      for (const { tier, price } of perTier) {
        if (!price || price <= 0 || idsByTier[tier].length === 0) continue;
        const { error: updateError, count } = await adminClient
          .from("product_variants")
          .update({ price: Math.round(price * 100) } as never, {
            count: "exact",
          })
          .eq("hair_type", "russian")
          .eq("length_cm", row.lengthCm)
          .eq("weight_g", row.weightG)
          .in("product_id", idsByTier[tier]);
        if (updateError) {
          console.error("Russian price update error:", updateError);
          return NextResponse.json(
            { error: "Failed to update prices" },
            { status: 500 }
          );
        }
        updated += count || 0;
      }
    }

    // Osvježi baznu "od" cijenu proizvoda (najniža varijanta s cijenom > 0)
    const affectedIds = [...idsByTier.standard, ...idsByTier.ombre_mix];
    if (affectedIds.length > 0) {
      const { data: fresh } = (await adminClient
        .from("products")
        .select("id, price, product_variants(price)")
        .in("id", affectedIds)) as {
        data: Array<{
          id: string;
          price: number;
          product_variants: Array<{ price: number }> | null;
        }> | null;
      };
      for (const p of fresh || []) {
        const priced = (p.product_variants || [])
          .map((v) => v.price)
          .filter((x) => x > 0);
        if (priced.length === 0) continue;
        const min = Math.min(...priced);
        if (min !== p.price) {
          await adminClient
            .from("products")
            .update({ price: min } as never)
            .eq("id", p.id);
        }
      }
    }

    return NextResponse.json({ success: true, updatedVariants: updated });
  } catch (error) {
    console.error("Russian prices PUT error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
