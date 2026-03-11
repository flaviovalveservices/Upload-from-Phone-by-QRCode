import { NextRequest, NextResponse } from 'next/server';
import { getStorageProvider } from '@/lib/storage/storage-factory';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const pathArray = params.path instanceof Promise ? await params.path : params.path;
    const filePath = Array.isArray(pathArray) ? pathArray.join('/') : String(pathArray);

    if (filePath.includes('..') || filePath.startsWith('/') || filePath.includes('\\')) {
      return NextResponse.json({ error: 'Invalid file path', path: filePath }, { status: 400 });
    }

    const fileName = filePath.split('/').pop() || '';
    if (fileName && !/^[a-zA-Z0-9._-]+$/.test(fileName)) {
      return NextResponse.json({ error: 'Invalid filename format' }, { status: 400 });
    }

    const storagePath = filePath.startsWith('mobile-uploads/')
      ? filePath
      : `mobile-uploads/${filePath}`;

    const storageProvider = getStorageProvider();
    if (!storageProvider.downloadFile) {
      return NextResponse.json(
        { error: 'Storage provider does not support file download' },
        { status: 500 }
      );
    }

    const fileBuffer = await storageProvider.downloadFile(storagePath);
    const fileExtension = filePath.split('.').pop()?.toLowerCase();
    let contentType = 'application/octet-stream';
    if (['jpg', 'jpeg'].includes(fileExtension || '')) contentType = 'image/jpeg';
    else if (fileExtension === 'png') contentType = 'image/png';
    else if (fileExtension === 'gif') contentType = 'image/gif';
    else if (fileExtension === 'webp') contentType = 'image/webp';
    else if (fileExtension === 'heic' || fileExtension === 'heif') contentType = 'image/heic';
    else if (fileExtension === 'pdf') contentType = 'application/pdf';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to serve file' },
      { status: 500 }
    );
  }
}
