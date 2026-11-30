-- =====================================================
-- 024: Log poziva na Google recenziju (studeni 2026)
--   Recenzije žive na Googleu (Business profil "Brendia Pro®"); web ih
--   prikazuje kroz Places API. Admin na /admin/recenzije šalje polaznici
--   mail s Google review linkom, a ova tablica je samo evidencija poslanog
--   (sprječava duplo slanje). Bez javne RLS police — čita se isključivo
--   kroz admin rute (service role).
-- Pokrenuti u Supabase SQL Editoru.
-- =====================================================

CREATE TABLE IF NOT EXISTS public.review_invites (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  course_slug TEXT NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_review_invites_email
  ON public.review_invites(student_email);

ALTER TABLE public.review_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role manages review invites" ON public.review_invites;
CREATE POLICY "Service role manages review invites"
  ON public.review_invites FOR ALL
  USING (auth.role() = 'service_role');
