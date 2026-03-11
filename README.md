# Upload from Phone by QRCode

Portable feature package to enable:

1. QR generation from desktop.
2. Phone pairing through tokenized link.
3. Mobile document/photo upload.
4. Live desktop updates (realtime + polling fallback).
5. Transfer from temporary storage to final storage.

## Included in This Export Folder

- `FILE_MANIFEST.md`: exact file inventory from source app.
- `docs/INTEGRATION_GUIDE.md`: step-by-step host app integration.
- `docs/SECURITY_MODEL.md`: token lifecycle, RLS, and access rules.
- `docs/ENV_VARS.md`: environment variables and operational notes.
- `docs/VALIDATION_CHECKLIST.md`: end-to-end verification checklist.
- `docs/GITHUB_PUBLISH.md`: steps to publish the exported module repository.
- `database/migrations/`: SQL migrations required by the feature.
- `examples/`: copy-paste integration snippets.

## Destination Repository Name

Recommended repository name:

- `upload-from-phone-by-qrcode`

## What to Copy from Source

Use `FILE_MANIFEST.md` as the authoritative source list.

## Minimal Flow Overview

1. Desktop opens `MobileUploadDialog`.
2. API creates session and returns QR + tokenized URL.
3. Phone opens `/mobile-upload?token=...`.
4. Phone uploads files to temporary storage and DB.
5. Desktop sees files via realtime or polling.
6. Desktop confirms transfer to final storage.

## Notes

- The feature is designed for Next.js App Router.
- Mobile endpoint is public, protected by session token + expiry.
- Keep middleware exemptions for `/mobile-upload` and `/api/mobile-upload`.
