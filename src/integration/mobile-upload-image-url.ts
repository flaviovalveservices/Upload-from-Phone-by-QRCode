export function mapMobileUploadPathToServingUrl(fullPath: string): string {
  if (!fullPath.startsWith('mobile-uploads/')) {
    return fullPath;
  }
  const relativePath = fullPath.substring('mobile-uploads/'.length);
  return `/api/uploads/mobile-uploads/${relativePath.split('/').map(encodeURIComponent).join('/')}`;
}
