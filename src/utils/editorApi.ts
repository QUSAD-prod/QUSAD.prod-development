export async function api<T>(action: string, data = {}, signal?: AbortSignal): Promise<T> {
  const res = await fetch('/admin/api', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }), signal,
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result);
  return result;
}

