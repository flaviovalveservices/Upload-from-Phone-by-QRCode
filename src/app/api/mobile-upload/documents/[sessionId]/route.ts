import { NextRequest, NextResponse } from 'next/server';
import { withDatabaseClient } from '@/lib/database/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    if (!sessionId) {
      return NextResponse.json({ success: false, error: 'Session ID is required' }, { status: 400 });
    }

    const session = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `SELECT id, status FROM mobile_upload_sessions
         WHERE id = $1 AND deleted_at IS NULL`,
        [sessionId]
      );
      return result.rows[0] || null;
    }, true);

    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const documents = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `SELECT id, session_id, file_name, original_name, file_path, file_id,
                file_size, mime_type, document_type, metadata, status,
                transferred_at, transferred_path, uploaded_at, created_at, updated_at
         FROM mobile_upload_documents
         WHERE session_id = $1 AND deleted_at IS NULL
         ORDER BY uploaded_at DESC`,
        [sessionId]
      );
      return result.rows;
    }, true);

    return NextResponse.json({ success: true, data: documents });
  } catch (error: unknown) {
    console.error('[mobile-upload/documents] GET error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const body = await request.json();
    const { documentId, status } = body;

    if (!documentId) {
      return NextResponse.json({ success: false, error: 'Document ID is required' }, { status: 400 });
    }

    const validStatuses = ['approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: `Status must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    const updated = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `UPDATE mobile_upload_documents
         SET status = $1, updated_at = NOW()
         WHERE id = $2 AND session_id = $3 AND deleted_at IS NULL
         RETURNING *`,
        [status, documentId, sessionId]
      );
      return result.rows[0] || null;
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Document not found in this session' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    console.error('[mobile-upload/documents] PATCH error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update document' },
      { status: 500 }
    );
  }
}
