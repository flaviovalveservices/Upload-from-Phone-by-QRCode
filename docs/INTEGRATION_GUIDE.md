# Integration Guide

This guide explains how to implement the feature in another webapp.

## 1) Copy Feature Files

Copy files listed in:

- `../FILE_MANIFEST.md`

Preserve relative paths where possible.

## 2) Install Dependencies

Install these runtime dependencies:

- `qrcode`
- `pg`
- `@supabase/supabase-js`
- `sonner`
- `framer-motion`
- `lucide-react`

And TypeScript types:

- `@types/qrcode`

## 3) Database Setup

Apply migrations from:

- `../database/migrations/154_mobile_upload_sessions.sql`
- `../database/migrations/156_enable_rls_mobile_upload_tables.sql`
- `../database/migrations/198_security_advisory_fixes.sql`

Order matters.

## 4) Middleware and Public Routes

Ensure these paths are publicly reachable:

- `/mobile-upload`
- `/api/mobile-upload/*`

Do not require normal app login for these paths. The feature uses token-based session validation.

## 5) Storage Integration

Provide a storage abstraction equivalent to:

- `getStorageProvider()`

Required methods:

- `uploadFile(file, category, filename, contentType, subPath?)`
- `downloadFile(filePath)`
- `deleteFile(fileId, filePath)`

Temporary uploads use category:

- `mobile-uploads`

Transfer default target:

- `check-in`

## 6) Database Access Helper

Provide a helper equivalent to:

- `withDatabaseClient(async (client) => { ... })`

This helper is used in all mobile-upload API routes.

## 7) Image/File Serving Route

Expose route:

- `/api/uploads/mobile-uploads/[...path]`

And ensure URL resolver maps `mobile-uploads/...` to this serving endpoint.

## 8) Environment

Set:

- `NEXT_PUBLIC_APP_URL`

This URL is used to generate QR links reachable from phone devices.

## 9) Host App Embedding

Use:

- `MobileUploadDialog`

for desktop pages where users must attach files/photos from phone.

Example snippets are in:

- `../examples/EMBEDDING_SNIPPETS.md`

## 10) Rollout Sequence

1. Migrate DB.
2. Deploy API routes + mobile page.
3. Enable middleware public route exemptions.
4. Embed desktop dialog in one page.
5. Validate full flow with phone + desktop.
