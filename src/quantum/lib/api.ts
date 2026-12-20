/** Same-origin in production (Vercel routes /api/quantum/* to the Python
 *  function). In dev the express server proxies it to localhost:8000. */
const BASE = '/api/quantum';

export async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status}: ${(await res.text()).slice(0, 180)}`);
  return res.json() as Promise<T>;
}

export async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}
