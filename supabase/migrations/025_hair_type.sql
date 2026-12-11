-- Vrsta kose kao peta dimenzija varijante: azijska (Professional Hair) i
-- ruska (Premium Hair) linija žive na istom proizvodu/nijansi, svaka sa
-- svojim kombinacijama duljine/gramaže i cijenama (zahtjev 2026-12-11).

ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS hair_type TEXT CHECK (hair_type IN ('asian', 'russian'));

COMMENT ON COLUMN public.product_variants.hair_type IS
  'Linija kose: asian = AZIJSKA KOSA - Brendia Pro Professional Hair, russian = RUSKA KOSA - Brendia Pro Premium Hair; NULL za varijante koje nisu kosa';

-- Rebuild combination uniqueness to include hair_type
DROP INDEX IF EXISTS product_variants_combination_key;
CREATE UNIQUE INDEX product_variants_combination_key
  ON public.product_variants (
    product_id,
    COALESCE(hair_type, ''),
    COALESCE(length_cm, 0),
    COALESCE(weight_g, 0),
    COALESCE(texture, ''),
    COALESCE(color, '')
  );

-- Sve postojeće varijante s duljinom su dosadašnja (azijska) linija
UPDATE public.product_variants
SET hair_type = 'asian'
WHERE length_cm IS NOT NULL AND hair_type IS NULL;
