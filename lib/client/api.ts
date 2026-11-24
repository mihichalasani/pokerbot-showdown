// Fetch helpers for client components. Errors carry the server's message, which is written for people.

export class ApiError extends Error {
  constructor(public status: number, message: string, public details: string[] = []) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(path, {
      ...rest,
      cache: "no-store",
      headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    // fetch only throws when it never got an answer: server stopped, wifi dropped.
    throw new ApiError(0, "Can't reach the server. Check that it's running and your connection is up, then try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; errors?: string[] };
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Something went wrong (${res.status})`, data.errors);
  return data as T;
}
