# Embedding Snippets

## 1) Basic Desktop Dialog Usage

```tsx
"use client";

import { MobileUploadDialog } from "@/components/common/MobileUploadDialog";
import type { MobileUploadDocument } from "@/types/mobile-upload";

export function UploadFromPhoneField() {
  const handleTransferred = (docs: MobileUploadDocument[]) => {
    console.log("Transferred docs:", docs);
  };

  return (
    <MobileUploadDialog
      contextType="delivery"
      title="Upload from Phone"
      onDocumentsTransferred={handleTransferred}
    />
  );
}
```

## 2) Trigger with Custom UI

```tsx
<MobileUploadDialog
  contextType="valve"
  title="Upload Photos from Phone"
  trigger={
    <div className="border rounded p-4 cursor-pointer">
      Upload from Phone
    </div>
  }
/>
```

## 3) Middleware Public Route Exemptions (Pattern)

```ts
const PUBLIC_ROUTES = ["/mobile-upload", /* ... */];
const PUBLIC_API_ROUTES = ["/api/mobile-upload", /* ... */];
```

## 4) Image URL Mapping for mobile-uploads

```ts
if (fullPath.startsWith("mobile-uploads/")) {
  const relativePath = fullPath.substring("mobile-uploads/".length);
  return `/api/uploads/mobile-uploads/${relativePath
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
```
