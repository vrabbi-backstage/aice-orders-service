export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
    api: string,
  ) {
    super(`${api} responded ${status}: ${body}`);
  }
}

export function baseUrl(envVar: string): string {
  const value = process.env[envVar];
  if (!value) throw new Error(`${envVar} is not set`);
  return value.replace(/\/$/, '');
}

export async function call<T>(
  api: string,
  envVar: string,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(`${baseUrl(envVar)}${path}`, {
    method: init.method ?? 'GET',
    headers: { 'content-type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) throw new ApiError(res.status, await res.text(), api);
  return (await res.json()) as T;
}
