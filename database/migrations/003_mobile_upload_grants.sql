/**
 * Migration: 003_mobile_upload_grants.sql
 * Purpose: Apply grants for authenticated/anon roles used by token-based flow.
 */

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON mobile_upload_sessions TO authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON mobile_upload_documents TO authenticated;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    GRANT SELECT ON mobile_upload_sessions TO anon;
    GRANT SELECT, INSERT ON mobile_upload_documents TO anon;
  END IF;
END $$;
