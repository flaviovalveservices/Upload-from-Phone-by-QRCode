# Validation Checklist

Run this checklist after integrating the feature.

## A. Session and QR

- [ ] Desktop opens dialog and QR renders.
- [ ] `Copy Link` copies valid `/mobile-upload?token=...` URL.
- [ ] `New QR` creates a new session/token.

## B. Mobile Access

- [ ] Phone opens link from QR.
- [ ] Invalid token returns session error.
- [ ] Expired token returns session expired behavior.

## C. Upload Controls

- [ ] Allowed file types upload successfully.
- [ ] Disallowed file type is rejected.
- [ ] Oversize file is rejected.
- [ ] Required dynamic fields are accepted and stored as metadata.

## D. Desktop Live Updates

- [ ] New uploads appear in desktop list.
- [ ] Realtime update works (if configured).
- [ ] Polling fallback works when realtime is unavailable.

## E. Transfer

- [ ] `Confirm & Transfer` moves docs to final storage category.
- [ ] Documents become `transferred` in DB.
- [ ] Session status becomes `completed`.
- [ ] Temporary files are removed when possible.

## F. Security

- [ ] Public route exemptions are restricted to intended endpoints.
- [ ] Token required for upload API.
- [ ] Expired/non-active sessions cannot upload.
- [ ] RLS policies exist and are active for both mobile upload tables.

## G. Serving and Rendering

- [ ] `/api/uploads/mobile-uploads/[...path]` serves uploaded files.
- [ ] URL mapping for `mobile-uploads` paths resolves correctly.
