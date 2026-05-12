/**
 * Alias URL Shortener — Official JavaScript / TypeScript SDK
 *
 * @example
 * ```ts
 * import { AliasClient } from 'aliaslive-sdk';
 *
 * const alias = new AliasClient({ apiKey: 'alias_xxxx' });
 *
 * const { shortUrl } = await alias.shorten('https://example.com');
 * const { shortUrl } = await alias.shorten('https://example.com', { slug: 'my-link' });
 * const results      = await alias.bulkShorten([{ destination: 'https://a.com' }]);
 * const { links }    = await alias.links.list();
 * await alias.links.delete('my-link');
 * const analytics    = await alias.links.analytics('my-link');
 * ```
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AliasClientOptions {
  /** API key from aliasurlshortener.com/account */
  apiKey: string;
  /** Override the API base URL (default: https://alias.live/api/v1) */
  baseUrl?: string;
}

export interface ShortenOptions {
  /** Custom slug (letters, numbers, _ or - ; max 40 chars) */
  slug?: string;
  /** Password to protect the link */
  password?: string;
  /** Expiry as an ISO-8601 datetime string */
  expiresAt?: string;
}

export interface ShortenResult {
  slug: string;
  shortUrl: string;
  destination: string;
}

export interface BulkItem {
  destination: string;
  slug?: string;
}

export interface BulkResult {
  destination: string;
  slug?: string;
  shortUrl?: string;
  error?: string;
}

export interface Link {
  slug: string;
  destination: string;
  view_count: number;
  created_at: string;
  expires_at?: string | null;
  has_password: boolean;
  created_via: string;
}

export interface LinksPage {
  links: Link[];
  total: number;
  totalClicks: number;
  page: number;
  limit: number;
}

export interface Analytics {
  total_clicks: number;
  daily: { date: string; clicks: number }[];
  countries: { country: string; count: number }[];
  devices:   { device: string;  count: number }[];
  browsers:  { browser: string; count: number }[];
  referrers: { referrer: string; count: number }[];
}

// ── HTTP layer ────────────────────────────────────────────────────────────────

class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'AliasHttpError';
  }
}

async function request<T>(
  baseUrl: string,
  apiKey: string,
  method: string,
  path: string,
  body?: unknown,
  params?: Record<string, string | number>
): Promise<T> {
  const url = new URL(`${baseUrl}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': apiKey,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = await res.json() as { success: boolean; data?: T; error?: { code: string; message: string } };

  if (!res.ok || !json.success) {
    throw new HttpError(res.status, json.error?.code ?? 'UNKNOWN', json.error?.message ?? `HTTP ${res.status}`);
  }

  return json.data as T;
}

// ── Links namespace ───────────────────────────────────────────────────────────

class LinksNamespace {
  constructor(private readonly _req: <T>(m: string, p: string, b?: unknown, q?: Record<string, string|number>) => Promise<T>) {}

  /** List links. Paginated — default 10 per page. */
  async list(page = 1, limit = 10): Promise<LinksPage> {
    const raw = await this._req<{
      result: Link[];
      total: number;
      total_clicks: number;
      page: number;
      limit: number;
    }>('GET', '/links', undefined, { page, limit });
    return {
      links: raw.result,
      total: raw.total,
      totalClicks: raw.total_clicks,
      page: raw.page,
      limit: raw.limit,
    };
  }

  /** Delete a link by slug. */
  delete(slug: string): Promise<void> {
    return this._req('DELETE', `/links/${encodeURIComponent(slug)}`);
  }

  /** Get click analytics for a link. */
  analytics(slug: string, options?: { days?: number }): Promise<Analytics> {
    return this._req<Analytics>('GET', `/links/${encodeURIComponent(slug)}/analytics`, undefined, {
      days: options?.days ?? 30,
    });
  }
}

// ── Client ────────────────────────────────────────────────────────────────────

export class AliasClient {
  private readonly _base: string;
  private readonly _key: string;

  /** Namespaced link operations: list, delete, analytics. */
  readonly links: LinksNamespace;

  constructor({ apiKey, baseUrl = 'https://alias.live/api/v1' }: AliasClientOptions) {
    if (!apiKey) throw new Error('AliasClient: apiKey is required');
    this._base  = baseUrl.replace(/\/$/, '');
    this._key   = apiKey;
    this.links  = new LinksNamespace(this._req.bind(this));
  }

  private _req<T>(method: string, path: string, body?: unknown, params?: Record<string, string | number>): Promise<T> {
    return request<T>(this._base, this._key, method, path, body, params);
  }

  /**
   * Shorten a single URL.
   *
   * @example
   * const { shortUrl } = await alias.shorten('https://example.com');
   * const { shortUrl } = await alias.shorten('https://example.com', { slug: 'my-link' });
   */
  async shorten(destination: string, options: ShortenOptions = {}): Promise<ShortenResult> {
    const { slug, password, expiresAt } = options;
    const data = await this._req<{ slug: string }>('POST', '/customShort', {
      destination,
      ...(slug      ? { slug }      : {}),
      ...(password  ? { password }  : {}),
      ...(expiresAt ? { expires_at: expiresAt } : {}),
    });
    return {
      slug: data.slug,
      shortUrl: `https://alias.live/${data.slug}`,
      destination,
    };
  }

  /**
   * Shorten multiple URLs in one request (max 50).
   *
   * @example
   * const results = await alias.bulkShorten([
   *   { destination: 'https://a.com' },
   *   { destination: 'https://b.com', slug: 'b-link' },
   * ]);
   */
  async bulkShorten(items: BulkItem[]): Promise<BulkResult[]> {
    if (items.length === 0) return [];
    if (items.length > 50) throw new Error('bulkShorten: max 50 items per call');

    const data = await this._req<{ results: Array<{ destination: string; slug?: string; short_url?: string; error?: string }> }>(
      'POST', '/links/bulk', { links: items }
    );
    return data.results.map(r => ({
      destination: r.destination,
      slug: r.slug,
      shortUrl: r.short_url,
      error: r.error,
    }));
  }
}

export { HttpError as AliasHttpError };
export default AliasClient;
