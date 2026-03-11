# Security Model

## Threat Model

The mobile page is public. Access is controlled by short-lived session tokens and server-side checks.

## Session Token Lifecycle

1. Desktop creates a session via `POST /api/mobile-upload/session`.
2. Server generates UUID token and stores it in `mobile_upload_sessions.session_token`.
3. QR encodes `/mobile-upload?token=<session_token>`.
4. Mobile page validates token via `GET /api/mobile-upload/session?token=...`.
5. Expired or non-active sessions are rejected.

## Session Status

Allowed states:

- `active`
- `expired`
- `completed`

Transitions:

- `active -> expired` when expired and validated again.
- `active -> completed` after transfer endpoint completes.

## Upload Authorization

Upload endpoint (`POST /api/mobile-upload/upload`) enforces:

- Session token presence.
- Session existence.
- Session is `active`.
- Session not expired.
- MIME type allowlist.
- File size limit.
- Max documents per session.

## Database Security and RLS

Tables:

- `mobile_upload_sessions`
- `mobile_upload_documents`

RLS policies are applied through migrations and then hardened:

- `156_enable_rls_mobile_upload_tables.sql`
- `198_security_advisory_fixes.sql`

Important hardening:

- `mobile_upload_documents` anon insert requires non-null `session_id`.

## API Visibility

The flow requires public access to:

- `/mobile-upload`
- `/api/mobile-upload/*`

Public visibility does not mean open access to data because all operations rely on token and DB checks.

## Storage Security

- Temporary objects are written under `mobile-uploads/<sessionId>/...`.
- Transfer endpoint moves valid docs to final category and marks DB records as `transferred`.
- Temporary file cleanup is attempted after transfer.

## Operational Recommendations

- Keep token expiry at 1 hour (or stricter if needed).
- Use HTTPS in production (`NEXT_PUBLIC_APP_URL`).
- Add rate limiting at edge/API gateway if traffic is untrusted.
- Monitor upload volume and failed token validation rates.
