const STOREFRONT_URL = import.meta.env.VITE_STOREFRONT_URL as string | undefined;

export function buildAuthCallbackUrl(nextPath = '/'): string {
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : STOREFRONT_URL || 'http://localhost:5173';
  const callback = new URL('/auth/callback', origin);
  callback.searchParams.set('next', normalizeInternalPath(nextPath));
  return callback.toString();
}

export function normalizeInternalPath(path: string | null | undefined): string {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return '/';
  return path;
}
