# GitHub Publish

Repository target:

- `upload-from-phone-by-qrcode`

## Publish Steps (PowerShell)

From project root:

```powershell
git init
git add exports/upload-from-phone-by-qrcode
git commit -m "Export upload from phone by qrcode toolkit"
```

Create remote repository (if `gh` is installed):

```powershell
gh repo create upload-from-phone-by-qrcode --public --source "exports/upload-from-phone-by-qrcode" --remote origin --push
```

If `gh` is not installed:

1. Create empty repo in GitHub UI named `upload-from-phone-by-qrcode`.
2. Then run:

```powershell
cd exports/upload-from-phone-by-qrcode
git init
git add .
git commit -m "Initial export: Upload from Phone by QRCode"
git branch -M main
git remote add origin https://github.com/<your-org-or-user>/upload-from-phone-by-qrcode.git
git push -u origin main
```

## Verification after push

- Confirm folder structure exists in remote repo.
- Confirm docs and SQL migrations are present.
- Confirm example snippets render correctly in markdown preview.
