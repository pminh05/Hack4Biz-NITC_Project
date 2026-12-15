// The path the API sees on Vercel. The route `^/api/(.*)$` → `/api?__path=$1` (tools/build-vercel.ts) sends every
// /api request to the one function. Whether the function then sees the original URL or the rewritten one, this
// gives back the original: /api/<path> with the request's own query, __path removed.
export function originalUrl(url: string): string {
  const u = new URL(url, 'http://local');
  const path = u.searchParams.get('__path');
  u.searchParams.delete('__path');
  const pathname = u.pathname === '/api' && path !== null ? `/api/${path.replace(/^\/+/, '')}` : u.pathname;
  return pathname + u.search;
}
