/**
 * Routes whose page owns the editorial chrome (pill header + footer).
 *
 * Single source of truth so the shared public layout and the pages cannot drift:
 * these pages render `EditorialChrome` (or the homepage's own composition), so the
 * Tailwind `PublicHeader`/`Footer` must stand down or the page shows two headers.
 */
export const EDITORIAL_ROUTES = [
  '/',
  '/about',
  '/booking',
  '/privacy-policy',
  '/term-of-service',
] as const;

export function isEditorialRoute(pathname: string | null | undefined) {
  if (!pathname) return false;
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return (EDITORIAL_ROUTES as readonly string[]).includes(normalized);
}
