/**
 * Merge this logic into your app middleware.
 * It marks mobile upload endpoints as public.
 */

export const MOBILE_UPLOAD_PUBLIC_ROUTES = ['/mobile-upload'];
export const MOBILE_UPLOAD_PUBLIC_API_ROUTES = ['/api/mobile-upload'];

export function isMobileUploadPublicRoute(pathname: string): boolean {
  return MOBILE_UPLOAD_PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(route + '/'));
}

export function isMobileUploadPublicApiRoute(pathname: string): boolean {
  return MOBILE_UPLOAD_PUBLIC_API_ROUTES.some((route) => pathname.startsWith(route));
}
