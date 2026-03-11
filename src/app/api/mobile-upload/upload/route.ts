import { NextRequest, NextResponse } from 'next/server';
import { withDatabaseClient } from '@/lib/database/api-helpers';
import { getStorageProvider } from '@/lib/storage/storage-factory';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
];
const MAX_DOCUMENTS_PER_SESSION = 20;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const sessionToken = formData.get('sessionToken') as string | null;
    const documentType = (formData.get('documentType') as string) || 'other';
    const metadataRaw = formData.get('metadata') as string | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }
    if (!sessionToken) {
      return NextResponse.json({ success: false, error: 'Session token is required' }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` },
        { status: 400 }
      );
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: `File type '${file.type}' is not allowed` },
        { status: 400 }
      );
    }

    const validDocTypes = ['po', 'drawing', 'spec', 'photo', 'certificate', 'other'];
    const safeDocType = validDocTypes.includes(documentType) ? documentType : 'other';

    const session = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `SELECT id, status, expires_at
         FROM mobile_upload_sessions
         WHERE session_token = $1 AND deleted_at IS NULL`,
        [sessionToken]
      );
      return result.rows[0] || null;
    }, true);

    if (!session) return NextResponse.json({ success: false, error: 'Invalid session token' }, { status: 404 });
    if (session.status !== 'active') return NextResponse.json({ success: false, error: `Session is ${session.status}` }, { status: 410 });
    if (new Date(session.expires_at) < new Date()) return NextResponse.json({ success: false, error: 'Session has expired' }, { status: 410 });

    const docCount = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `SELECT COUNT(*)::int AS cnt
         FROM mobile_upload_documents
         WHERE session_id = $1 AND deleted_at IS NULL`,
        [session.id]
      );
      return result.rows[0].cnt;
    }, true);

    if (docCount >= MAX_DOCUMENTS_PER_SESSION) {
      return NextResponse.json(
        { success: false, error: `Maximum ${MAX_DOCUMENTS_PER_SESSION} documents per session reached` },
        { status: 429 }
      );
    }

    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_');
    const timestamp = Date.now();
    const fileName = `${timestamp}-${sanitizedName}`;

    const storageProvider = getStorageProvider();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const uploadResult = await storageProvider.uploadFile(
      buffer,
      'mobile-uploads',
      fileName,
      file.type,
      session.id
    );

    let parsedMetadata: Record<string, unknown> = {};
    if (metadataRaw) {
      try {
        parsedMetadata = JSON.parse(metadataRaw);
      } catch {
        // ignore
      }
    }

    const document = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `INSERT INTO mobile_upload_documents
          (session_id, file_name, original_name, file_path, file_id, file_size, mime_type, document_type, metadata, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
         RETURNING *`,
        [
          session.id,
          fileName,
          file.name,
          uploadResult.filePath,
          uploadResult.fileId,
          file.size,
          file.type,
          safeDocType,
          JSON.stringify(parsedMetadata),
        ]
      );
      return result.rows[0];
    });

    return NextResponse.json({ success: true, data: document });
  } catch (error: unknown) {
    console.error('[mobile-upload/upload] POST error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
