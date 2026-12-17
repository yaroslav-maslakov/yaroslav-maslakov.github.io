-- Run once in Supabase Dashboard → SQL Editor.
-- Existing certificates are retained and assigned to education by default.
ALTER TABLE public.certificates
ADD COLUMN IF NOT EXISTS certificate_type text NOT NULL DEFAULT 'education';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'certificates_certificate_type_check'
    ) THEN
        ALTER TABLE public.certificates
        ADD CONSTRAINT certificates_certificate_type_check
        CHECK (certificate_type IN ('participation', 'education'));
    END IF;
END $$;
