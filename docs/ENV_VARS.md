# Environment Variables

## Required

- `NEXT_PUBLIC_APP_URL`
  - External base URL used to generate phone-reachable QR links.
  - Example: `https://app.example.com`

## Recommended (for Supabase realtime path)

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

If missing, the desktop hook still works through polling fallback.

## Storage/Platform Variables

The feature relies on the host app storage provider setup.
If using Backblaze B2 (as in source app), these are typically required:

- `B2_APPLICATION_KEY_ID`
- `B2_APPLICATION_KEY`
- `B2_BUCKET_ID`
- `B2_BUCKET_NAME`

## Runtime Notes

- In development, session API attempts LAN IP fallback if no public app URL is set.
- In production, always set `NEXT_PUBLIC_APP_URL` to avoid invalid localhost QR links.
