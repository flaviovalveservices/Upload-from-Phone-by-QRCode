/**
 * Migration: 001_mobile_upload_sessions.sql
 * Purpose: Create mobile upload session and document tables.
 */

CREATE TABLE IF NOT EXISTS mobile_upload_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT NOT NULL,
  created_by UUID,
  context_type TEXT NOT NULL DEFAULT 'general',
  context_id TEXT,
  requested_fields JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT chk_mobile_upload_sessions_status
    CHECK (status IN ('active', 'expired', 'completed')),
  CONSTRAINT chk_mobile_upload_sessions_context_type
    CHECK (context_type IN ('delivery', 'valve', 'general')),
  CONSTRAINT uq_mobile_upload_sessions_token UNIQUE (session_token)
);

CREATE INDEX IF NOT EXISTS idx_mobile_upload_sessions_token
  ON mobile_upload_sessions(session_token)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_mobile_upload_sessions_status
  ON mobile_upload_sessions(status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_mobile_upload_sessions_created_by
  ON mobile_upload_sessions(created_by)
  WHERE created_by IS NOT NULL AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_mobile_upload_sessions_expires_at
  ON mobile_upload_sessions(expires_at)
  WHERE status = 'active' AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS mobile_upload_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES mobile_upload_sessions(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  file_path TEXT,
  file_id TEXT,
  file_size BIGINT,
  mime_type TEXT,
  document_type TEXT DEFAULT 'other',
  metadata JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  transferred_at TIMESTAMPTZ,
  transferred_path TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT chk_mobile_upload_documents_status
    CHECK (status IN ('pending', 'approved', 'rejected', 'transferred')),
  CONSTRAINT chk_mobile_upload_documents_type
    CHECK (document_type IN ('po', 'drawing', 'spec', 'photo', 'certificate', 'other'))
);

CREATE INDEX IF NOT EXISTS idx_mobile_upload_documents_session_id
  ON mobile_upload_documents(session_id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_mobile_upload_documents_status
  ON mobile_upload_documents(status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_mobile_upload_documents_uploaded_at
  ON mobile_upload_documents(uploaded_at DESC)
  WHERE deleted_at IS NULL;

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public;

DROP TRIGGER IF EXISTS update_mobile_upload_sessions_updated_at ON mobile_upload_sessions;
CREATE TRIGGER update_mobile_upload_sessions_updated_at
  BEFORE UPDATE ON mobile_upload_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_mobile_upload_documents_updated_at ON mobile_upload_documents;
CREATE TRIGGER update_mobile_upload_documents_updated_at
  BEFORE UPDATE ON mobile_upload_documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'mobile_upload_documents'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.mobile_upload_documents;
    END IF;
  END IF;
END $$;
