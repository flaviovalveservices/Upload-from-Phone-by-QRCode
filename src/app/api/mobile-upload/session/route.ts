import { NextRequest, NextResponse } from 'next/server';
import { withDatabaseClient } from '@/lib/database/api-helpers';
import QRCode from 'qrcode';
import { randomUUID } from 'crypto';
import { networkInterfaces } from 'os';

export const dynamic = 'force-dynamic';

function getExternalBaseUrl(request: NextRequest): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '');
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const origin = request.headers.get('origin');
  if (origin && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
    return origin;
  }

  const port = process.env.PORT || '3000';
  const lanIp = getLocalNetworkIp();
  if (lanIp) {
    return `http://${lanIp}:${port}`;
  }

  return `http://localhost:${port}`;
}

function getLocalNetworkIp(): string | null {
  try {
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
      const addresses = nets[name];
      if (!addresses) continue;
      for (const net of addresses) {
        if (net.family === 'IPv4' && !net.internal) {
          return net.address;
        }
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      contextType = 'general',
      contextId,
      requestedFields = [],
      metadata = {},
    } = body;

    const validContextTypes = ['delivery', 'valve', 'general'];
    if (!validContextTypes.includes(contextType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid context type' },
        { status: 400 }
      );
    }

    const sessionToken = randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const baseUrl = getExternalBaseUrl(request);
    const uploadUrl = `${baseUrl}/mobile-upload?token=${sessionToken}`;

    const qrCodeDataUrl = await QRCode.toDataURL(uploadUrl, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      margin: 1,
      width: 300,
    });

    const session = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `INSERT INTO mobile_upload_sessions
          (session_token, created_by, context_type, context_id, requested_fields, metadata, expires_at, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
         RETURNING id, session_token, context_type, context_id, requested_fields, expires_at, status, created_at`,
        [
          sessionToken,
          null,
          contextType,
          contextId || null,
          JSON.stringify(requestedFields),
          JSON.stringify(metadata),
          expiresAt.toISOString(),
        ]
      );
      return result.rows[0];
    });

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.id,
        sessionToken: session.session_token,
        qrCodeDataUrl,
        uploadUrl,
        expiresAt: session.expires_at,
      },
    });
  } catch (error: unknown) {
    console.error('[mobile-upload/session] POST error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create session' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Token is required' },
        { status: 400 }
      );
    }

    const session = await withDatabaseClient(async (client) => {
      const result = await client.query(
        `SELECT id, session_token, context_type, context_id, requested_fields, expires_at, status
         FROM mobile_upload_sessions
         WHERE session_token = $1 AND deleted_at IS NULL`,
        [token]
      );
      return result.rows[0] || null;
    }, true);

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Invalid session token' },
        { status: 404 }
      );
    }

    if (new Date(session.expires_at) < new Date()) {
      await withDatabaseClient(async (client) => {
        await client.query(
          `UPDATE mobile_upload_sessions SET status = 'expired' WHERE id = $1`,
          [session.id]
        );
      });
      return NextResponse.json(
        { success: false, error: 'Session has expired' },
        { status: 410 }
      );
    }

    if (session.status !== 'active') {
      return NextResponse.json(
        { success: false, error: `Session is ${session.status}` },
        { status: 410 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.id,
        contextType: session.context_type,
        contextId: session.context_id,
        requestedFields: session.requested_fields || [],
        expiresAt: session.expires_at,
      },
    });
  } catch (error: unknown) {
    console.error('[mobile-upload/session] GET error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to validate session' },
      { status: 500 }
    );
  }
}
