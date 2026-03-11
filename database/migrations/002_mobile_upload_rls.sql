/**
 * Migration: 002_mobile_upload_rls.sql
 * Purpose: Enable RLS and create baseline policies for mobile upload tables.
 */

ALTER TABLE mobile_upload_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mobile_upload_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mobile_upload_sessions_authenticated_select" ON mobile_upload_sessions;
CREATE POLICY "mobile_upload_sessions_authenticated_select"
  ON mobile_upload_sessions
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "mobile_upload_sessions_admin_insert" ON mobile_upload_sessions;
CREATE POLICY "mobile_upload_sessions_admin_insert"
  ON mobile_upload_sessions
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "mobile_upload_sessions_admin_update" ON mobile_upload_sessions;
CREATE POLICY "mobile_upload_sessions_admin_update"
  ON mobile_upload_sessions
  FOR UPDATE TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "mobile_upload_sessions_admin_delete" ON mobile_upload_sessions;
CREATE POLICY "mobile_upload_sessions_admin_delete"
  ON mobile_upload_sessions
  FOR DELETE TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "mobile_upload_sessions_anon_select" ON mobile_upload_sessions;
CREATE POLICY "mobile_upload_sessions_anon_select"
  ON mobile_upload_sessions
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS "mobile_upload_documents_authenticated_select" ON mobile_upload_documents;
CREATE POLICY "mobile_upload_documents_authenticated_select"
  ON mobile_upload_documents
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "mobile_upload_documents_admin_insert" ON mobile_upload_documents;
CREATE POLICY "mobile_upload_documents_admin_insert"
  ON mobile_upload_documents
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "mobile_upload_documents_admin_update" ON mobile_upload_documents;
CREATE POLICY "mobile_upload_documents_admin_update"
  ON mobile_upload_documents
  FOR UPDATE TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "mobile_upload_documents_admin_delete" ON mobile_upload_documents;
CREATE POLICY "mobile_upload_documents_admin_delete"
  ON mobile_upload_documents
  FOR DELETE TO authenticated
  USING (is_admin());

DROP POLICY IF EXISTS "mobile_upload_documents_anon_select" ON mobile_upload_documents;
CREATE POLICY "mobile_upload_documents_anon_select"
  ON mobile_upload_documents
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS "mobile_upload_documents_anon_insert" ON mobile_upload_documents;
CREATE POLICY "mobile_upload_documents_anon_insert"
  ON mobile_upload_documents
  FOR INSERT TO anon
  WITH CHECK (session_id IS NOT NULL);
