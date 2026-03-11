# Upload from Phone by QRCode - File Manifest

This manifest identifies all source files required to port the feature into another webapp.

## Core UI

- `frontend/src/components/common/MobileUploadDialog.tsx`
- `frontend/src/components/common/MobileUploadQR.tsx`

## Hook and Types

- `frontend/src/hooks/useMobileUploadSession.ts`
- `frontend/src/types/mobile-upload.ts`

## Mobile Page

- `frontend/src/app/mobile-upload/page.tsx`
- `frontend/src/app/mobile-upload/layout.tsx`

## API Routes

- `frontend/src/app/api/mobile-upload/session/route.ts`
- `frontend/src/app/api/mobile-upload/upload/route.ts`
- `frontend/src/app/api/mobile-upload/documents/[sessionId]/route.ts`
- `frontend/src/app/api/mobile-upload/transfer/route.ts`
- `frontend/src/app/api/uploads/mobile-uploads/[...path]/route.ts`

## Integration Touchpoints

- `frontend/src/middleware.ts`
  - Keep `/mobile-upload` and `/api/mobile-upload` under public routes.
- `frontend/src/lib/utils/image-url.ts`
  - Keep `mobile-uploads/` mapping to `/api/uploads/mobile-uploads/...`.
- Example host integrations:
  - `frontend/src/components/identification/DynamicFormField.tsx`
  - `frontend/src/components/identification/pages/DeliveryCapture.tsx`

## Database Migrations

- `database/migrations/154_mobile_upload_sessions.sql`
- `database/migrations/156_enable_rls_mobile_upload_tables.sql`
- `database/migrations/198_security_advisory_fixes.sql`

## Runtime Dependencies

- `qrcode`
- `@types/qrcode`
- `pg`
- `@supabase/supabase-js`
- `sonner`
- `framer-motion`
- `lucide-react`

## Project Contracts Needed in Destination App

- `withDatabaseClient`-style helper for API route SQL access.
- `getStorageProvider`-style abstraction implementing:
  - `uploadFile`
  - `downloadFile`
  - `deleteFile`
- Authenticated fetch helper for desktop app internal API calls.
- Public route support for token-based mobile upload flow.
