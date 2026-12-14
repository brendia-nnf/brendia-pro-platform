-- Kategorija nijanse: Standard ili Ombré/Mix (cjenik 2026-12-10, potvrda
-- Anamaria 2026-12-14). Određuje stupac u cjeniku ruske kose i kategorije
-- u webshopu; NULL za proizvode koji nisu nijansa (alati, njega, ring color).
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS shade_type TEXT
  CHECK (shade_type IN ('standard', 'ombre_mix'));

COMMENT ON COLUMN public.products.shade_type IS
  'Kategorija nijanse ekstenzija: standard ili ombre_mix (Ombré/Mix cjenik). NULL = nije nijansa.';

-- Backfill: tier se čita iz ruske cijene 30 cm / 75 g (259 € = Standard,
-- 299 € = Ombré/Mix) — jedino mjesto gdje je podjela do sada postojala.
UPDATE public.products p
SET shade_type = CASE WHEN v.price >= 29900 THEN 'ombre_mix' ELSE 'standard' END
FROM public.product_variants v
WHERE v.product_id = p.id
  AND v.hair_type = 'russian'
  AND v.length_cm = 30
  AND v.weight_g = 75
  AND p.shade_type IS NULL;
