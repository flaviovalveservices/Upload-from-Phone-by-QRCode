import { NextRequest, NextResponse } from 'next/server';
import { withDatabaseClient } from '@/lib/database/api-helpers';
import { getStorageProvider } from '@/lib/storage/storage-factory';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, targetCategory = 'check-in', targetSubPath } = body;

    if (!sessionId) {
      return NextResponse.json({ success: false, error: 'Session ID is required' }, { status: 400 });
    }

    const session = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `SELECT id, status, context_type, context_id
         FROM mobile_upload_sessions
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
        `SELECT id, file_name, original_name, file_path, file_id, file_size, mime_type, document_type
         FROM mobile_upload_documents
         WHERE session_id = $1
           AND status IN ('pending', 'approved')
           AND deleted_at IS NULL
         ORDER BY uploaded_at ASC`,
        [sessionId]
      );
      return result.rows;
    }, true);

    if (documents.length === 0) {
      return NextResponse.json({ success: true, data: { transferred: 0, documents: [] } });
    }

    const storageProvider = getStorageProvider();
    const transferredDocs: Array<Record<string, unknown>> = [];
    const subPath = targetSubPath || session.context_id || sessionId;

    for (const doc of documents) {
      try {
        let fileBuffer: Buffer | null = null;
        if (storageProvider.downloadFile && doc.file_path) {
          fileBuffer = await storageProvider.downloadFile(doc.file_path);
        }

        if (!fileBuffer) {
          console.warn(`[transfer] Could not download file for doc ${doc.id}, skipping`);
          continue;
        }

        const uploadResult = await storageProvider.uploadFile(
          fileBuffer,
          targetCategory,
          doc.file_name,
          doc.mime_type || 'application/octet-stream',
          subPath
        );

        try {
          await storageProvider.deleteFile(doc.file_id || '', doc.file_path || '');
        } catch (deleteErr) {
          console.warn(`[transfer] Failed to delete temp file for doc ${doc.id}:`, deleteErr);
        }

        const updated = await withDatabaseClient(async (client) => {
          const result = await client.query(
            `UPDATE mobile_upload_documents
             SET status = 'transferred',
                 transferred_at = NOW(),
                 transferred_path = $1,
                 updated_at = NOW()
             WHERE id = $2
             RETURNING *`,
            [uploadResult.filePath, doc.id]
          );
          return result.rows[0];
        });

        transferredDocs.push(updated);
      } catch (docErr) {
        console.error(`[transfer] Error transferring doc ${doc.id}:`, docErr);
      }
    }

    await withDatabaseClient(async (client) => {
      await client.query(
        `UPDATE mobile_upload_sessions
         SET status = 'completed', updated_at = NOW()
         WHERE id = $1`,
        [sessionId]
      );
    });

    return NextResponse.json({
      success: true,
      data: {
        transferred: transferredDocs.length,
        documents: transferredDocs,
      },
    });
  } catch (error: unknown) {
    console.error('[mobile-upload/transfer] POST error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Transfer failed' },
      { status: 500 }
    );
  }
}
